const { eq, desc, asc, sql, and } = require('drizzle-orm');
const db = require('../config/drizzle');
const { internshipDrives, internshipApplications, students } = require('../schema');
const { logAudit } = require('../utils/auditLogger');

// GET /api/internship-drives/active (Public - Welcome Page)
exports.getActive = async (req, res) => {
  try {
    const all = await db
      .select()
      .from(internshipDrives)
      .where(eq(internshipDrives.status, 'Active'))
      .orderBy(desc(internshipDrives.createdAt));

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeList = [];

    for (const item of all) {
      if (item.applicationDeadline) {
        const cutoff = new Date(item.applicationDeadline);
        if (cutoff < today) {
          // Deadline passed: auto-mark as Expired
          try {
            await db
              .update(internshipDrives)
              .set({ status: 'Expired', updatedAt: new Date() })
              .where(eq(internshipDrives.id, item.id));
          } catch (e) {
            console.error('[internshipDrives.getActive] auto-expire error:', e.message);
          }
          continue;
        }
      }
      activeList.push(item);
    }

    res.json(activeList);
  } catch (err) {
    console.error('[internshipDrive.controller] getActive error:', err);
    res.status(500).json({ error: 'Failed to fetch active internship drives.' });
  }
};

// GET /api/internship-drives (Authenticated - Admin / HoD)
exports.getAll = async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(internshipDrives)
      .orderBy(desc(internshipDrives.createdAt));

    // Get applicant counts per drive
    const counts = await db.execute(sql`
      SELECT "driveId", count(*) as "applicantCount"
      FROM internship_applications
      GROUP BY "driveId"
    `);

    const countMap = new Map();
    (counts.rows || []).forEach(r => {
      countMap.set(Number(r.driveId), Number(r.applicantCount));
    });

    const enriched = rows.map(r => ({
      ...r,
      applicantCount: countMap.get(r.id) || 0,
    }));

    res.json(enriched);
  } catch (err) {
    console.error('[internshipDrive.controller] getAll error:', err);
    res.status(500).json({ error: 'Failed to fetch internship drives.' });
  }
};

// GET /api/internship-drives/:id
exports.getOne = async (req, res) => {
  try {
    const [row] = await db
      .select()
      .from(internshipDrives)
      .where(eq(internshipDrives.id, Number(req.params.id)))
      .limit(1);

    if (!row) return res.status(404).json({ error: 'Internship drive not found.' });

    // Also get applications for this drive
    const apps = await db
      .select()
      .from(internshipApplications)
      .where(eq(internshipApplications.driveId, row.id))
      .orderBy(desc(internshipApplications.createdAt));

    res.json({ ...row, applications: apps });
  } catch (err) {
    console.error('[internshipDrive.controller] getOne error:', err);
    res.status(500).json({ error: 'Failed to fetch internship drive details.' });
  }
};

// POST /api/internship-drives (Placement Officer / Main Admin)
exports.create = async (req, res) => {
  try {
    const {
      company,
      role,
      department,
      eligibleBranches,
      description,
      eligibility,
      qualification,
      skills,
      duration,
      stipend,
      stipendText,
      location,
      workMode,
      startDate,
      endDate,
      applicationDeadline,
      contactInfo,
      type,
      status,
    } = req.body;

    if (!company || !role) {
      return res.status(400).json({ error: 'Company name and internship role are required.' });
    }

    const [created] = await db
      .insert(internshipDrives)
      .values({
        company: company.trim(),
        role: role.trim(),
        department: department || eligibleBranches || 'All',
        eligibleBranches: eligibleBranches || department || 'All',
        description: description || null,
        eligibility: eligibility || null,
        qualification: qualification || null,
        skills: skills || null,
        duration: duration || '8 Weeks',
        stipend: Number(stipend) || 0,
        stipendText: stipendText || (stipend > 0 ? `₹${Number(stipend).toLocaleString()} / month` : 'Unpaid / Academic'),
        location: location || 'Odisha',
        workMode: workMode || 'On-site',
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        applicationDeadline: applicationDeadline ? new Date(applicationDeadline) : null,
        contactInfo: contactInfo || null,
        type: type || (stipend > 0 ? 'Paid' : 'Unpaid'),
        status: status || 'Active',
        postedBy: req.user?.id || null,
      })
      .returning();

    await logAudit({
      req,
      action: 'CREATE_INTERNSHIP_DRIVE',
      targetType: 'INTERNSHIP_DRIVE',
      targetId: String(created.id),
      description: `${req.user ? req.user.name : 'Placement Officer'} hosted new internship drive for ${created.company} (${created.role}).`,
    });

    res.status(201).json(created);
  } catch (err) {
    console.error('[internshipDrive.controller] create error:', err);
    res.status(500).json({ error: 'Failed to create internship drive.' });
  }
};

