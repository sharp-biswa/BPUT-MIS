const db = require('../config/drizzle');
const { auditLogs } = require('../schema');

// In-memory buffer in case DB is momentarily offline
const inMemoryLogs = [];

async function logAudit({ req, userId, userName, role, action, targetType, targetId, description }) {
  const actorId = userId || (req && req.user ? req.user.id : null);
  const actorName = userName || (req && req.user ? req.user.name : 'System');
  const actorRole = role || (req && req.user ? req.user.role : 'System');

  const logEntry = {
    userId: actorId,
    userName: actorName,
    role: actorRole,
    action: action || 'ACTION',
    targetType: targetType || 'General',
    targetId: targetId ? String(targetId) : null,
    description: description || '',
    createdAt: new Date(),
  };

  inMemoryLogs.unshift({ id: Date.now(), ...logEntry });
  if (inMemoryLogs.length > 200) inMemoryLogs.pop();

  try {
    await db.insert(auditLogs).values(logEntry);
  } catch (err) {
    console.error('[AuditLogger] Could not persist log to DB:', err.message);
  }

  return logEntry;
}

module.exports = {
  logAudit,
  inMemoryLogs,
};
