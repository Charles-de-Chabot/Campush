const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

router.patch('/profile', authenticate, upload.single('avatar'), userController.updateProfileAndSettings);
router.patch('/radar', authenticate, userController.updateRadarAndPosition);
router.get('/radar', authenticate, userController.getActiveRadarUsers);
router.get('/notifications', authenticate, userController.getMyNotifications);
router.patch('/notifications/read-all', authenticate, userController.markAllNotificationsRead);

module.exports = router;


