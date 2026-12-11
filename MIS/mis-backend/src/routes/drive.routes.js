const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const driveController = require('../controllers/drive.controller');

// Public route: active drives for Welcome Page
router.get('/active', driveController.getActive);

// Authenticated routes
router.get('/', requireAuth, driveController.getAll);
router.get('/:id', requireAuth, driveController.getOne);

// Main Admin only mutation routes
router.post('/', requireAuth, requireRole(['Main Admin']), driveController.create);
router.put('/:id', requireAuth, requireRole(['Main Admin']), driveController.update);
router.delete('/:id', requireAuth, requireRole(['Main Admin']), driveController.remove);

module.exports = router;
