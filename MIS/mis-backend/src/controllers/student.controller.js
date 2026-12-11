const { eq, desc, and, sql } = require('drizzle-orm');
const db = require('../config/drizzle');
const { students, internships } = require('../schema');
const { logAudit } = require('../utils/auditLogger');
const { getHODBranch } = require('../utils/departmentHelper');

// GET /api/students
// Main Admin -> all students; HOD / Sub Admin -> only their department's students
exports.getAll = async (req, res) => {
  try {
    const isMainAdmin = req.user?.role === 'Main Admin';
    const hodBranch = getHODBranch(req.user);

    let query = db.select().from(students);
    const conditions = [];

    // Strictly enforce departmental isolation for Sub-Admins in DB
    if (!isMainAdmin && hodBranch) {
      conditions.push(eq(students.branch, hodBranch));
    }

    const { course, degree, academicYear, researchPaper, minCgpa, maxCgpa } = req.query;

    const courseFilter = course || degree;
    if (courseFilter) {
      if (courseFilter.toLowerCase().includes('m')) {
        conditions.push(sql`LOWER(${students.degree}) LIKE '%m%'`);
      } else if (courseFilter.toLowerCase().includes('b')) {
        conditions.push(sql`LOWER(${students.degree}) LIKE '%b%'`);
      }
    }

    if (academicYear) {
      conditions.push(eq(students.academicYear, Number(academicYear)));
    }

    if (researchPaper && researchPaper !== 'All') {
      const isPaper = researchPaper === 'Yes' || researchPaper === 'true';
      conditions.push(eq(students.researchPaper, isPaper));
    }

    if (minCgpa && !isNaN(Number(minCgpa))) {
      conditions.push(sql`${students.cgpa} >= ${Number(minCgpa)}`);
    }

    if (maxCgpa && !isNaN(Number(maxCgpa))) {
      conditions.push(sql`${students.cgpa} <= ${Number(maxCgpa)}`);
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const result = await query.orderBy(desc(students.createdAt));
    res.json(result);
  } catch (err) {
    console.error('[student.controller] getAll error:', err);
    res.status(500).json({ error: 'Failed to fetch students.' });
  }
};

// GET /api/students/:id
exports.getOne = async (req, res) => {
  try {
    const isMainAdmin = req.user?.role === 'Main Admin';
    const hodBranch = getHODBranch(req.user);
    const id = Number(req.params.id);

    const [student] = await db
      .select()
      .from(students)
      .where(eq(students.id, id))
      .limit(1);

    if (!student) return res.status(404).json({ error: 'Student not found.' });

    // Enforce department restriction
    if (!isMainAdmin && hodBranch && student.branch !== hodBranch) {
      return res.status(403).json({
        error: `Access denied: You are only authorized to access students in your assigned department (${hodBranch}).`,
      });
    }

    res.json(student);
  } catch (err) {
    console.error('[student.controller] getOne error:', err);
    res.status(500).json({ error: 'Failed to fetch student.' });
  }
};

// POST /api/students
exports.create = async (req, res) => {
  try {
    const isMainAdmin = req.user?.role === 'Main Admin';
    const hodBranch = getHODBranch(req.user);

    const payload = { ...req.body };

    // Sub-admins can only create students for their department
    if (!isMainAdmin && hodBranch) {
      payload.branch = hodBranch;
    }

    const [inserted] = await db.insert(students).values(payload).returning();

    await logAudit({
      req,
      action: 'STUDENT_ENROLLED',
      targetType: 'Student',
      targetId: inserted.id,
      description: `${req.user ? req.user.name : 'Officer'} enrolled student: ${inserted.name} (${inserted.regNo}, ${inserted.branch}).`,
    });

    res.status(201).json(inserted);
  } catch (err) {
    console.error('[student.controller] create error:', err);
    res.status(500).json({ error: err.message || 'Failed to create student.' });
  }
};

// POST /api/students/bulk
exports.bulkCreate = async (req, res) => {
  try {
    const isMainAdmin = req.user?.role === 'Main Admin';
    const hodBranch = getHODBranch(req.user);
    const list = req.body;

    if (!Array.isArray(list) || list.length === 0) {
      return res.status(400).json({ error: 'Non-empty array of students required.' });
    }

    const insertedList = [];
    for (const rawItem of list) {
      try {
        const item = { ...rawItem };
        // Sub-admins strictly enforce department assignment
        if (!isMainAdmin && hodBranch) {
          item.branch = hodBranch;
        }

        const [upserted] = await db
          .insert(students)
          .values(item)
          .onConflictDoUpdate({
            target: students.regNo,
            set: {
              ...item,
              updatedAt: new Date(),
            },
          })
          .returning();
        insertedList.push(upserted);
      } catch (e) {
        console.warn(`[student.controller] Error upserting student ${rawItem.regNo}:`, e.message);
      }
    }

    await logAudit({
      req,
      action: 'EXCEL_STUDENT_IMPORT',
      targetType: 'Student',
      targetId: insertedList.length,
      description: `${req.user ? req.user.name : 'Officer'} bulk imported ${insertedList.length} student records from Excel${!isMainAdmin && hodBranch ? ` (${hodBranch} department)` : ''}.`,
    });

    res.status(201).json({
      message: `Successfully ingested ${insertedList.length} student records.`,
      count: insertedList.length,
      students: insertedList,
    });
  } catch (err) {
    console.error('[student.controller] bulkCreate error:', err);
    res.status(500).json({ error: 'Failed to bulk import students.' });
  }
};

// PUT /api/students/:id
exports.update = async (req, res) => {
  try {
    const isMainAdmin = req.user?.role === 'Main Admin';
    const hodBranch = getHODBranch(req.user);
    const id = Number(req.params.id);

    // Verify student exists and belongs to HOD's department
    const [existing] = await db.select().from(students).where(eq(students.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: 'Student not found.' });

    if (!isMainAdmin && hodBranch) {
      if (existing.branch !== hodBranch) {
        return res.status(403).json({
          error: `Access denied: You can only update students in your assigned department (${hodBranch}).`,
        });
      }
      // Cannot move student to another department
      req.body.branch = hodBranch;
    }

    const updateData = { ...req.body };
    delete updateData.id;
    delete updateData.createdAt;

    const [updated] = await db
      .update(students)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(students.id, id))
      .returning();

    await logAudit({
      req,
      action: 'STUDENT_UPDATED',
      targetType: 'Student',
      targetId: id,
      description: `${req.user ? req.user.name : 'Officer'} updated student profile: ${updated.name} (${updated.regNo}, ${updated.branch}).`,
    });

    res.json(updated);
  } catch (err) {
    console.error('[student.controller] update error:', err);
    res.status(500).json({ error: 'Failed to update student.' });
  }
};

