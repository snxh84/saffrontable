import { Router } from 'express';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import * as order from '../controllers/order.controller.js';

const router = Router();

/* ------------------------------ public quote ------------------------------ */
router.post('/orders/quote', optionalAuth, order.quote); // works without auth

/* ------------------------------- customer -------------------------------- */
router.post('/orders', protect, order.createOrder);
router.get('/orders/mine', protect, order.listMine); // before /orders/:id
router.get('/orders/:id', protect, order.getOrder);
router.post('/orders/:id/cancel', protect, order.cancelOrder);
router.post('/orders/:id/reorder', protect, order.reorder);
router.get('/orders/:id/invoice', protect, order.invoiceHTML); // text/html
router.get('/orders/:id/can-review', protect, order.canReview);

/* --------------------------------- admin --------------------------------- */
router.get('/admin/orders', protect, authorize('admin'), order.adminListOrders);
router.patch('/admin/orders/:id/status', protect, authorize('admin'), order.adminUpdateStatus);
router.patch('/admin/orders/:id/payment', protect, authorize('admin'), order.adminUpdatePayment);
router.post('/admin/orders/:id/refund', protect, authorize('admin'), order.adminRefundOrder);

export default router;
