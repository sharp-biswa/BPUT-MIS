const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

// Public endpoints
router.post('/login', authController.login);
router.post('/register-subadmin', authController.registerSubAdmin);

// Twilio Verify OTP Password Recovery
router.post('/forgot-password/request-otp', authController.requestPasswordResetOtp);
router.post('/forgot-password/verify-otp', authController.verifyPasswordResetOtp);
router.post('/forgot-password/reset-password', authController.resetPassword);

// Authenticated session
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.getMe);

// Main Admin only: Sub Admin management
router.get('/subadmins', requireAuth, requireRole(['Main Admin']), authController.getSubAdmins);
router.patch('/subadmins/:id/status', requireAuth, requireRole(['Main Admin']), authController.updateSubAdminStatus);
router.put('/subadmins/:id', requireAuth, requireRole(['Main Admin']), authController.updateSubAdmin);
router.delete('/subadmins/:id', requireAuth, requireRole(['Main Admin']), authController.deleteSubAdmin);

module.exports = router;
