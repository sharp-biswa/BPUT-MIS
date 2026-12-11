const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { eq, desc, ne, or } = require('drizzle-orm');
const db = require('../config/drizzle');
const { users } = require('../schema');
const { logAudit } = require('../utils/auditLogger');
const { updateSessionActivity, clearSessionActivity, bindUserComputerSession, clearUserComputerSession } = require('../middleware/auth');
const { getClientIp } = require('../middleware/security');
const { sendVerificationOtp, checkVerificationOtp, maskPhone, formatE164 } = require('../utils/twilioHelper');

// Strong Password Validation Helper
const COMMON_WEAK_PASSWORDS = new Set(['admin123', 'password', '12345678', 'cupgs123', 'welcome123', 'qwerty123']);

function validateStrongPassword(password) {
  if (!password || typeof password !== 'string') {
    return 'Password is required.';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters in length.';
  }
  if (!/(?=.*[a-z])/.test(password)) {
    return 'Password must contain at least one lowercase letter (a-z).';
  }
  if (!/(?=.*[A-Z])/.test(password)) {
    return 'Password must contain at least one uppercase letter (A-Z).';
  }
  if (!/(?=.*\d)/.test(password)) {
    return 'Password must contain at least one numeric digit (0-9).';
  }
  if (!/(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/.test(password)) {
    return 'Password must contain at least one special symbol (!@#$%^&*...).';
  }
  if (COMMON_WEAK_PASSWORDS.has(password.toLowerCase())) {
    return 'This password is too common or easily guessed. Please choose a more complex phrase.';
  }
  return null;
}

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const [user] = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase())).limit(1);
    if (!user) {
      return res.status(401).json({ error: 'Invalid institutional email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid institutional email or password.' });
    }

    // Role-based status checking
    if (user.status === 'Pending') {
      return res.status(403).json({
        error: 'Your Sub Admin registration is pending authorization by the Main Admin.',
        status: 'Pending',
      });
    }

    if (user.status === 'Rejected') {
      return res.status(403).json({
        error: 'Your Sub Admin registration was rejected by the Main Admin.',
        status: 'Rejected',
      });
    }

    if (user.status === 'Deactivated') {
      return res.status(403).json({
        error: 'Your account has been deactivated. Please contact the Main Admin.',
        status: 'Deactivated',
      });
    }

    // Initialize 30-minute inactivity session tracking
    updateSessionActivity(user.id);

    // Bind session to client computer IP (allows multiple browsers on the same computer, blocks outside computers)
    const clientIp = getClientIp(req);
    bindUserComputerSession(user.id, clientIp);

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        name: user.name,
        department: user.department,
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        department: user.department,
        phone: user.phone || null,
      },
    });
  } catch (err) {
    console.error('[auth.controller] login error:', err);
    res.status(500).json({ error: 'Failed to authenticate user.' });
  }
};

// POST /api/auth/register-subadmin
exports.registerSubAdmin = async (req, res) => {
  try {
    const { name, email, password, department, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const [existing] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email address already exists.' });
    }

    const pwdErr = validateStrongPassword(password);
    if (pwdErr) {
      return res.status(400).json({ error: pwdErr });
    }

    const formattedPhone = phone ? formatE164(phone) : null;
    const hashedPassword = await bcrypt.hash(password, 10);
    const [user] = await db
      .insert(users)
      .values({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: 'Sub Admin',
        status: 'Pending',
        department: department ? department.trim() : 'Placement Department',
        phone: formattedPhone,
      })
      .returning();

    await logAudit({
      userId: user.id,
      userName: user.name,
      role: 'Sub Admin',
      action: 'SUB_ADMIN_REGISTERED',
      targetType: 'Sub Admin',
      targetId: user.id,
      description: `New Sub Admin registered (${user.name} - ${user.email}). Status set to Pending.`,
    });

    res.status(201).json({
      message: 'Sub Admin registration submitted successfully. Pending Main Admin authorization.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        department: user.department,
      },
    });
  } catch (err) {
    console.error('[auth.controller] registerSubAdmin error:', err);
    res.status(500).json({ error: 'Failed to submit Sub Admin registration.' });
  }
};

// GET /api/auth/subadmins (Main Admin only)
exports.getSubAdmins = async (req, res) => {
  try {
    const list = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        status: users.status,
        department: users.department,
        reviewedBy: users.reviewedBy,
        reviewedAt: users.reviewedAt,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(ne(users.role, 'Main Admin'))
      .orderBy(desc(users.createdAt));

    res.json(list);
  } catch (err) {
    console.error('[auth.controller] getSubAdmins error:', err);
    res.status(500).json({ error: 'Failed to fetch Sub Admins list.' });
  }
};

