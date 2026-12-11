const nodemailer = require('nodemailer');
const { eq, desc } = require('drizzle-orm');
const db = require('../config/drizzle');
const { companies } = require('../schema');
const { logAudit } = require('../utils/auditLogger');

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

// POST /api/companies/register (Public Welcome Page registration)
exports.register = async (req, res) => {
  try {
    const {
      companyName,
      companyEmail,
      contactPerson,
      phone,
      website,
      industry,
      address,
      requirements,
      additionalMessage,
    } = req.body;

    if (!companyName || !companyEmail || !contactPerson) {
      return res.status(400).json({
        error: 'Company Name, Official Email, and Contact Person are required.',
      });
    }

    const [company] = await db
      .insert(companies)
      .values({
        companyName: companyName.trim(),
        companyEmail: companyEmail.trim().toLowerCase(),
        contactPerson: contactPerson.trim(),
        phone: phone ? phone.trim() : '',
        website: website ? website.trim() : '',
        industry: industry ? industry.trim() : 'Information Technology',
        address: address ? address.trim() : '',
        requirements: requirements ? requirements.trim() : '',
        additionalMessage: additionalMessage ? additionalMessage.trim() : '',
        status: 'Pending',
      })
      .returning();

    // Log to Audit Log
    await logAudit({
      userName: company.contactPerson,
      role: 'Company / Recruiter',
      action: 'COMPANY_REGISTERED',
      targetType: 'Company',
      targetId: company.id,
      description: `New placement provider registration submitted by ${company.companyName} (${company.contactPerson}, ${company.companyEmail}). Status: Pending.`,
    });

    // Send email notification to Main Admin if Nodemailer is configured
    try {
      const transporter = buildEmailTransport();
      if (transporter && process.env.EMAIL_USER) {
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: process.env.EMAIL_USER,
          subject: `[BPUT T&P Alert] New Recruiter Registration: ${company.companyName}`,
          text: `Dear Main Admin,\n\nA new corporate placement partner has registered interest through the BPUT T&P Welcome Portal:\n\nCompany Name: ${company.companyName}\nContact Person: ${company.contactPerson}\nOfficial Email: ${company.companyEmail}\nPhone: ${company.phone || 'N/A'}\nIndustry: ${company.industry || 'N/A'}\nRequirements: ${company.requirements || 'N/A'}\n\nPlease review and approve this company in the Executive MIS Portal.\n\nRegards,\nBPUT T&P System`,
        });
      }
    } catch (mailErr) {
      console.warn('[Company Registration] Email notification warning:', mailErr.message);
    }

    res.status(201).json({
      message: 'Company registration submitted successfully. Pending Main Admin authorization.',
      company: {
        id: company.id,
        companyName: company.companyName,
        status: company.status,
        createdAt: company.createdAt,
      },
    });
  } catch (err) {
    console.error('[company.controller] register error:', err);
    res.status(500).json({ error: 'Failed to submit company registration.' });
  }
};

// GET /api/companies (Main Admin only)
exports.getAll = async (req, res) => {
  try {
    const list = await db.select().from(companies).orderBy(desc(companies.createdAt));
    res.json(list);
  } catch (err) {
    console.error('[company.controller] getAll error:', err);
    res.status(500).json({ error: 'Failed to fetch company registrations.' });
  }
};

// GET /api/companies/approved (Main Admin & authenticated)
exports.getApproved = async (req, res) => {
  try {
    const list = await db
      .select()
      .from(companies)
      .where(eq(companies.status, 'Approved'))
      .orderBy(desc(companies.companyName));
    res.json(list);
  } catch (err) {
    console.error('[company.controller] getApproved error:', err);
    res.status(500).json({ error: 'Failed to fetch approved companies.' });
  }
};

// PATCH /api/companies/:id/status (Main Admin only)
exports.updateStatus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    const validStatuses = ['Pending', 'Approved', 'Rejected', 'Deactivated'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const [updated] = await db
      .update(companies)
      .set({
        status,
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(companies.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Company not found.' });

    await logAudit({
      req,
      action: `COMPANY_${status.toUpperCase()}`,
      targetType: 'Company',
      targetId: id,
      description: `Main Admin ${req.user.name} changed status of ${updated.companyName} to ${status}.`,
    });

    res.json({
      message: `Company registration status updated to ${status}.`,
      company: updated,
    });
  } catch (err) {
    console.error('[company.controller] updateStatus error:', err);
    res.status(500).json({ error: 'Failed to update company status.' });
  }
};

// PUT /api/companies/:id (Main Admin only)
exports.update = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const {
      companyName,
      companyEmail,
      contactPerson,
      phone,
      website,
      industry,
      address,
      requirements,
      additionalMessage,
    } = req.body;

    const [updated] = await db
      .update(companies)
      .set({
        companyName: companyName ? companyName.trim() : undefined,
        companyEmail: companyEmail ? companyEmail.trim().toLowerCase() : undefined,
        contactPerson: contactPerson ? contactPerson.trim() : undefined,
        phone,
        website,
        industry,
        address,
        requirements,
        additionalMessage,
        updatedAt: new Date(),
      })
      .where(eq(companies.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Company not found.' });

    await logAudit({
      req,
      action: 'COMPANY_UPDATED',
      targetType: 'Company',
      targetId: id,
      description: `Main Admin ${req.user.name} updated details for ${updated.companyName}.`,
    });

    res.json({
      message: 'Company details updated successfully.',
      company: updated,
    });
  } catch (err) {
    console.error('[company.controller] update error:', err);
    res.status(500).json({ error: 'Failed to update company record.' });
  }
};

// DELETE /api/companies/:id (Main Admin only)
exports.remove = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const [deleted] = await db.delete(companies).where(eq(companies.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: 'Company not found.' });

    await logAudit({
      req,
      action: 'COMPANY_DELETED',
      targetType: 'Company',
      targetId: id,
      description: `Main Admin ${req.user.name} removed company record: ${deleted.companyName}.`,
    });

    res.json({ message: 'Company record deleted successfully.' });
  } catch (err) {
    console.error('[company.controller] remove error:', err);
    res.status(500).json({ error: 'Failed to delete company record.' });
  }
};
