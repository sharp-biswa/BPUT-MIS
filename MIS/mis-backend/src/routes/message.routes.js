const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const messageController = require('../controllers/message.controller');

router.use(requireAuth);

router.post('/send', messageController.send);
router.get('/', messageController.getHistory);
router.patch('/:id/approve', messageController.approve);
router.patch('/:id/reject', messageController.reject);

module.exports = router;
