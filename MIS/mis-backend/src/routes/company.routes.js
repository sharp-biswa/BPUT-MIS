const express = require('express');
const router = express.Router();
const companyController = require('../controllers/company.controller');
const { requireAuth, requireRole } = require('../middleware/auth');
const { companyRegRateLimiter, protectPublicSubmissions } = require('../middleware/security');

// Public route for companies registering via Welcome page (Rate-limited & sanitized)
router.post('/register', companyRegRateLimiter, protectPublicSubmissions, companyController.register);

// Authenticated routes
router.get('/approved', requireAuth, companyController.getApproved);

// Main Admin only routes
router.get('/', requireAuth, requireRole(['Main Admin']), companyController.getAll);
router.patch('/:id/status', requireAuth, requireRole(['Main Admin']), companyController.updateStatus);
router.put('/:id', requireAuth, requireRole(['Main Admin']), companyController.update);
router.delete('/:id', requireAuth, requireRole(['Main Admin']), companyController.remove);

module.exports = router;
