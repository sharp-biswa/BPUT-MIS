const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const systemController = require('../controllers/system.controller');

router.use(requireAuth);

// Main Admin only: Clear application runtime cache
router.post('/clear-cache', requireRole(['Main Admin']), systemController.clearCache);

module.exports = router;