// DELETE /api/students/:id
exports.remove = async (req, res) => {
  try {
    const isMainAdmin = req.user?.role === 'Main Admin';
    const hodBranch = getHODBranch(req.user);
    const id = Number(req.params.id);

    // Verify student exists and belongs to HOD's department
    const [existing] = await db.select().from(students).where(eq(students.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: 'Student not found.' });

    if (!isMainAdmin && hodBranch && existing.branch !== hodBranch) {
      return res.status(403).json({
        error: `Access denied: You can only delete students in your assigned department (${hodBranch}).`,
      });
    }

    const [deleted] = await db
      .delete(students)
      .where(eq(students.id, id))
      .returning();

    await logAudit({
      req,
      action: 'STUDENT_DELETED',
      targetType: 'Student',
      targetId: id,
      description: `${req.user ? req.user.name : 'Officer'} deleted student record: ${deleted.name} (${deleted.regNo}, ${deleted.branch}).`,
    });

    res.json({ message: 'Student deleted successfully.' });
  } catch (err) {
    console.error('[student.controller] remove error:', err);
    res.status(500).json({ error: 'Failed to delete student.' });
  }
};

// POST /api/students/apply-opportunity
// Public endpoint for candidates applying for Placement Drives or Corporate Internships from Welcome portal
exports.applyOpportunity = async (req, res) => {
  try {
    const { regNo, studentName, opportunityType, company, role, department } = req.body;
    if (!company) {
      return res.status(400).json({ error: 'Company / organization name is required.' });
    }

    const trimmedReg = (regNo || '').trim();
    const trimmedComp = company.trim();
    const isInternship = String(opportunityType || '').toLowerCase().includes('intern');

    let student = null;
    if (trimmedReg) {
      const [found] = await db
        .select()
        .from(students)
        .where(sql`LOWER(${students.regNo}) = LOWER(${trimmedReg})`)
        .limit(1);
      student = found;
    }
    if (!student && studentName) {
      const [foundByName] = await db
        .select()
        .from(students)
        .where(sql`LOWER(${students.name}) = LOWER(${studentName.trim()})`)
        .limit(1);
      student = foundByName;
    }

    if (!student) {
      // If student is not yet enrolled in database, log internship if applicable
      if (isInternship) {
        await db.insert(internships).values({
          studentName: studentName || 'Applicant',
          regNo: trimmedReg || null,
          company: trimmedComp,
          role: role || 'Internship Candidate',
          department: department || 'General',
          status: 'Active',
          type: 'Paid',
        });
      }
      return res.json({
        success: true,
        message: `Application for ${trimmedComp} successfully received.`,
        registered: false,
      });
    }

    // Helper to parse comma-separated string
    const parseList = (str) => {
      if (!str) return [];
      return String(str)
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
    };

    if (isInternship) {
      // 1. Corporate Internships: update student.hostOrganisation and internshipsCompleted
      const currentInterns = parseList(student.hostOrganisation);
      const exists = currentInterns.some(item => item.toLowerCase() === trimmedComp.toLowerCase());
      let updatedInternsStr = student.hostOrganisation || '';
      if (!exists) {
        currentInterns.push(trimmedComp);
        updatedInternsStr = currentInterns.join(', ');
      }
      const newCompletedCount = Math.max(Number(student.internshipsCompleted) || 0, currentInterns.length);

      await db
        .update(students)
        .set({
          hostOrganisation: updatedInternsStr,
          internshipsCompleted: newCompletedCount,
          updatedAt: new Date(),
        })
        .where(eq(students.id, student.id));

      // Also ensure record exists in central internships table
      const [existingInternRecord] = await db
        .select()
        .from(internships)
        .where(
          and(
            sql`LOWER(${internships.company}) = LOWER(${trimmedComp})`,
            sql`(LOWER(${internships.regNo}) = LOWER(${student.regNo}) OR LOWER(${internships.studentName}) = LOWER(${student.name}))`
          )
        )
        .limit(1);

      if (!existingInternRecord) {
        await db.insert(internships).values({
          studentName: student.name,
          regNo: student.regNo,
          company: trimmedComp,
          role: role || 'Corporate Intern',
          branch: student.branch,
          department: student.branch,
          status: 'Active',
          type: 'Paid',
        });
      }

      await logAudit({
        req,
        action: 'INTERNSHIP_APPLICATION_SUBMITTED',
        targetType: 'Student',
        targetId: student.id,
        description: `Candidate ${student.name} (${student.regNo}) applied for internship at ${trimmedComp} via Welcome Portal.`,
      });

      return res.json({
        success: true,
        message: `Corporate internship application for ${trimmedComp} recorded for ${student.name}.`,
        type: 'Corporate Internship',
        hostOrganisation: updatedInternsStr,
        internshipsCompleted: newCompletedCount,
      });
    } else {
      // 2. Placement Drives: update student.companiesApplied
      const currentDrives = parseList(student.companiesApplied);
      const exists = currentDrives.some(item => item.toLowerCase() === trimmedComp.toLowerCase());
      let updatedDrivesStr = student.companiesApplied || '';
      if (!exists) {
        currentDrives.push(trimmedComp);
        updatedDrivesStr = currentDrives.join(', ');
      }

      await db
        .update(students)
        .set({
          companiesApplied: updatedDrivesStr,
          updatedAt: new Date(),
        })
        .where(eq(students.id, student.id));

      await logAudit({
        req,
        action: 'DRIVE_APPLICATION_SUBMITTED',
        targetType: 'Student',
        targetId: student.id,
        description: `Candidate ${student.name} (${student.regNo}) applied for recruitment drive at ${trimmedComp} via Welcome Portal.`,
      });

      return res.json({
        success: true,
        message: `Placement drive application for ${trimmedComp} recorded for ${student.name}.`,
        type: 'Placement Drive',
        companiesApplied: updatedDrivesStr,
        drivesCount: currentDrives.length,
      });
    }
  } catch (err) {
    console.error('[student.controller] applyOpportunity error:', err);
    res.status(500).json({ error: 'Failed to record application.' });
  }
};
