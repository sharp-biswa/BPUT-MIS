const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const { companyRegRateLimiter, protectPublicSubmissions } = require('../middleware/security');
const studentController = require('../controllers/student.controller');

// Public route for students applying for Placement Drives or Internships via Welcome page (Rate-limited & sanitized)
router.post('/apply-opportunity', companyRegRateLimiter, protectPublicSubmissions, studentController.applyOpportunity);

router.use(requireAuth);
// Accessible by both Main Admin and Sub Admin
router.use(requireRole(['Main Admin', 'Sub Admin']));

router.get('/', studentController.getAll);
router.get('/:id', studentController.getOne);
router.post('/', studentController.create);
router.post('/bulk', studentController.bulkCreate);
router.put('/:id', studentController.update);
router.delete('/:id', studentController.remove);

module.exports = router;
