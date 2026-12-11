const nodemailer = require('nodemailer');
const { desc, eq, inArray } = require('drizzle-orm');
const db = require('../config/drizzle');
const { messages, users, students } = require('../schema');
const { logAudit } = require('../utils/auditLogger');
const { getHODBranch } = require('../utils/departmentHelper');
const { sendWhatsAppMessage } = require('../utils/twilioHelper');

// Reads Gmail credentials from .env
function buildEmailTransport() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return null;
  return nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

// Helper to send WhatsApp messages to a list of recipients via Twilio WhatsApp Business API
async function dispatchWhatsApp(recipients, messageBody) {
  let successCount = 0;
  let failCount = 0;
  const errors = [];

  for (const r of recipients) {
    if (!r.mobile) {
      failCount++;
      errors.push({ recipient: r.name || 'Unknown', error: 'Missing mobile contact number' });
      continue;
    }

    // Only send to opted-in recipients
    if (r.whatsappOptIn === false) {
      failCount++;
      errors.push({ recipient: r.mobile, error: 'Recipient has not opted into WhatsApp communications' });
      continue;
    }

    try {
      const renderedText = applyTemplate(messageBody, r);
      await sendWhatsAppMessage({ to: r.mobile, body: renderedText });
      successCount++;
    } catch (err) {
      failCount++;
      errors.push({ recipient: r.mobile, error: err.message });
    }
  }

  return { successCount, failCount, errors };
}

// Replaces {name}, {regno}, {branch}, {cgpa}, {batch} with the recipient's actual values
function applyTemplate(text, recipient) {
  return (text || '')
    .replace(/{name}/g, recipient.name || '')
    .replace(/{regno}/g, recipient.regno || '')
    .replace(/{branch}/g, recipient.branch || '')
    .replace(/{cgpa}/g, recipient.cgpa || '')
    .replace(/{batch}/g, recipient.batch || '');
}

// Helper to send emails to a list of recipients via Nodemailer
async function dispatchEmails(recipients, subject, messageBody) {
  const transporter = buildEmailTransport();
  if (!transporter) {
    throw new Error('Email is not configured on the server. Add EMAIL_USER and EMAIL_PASS to your .env file.');
  }

  let successCount = 0;
  let failCount = 0;
  const errors = [];

  for (const r of recipients) {
    if (!r.email) {
      failCount++;
      continue;
    }
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: r.email,
        subject: applyTemplate(subject, r),
        text: applyTemplate(messageBody, r),
      });
      successCount++;
    } catch (err) {
      failCount++;
      errors.push({ recipient: r.email, error: err.message });
    }
  }

  return { successCount, failCount, errors };
}

