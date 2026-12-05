import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import * as coupon from '../controllers/coupon.controller.js';

const router = Router();

/* ------------------------------ authenticated ---------------------------- */
router.post('/coupons/validate', protect, coupon.validateCoupon);
router.get('/coupons/available', protect, coupon.availableCoupons);

/* --------------------------------- admin --------------------------------- */
router.get('/coupons', protect, authorize('admin'), coupon.listCoupons);
router.post('/coupons', protect, authorize('admin'), coupon.createCoupon);
router.put('/coupons/:id', protect, authorize('admin'), coupon.updateCoupon);
router.delete('/coupons/:id', protect, authorize('admin'), coupon.deleteCoupon);

export default router;
