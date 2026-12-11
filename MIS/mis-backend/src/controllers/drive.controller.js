const { eq, desc, asc } = require('drizzle-orm');
const db = require('../config/drizzle');
const { drives } = require('../schema');
const { logAudit } = require('../utils/auditLogger');

// GET /api/drives/active (Public - Welcome Page)
exports.getActive = async (req, res) => {
  try {
    const all = await db.select().from(drives).where(eq(drives.status, 'Active')).orderBy(asc(drives.driveDate));
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeList = [];

    for (const item of all) {
      // Check application deadline or drive date
      const cutoffDateStr = item.applicationDeadline || item.driveDate;
      if (cutoffDateStr) {
        const cutoff = new Date(cutoffDateStr);
        if (cutoff < today) {
          // Deadline passed: auto-mark as Expired in database
          try {
            await db.update(drives).set({ status: 'Expired', updatedAt: new Date() }).where(eq(drives.id, item.id));
          } catch (e) {
            console.error('[drives.getActive] auto-expire error:', e.message);
          }
          continue; // Do not include in active list
        }
      }
      activeList.push(item);
    }

    res.json(activeList);
  } catch (err) {
    console.error('[drive.controller] getActive error:', err);
    res.status(500).json({ error: 'Failed to fetch active placement drives.' });
  }
};

// GET /api/drives (Authenticated)
exports.getAll = async (req, res) => {
  try {
    const rows = await db.select().from(drives).orderBy(asc(drives.driveDate));
    res.json(rows);
  } catch (err) {
    console.error('[drive.controller] getAll error:', err);
    res.status(500).json({ error: 'Failed to fetch drives.' });
  }
};

// GET /api/drives/:id
exports.getOne = async (req, res) => {
  try {
    const [row] = await db.select().from(drives).where(eq(drives.id, Number(req.params.id))).limit(1);
    if (!row) return res.status(404).json({ error: 'Drive not found.' });
    res.json(row);
  } catch (err) {
    console.error('[drive.controller] getOne error:', err);
    res.status(500).json({ error: 'Failed to fetch drive.' });
  }
};

// POST /api/drives (Main Admin only)
exports.create = async (req, res) => {
  try {
    const [row] = await db.insert(drives).values(req.body).returning();

    await logAudit({
      req,
      action: 'DRIVE_CREATED',
      targetType: 'Placement Drive',
      targetId: row.id,
      description: `${req.user ? req.user.name : 'Admin'} scheduled placement drive for ${row.company} (${row.jobTitle || 'Placement Drive'}).`,
    });

    res.status(201).json(row);
  } catch (err) {
    console.error('[drive.controller] create error:', err);
    res.status(500).json({ error: err.message || 'Failed to create drive.' });
  }
};

// PUT /api/drives/:id (Main Admin only)
exports.update = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [row] = await db
      .update(drives)
      .set({ ...req.body, updatedAt: new Date() })
      .where(eq(drives.id, id))
      .returning();

    if (!row) return res.status(404).json({ error: 'Drive not found.' });

    await logAudit({
      req,
      action: 'DRIVE_UPDATED',
      targetType: 'Placement Drive',
      targetId: id,
      description: `${req.user ? req.user.name : 'Admin'} updated placement drive for ${row.company}.`,
    });

    res.json(row);
  } catch (err) {
    console.error('[drive.controller] update error:', err);
    res.status(500).json({ error: 'Failed to update drive.' });
  }
};

// DELETE /api/drives/:id (Main Admin only)
exports.remove = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [deleted] = await db.delete(drives).where(eq(drives.id, id)).returning();

    if (!deleted) return res.status(404).json({ error: 'Drive not found.' });

    await logAudit({
      req,
      action: 'DRIVE_DELETED',
      targetType: 'Placement Drive',
      targetId: id,
      description: `${req.user ? req.user.name : 'Admin'} removed placement drive for ${deleted.company}.`,
    });

    res.json({ message: 'Drive deleted successfully.' });
  } catch (err) {
    console.error('[drive.controller] remove error:', err);
    res.status(500).json({ error: 'Failed to delete drive.' });
  }
};
