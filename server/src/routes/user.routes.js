const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

router.patch('/profile', authenticate, upload.single('avatar'), userController.updateProfileAndSettings);
router.get('/search', authenticate, userController.searchUsers);
router.get('/favorites', authenticate, userController.getFavorites);
router.post('/favorites/:targetId', authenticate, userController.toggleFavorite);
router.patch('/radar', authenticate, userController.updateRadarAndPosition);
router.get('/radar', authenticate, userController.getActiveRadarUsers);
router.get('/notifications', authenticate, userController.getMyNotifications);
router.patch('/notifications/read-all', authenticate, userController.markAllNotificationsRead);
router.patch('/notifications/:id/read', authenticate, userController.markSingleNotificationRead);
router.get('/admin/list', authenticate, userController.getAllUsersForAdmin);
router.post('/admin/broadcast', authenticate, userController.sendGlobalBroadcast);
router.patch('/:id/role', authenticate, userController.updateUserRoleByAdmin);
router.delete('/:id', authenticate, userController.deleteUserByAdmin);

module.exports = router;


