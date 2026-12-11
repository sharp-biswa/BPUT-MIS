const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const internshipApplicationController = require('../controllers/internshipApplication.controller');

// Authenticated routes: Main Admin and Sub Admin (HoD)
router.use(requireAuth);

// GET /api/internship-applications (HoD gets their department, Main Admin gets all)
router.get('/', requireRole(['Main Admin', 'Sub Admin']), internshipApplicationController.getAll);

// GET /api/internship-applications/:id/dossier (Load student academic dossier by regNo)
router.get('/:id/dossier', requireRole(['Main Admin', 'Sub Admin']), internshipApplicationController.getStudentDossier);

// PATCH /api/internship-applications/:id/hod-review (Sub-Admin HoD recommend / reject)
router.patch('/:id/hod-review', requireRole(['Main Admin', 'Sub Admin']), internshipApplicationController.hodReview);

// PATCH /api/internship-applications/:id/placement-sanction (Main Admin / Placement Officer sanction & sign)
router.patch('/:id/placement-sanction', requireRole(['Main Admin']), internshipApplicationController.placementSanction);

module.exports = router;