// POST /api/messages/send
// body: { channel: 'email' | 'whatsapp', subject, body, recipients: [{name, email, mobile, regno, branch, cgpa, batch}] }
exports.send = async (req, res) => {
  try {
    const messageBody = req.body.body || req.body.message;
    const { channel, subject } = req.body;
    let recipients = req.body.recipients;

    if (!channel || !messageBody || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ error: 'channel, body/message, and a non-empty recipients array are required.' });
    }

    // Normalize recipients to objects
    recipients = recipients.map(r => (typeof r === 'string' ? { email: r, mobile: r } : r));

    const senderId = req.user ? req.user.id : null;
    const senderName = req.user ? req.user.name : 'Unknown';
    const senderRole = req.user ? req.user.role : 'Sub Admin';
    const senderDept = req.user?.department || 'Department';

    // ─── 1. HOD / Sub Admin Approval Workflow ─────────────────────────────
    if (senderRole !== 'Main Admin') {
      const hodBranch = getHODBranch(req.user);
      if (!hodBranch) {
        return res.status(403).json({ error: 'Sub Admin / HOD has no assigned department.' });
      }

      // Check each recipient's branch: HODs can request email broadcasts only to recipients within their own department
      const invalidRecipients = recipients.filter(
        r => r.branch && r.branch.toUpperCase() !== hodBranch.toUpperCase()
      );
      if (invalidRecipients.length > 0) {
        return res.status(403).json({
          error: `Departmental restriction: As ${hodBranch} HOD, you can only request email broadcasts to students within your assigned department (${hodBranch}). ${invalidRecipients.length} recipients belong to other departments.`,
        });
      }

      // Revalidate in database: verify any provided student IDs strictly belong to hodBranch
      const recipientIds = recipients
        .map(r => r.id)
        .filter(id => id !== undefined && id !== null && !isNaN(Number(id)))
        .map(Number);

      if (recipientIds.length > 0) {
        const dbStudents = await db
          .select({ id: students.id, branch: students.branch, name: students.name })
          .from(students)
          .where(inArray(students.id, recipientIds));

        const invalidDbRecipients = dbStudents.filter(
          s => s.branch && s.branch.toUpperCase() !== hodBranch.toUpperCase()
        );
        if (invalidDbRecipients.length > 0) {
          return res.status(403).json({
            error: `Departmental restriction: ${invalidDbRecipients.length} selected candidate(s) belong to other departments in the database. As ${hodBranch} HOD, you can only message ${hodBranch} candidates.`,
          });
        }
      }

      // Ensure recipients are normalized with the HOD's branch
      recipients = recipients.map(r => ({ ...r, branch: hodBranch }));

      const [request] = await db
        .insert(messages)
        .values({
          senderId,
          senderName,
          senderRole,
          channel,
          subject: subject || '',
          body: messageBody,
          recipientCount: recipients.length,
          recipients: JSON.stringify(recipients),
          successCount: 0,
          failCount: 0,
          status: 'Pending',
        })
        .returning();

      // Send email alert to Main Admin via Nodemailer
      try {
        const transporter = buildEmailTransport();
        if (transporter && process.env.EMAIL_USER) {
          // Find main admin email or send to server EMAIL_USER
          const [mainAdmin] = await db.select().from(users).where(eq(users.role, 'Main Admin')).limit(1);
          const adminEmail = mainAdmin?.email || process.env.EMAIL_USER;

          await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: adminEmail,
            subject: `[BPUT T&P Approval Required] New Broadcast Request from ${senderName}`,
            text: `Dear Main Admin,\n\nA new student broadcast communication request has been submitted by ${senderName} (${senderDept}, ${senderRole}):\n\nSubject: ${subject || '(No Subject)'}\nChannel: ${channel.toUpperCase()}\nTarget Audience: ${recipients.length} recipients\n\nMessage Content:\n${messageBody}\n\nPlease review and approve or reject this request in the Executive MIS Portal:\nhttp://localhost:5173/communicate\n\nRegards,\nBPUT Training & Placement Cell`,
          });
        }
      } catch (mailErr) {
        console.warn('[message.controller] Main Admin notification warning:', mailErr.message);
      }

      // Log Audit Trail
      await logAudit({
        req,
        action: 'BROADCAST_REQUEST_SUBMITTED',
        targetType: 'Broadcast Request',
        targetId: request.id,
        description: `HOD ${senderName} (${senderDept}) submitted broadcast request #${request.id} ("${subject || messageBody.slice(0, 30)}...") for ${recipients.length} recipients. Status: Pending Main Admin approval.`,
      });

      return res.status(201).json({
        message: 'Broadcast request submitted successfully. Awaiting Main Admin authorization.',
        status: 'Pending',
        log: request,
      });
    }

    // ─── 2. Main Admin Direct Broadcast ───────────────────────────────────
    let successCount = 0;
    let failCount = 0;
    let errors = [];

    if (channel === 'email') {
      const result = await dispatchEmails(recipients, subject, messageBody);
      successCount = result.successCount;
      failCount = result.failCount;
      errors = result.errors;
    } else if (channel === 'whatsapp') {
      const result = await dispatchWhatsApp(recipients, messageBody);
      successCount = result.successCount;
      failCount = result.failCount;
      errors = result.errors;
    } else {
      return res.status(400).json({ error: "channel must be 'email' or 'whatsapp'." });
    }

    const status = failCount === 0 ? 'Approved' : (successCount === 0 ? 'Failed' : 'Partial');

    const [log] = await db
      .insert(messages)
      .values({
        senderId,
        senderName,
        senderRole,
        channel,
        subject: subject || '',
        body: messageBody,
        recipientCount: recipients.length,
        recipients: JSON.stringify(recipients),
        successCount,
        failCount,
        status,
        reviewedBy: senderId,
        reviewedAt: new Date(),
      })
      .returning();

    await logAudit({
      req,
      action: 'BROADCAST_DISPATCHED',
      targetType: 'Broadcast',
      targetId: log.id,
      description: `Main Admin ${senderName} directly dispatched ${channel} broadcast: "${subject || messageBody.slice(0, 30)}..." to ${recipients.length} recipients. Status: ${status}.`,
    });

    res.status(200).json({ log, successCount, failCount, errors });
  } catch (err) {
    console.error('[message.controller] send error:', err);
    res.status(500).json({ error: err.message || 'Failed to process broadcast.' });
  }
};

