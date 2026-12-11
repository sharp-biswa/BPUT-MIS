const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const auditController = require('../controllers/audit.controller');

router.use(requireAuth);

// Main Admin only: View complete audit logs
router.get('/', requireRole(['Main Admin']), auditController.getAll);

// Authenticated users can submit system event logs (e.g. export generation events)
router.post('/log', auditController.createLog);

module.exports = router;
