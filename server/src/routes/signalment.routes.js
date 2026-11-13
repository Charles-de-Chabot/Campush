const express = require('express');
const router = express.Router();
const signalmentController = require('../controllers/signalment.controller');
const { authenticate } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

router.get('/', authenticate, signalmentController.getAllSignalments);
router.get('/nearby', authenticate, signalmentController.getNearbySignalments);
router.get('/my', authenticate, signalmentController.getMySignalments);
router.post('/', authenticate, upload.array('medias', 3), signalmentController.createSignalment);
router.patch('/:id/boost', authenticate, signalmentController.toggleBoost);
router.patch('/:id/status', authenticate, signalmentController.updateStatus);
router.delete('/:id', authenticate, signalmentController.deleteSignalment);

module.exports = router;