// PATCH /api/messages/:id/approve (Main Admin only)
exports.approve = async (req, res) => {
  try {
    if (req.user?.role !== 'Main Admin') {
      return res.status(403).json({ error: 'Unauthorized: Only the Main Admin is authorized to approve and broadcast messages.' });
    }

    const id = Number(req.params.id);
    const [msg] = await db.select().from(messages).where(eq(messages.id, id)).limit(1);

    if (!msg) {
      return res.status(404).json({ error: 'Broadcast request not found.' });
    }

    if (msg.status !== 'Pending') {
      return res.status(400).json({ error: `Broadcast request has already been ${msg.status.toLowerCase()}.` });
    }

    // Parse stored recipients
    let recipients = [];
    try {
      recipients = JSON.parse(msg.recipients || '[]');
    } catch {
      recipients = [];
    }

    if (!Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ error: 'No recipient data found for this broadcast request.' });
    }

    // Dispatch using Main Admin's authorized Nodemailer account
    let successCount = 0;
    let failCount = 0;
    let errors = [];

    if (msg.channel === 'email') {
      const result = await dispatchEmails(recipients, msg.subject, msg.body);
      successCount = result.successCount;
      failCount = result.failCount;
      errors = result.errors;
    } else if (msg.channel === 'whatsapp') {
      const result = await dispatchWhatsApp(recipients, msg.body);
      successCount = result.successCount;
      failCount = result.failCount;
      errors = result.errors;
    }

    const status = failCount === 0 ? 'Approved' : (successCount === 0 ? 'Failed' : 'Partial');

    const [updated] = await db
      .update(messages)
      .set({
        status,
        successCount,
        failCount,
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(messages.id, id))
      .returning();

    await logAudit({
      req,
      action: 'BROADCAST_APPROVED',
      targetType: 'Broadcast Request',
      targetId: id,
      description: `Main Admin ${req.user.name} approved and dispatched broadcast #${id} (submitted by ${msg.senderName}) to ${recipients.length} recipients. Status: ${status}.`,
    });

    res.json({
      message: `Broadcast request approved and dispatched to ${successCount} recipients.`,
      log: updated,
      successCount,
      failCount,
      errors,
    });
  } catch (err) {
    console.error('[message.controller] approve error:', err);
    res.status(500).json({ error: err.message || 'Failed to approve broadcast request.' });
  }
};

// PATCH /api/messages/:id/reject (Main Admin only)
exports.reject = async (req, res) => {
  try {
    if (req.user?.role !== 'Main Admin') {
      return res.status(403).json({ error: 'Unauthorized: Only the Main Admin is authorized to reject broadcast requests.' });
    }

    const id = Number(req.params.id);
    const { reason } = req.body;
    const [msg] = await db.select().from(messages).where(eq(messages.id, id)).limit(1);

    if (!msg) {
      return res.status(404).json({ error: 'Broadcast request not found.' });
    }

    if (msg.status !== 'Pending') {
      return res.status(400).json({ error: `Broadcast request has already been ${msg.status.toLowerCase()}.` });
    }

    const [updated] = await db
      .update(messages)
      .set({
        status: 'Rejected',
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
        rejectionReason: reason ? reason.trim() : 'Rejected by Main Admin',
        updatedAt: new Date(),
      })
      .where(eq(messages.id, id))
      .returning();

    await logAudit({
      req,
      action: 'BROADCAST_REJECTED',
      targetType: 'Broadcast Request',
      targetId: id,
      description: `Main Admin ${req.user.name} rejected broadcast request #${id} (submitted by ${msg.senderName}). Reason: ${reason || 'Not specified'}.`,
    });

    res.json({
      message: 'Broadcast request has been rejected.',
      log: updated,
    });
  } catch (err) {
    console.error('[message.controller] reject error:', err);
    res.status(500).json({ error: err.message || 'Failed to reject broadcast request.' });
  }
};

// GET /api/messages
exports.getHistory = async (req, res) => {
  try {
    const isMainAdmin = req.user?.role === 'Main Admin';
    let query = db.select().from(messages).orderBy(desc(messages.createdAt));

    // If Sub Admin (HOD), show their own requests so they can track their status
    if (!isMainAdmin && req.user?.id) {
      query = db
        .select()
        .from(messages)
        .where(eq(messages.senderId, req.user.id))
        .orderBy(desc(messages.createdAt));
    }

    const logs = await query.limit(50);
    res.json(logs);
  } catch (err) {
    console.error('[message.controller] getHistory error:', err);
    res.status(500).json({ error: 'Failed to fetch message history.' });
  }
};
