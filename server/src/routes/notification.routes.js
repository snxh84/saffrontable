import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect, authorize } from '../middleware/auth.js';
import { listNotifications, markNotificationRead, markAllNotificationsRead, broadcastNotification } from '../controllers/notification.controller.js';

const router = Router();
const admin = [protect, authorize('admin')];

router.get('/notifications', protect, asyncHandler(listNotifications));
router.patch('/notifications/:id/read', protect, asyncHandler(markNotificationRead));
router.post('/notifications/read-all', protect, asyncHandler(markAllNotificationsRead));
router.post('/admin/notifications/broadcast', ...admin, asyncHandler(broadcastNotification));

export default router;
