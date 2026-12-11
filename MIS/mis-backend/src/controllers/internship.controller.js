const { eq, desc, and } = require('drizzle-orm');
const db = require('../config/drizzle');
const { internships } = require('../schema');
const { logAudit } = require('../utils/auditLogger');

// GET /api/internships/active (Public - Welcome Page)
exports.getActive = async (req, res) => {
  try {
    const all = await db.select().from(internships).where(eq(internships.status, 'Active')).orderBy(desc(internships.createdAt));
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeList = [];

    for (const item of all) {
      if (item.applicationDeadline) {
        const deadline = new Date(item.applicationDeadline);
        if (deadline < today) {
          // Deadline passed: auto-mark as Expired in database
          try {
            await db.update(internships).set({ status: 'Expired', updatedAt: new Date() }).where(eq(internships.id, item.id));
          } catch (e) {
            console.error('[internships.getActive] auto-expire error:', e.message);
          }
          continue; // Do not include in active list
        }
      }
      activeList.push(item);
    }

    res.json(activeList);
  } catch (err) {
    console.error('[internships.controller] getActive error:', err);
    res.status(500).json({ error: 'Failed to fetch active internships.' });
  }
};

// GET /api/internships (Authenticated)
exports.getAll = async (req, res) => {
  try {
    const rows = await db.select().from(internships).orderBy(desc(internships.createdAt));
    res.json(rows);
  } catch (err) {
    console.error('[internships.controller] getAll error:', err);
    res.status(500).json({ error: 'Failed to fetch internships.' });
  }
};

// GET /api/internships/:id
exports.getOne = async (req, res) => {
  try {
    const [row] = await db.select().from(internships).where(eq(internships.id, Number(req.params.id))).limit(1);
    if (!row) return res.status(404).json({ error: 'Internship not found.' });
    res.json(row);
  } catch (err) {
    console.error('[internships.controller] getOne error:', err);
    res.status(500).json({ error: 'Failed to fetch internship.' });
  }
};

// POST /api/internships (Main Admin only)
exports.create = async (req, res) => {
  try {
    const [row] = await db.insert(internships).values(req.body).returning();

    await logAudit({
      req,
      action: 'INTERNSHIP_CREATED',
      targetType: 'Internship',
      targetId: row.id,
      description: `${req.user ? req.user.name : 'Admin'} created internship offer at ${row.company} (${row.role || row.title || ''}).`,
    });

    res.status(201).json(row);
  } catch (err) {
    console.error('[internships.controller] create error:', err);
    res.status(500).json({ error: err.message || 'Failed to create internship.' });
  }
};

// PUT /api/internships/:id (Main Admin only)
exports.update = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [row] = await db
      .update(internships)
      .set({ ...req.body, updatedAt: new Date() })
      .where(eq(internships.id, id))
      .returning();

    if (!row) return res.status(404).json({ error: 'Internship not found.' });

    await logAudit({
      req,
      action: 'INTERNSHIP_UPDATED',
      targetType: 'Internship',
      targetId: id,
      description: `${req.user ? req.user.name : 'Admin'} updated internship offer at ${row.company}.`,
    });

    res.json(row);
  } catch (err) {
    console.error('[internships.controller] update error:', err);
    res.status(500).json({ error: 'Failed to update internship.' });
  }
};

// DELETE /api/internships/:id (Main Admin only)
exports.remove = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [deleted] = await db.delete(internships).where(eq(internships.id, id)).returning();

    if (!deleted) return res.status(404).json({ error: 'Internship not found.' });

    await logAudit({
      req,
      action: 'INTERNSHIP_DELETED',
      targetType: 'Internship',
      targetId: id,
      description: `${req.user ? req.user.name : 'Admin'} removed internship offer at ${deleted.company}.`,
    });

    res.json({ message: 'Internship deleted successfully.' });
  } catch (err) {
    console.error('[internships.controller] remove error:', err);
    res.status(500).json({ error: 'Failed to delete internship.' });
  }
};