// PUT /api/internship-drives/:id (Placement Officer / Main Admin)
exports.update = async (req, res) => {
  try {
    const driveId = Number(req.params.id);
    const [existing] = await db
      .select()
      .from(internshipDrives)
      .where(eq(internshipDrives.id, driveId))
      .limit(1);

    if (!existing) return res.status(404).json({ error: 'Internship drive not found.' });

    const payload = { ...req.body, updatedAt: new Date() };
    if (payload.startDate) payload.startDate = new Date(payload.startDate);
    if (payload.endDate) payload.endDate = new Date(payload.endDate);
    if (payload.applicationDeadline) payload.applicationDeadline = new Date(payload.applicationDeadline);
    if (payload.stipend !== undefined) payload.stipend = Number(payload.stipend) || 0;

    const [updated] = await db
      .update(internshipDrives)
      .set(payload)
      .where(eq(internshipDrives.id, driveId))
      .returning();

    await logAudit({
      req,
      action: 'UPDATE_INTERNSHIP_DRIVE',
      targetType: 'INTERNSHIP_DRIVE',
      targetId: String(driveId),
      description: `${req.user ? req.user.name : 'Officer'} updated internship drive for ${updated.company}.`,
    });

    res.json(updated);
  } catch (err) {
    console.error('[internshipDrive.controller] update error:', err);
    res.status(500).json({ error: 'Failed to update internship drive.' });
  }
};

// DELETE /api/internship-drives/:id (Placement Officer / Main Admin)
exports.remove = async (req, res) => {
  try {
    const driveId = Number(req.params.id);
    const [existing] = await db
      .select()
      .from(internshipDrives)
      .where(eq(internshipDrives.id, driveId))
      .limit(1);

    if (!existing) return res.status(404).json({ error: 'Internship drive not found.' });

    await db.delete(internshipDrives).where(eq(internshipDrives.id, driveId));

    await logAudit({
      req,
      action: 'DELETE_INTERNSHIP_DRIVE',
      targetType: 'INTERNSHIP_DRIVE',
      targetId: String(driveId),
      description: `${req.user ? req.user.name : 'Officer'} removed internship drive for ${existing.company}.`,
    });

    res.json({ success: true, message: 'Internship drive removed successfully.' });
  } catch (err) {
    console.error('[internshipDrive.controller] remove error:', err);
    res.status(500).json({ error: 'Failed to remove internship drive.' });
  }
};

// POST /api/internship-drives/:id/apply (Public Student Application from Welcome Page)
exports.apply = async (req, res) => {
  try {
    const driveId = Number(req.params.id);
    const { regNo, studentName, department, email, phone, studentRemarks } = req.body;

    if (!regNo) {
      return res.status(400).json({ error: 'University Registration Number is required to apply.' });
    }

    const trimmedReg = String(regNo).trim();

    // Verify drive exists and is active
    const [drive] = await db
      .select()
      .from(internshipDrives)
      .where(eq(internshipDrives.id, driveId))
      .limit(1);

    if (!drive) {
      return res.status(404).json({ error: 'The requested internship drive does not exist.' });
    }

    if (drive.status !== 'Active') {
      return res.status(400).json({ error: 'This internship drive is currently closed or expired.' });
    }

    // Check duplicate application
    const [existingApp] = await db
      .select()
      .from(internshipApplications)
      .where(
        and(
          eq(internshipApplications.driveId, driveId),
          sql`LOWER(${internshipApplications.regNo}) = LOWER(${trimmedReg})`
        )
      )
      .limit(1);

    if (existingApp) {
      return res.status(400).json({
        error: `An application has already been submitted for Registration Number ${trimmedReg} for ${drive.company}. Current status: ${existingApp.status}`,
      });
    }

    // Lookup student in university master roster
    const [matchedStudent] = await db
      .select()
      .from(students)
      .where(sql`LOWER(${students.regNo}) = LOWER(${trimmedReg})`)
      .limit(1);

    const studentBranch = matchedStudent?.branch || department || 'General';
    const candidateName = matchedStudent?.name || studentName || 'Candidate';
    const candidateCgpa = matchedStudent?.cgpa ? Number(matchedStudent.cgpa) : null;
    const candidateBacklogs = matchedStudent?.activeBacklogs ? Number(matchedStudent.activeBacklogs) : 0;
    const candidateEmail = matchedStudent?.email || email || null;
    const candidatePhone = matchedStudent?.phone || phone || null;
    const candidateBatch = matchedStudent?.batch ? Number(matchedStudent.batch) : null;

    // Create application
    const [newApp] = await db
      .insert(internshipApplications)
      .values({
        driveId: drive.id,
        studentId: matchedStudent?.id || null,
        regNo: trimmedReg,
        studentName: candidateName,
        department: studentBranch,
        batch: candidateBatch,
        cgpa: candidateCgpa,
        backlogs: candidateBacklogs,
        email: candidateEmail,
        phone: candidatePhone,
        studentRemarks: studentRemarks || null,
        status: 'Pending HoD Approval',
        hodStatus: 'Pending',
        placementStatus: 'Pending',
      })
      .returning();

    res.status(201).json({
      success: true,
      message: `Your application for ${drive.company} has been registered! It has been routed to the Head of Department (${studentBranch}) for academic dossier review and clearance.`,
      application: newApp,
    });
  } catch (err) {
    console.error('[internshipDrive.controller] apply error:', err);
    res.status(500).json({ error: 'Failed to submit internship application.' });
  }
};
