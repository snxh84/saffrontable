import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect, authorize } from '../middleware/auth.js';
import {
  getSlots,
  getFreeTables,
  createReservation,
  myReservations,
  rescheduleReservation,
  cancelReservation,
  adminListReservations,
  adminReservationCalendar,
  adminUpdateReservation,
  adminListTables,
  adminCreateTable,
  adminUpdateTable,
  adminDeleteTable,
  adminListSlots,
  adminCreateSlot,
  adminUpdateSlot,
  adminDeleteSlot,
} from '../controllers/reservation.controller.js';

const router = Router();
const admin = [protect, authorize('admin')];

/* ------------------------------------------------------------------ public + customer */
router.get('/reservations/slots', asyncHandler(getSlots));
router.get('/reservations/tables', asyncHandler(getFreeTables));
router.post('/reservations', protect, asyncHandler(createReservation));
router.get('/reservations/mine', protect, asyncHandler(myReservations));
router.patch('/reservations/:id', protect, asyncHandler(rescheduleReservation));
router.delete('/reservations/:id', protect, asyncHandler(cancelReservation));

/* ------------------------------------------------------------------ admin reservations */
router.get('/admin/reservations', ...admin, asyncHandler(adminListReservations));
router.get('/admin/reservations/calendar', ...admin, asyncHandler(adminReservationCalendar));
router.patch('/admin/reservations/:id', ...admin, asyncHandler(adminUpdateReservation));

/* ------------------------------------------------------------------ admin tables CRUD */
router.get('/admin/tables', ...admin, asyncHandler(adminListTables));
router.post('/admin/tables', ...admin, asyncHandler(adminCreateTable));
router.put('/admin/tables/:id', ...admin, asyncHandler(adminUpdateTable));
router.patch('/admin/tables/:id', ...admin, asyncHandler(adminUpdateTable));
router.delete('/admin/tables/:id', ...admin, asyncHandler(adminDeleteTable));

/* ------------------------------------------------------------------ admin slots CRUD */
router.get('/admin/slots', ...admin, asyncHandler(adminListSlots));
router.post('/admin/slots', ...admin, asyncHandler(adminCreateSlot));
router.put('/admin/slots/:id', ...admin, asyncHandler(adminUpdateSlot));
router.patch('/admin/slots/:id', ...admin, asyncHandler(adminUpdateSlot));
router.delete('/admin/slots/:id', ...admin, asyncHandler(adminDeleteSlot));

export default router;
