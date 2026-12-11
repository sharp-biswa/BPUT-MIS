const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const internshipController = require('../controllers/internship.controller');

// Public route: active internships for Welcome Page
router.get('/active', internshipController.getActive);

// Authenticated routes
router.get('/', requireAuth, internshipController.getAll);
router.get('/:id', requireAuth, internshipController.getOne);

// Main Admin only mutation routes
router.post('/', requireAuth, requireRole(['Main Admin']), internshipController.create);
router.put('/:id', requireAuth, requireRole(['Main Admin']), internshipController.update);
router.delete('/:id', requireAuth, requireRole(['Main Admin']), internshipController.remove);

module.exports = router;
