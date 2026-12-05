import mongoose from 'mongoose';
import { body, param } from 'express-validator';
import Review from '../models/Review.js';
import Order from '../models/Order.js';
import FoodItem from '../models/FoodItem.js';
import EventBooking from '../models/EventBooking.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';

const REVIEW_TYPES = ['food', 'restaurant', 'event'];
const SORTS = ['newest', 'highest', 'lowest', 'helpful'];
const USER_FIELDS = 'name avatar';

/* ------------------------------------------------------------------ helpers */

/** Runs express-validator chains sequentially and throws a 400 with per-field messages. */
const collectErrors = async (req, validators) => {
  const errors = {};
  for (const chain of validators) {
    const result = await chain.run(req);
    for (const err of result.array()) {
      const field = err.path || err.param;
      if (!errors[field]) errors[field] = err.msg;
    }
  }
  if (Object.keys(errors).length) throw new ApiError(400, 'Please check the highlighted fields.', errors);
};

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pageParam = (v, dflt = 1) => Math.max(1, parseInt(v, 10) || dflt);
const limitParam = (v, dflt = 12) => Math.min(50, Math.max(1, parseInt(v, 10) || dflt));
const isObjectId = (v) => /^[a-fA-F0-9]{24}$/.test(String(v));
const toBool = (v, dflt = false) => {
  if (v === undefined || v === null || v === '') return dflt;
  if (typeof v === 'boolean') return v;
  return ['true', '1', 'on', 'yes'].includes(String(v).toLowerCase());
};
const round1 = (n) => Math.round(n * 10) / 10;

const sortStage = (sort) => {
  switch (sort) {
    case 'highest':
      return { rating: -1, createdAt: -1 };
    case 'lowest':
      return { rating: 1, createdAt: -1 };
    case 'helpful':
      return { helpful: -1, createdAt: -1 };
    default:
      return { createdAt: -1 };
  }
};

/* ------------------------------------------------------------------ public */

