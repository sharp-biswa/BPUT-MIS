const jwt = require('jsonwebtoken');
const { getClientIp } = require('./security');

// In-Memory store for tracking last active timestamp of authenticated users
// Mapped by userId -> timestamp (Date.now())
const sessionActivityMap = new Map();
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

// In-Memory store for binding user sessions to the originating computer / IP address
// Mapped by userId -> { ip: string, lastLoginAt: number }
const userComputerSessionMap = new Map();

function updateSessionActivity(userId) {
  if (userId) sessionActivityMap.set(userId, Date.now());
}

function clearSessionActivity(userId) {
  if (userId) sessionActivityMap.delete(userId);
}

function bindUserComputerSession(userId, ip) {
  if (userId && ip) {
    userComputerSessionMap.set(userId, { ip, lastLoginAt: Date.now() });
  }
}

function clearUserComputerSession(userId) {
  if (userId) userComputerSessionMap.delete(userId);
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization; // expected format: "Bearer <token>"

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided. Please log in.' });
  }

  const token = header.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Check if account status is Approved
    if (decoded.status && decoded.status !== 'Approved') {
      return res.status(403).json({
        error: `Account is currently ${decoded.status}. Authorization required.`,
        status: decoded.status,
      });
    }

    // ─── 30-Minute Inactivity Timeout Check ──────────────────────────────
    let lastActive = sessionActivityMap.get(decoded.id);
    const now = Date.now();

    // Dev/Test simulation support
    if (process.env.NODE_ENV !== 'production' && req.headers['x-simulate-inactivity'] === 'true') {
      lastActive = now - (INACTIVITY_TIMEOUT_MS + 60000);
    }

    if (lastActive && (now - lastActive > INACTIVITY_TIMEOUT_MS)) {
      sessionActivityMap.delete(decoded.id);
      return res.status(401).json({
        error: 'Session expired due to 30 minutes of inactivity. Please log in again.',
        code: 'INACTIVITY_TIMEOUT',
      });
    }

    // ─── Same-Computer / Single-IP Device Binding Check ──────────────────
    // Permitted: Two or more browsers running on the SAME computer (share same IP)
    // Prohibited: Session hijacked or replayed from a different computer (different IP)
    const clientIp = getClientIp(req);
    const boundSession = userComputerSessionMap.get(decoded.id);

    if (boundSession && boundSession.ip !== clientIp) {
      return res.status(403).json({
        error: 'Security Alert: Access blocked. Your session is active on another computer/IP address. Concurrent sessions outside the authorized computer are prohibited.',
        code: 'COMPUTER_IP_MISMATCH',
      });
    }

    // Auto-bind on first verified request if not already bound
    if (!boundSession && decoded.id) {
      bindUserComputerSession(decoded.id, clientIp);
    }

    // Reset inactivity only on genuine user interaction, NOT on background polling
    const isBackgroundPoll = req.headers['x-background-poll'] === 'true';
    if (!isBackgroundPoll) {
      sessionActivityMap.set(decoded.id, now);
    }

    req.user = decoded; // { id, email, role, status, name }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token. Please log in again.' });
  }
}

// Role-based authorization middleware
function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

    // Normalize roles for comparison
    const userRole = req.user.role || '';
    const isAllowed = roles.some(
      r => r.toLowerCase() === userRole.toLowerCase() || (r === 'Main Admin' && userRole === 'Admin')
    );

    if (!isAllowed) {
      return res.status(403).json({
        error: `Access forbidden. Required role: ${roles.join(' or ')}. Your role: ${userRole}.`,
      });
    }

    next();
  };
}

module.exports = {
  requireAuth,
  requireRole,
  updateSessionActivity,
  clearSessionActivity,
  bindUserComputerSession,
  clearUserComputerSession,
  sessionActivityMap,
  userComputerSessionMap,
};
