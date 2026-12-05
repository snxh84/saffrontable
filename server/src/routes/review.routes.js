import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect, authorize } from '../middleware/auth.js';
import {
  createReview, listReviews, restaurantReviews, foodRatingSummary, reportReview,
  adminListReviews, adminUpdateReview, adminDeleteReview,
} from '../controllers/review.controller.js';

const router = Router();
const admin = [protect, authorize('admin')];

/* ------------------------------------------------------- public + customer */
router.post('/reviews', protect, asyncHandler(createReview));
router.get('/reviews', asyncHandler(listReviews));
router.get('/reviews/food/:foodId', asyncHandler(foodRatingSummary));
router.get('/reviews/restaurant', asyncHandler(restaurantReviews));
router.post('/reviews/:id/report', protect, asyncHandler(reportReview));

/* ---------------------------------------------------------------- admin */
router.get('/admin/reviews', ...admin, asyncHandler(adminListReviews));
router.patch('/admin/reviews/:id', ...admin, asyncHandler(adminUpdateReview));
router.delete('/admin/reviews/:id', ...admin, asyncHandler(adminDeleteReview));

export default router;