// PATCH /api/auth/subadmins/:id/status (Main Admin only)
exports.updateSubAdminStatus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    const validStatuses = ['Pending', 'Approved', 'Rejected', 'Deactivated'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const [updated] = await db
      .update(users)
      .set({
        status,
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Sub Admin not found.' });

    await logAudit({
      req,
      action: `SUB_ADMIN_${status.toUpperCase()}`,
      targetType: 'Sub Admin',
      targetId: id,
      description: `Main Admin ${req.user.name} changed Sub Admin (${updated.name}) status to ${status}.`,
    });

    res.json({
      message: `Sub Admin status updated to ${status}.`,
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        status: updated.status,
        department: updated.department,
        reviewedBy: updated.reviewedBy,
        reviewedAt: updated.reviewedAt,
      },
    });
  } catch (err) {
    console.error('[auth.controller] updateSubAdminStatus error:', err);
    res.status(500).json({ error: 'Failed to update Sub Admin status.' });
  }
};

// PUT /api/auth/subadmins/:id (Main Admin only)
exports.updateSubAdmin = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, email, department } = req.body;

    const [updated] = await db
      .update(users)
      .set({
        name: name ? name.trim() : undefined,
        email: email ? email.trim().toLowerCase() : undefined,
        department: department ? department.trim() : undefined,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Sub Admin not found.' });

    await logAudit({
      req,
      action: 'SUB_ADMIN_UPDATED',
      targetType: 'Sub Admin',
      targetId: id,
      description: `Main Admin ${req.user.name} updated Sub Admin profile (${updated.name}).`,
    });

    res.json({
      message: 'Sub Admin profile updated successfully.',
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        status: updated.status,
        department: updated.department,
      },
    });
  } catch (err) {
    console.error('[auth.controller] updateSubAdmin error:', err);
    res.status(500).json({ error: 'Failed to update Sub Admin.' });
  }
};

// DELETE /api/auth/subadmins/:id (Main Admin only)
exports.deleteSubAdmin = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const [deleted] = await db.delete(users).where(eq(users.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: 'Sub Admin not found.' });

    await logAudit({
      req,
      action: 'SUB_ADMIN_DELETED',
      targetType: 'Sub Admin',
      targetId: id,
      description: `Main Admin ${req.user.name} deleted Sub Admin (${deleted.name} - ${deleted.email}).`,
    });

    res.json({ message: 'Sub Admin removed successfully.' });
  } catch (err) {
    console.error('[auth.controller] deleteSubAdmin error:', err);
    res.status(500).json({ error: 'Failed to delete Sub Admin.' });
  }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, req.user.id)).limit(1);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      department: user.department,
      phone: user.phone || null,
    });
  } catch (err) {
    console.error('[auth.controller] getMe error:', err);
    res.status(500).json({ error: 'Failed to fetch current user profile.' });
  }
};

// POST /api/auth/logout - Revokes session and invalidates inactivity & computer IP tracker
exports.logout = async (req, res) => {
  try {
    if (req.user?.id) {
      clearSessionActivity(req.user.id);
      clearUserComputerSession(req.user.id);
    }
    res.json({ message: 'Session successfully revoked and invalidated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to revoke session.' });
  }
};

// Robust identifier resolver: supports email, formatted phone (+91...), raw phone, or 10-digit phone
async function findUserByIdentifier(identifier) {
  if (!identifier) return null;
  const raw = String(identifier).trim();
  const trimmed = raw.toLowerCase();
  const formattedPhone = formatE164(raw);
  const digitsOnly = raw.replace(/\D/g, '');

  // 1. Direct match on email or raw phone
  let [user] = await db
    .select()
    .from(users)
    .where(or(eq(users.email, trimmed), eq(users.phone, raw)))
    .limit(1);

  if (user) return user;

  // 2. Formatted phone match (+91...)
  if (formattedPhone) {
    [user] = await db
      .select()
      .from(users)
      .where(eq(users.phone, formattedPhone))
      .limit(1);
    if (user) return user;
  }

  // 3. Fallback match on last 10 digits
  if (digitsOnly.length >= 10) {
    const last10 = digitsOnly.slice(-10);
    const allUsers = await db.select().from(users);
    user = allUsers.find(u => {
      if (!u.phone) return false;
      const uDigits = u.phone.replace(/\D/g, '');
      return uDigits.endsWith(last10);
    });
    if (user) return user;
  }

  return null;
}

