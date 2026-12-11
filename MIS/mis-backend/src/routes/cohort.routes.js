const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const cohortController = require('../controllers/cohort.controller');

// Public route to view cohorts & status on Welcome page
router.get('/', cohortController.getAll);

// Main Admin only management routes
router.post('/:batchYear/start', requireAuth, requireRole(['Main Admin']), cohortController.startCohort);
router.post('/:batchYear/end', requireAuth, requireRole(['Main Admin']), cohortController.endCohort);
router.put('/:batchYear', requireAuth, requireRole(['Main Admin']), cohortController.updateCohort);
router.delete('/:batchYear', requireAuth, requireRole(['Main Admin']), cohortController.deleteCohort);

module.exports = router;

