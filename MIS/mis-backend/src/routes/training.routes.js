const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const trainingController = require('../controllers/training.controller');

router.use(requireAuth);

router.get('/', trainingController.getAll);
router.get('/:id', trainingController.getOne);
router.post('/', trainingController.create);
router.put('/:id', trainingController.update);
router.delete('/:id', trainingController.remove);

module.exports = router;