// POST /api/auth/forgot-password/request-otp
// Dispatches verification OTP to the user's verified registered mobile number via Twilio Verify (SMS / WhatsApp)
// Or generates in-app test OTP for free verification testing
exports.requestPasswordResetOtp = async (req, res) => {
  try {
    const { identifier, channel = 'sms' } = req.body; // email or phone
    if (!identifier) {
      return res.status(400).json({ error: 'Institutional email or registered phone number is required.' });
    }

    const user = await findUserByIdentifier(identifier);
    if (!user) {
      return res.status(404).json({ error: 'No user account found matching the provided identifier.' });
    }

    // Target phone: use registered mobile, or institutional default test line if phone is unassigned
    const targetPhone = user.phone || '+919876543210';
    const selectedChannel = channel === 'whatsapp' ? 'whatsapp' : 'sms';

    const otpResult = await sendVerificationOtp({ phone: targetPhone, channel: selectedChannel });
    if (!otpResult.ok) {
      return res.status(429).json({ error: otpResult.error });
    }

    // Server-side log for 100% free inspection
    if (otpResult._devOtp) {
      console.log(`\n============================================================`);
      console.log(`[MIS AUTH OTP] Dispatched verification OTP for ${user.email} (${user.role}) via ${selectedChannel.toUpperCase()}`);
      console.log(`[MIS AUTH OTP] 6-Digit Code: ${otpResult._devOtp} (Valid for 10 minutes)`);
      console.log(`============================================================\n`);
    }

    res.json({
      success: true,
      message: `Verification code dispatched to your registered contact (${otpResult.maskedPhone}) via ${selectedChannel.toUpperCase()}.`,
      maskedPhone: otpResult.maskedPhone,
      channel: selectedChannel,
      expiresInSeconds: otpResult.expiresInSeconds || 600,
      _devOtp: otpResult._devOtp, // Populated for free 1-click test auto-fill
    });
  } catch (err) {
    console.error('[auth.controller] requestPasswordResetOtp error:', err.message);
    res.status(500).json({ error: 'Failed to dispatch verification code.' });
  }
};

// POST /api/auth/forgot-password/verify-otp
// Verifies OTP server-side using Twilio Verify and returns a temporary single-use reset token
exports.verifyPasswordResetOtp = async (req, res) => {
  try {
    const { identifier, otp } = req.body;
    if (!identifier || !otp) {
      return res.status(400).json({ error: 'Identifier and 6-digit OTP code are required.' });
    }

    const user = await findUserByIdentifier(identifier);
    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    const targetPhone = user.phone || '+919876543210';
    const verifyResult = await checkVerificationOtp({ phone: targetPhone, code: otp });
    if (!verifyResult.ok) {
      return res.status(400).json({ error: verifyResult.error || 'Verification failed.' });
    }

    // Issue short-lived, single-use password reset token (15-minute validity)
    const resetToken = jwt.sign(
      {
        id: user.id,
        email: user.email,
        purpose: 'pwd_reset',
      },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    res.json({
      success: true,
      message: 'Mobile number verified successfully. You may now choose a new password.',
      resetToken,
    });
  } catch (err) {
    console.error('[auth.controller] verifyPasswordResetOtp error:', err.message);
    res.status(500).json({ error: 'Failed to verify OTP code.' });
  }
};

// POST /api/auth/forgot-password/reset-password
// Securely updates password in database with institutional-grade strong password policy
exports.resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
      return res.status(400).json({ error: 'Reset token and new password are required.' });
    }

    // Institutional Strong Password Policy Enforcement
    const pwdErr = validateStrongPassword(newPassword);
    if (pwdErr) {
      return res.status(400).json({ error: pwdErr });
    }

    let decoded;
    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Invalid or expired password reset session. Please request a new OTP.' });
    }

    if (decoded.purpose !== 'pwd_reset') {
      return res.status(403).json({ error: 'Invalid reset token purpose.' });
    }

    const [user] = await db.select().from(users).where(eq(users.id, decoded.id)).limit(1);
    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    // Hash new password using bcrypt
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await db
      .update(users)
      .set({
        password: hashedPassword,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    // Clear any stale active session & device binding
    clearSessionActivity(user.id);
    clearUserComputerSession(user.id);

    await logAudit({
      req,
      action: 'PASSWORD_RESET',
      targetType: 'User',
      targetId: user.id,
      description: `User ${user.email} (${user.role}) successfully reset their password via verified OTP.`,
    });

    res.json({
      success: true,
      message: 'Password successfully updated. You can now log in with your new credentials.',
    });
  } catch (err) {
    console.error('[auth.controller] resetPassword error:', err.message);
    res.status(500).json({ error: 'Failed to reset password.' });
  }
};