/** POST /api/reviews (protect) */
export const createReview = async (req, res) => {
  await collectErrors(req, [
    body('type').isIn(REVIEW_TYPES).withMessage('Please choose a valid review type.'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.'),
    body('comment').trim().notEmpty().withMessage('Please write a few words.').isLength({ max: 1200 }).withMessage('Comment is too long.'),
    body('title').optional({ nullable: true }).isLength({ max: 120 }).withMessage('Title is too long.'),
    body('foodId').optional({ nullable: true }).custom((v) => !v || isObjectId(v)).withMessage('Invalid dish.'),
    body('orderId').optional({ nullable: true }).custom((v) => !v || isObjectId(v)).withMessage('Invalid order.'),
    body('images').optional().custom((v) => Array.isArray(v) && v.every((i) => typeof i === 'string')).withMessage('Invalid images.'),
  ]);

  const type = req.body.type;
  const foodId = req.body.foodId && req.body.foodId !== 'null' ? req.body.foodId : null;
  const orderId = req.body.orderId && req.body.orderId !== 'null' ? req.body.orderId : null;
  const allowWithoutOrder = toBool(req.body.allowWithoutOrder, false);

  let order = null;

  if (type === 'food') {
    if (!foodId) throw new ApiError(400, 'Please choose the dish you want to review.', { foodId: 'Dish is required.' });
    const food = await FoodItem.findById(foodId).select('_id').lean();
    if (!food) throw new ApiError(404, 'That dish could not be found.');

    if (!allowWithoutOrder) {
      if (!orderId) {
        throw new ApiError(400, 'Please select the order this dish came from.', { orderId: 'Order is required.' });
      }
      order = await Order.findOne({ _id: orderId, user: req.user._id });
      if (!order) throw new ApiError(404, 'Order not found.');
      if (order.status !== 'delivered') {
        throw new ApiError(400, 'You can only review a dish once the order has been delivered.', {
          orderId: 'Order is not delivered yet.',
        });
      }
      if (!order.items.some((i) => String(i.food) === String(foodId))) {
        throw new ApiError(400, 'That dish was not part of this order.', { foodId: 'Dish not in this order.' });
      }
    }
  }

  if (type === 'restaurant' && !allowWithoutOrder) {
    const filter = { user: req.user._id, status: { $in: ['delivered', 'completed'] } };
    if (orderId) filter._id = orderId;
    order = await Order.findOne(filter).sort({ createdAt: -1 });
    if (!order) {
      throw new ApiError(400, 'Restaurant reviews require a delivered order, or allowWithoutOrder for demos.', {
        orderId: 'No delivered order found.',
      });
    }
  }

  if (type === 'event' && req.body.eventBookingId && !allowWithoutOrder) {
    const booking = await EventBooking.findOne({
      _id: req.body.eventBookingId,
      user: req.user._id,
      status: { $in: ['confirmed', 'completed'] },
    });
    if (!booking) throw new ApiError(400, 'Event reviews require a confirmed booking.', { eventBookingId: 'Booking not found.' });
  }

  // One review per user, per dish / per order.
  const duplicateOf = { user: req.user._id, type };
  if (foodId) duplicateOf.food = foodId;
  if (orderId) duplicateOf.order = orderId;
  if (foodId || orderId) {
    const existing = await Review.findOne(duplicateOf).select('_id').lean();
    if (existing) {
      throw new ApiError(409, 'You have already submitted a review for this. You can edit it from your account.');
    }
  }

  const review = await Review.create({
    user: req.user._id,
    type,
    food: type === 'food' ? foodId : null,
    order: orderId || (order ? order._id : null),
    eventBooking: req.body.eventBookingId || null,
    rating: Number(req.body.rating),
    title: req.body.title || '',
    comment: req.body.comment,
    images: Array.isArray(req.body.images) ? req.body.images.slice(0, 6) : [],
    status: 'approved',
  });

  if (type === 'food' && foodId) await Review.syncFoodRating(foodId);

  sendSuccess(res, review, 'Thank you for your review!', undefined, 201);
};

/** GET /api/reviews?type=&foodId=&sort=&page=&limit= — approved reviews only. */
export const listReviews = async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit);
  const sort = SORTS.includes(req.query.sort) ? req.query.sort : 'newest';
  const type = typeof req.query.type === 'string' ? req.query.type : '';
  if (type && !REVIEW_TYPES.includes(type)) {
    throw new ApiError(400, 'Unknown review type.', { type: 'Invalid type.' });
  }
  const foodId = typeof req.query.foodId === 'string' ? req.query.foodId.trim() : '';
  if (foodId && !isObjectId(foodId)) throw new ApiError(400, 'Invalid dish id.', { foodId: 'Invalid id.' });

  const filter = { status: 'approved' };
  if (type) filter.type = type;
  if (foodId) {
    filter.type = 'food';
    filter.food = new mongoose.Types.ObjectId(foodId);
  }

  const query = Review.find(filter)
    .sort(sortStage(sort))
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('user', USER_FIELDS)
    .populate('food', 'name image');

  const [items, total] = await Promise.all([query.lean(), Review.countDocuments(filter)]);
  const meta = { page, pages: Math.max(1, Math.ceil(total / limit)), total };

  return sendSuccess(res, items, '', meta);
};

