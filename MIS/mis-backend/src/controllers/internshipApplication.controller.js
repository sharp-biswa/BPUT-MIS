const { eq, desc, and, sql } = require('drizzle-orm');
const db = require('../config/drizzle');
const {
  internshipApplications,
  internshipDrives,
  students,
  internships,
} = require('../schema');
const { getHODBranch } = require('../utils/departmentHelper');
const { logAudit } = require('../utils/auditLogger');

// GET /api/internship-applications (Authenticated: HoD sees department, Main Admin sees all)
exports.getAll = async (req, res) => {
  try {
    const isMainAdmin = req.user?.role === 'Main Admin';
    const hodBranch = getHODBranch(req.user);
    const { driveId, department, status } = req.query;

    let query = db
      .select({
        id: internshipApplications.id,
        driveId: internshipApplications.driveId,
        studentId: internshipApplications.studentId,
        regNo: internshipApplications.regNo,
        studentName: internshipApplications.studentName,
        department: internshipApplications.department,
        batch: internshipApplications.batch,
        cgpa: internshipApplications.cgpa,
        backlogs: internshipApplications.backlogs,
        email: internshipApplications.email,
        phone: internshipApplications.phone,
        studentRemarks: internshipApplications.studentRemarks,
        status: internshipApplications.status,
        hodStatus: internshipApplications.hodStatus,
        hodRemarks: internshipApplications.hodRemarks,
        hodActionBy: internshipApplications.hodActionBy,
        hodActionAt: internshipApplications.hodActionAt,
        placementStatus: internshipApplications.placementStatus,
        placementRemarks: internshipApplications.placementRemarks,
        placementActionBy: internshipApplications.placementActionBy,
        placementActionAt: internshipApplications.placementActionAt,
        signedByOfficer: internshipApplications.signedByOfficer,
        approvalRefNo: internshipApplications.approvalRefNo,
        enrolledInTracker: internshipApplications.enrolledInTracker,
        createdAt: internshipApplications.createdAt,
        updatedAt: internshipApplications.updatedAt,
        company: internshipDrives.company,
        driveRole: internshipDrives.role,
        duration: internshipDrives.duration,
        stipend: internshipDrives.stipend,
        stipendText: internshipDrives.stipendText,
        location: internshipDrives.location,
        workMode: internshipDrives.workMode,
      })
      .from(internshipApplications)
      .leftJoin(internshipDrives, eq(internshipApplications.driveId, internshipDrives.id))
      .orderBy(desc(internshipApplications.createdAt));

    const rows = await query;

    // Filter in JS for clean handling of HOD branch isolation and query params
    const filtered = rows.filter(row => {
      // 1. Department isolation for Sub-Admin HoD
      if (!isMainAdmin && hodBranch) {
        if (row.department !== hodBranch) return false;
      } else if (department && department !== 'All') {
        if (row.department !== department) return false;
      }

      // 2. Drive filter
      if (driveId && Number(driveId) > 0) {
        if (Number(row.driveId) !== Number(driveId)) return false;
      }

      // 3. Status filter
      if (status && status !== 'All') {
        if (row.status !== status && row.hodStatus !== status && row.placementStatus !== status) {
          return false;
        }
      }

      return true;
    });

    res.json(filtered);
  } catch (err) {
    console.error('[internshipApplication.controller] getAll error:', err);
    res.status(500).json({ error: 'Failed to fetch internship applications.' });
  }
};

// GET /api/internship-applications/:id/dossier (Fetch live candidate academic dossier by RegNo)
exports.getStudentDossier = async (req, res) => {
  try {
    const appId = Number(req.params.id);
    const [app] = await db
      .select()
      .from(internshipApplications)
      .where(eq(internshipApplications.id, appId))
      .limit(1);

    if (!app) return res.status(404).json({ error: 'Application record not found.' });

    // Enforce HoD department isolation
    const isMainAdmin = req.user?.role === 'Main Admin';
    const hodBranch = getHODBranch(req.user);
    if (!isMainAdmin && hodBranch && app.department !== hodBranch) {
      return res.status(403).json({ error: 'Access denied to candidate dossier outside your department.' });
    }

    // Lookup student in database
    const [student] = await db
      .select()
      .from(students)
      .where(sql`LOWER(${students.regNo}) = LOWER(${app.regNo.trim()})`)
      .limit(1);

    // Also get the associated internship drive
    const [drive] = await db
      .select()
      .from(internshipDrives)
      .where(eq(internshipDrives.id, app.driveId))
      .limit(1);

    res.json({
      application: app,
      student: student || null,
      drive: drive || null,
    });
  } catch (err) {
    console.error('[internshipApplication.controller] getStudentDossier error:', err);
    res.status(500).json({ error: 'Failed to fetch student dossier.' });
  }
};

