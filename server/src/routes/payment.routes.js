import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import * as payment from '../controllers/payment.controller.js';

const router = Router();

/* -------------------------------- customer ------------------------------- */
router.post('/payments/order', protect, payment.createOrderPayment);
router.post('/payments/verify', protect, payment.verifyPayment);
router.get('/payments/mine', protect, payment.myPayments);

/* --------------------------------- admin --------------------------------- */
router.get('/admin/payments', protect, authorize('admin'), payment.adminListPayments);
router.post('/admin/payments/:id/refund', protect, authorize('admin'), payment.adminRefundPayment);

export default router;
