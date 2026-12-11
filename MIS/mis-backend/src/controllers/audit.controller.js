const { desc } = require('drizzle-orm');
const db = require('../config/drizzle');
const { auditLogs } = require('../schema');
const { inMemoryLogs, logAudit } = require('../utils/auditLogger');

// GET /api/audit-logs (Main Admin ONLY)
exports.getAll = async (req, res) => {
  try {
    const list = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(200);

    if (list && list.length > 0) {
      return res.json(list);
    }
    // Fallback to in-memory logs if DB is empty or syncing
    res.json(inMemoryLogs);
  } catch (err) {
    console.warn('[audit.controller] DB query failed, using in-memory logs:', err.message);
    res.json(inMemoryLogs);
  }
};

// POST /api/audit-logs/log (Internal / authenticated event logging e.g. for Export events)
exports.createLog = async (req, res) => {
  try {
    const { action, targetType, targetId, description } = req.body;
    const entry = await logAudit({
      req,
      action,
      targetType,
      targetId,
      description,
    });
    res.status(201).json(entry);
  } catch (err) {
    console.error('[audit.controller] createLog error:', err);
    res.status(500).json({ error: 'Failed to record audit log.' });
  }
};
