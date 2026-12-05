import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import {
  listEventTypes, listPackages, getPackage, createEventBooking, myEventBookings,
  adminListEventBookings, adminUpdateEventBooking,
  adminListPackages, adminGetPackage, adminCreatePackage, adminUpdatePackage, adminDeletePackage,
} from '../controllers/event.controller.js';

const router = Router();
const admin = [protect, authorize('admin')];

/* ------------------------------------------------------- public + customer */
router.get('/events/types', asyncHandler(listEventTypes));
router.get('/events/packages', asyncHandler(listPackages));
router.get('/events/packages/:id', asyncHandler(getPackage));
router.post('/events/bookings', optionalAuth, upload.single('referenceImage'), asyncHandler(createEventBooking));
router.get('/events/bookings/mine', protect, asyncHandler(myEventBookings));

/* ---------------------------------------------------------------- admin */
router.get('/admin/event-bookings', ...admin, asyncHandler(adminListEventBookings));
router.patch('/admin/event-bookings/:id', ...admin, asyncHandler(adminUpdateEventBooking));

router.get('/admin/event-packages', ...admin, asyncHandler(adminListPackages));
router.post('/admin/event-packages', ...admin, asyncHandler(adminCreatePackage));
router.put('/admin/event-packages/:id', ...admin, asyncHandler(adminUpdatePackage));
router.patch('/admin/event-packages/:id', ...admin, asyncHandler(adminUpdatePackage));
router.delete('/admin/event-packages/:id', ...admin, asyncHandler(adminDeletePackage));
router.get('/admin/event-packages/:id', ...admin, asyncHandler(adminGetPackage));

export default router;
