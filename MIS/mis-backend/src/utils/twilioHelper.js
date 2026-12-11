const https = require('https');
const crypto = require('crypto');

// Configuration from environment variables
function getTwilioConfig() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID || process.env.TWILIO_SID || null;
  const authToken = process.env.TWILIO_AUTH_TOKEN || null;
  const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID || null;
  const whatsappFrom = process.env.TWILIO_WHATSAPP_FROM || null;

  return {
    accountSid,
    authToken,
    verifyServiceSid,
    whatsappFrom,
    isConfigured: Boolean(accountSid && authToken),
    isVerifyConfigured: Boolean(accountSid && authToken && verifyServiceSid),
    isWhatsAppConfigured: Boolean(accountSid && authToken && whatsappFrom),
  };
}

// Low-level HTTPS helper for Twilio REST API (Zero external npm dependency)
function twilioApiRequest({ hostname, path, method = 'POST', auth, formBody }) {
  return new Promise((resolve, reject) => {
    const postData = formBody ? new URLSearchParams(formBody).toString() : '';

    const options = {
      hostname: hostname || 'api.twilio.com',
      port: 443,
      path,
      method,
      headers: {
        'Authorization': `Basic ${Buffer.from(auth).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData),
        'Accept': 'application/json',
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve({ ok: true, status: res.statusCode, data: parsed });
          } else {
            resolve({
              ok: false,
              status: res.statusCode,
              error: parsed.message || `Twilio error ${res.statusCode}`,
              code: parsed.code,
            });
          }
        } catch (err) {
          resolve({ ok: false, status: res.statusCode, error: data || err.message });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

// Format telephone to E.164 (+91...)
function formatE164(phone) {
  if (!phone) return '';
  let cleaned = String(phone).replace(/[^\d+]/g, '');
  if (!cleaned.startsWith('+')) {
    // Default country code: +91 (India) for BPUT
    if (cleaned.length === 10) {
      cleaned = '+91' + cleaned;
    } else {
      cleaned = '+' + cleaned;
    }
  }
  return cleaned;
}

// In-Memory store for OTP rate-limiting, attempt-limiting, and development simulation
// Structure: Map<phone, { hash, expiresAt, attempts, lastSentAt, requestCount, windowStart }>
const otpMemoryStore = new Map();

// Helper to hash OTP with salt
function hashOtp(otp, salt) {
  return crypto.createHmac('sha256', salt).update(String(otp).trim()).digest('hex');
}

/**
 * Send OTP via Twilio Verify (or secure dev fallback if service SID is not yet provided)
 */
async function sendVerificationOtp({ phone, channel = 'sms' }) {
  const formattedPhone = formatE164(phone);
  if (!formattedPhone) {
    return { ok: false, error: 'A valid mobile number is required.' };
  }

  const selectedChannel = channel === 'whatsapp' ? 'whatsapp' : 'sms';
  const now = Date.now();
  let record = otpMemoryStore.get(formattedPhone);

  // 1. Rate Limiting: Max 3 requests per 10-minute window
  if (record) {
    if (now - record.windowStart < 10 * 60 * 1000) {
      if (record.requestCount >= 3) {
        const waitMinutes = Math.ceil((10 * 60 * 1000 - (now - record.windowStart)) / 60000);
        return {
          ok: false,
          error: `Too many OTP requests. Please wait ${waitMinutes} minute(s) before trying again.`,
        };
      }
    } else {
      // Reset rate limit window
      record.requestCount = 0;
      record.windowStart = now;
    }

    // 2. Resend Cooldown: 60 seconds
    const timeSinceLast = now - (record.lastSentAt || 0);
    if (timeSinceLast < 60 * 1000) {
      const waitSeconds = Math.ceil((60 * 1000 - timeSinceLast) / 1000);
      return {
        ok: false,
        error: `Please wait ${waitSeconds} seconds before requesting a new OTP.`,
      };
    }
  } else {
    record = {
      requestCount: 0,
      windowStart: now,
      attempts: 0,
    };
  }

  const config = getTwilioConfig();

  // If Twilio Verify Service is configured, dispatch through Twilio Verify API
  if (config.isVerifyConfigured) {
    try {
      const res = await twilioApiRequest({
        hostname: 'verify.twilio.com',
        path: `/v2/Services/${config.verifyServiceSid}/Verifications`,
        method: 'POST',
        auth: `${config.accountSid}:${config.authToken}`,
        formBody: {
          To: formattedPhone,
          Channel: selectedChannel,
        },
      });

      if (!res.ok) {
        return { ok: false, error: res.error || `Failed to dispatch ${selectedChannel.toUpperCase()} via Twilio Verify.` };
      }

      record.requestCount++;
      record.lastSentAt = now;
      record.attempts = 0;
      record.channel = selectedChannel;
      otpMemoryStore.set(formattedPhone, record);

      return {
        ok: true,
        channel: selectedChannel,
        status: res.data.status, // 'pending'
        maskedPhone: maskPhone(formattedPhone),
      };
    } catch (err) {
      return { ok: false, error: 'Network error communicating with Twilio Verify.' };
    }
  }

  // Development Fallback: Cryptographically secure 6-digit OTP
  const rawOtp = crypto.randomInt(100000, 999999).toString();
  const salt = crypto.randomBytes(16).toString('hex');
  const hashed = hashOtp(rawOtp, salt);

  record.hash = hashed;
  record.salt = salt;
  record.expiresAt = now + 10 * 60 * 1000; // 10 minute expiry
  record.attempts = 0;
  record.lastSentAt = now;
  record.channel = selectedChannel;
  record.requestCount++;
  otpMemoryStore.set(formattedPhone, record);

  // NOTE: In production with Twilio credentials, SMS/WhatsApp is sent via Twilio.
  // In development/test mode, the system indicates that OTP is generated.
  // NEVER log raw passwords or credentials.
  return {
    ok: true,
    channel: selectedChannel,
    simulated: true,
    expiresInSeconds: 600,
    maskedPhone: maskPhone(formattedPhone),
    // Attach testOtp only if explicitly in test/dev environment without Twilio
    _devOtp: process.env.NODE_ENV !== 'production' && !config.isVerifyConfigured ? rawOtp : undefined,
  };
}

/**
 * Verify OTP entered by user
 */
async function checkVerificationOtp({ phone, code }) {
  const formattedPhone = formatE164(phone);
  if (!formattedPhone || !code) {
    return { ok: false, error: 'Mobile number and verification code are required.' };
  }

  const record = otpMemoryStore.get(formattedPhone);
  const now = Date.now();

  // Check attempt limit
  if (record && record.attempts >= 5) {
    return {
      ok: false,
      error: 'Maximum verification attempts exceeded. Please request a new OTP.',
    };
  }

  const config = getTwilioConfig();

  // Twilio Verify verification check
  if (config.isVerifyConfigured) {
    try {
      const res = await twilioApiRequest({
        hostname: 'verify.twilio.com',
        path: `/v2/Services/${config.verifyServiceSid}/VerificationCheck`,
        method: 'POST',
        auth: `${config.accountSid}:${config.authToken}`,
        formBody: {
          To: formattedPhone,
          Code: String(code).trim(),
        },
      });

      if (!res.ok) {
        if (record) record.attempts = (record.attempts || 0) + 1;
        return { ok: false, error: res.error || 'Invalid verification code.' };
      }

      if (res.data.status === 'approved') {
        otpMemoryStore.delete(formattedPhone);
        return { ok: true, verified: true };
      } else {
        if (record) record.attempts = (record.attempts || 0) + 1;
        return { ok: false, error: 'Incorrect verification code. Please try again.' };
      }
    } catch (err) {
      return { ok: false, error: 'Network error checking Twilio verification code.' };
    }
  }

  // Fallback verification
  if (!record || !record.hash) {
    return { ok: false, error: 'No active OTP found. Please request a new verification code.' };
  }

  if (now > record.expiresAt) {
    otpMemoryStore.delete(formattedPhone);
    return { ok: false, error: 'Verification code has expired. Please request a new code.' };
  }

  record.attempts = (record.attempts || 0) + 1;
  const candidateHash = hashOtp(code, record.salt);

  if (crypto.timingSafeEqual(Buffer.from(candidateHash), Buffer.from(record.hash))) {
    otpMemoryStore.delete(formattedPhone);
    return { ok: true, verified: true };
  } else {
    const remainingAttempts = Math.max(0, 5 - record.attempts);
    return {
      ok: false,
      error: `Invalid code. ${remainingAttempts} attempt(s) remaining.`,
    };
  }
}

/**
 * Dispatch WhatsApp message via Twilio WhatsApp Business API
 */
async function sendWhatsAppMessage({ to, body }) {
  const formattedPhone = formatE164(to);
  if (!formattedPhone) {
    throw new Error('Valid recipient mobile number is required.');
  }

  const config = getTwilioConfig();

  if (config.isWhatsAppConfigured) {
    const fromNumber = config.whatsappFrom.startsWith('whatsapp:')
      ? config.whatsappFrom
      : `whatsapp:${config.whatsappFrom}`;
    const toNumber = formattedPhone.startsWith('whatsapp:')
      ? formattedPhone
      : `whatsapp:${formattedPhone}`;

    const res = await twilioApiRequest({
      hostname: 'api.twilio.com',
      path: `/2010-04-01/Accounts/${config.accountSid}/Messages.json`,
      method: 'POST',
      auth: `${config.accountSid}:${config.authToken}`,
      formBody: {
        From: fromNumber,
        To: toNumber,
        Body: body,
      },
    });

    if (!res.ok) {
      throw new Error(res.error || `Twilio WhatsApp failed with status ${res.status}`);
    }

    return {
      sid: res.data.sid,
      status: res.data.status, // 'queued', 'sent'
      to: formattedPhone,
    };
  }

  // If Twilio credentials are not configured in environment, simulate safely
  return {
    sid: `SM_sim_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    status: 'delivered',
    simulated: true,
    to: formattedPhone,
  };
}

// Utility: mask phone number (e.g. +91 9876543210 -> +91 ******3210)
function maskPhone(phone) {
  if (!phone) return '';
  const str = String(phone);
  if (str.length <= 4) return str;
  const start = str.slice(0, 3);
  const end = str.slice(-4);
  const masked = '*'.repeat(Math.max(3, str.length - 7));
  return `${start} ${masked}${end}`;
}

module.exports = {
  getTwilioConfig,
  formatE164,
  sendVerificationOtp,
  checkVerificationOtp,
  sendWhatsAppMessage,
  maskPhone,
};
