const { eq, desc } = require('drizzle-orm');
const db = require('../config/drizzle');
const { cohorts, students } = require('../schema');
const { logAudit } = require('../utils/auditLogger');

// GET /api/cohorts (Public - Accessible on Welcome Page & Admin Panel)
exports.getAll = async (req, res) => {
  try {
    const list = await db.select().from(cohorts).orderBy(desc(cohorts.batchYear));
    const allStudents = await db.select().from(students);

    // Compute live real-time statistics per cohort
    const enriched = list.map(c => {
      const cohortStudents = allStudents.filter(s => Number(s.batch) === c.batchYear);
      const placed = cohortStudents.filter(s => {
        const st = String(s.status || '').toLowerCase().trim();
        if (st === 'unplaced' || st === 'not eligible' || st === 'opted out' || st === 'higher studies' || st === 'on hold' || st === 'result awaited') {
          return false;
        }
        const comp = s.selectedCompany;
        const ctc = Number(s.offeredCTC) || 0;
        return (
          st === 'placed' ||
          st.includes('confirmed offer') ||
          (st.includes('placed') && !st.includes('unplaced')) ||
          (comp && String(comp).trim().length > 0) ||
          ctc > 0
        );
      });
      const pkgs = placed.map(s => Number(s.offeredCTC) || 0).filter(p => p > 0);
      const avg = pkgs.length ? Math.round((pkgs.reduce((a, b) => a + b, 0) / pkgs.length) * 100) / 100 : 0;
      const max = pkgs.length ? Math.max(...pkgs) : 0;
      const rate = cohortStudents.length ? Math.round((placed.length / cohortStudents.length) * 1000) / 10 : 0;

      return {
        ...c,
        totalRegistered: cohortStudents.length,
        totalPlaced: placed.length,
        placementRate: rate,
        averageCtc: avg,
        highestCtc: max,
      };
    });

    res.json(enriched);
  } catch (err) {
    console.error('[cohort.controller] getAll error:', err);
    res.status(500).json({ error: 'Failed to fetch placement cohorts.' });
  }
};

// POST /api/cohorts/:batchYear/start (Main Admin Only)
exports.startCohort = async (req, res) => {
  try {
    const batchYear = Number(req.params.batchYear);
    const [existing] = await db.select().from(cohorts).where(eq(cohorts.batchYear, batchYear)).limit(1);

    if (!existing) {
      // Create if not exists
      await db.insert(cohorts).values({
        batchYear,
        cohortName: `Class of ${batchYear}`,
        status: 'Active',
        placementStatus: 'In Progress (Active Season)',
        startDate: new Date().toISOString().split('T')[0],
        remarks: 'Placement season activated by Administration.',
      });
    } else {
      await db.update(cohorts).set({
        status: 'Active',
        placementStatus: 'In Progress (Active Season)',
        startDate: existing.startDate || new Date().toISOString().split('T')[0],
        updatedAt: new Date(),
      }).where(eq(cohorts.batchYear, batchYear));
    }

    if (req.user) {
      await logAudit({
        req,
        action: 'COHORT_STARTED',
        targetType: 'PlacementCohort',
        targetId: String(batchYear),
        description: `Main Admin ${req.user.name} initiated Active Placement Season for ${batchYear} batch cohort.`,
      });
    }

    const [updated] = await db.select().from(cohorts).where(eq(cohorts.batchYear, batchYear)).limit(1);
    res.json({ success: true, message: `Placement cohort ${batchYear} started successfully.`, cohort: updated });
  } catch (err) {
    console.error('[cohort.controller] startCohort error:', err);
    res.status(500).json({ error: 'Failed to start placement cohort.' });
  }
};

// POST /api/cohorts/:batchYear/end (Main Admin Only)
exports.endCohort = async (req, res) => {
  try {
    const batchYear = Number(req.params.batchYear);
    const [existing] = await db.select().from(cohorts).where(eq(cohorts.batchYear, batchYear)).limit(1);

    if (!existing) {
      await db.insert(cohorts).values({
        batchYear,
        cohortName: `Class of ${batchYear}`,
        status: 'Completed',
        placementStatus: 'Concluded & Archived',
        endDate: new Date().toISOString().split('T')[0],
        remarks: 'Placement season successfully concluded.',
      });
    } else {
      await db.update(cohorts).set({
        status: 'Completed',
        placementStatus: 'Concluded & Archived',
        endDate: new Date().toISOString().split('T')[0],
        updatedAt: new Date(),
      }).where(eq(cohorts.batchYear, batchYear));
    }

    if (req.user) {
      await logAudit({
        req,
        action: 'COHORT_CONCLUDED',
        targetType: 'PlacementCohort',
        targetId: String(batchYear),
        description: `Main Admin ${req.user.name} finalized and concluded placement season for ${batchYear} batch cohort.`,
      });
    }

    const [updated] = await db.select().from(cohorts).where(eq(cohorts.batchYear, batchYear)).limit(1);
    res.json({ success: true, message: `Placement cohort ${batchYear} concluded successfully.`, cohort: updated });
  } catch (err) {
    console.error('[cohort.controller] endCohort error:', err);
    res.status(500).json({ error: 'Failed to end placement cohort.' });
  }
};

// PUT /api/cohorts/:batchYear (Main Admin Only)
exports.updateCohort = async (req, res) => {
  try {
    const batchYear = Number(req.params.batchYear);
    const { cohortName, status, placementStatus, remarks, startDate, endDate } = req.body;

    const updateData = { updatedAt: new Date() };
    if (cohortName !== undefined) updateData.cohortName = String(cohortName).trim();
    if (status !== undefined) updateData.status = status;
    if (placementStatus !== undefined) updateData.placementStatus = String(placementStatus).trim();
    if (remarks !== undefined) updateData.remarks = String(remarks).trim();
    if (startDate !== undefined) updateData.startDate = startDate;
    if (endDate !== undefined) updateData.endDate = endDate;

    await db.update(cohorts).set(updateData).where(eq(cohorts.batchYear, batchYear));

    if (req.user) {
      await logAudit({
        req,
        action: 'COHORT_UPDATED',
        targetType: 'PlacementCohort',
        targetId: String(batchYear),
        description: `Main Admin ${req.user.name} updated details for ${batchYear} batch cohort.`,
      });
    }

    const [updated] = await db.select().from(cohorts).where(eq(cohorts.batchYear, batchYear)).limit(1);
    res.json({ success: true, message: `Cohort ${batchYear} updated successfully.`, cohort: updated });
  } catch (err) {
    console.error('[cohort.controller] updateCohort error:', err);
    res.status(500).json({ error: 'Failed to update cohort.' });
  }
};

// DELETE /api/cohorts/:batchYear (Main Admin Only)
exports.deleteCohort = async (req, res) => {
  try {
    const batchYear = Number(req.params.batchYear);
    const [existing] = await db.select().from(cohorts).where(eq(cohorts.batchYear, batchYear)).limit(1);
    if (!existing) {
      return res.status(404).json({ error: 'Cohort not found.' });
    }

    await db.delete(cohorts).where(eq(cohorts.batchYear, batchYear));

    if (req.user) {
      await logAudit({
        req,
        action: 'COHORT_DELETED',
        targetType: 'PlacementCohort',
        targetId: String(batchYear),
        description: `Main Admin ${req.user.name} deleted ${batchYear} batch cohort.`,
      });
    }

    res.json({ success: true, message: `Cohort ${batchYear} deleted successfully.` });
  } catch (err) {
    console.error('[cohort.controller] deleteCohort error:', err);
    res.status(500).json({ error: 'Failed to delete cohort.' });
  }
};