// PATCH /api/internship-applications/:id/hod-review (Sub-Admin HoD Action)
exports.hodReview = async (req, res) => {
  try {
    const appId = Number(req.params.id);
    const { action, remarks } = req.body; // action: 'Recommend' or 'Reject'

    if (!['Recommend', 'Reject'].includes(action)) {
      return res.status(400).json({ error: "Action must be 'Recommend' or 'Reject'." });
    }

    const [app] = await db
      .select()
      .from(internshipApplications)
      .where(eq(internshipApplications.id, appId))
      .limit(1);

    if (!app) return res.status(404).json({ error: 'Application record not found.' });

    // Validate HoD department permissions
    const isMainAdmin = req.user?.role === 'Main Admin';
    const hodBranch = getHODBranch(req.user);
    if (!isMainAdmin && hodBranch && app.department !== hodBranch) {
      return res.status(403).json({ error: 'You can only review applications for your own department.' });
    }

    const isApproved = action === 'Recommend';
    const hodStatus = isApproved ? 'Recommended' : 'Rejected';
    const newStatus = isApproved
      ? 'Recommended by HoD'
      : 'Rejected by HoD';

    const [updated] = await db
      .update(internshipApplications)
      .set({
        hodStatus,
        hodRemarks: remarks || (isApproved ? 'Academically recommended for industrial internship.' : 'Academic requirements not met.'),
        hodActionBy: req.user ? `${req.user.name} (HoD ${app.department})` : 'Department HoD',
        hodActionAt: new Date(),
        status: newStatus,
        updatedAt: new Date(),
      })
      .where(eq(internshipApplications.id, appId))
      .returning();

    await logAudit({
      req,
      action: isApproved ? 'HOD_RECOMMEND_INTERNSHIP' : 'HOD_REJECT_INTERNSHIP',
      targetType: 'INTERNSHIP_APPLICATION',
      targetId: String(appId),
      description: `HoD ${req.user?.name || ''} marked application for ${app.studentName} (${app.regNo}) as ${hodStatus}.`,
    });

    res.json({
      success: true,
      message: `Application successfully marked as ${hodStatus} by HoD.`,
      application: updated,
    });
  } catch (err) {
    console.error('[internshipApplication.controller] hodReview error:', err);
    res.status(500).json({ error: 'Failed to process HoD review.' });
  }
};

// PATCH /api/internship-applications/:id/placement-sanction (Placement Officer / Main Admin Final Sanction)
exports.placementSanction = async (req, res) => {
  try {
    const appId = Number(req.params.id);
    const { action, remarks, autoEnrollTracker } = req.body; // action: 'Approve' or 'Reject'

    if (!['Approve', 'Reject'].includes(action)) {
      return res.status(400).json({ error: "Action must be 'Approve' or 'Reject'." });
    }

    const [app] = await db
      .select()
      .from(internshipApplications)
      .where(eq(internshipApplications.id, appId))
      .limit(1);

    if (!app) return res.status(404).json({ error: 'Application record not found.' });

    // Lookup associated drive
    const [drive] = await db
      .select()
      .from(internshipDrives)
      .where(eq(internshipDrives.id, app.driveId))
      .limit(1);

    const isApproved = action === 'Approve';
    const placementStatus = isApproved ? 'Approved' : 'Rejected';
    const newStatus = isApproved ? 'Approved by Placement Officer' : 'Rejected by Placement Officer';

    const currentYear = new Date().getFullYear();
    const refNo = `CUPGS/T&P/INT/${currentYear}/${String(app.id).padStart(4, '0')}`;
    const officerSignature = `${req.user?.name || 'Placement Officer'}, T&P Directorate CUPGS BPUT`;

    let trackerId = app.trackerInternshipId;
    let enrolledStatus = app.enrolledInTracker;

    // If approved and autoEnrollTracker requested (default true), create entry in central internships tracker
    if (isApproved && autoEnrollTracker !== false) {
      const [trackerEntry] = await db
        .insert(internships)
        .values({
          studentName: app.studentName,
          regNo: app.regNo,
          company: drive?.company || 'Partner Enterprise',
          role: drive?.role || 'Intern',
          department: app.department,
          branch: app.department,
          duration: drive?.duration || '8 Weeks',
          stipend: drive?.stipend || 0,
          stipendText: drive?.stipendText || null,
          location: drive?.location || 'Odisha',
          workMode: drive?.workMode || 'On-site',
          type: drive?.type || 'Paid',
          status: 'Active',
          mentor: `${officerSignature}`,
        })
        .returning();

      trackerId = trackerEntry.id;
      enrolledStatus = 'Yes';
    }

    const [updated] = await db
      .update(internshipApplications)
      .set({
        placementStatus,
        placementRemarks: remarks || (isApproved ? 'Vetted and sanctioned by CUPGS Placement Cell.' : 'Sanction declined.'),
        placementActionBy: req.user?.name || 'CUPGS Placement Officer',
        placementActionAt: new Date(),
        signedByOfficer: officerSignature,
        approvalRefNo: refNo,
        status: newStatus,
        enrolledInTracker: enrolledStatus,
        trackerInternshipId: trackerId,
        updatedAt: new Date(),
      })
      .where(eq(internshipApplications.id, appId))
      .returning();

    await logAudit({
      req,
      action: isApproved ? 'SANCTION_INTERNSHIP_APPLICATION' : 'REJECT_INTERNSHIP_APPLICATION',
      targetType: 'INTERNSHIP_APPLICATION',
      targetId: String(appId),
      description: `Placement Officer granted ${placementStatus} with Ref ${refNo} for candidate ${app.studentName} (${app.regNo}).`,
    });

    res.json({
      success: true,
      message: `Application successfully ${placementStatus.toLowerCase()} by Placement Officer with Ref: ${refNo}.`,
      application: updated,
    });
  } catch (err) {
    console.error('[internshipApplication.controller] placementSanction error:', err);
    res.status(500).json({ error: 'Failed to process placement sanction.' });
  }
};
