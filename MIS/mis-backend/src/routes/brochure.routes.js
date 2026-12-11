const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const brochureController = require('../controllers/brochure.controller');

// Public routes
router.get('/active', brochureController.getActiveBrochure);
router.get('/download', brochureController.downloadBrochure);
router.get('/:id/download', brochureController.downloadBrochureById);

// Main Admin only management routes
router.get('/', requireAuth, requireRole(['Main Admin']), brochureController.getAllBrochures);
router.post('/upload', requireAuth, requireRole(['Main Admin']), brochureController.uploadBrochure);
router.put('/:id', requireAuth, requireRole(['Main Admin']), brochureController.updateBrochure);
router.put('/:id/activate', requireAuth, requireRole(['Main Admin']), brochureController.setActiveBrochure);
router.put('/:id/archive', requireAuth, requireRole(['Main Admin']), brochureController.archiveBrochure);
router.delete('/:id', requireAuth, requireRole(['Main Admin']), brochureController.deleteBrochure);

module.exports = router;
