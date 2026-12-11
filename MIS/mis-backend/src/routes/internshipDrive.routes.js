const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const { companyRegRateLimiter, protectPublicSubmissions } = require('../middleware/security');
const internshipDriveController = require('../controllers/internshipDrive.controller');

// Public route: active internship drives for Welcome Page
router.get('/active', internshipDriveController.getActive);

// Public route: student application from Welcome Page
router.post(
  '/:id/apply',
  companyRegRateLimiter,
  protectPublicSubmissions,
  internshipDriveController.apply
);

// Authenticated routes
router.get('/', requireAuth, internshipDriveController.getAll);
router.get('/:id', requireAuth, internshipDriveController.getOne);

// Main Admin / Placement Officer mutation routes
router.post('/', requireAuth, requireRole(['Main Admin']), internshipDriveController.create);
router.put('/:id', requireAuth, requireRole(['Main Admin']), internshipDriveController.update);
router.delete('/:id', requireAuth, requireRole(['Main Admin']), internshipDriveController.remove);

module.exports = router;
