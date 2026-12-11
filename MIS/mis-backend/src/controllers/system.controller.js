const { logAudit } = require('../utils/auditLogger');

// Server-side cache store (key -> { data, expiresAt })
const serverRuntimeCache = new Map();

exports.serverRuntimeCache = serverRuntimeCache;

// POST /api/system/clear-cache (Main Admin only)
exports.clearCache = async (req, res) => {
  try {
    const { confirmation } = req.body;

    if (confirmation !== 'CONFIRM_CACHE_CLEAR') {
      return res.status(400).json({
        error: 'Explicit confirmation required. Send confirmation: "CONFIRM_CACHE_CLEAR".',
      });
    }

    const itemsCleared = serverRuntimeCache.size;
    serverRuntimeCache.clear();

    // Log this safe cleanup event to the audit log
    await logAudit({
      req,
      action: 'CACHE_CLEANED',
      targetType: 'System',
      targetId: 'ServerCache',
      description: `Main Admin ${req.user.name} safely cleared application runtime cache (${itemsCleared} cache keys flushed). Core databases untouched.`,
    });

    res.json({
      success: true,
      message: 'Server application runtime cache was flushed safely. All student, company, drive, and user records remain intact.',
      itemsCleared,
      clearedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[system.controller] clearCache error:', err);
    res.status(500).json({ error: 'Failed to clear system cache.' });
  }
};