/** GET /api/reviews/restaurant — global restaurant average + reviews. */
export const restaurantReviews = async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit);
  const sort = SORTS.includes(req.query.sort) ? req.query.sort : 'newest';
  const filter = { type: 'restaurant', status: 'approved' };

  const [stats, items, total] = await Promise.all([
    Review.aggregate([
      { $match: { type: 'restaurant', status: 'approved' } },
      { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
    Review.find(filter)
      .sort(sortStage(sort))
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', USER_FIELDS)
      .lean(),
    Review.countDocuments(filter),
  ]);

  const { average = 0, count = 0 } = stats[0] || {};
  sendSuccess(res, { average: round1(average), count, reviews: items }, '', {
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    total,
  });
};

/** GET /api/reviews/food/:foodId → {average, count, distribution} */
export const foodRatingSummary = async (req, res) => {
  await collectErrors(req, [param('foodId').isMongoId().withMessage('Invalid dish id.')]);

  const foodId = new mongoose.Types.ObjectId(req.params.foodId);
  const rows = await Review.aggregate([
    { $match: { food: foodId, status: 'approved' } },
    {
      $group: {
        _id: '$rating',
        count: { $sum: 1 },
        total: { $sum: '$rating' },
      },
    },
  ]);

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let count = 0;
  let total = 0;
  for (const row of rows) {
    distribution[row._id] = row.count;
    count += row.count;
    total += row.total;
  }

  sendSuccess(res, { average: count ? round1(total / count) : 0, count, distribution });
};

/** POST /api/reviews/:id/report (protect) {reason} */
export const reportReview = async (req, res) => {
  await collectErrors(req, [
    param('id').isMongoId().withMessage('Invalid review id.'),
    body('reason').trim().notEmpty().withMessage('Please tell us why you are reporting this.'),
  ]);

  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found.');

  // reports[] has no user field, so the reporter id is tagged in the reason (1 report per user).
  const tag = `#${String(req.user._id)}`;
  const alreadyReported = (review.reports || []).some((r) => String(r.reason || '').endsWith(tag));
  if (alreadyReported) return sendSuccess(res, review, 'You have already reported this review.');

  review.reports.push({ reason: `${String(req.body.reason).slice(0, 300)} ${tag}`, at: new Date() });
  await review.save();
  return sendSuccess(res, review, 'Report received. Our moderators will take a look.');
};

/* ------------------------------------------------------------------ admin */

/** GET /api/admin/reviews?status=&type=&search=&page=&limit= */
export const adminListReviews = async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit);
  const filter = {};

  const status = typeof req.query.status === 'string' ? req.query.status : '';
  if (status && ['pending', 'approved', 'rejected'].includes(status)) filter.status = status;

  const type = typeof req.query.type === 'string' ? req.query.type : '';
  if (type) {
    if (!REVIEW_TYPES.includes(type)) throw new ApiError(400, 'Unknown review type.', { type: 'Invalid type.' });
    filter.type = type;
  }

  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) filter.comment = new RegExp(escapeRegex(search), 'i');

  const [items, total] = await Promise.all([
    Review.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', 'name email avatar')
      .populate('food', 'name image slug')
      .lean(),
    Review.countDocuments(filter),
  ]);

  sendSuccess(res, items, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
};

/** PATCH /api/admin/reviews/:id {status, reply?} */
export const adminUpdateReview = async (req, res) => {
  await collectErrors(req, [
    param('id').isMongoId().withMessage('Invalid review id.'),
    body('status').isIn(['approved', 'rejected']).withMessage('Status must be approved or rejected.'),
    body('reply').optional({ nullable: true }).isLength({ max: 600 }).withMessage('Reply is too long.'),
  ]);

  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found.');

  const statusChanged = review.status !== req.body.status;
  review.status = req.body.status;
  if (req.body.reply !== undefined && req.body.reply !== null) review.reply = req.body.reply;
  await review.save();

  if (statusChanged && review.type === 'food' && review.food) await Review.syncFoodRating(review.food);

  sendSuccess(res, review, 'Review updated.');
};

/** DELETE /api/admin/reviews/:id */
export const adminDeleteReview = async (req, res) => {
  await collectErrors(req, [param('id').isMongoId().withMessage('Invalid review id.')]);
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found.');

  const foodId = review.type === 'food' ? review.food : null;
  await review.deleteOne();
  if (foodId) await Review.syncFoodRating(foodId);

  sendSuccess(res, null, 'Review deleted.');
};
