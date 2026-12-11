const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const circularController = require('../controllers/circular.controller');

// Public route: active circulars for Welcome Page
router.get('/active', circularController.getActive);

// Authenticated routes
router.get('/', requireAuth, circularController.getAll);

// Admin only mutation routes (Main Admin & Sub Admin / HOD)
router.post('/', requireAuth, requireRole(['Main Admin', 'Sub Admin']), circularController.create);
router.put('/:id', requireAuth, requireRole(['Main Admin', 'Sub Admin']), circularController.update);
router.delete('/:id', requireAuth, requireRole(['Main Admin', 'Sub Admin']), circularController.remove);

module.exports = router;
