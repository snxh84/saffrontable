import mongoose from 'mongoose';
import { body } from 'express-validator';
import User from '../models/User.js';
import FoodItem from '../models/FoodItem.js';
import Order from '../models/Order.js';
import Reservation from '../models/Reservation.js';
import EventBooking from '../models/EventBooking.js';
import Review from '../models/Review.js';
import LoyaltyTransaction from '../models/LoyaltyTransaction.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { round2 } from '../utils/pricing.js';

/* ----------------------------- local helpers ----------------------------- */

const MAX_ADDRESSES = 6;
const SPICE = ['mild', 'medium', 'hot'];
const LANGS = ['en', 'hi'];
const ACTIVE_ORDER_EXCLUDE = ['delivered', 'cancelled', 'rejected'];

const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v));

const fieldError = (field, message) => {
  throw new ApiError(400, 'Please check the highlighted fields.', { [field]: message });
};

/** Runs express-validator chains, collecting field errors into one ApiError. */
const runChecks = async (req, checks) => {
  const errors = {};
  for (const check of checks) {
    const result = await check.run(req);
    if (result.isEmpty()) continue;
    for (const err of result.array()) {
      const field = err.path || err.param || 'field';
      if (!errors[field]) errors[field] = err.msg;
    }
  }
  if (Object.keys(errors).length) throw new ApiError(400, 'Please check the highlighted fields.', errors);
};

const addressChecks = (req, { requireAll = false } = {}) => {
  const opt = requireAll ? (c) => c : (c) => c.optional({ checkFalsy: true });
  return [
    opt(body('line1')).trim().notEmpty().withMessage('Address line is required.'),
    opt(body('city')).trim().notEmpty().withMessage('City is required.'),
    body('label').optional({ checkFalsy: true }).trim().isLength({ max: 60 }).withMessage('Label is too long.'),
    body('line2').optional({ checkFalsy: true }).trim(),
    body('state').optional({ checkFalsy: true }).trim(),
    body('zip').optional({ checkFalsy: true }).trim().matches(/^[0-9A-Za-z -]{4,10}$/).withMessage('Invalid pincode.'),
    body('phone').optional({ checkFalsy: true }).trim().matches(/^[+\d][\d\s-]{7,15}$/).withMessage('Please enter a valid phone number.'),
    body('isDefault').optional().isBoolean().withMessage('isDefault must be a boolean.'),
  ];
};

const pickAddressFields = (src) => ({
  label: typeof src.label === 'string' && src.label.trim() ? src.label.trim() : 'Home',
  line1: String(src.line1 || '').trim(),
  line2: typeof src.line2 === 'string' ? src.line2.trim() : '',
  city: String(src.city || '').trim(),
  state: typeof src.state === 'string' ? src.state.trim() : '',
  zip: typeof src.zip === 'string' ? src.zip.trim() : '',
  phone: typeof src.phone === 'string' ? src.phone.trim() : '',
  isDefault: src.isDefault === true || src.isDefault === 'true',
});

/* -------------------------------- addresses ------------------------------- */

export const listAddresses = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  return sendSuccess(res, { addresses: user.addresses });
});

export const addAddress = asyncHandler(async (req, res) => {
  await runChecks(req, addressChecks(req, { requireAll: true }));

  const user = await User.findById(req.user._id);
  if (user.addresses.length >= MAX_ADDRESSES) throw new ApiError(400, `You can save at most ${MAX_ADDRESSES} addresses.`);

  const address = pickAddressFields(req.body);
  const isFirst = user.addresses.length === 0;
  if (isFirst || address.isDefault) {
    user.addresses.forEach((a) => { a.isDefault = false; }); // unset others
    address.isDefault = true;
  }

  user.addresses.push(address);
  await user.save();
  return sendSuccess(res, { addresses: user.addresses }, 'Address added.', undefined, 201);
});

export const updateAddress = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Address not found.');
  await runChecks(req, addressChecks(req, { requireAll: false }));

  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.id);
  if (!address) throw new ApiError(404, 'Address not found.');

  const patch = pickAddressFields({ ...address.toObject(), ...req.body });
  // only override fields explicitly provided
  for (const key of ['label', 'line1', 'line2', 'city', 'state', 'zip', 'phone']) {
    if (req.body[key] !== undefined) address[key] = patch[key];
  }
  if (req.body.isDefault !== undefined) {
    const makeDefault = req.body.isDefault === true || req.body.isDefault === 'true';
    if (makeDefault) {
      user.addresses.forEach((a) => { a.isDefault = false; });
      address.isDefault = true;
    } else {
      address.isDefault = false;
      // ensure at least one default remains
      if (!user.addresses.some((a) => a.isDefault && String(a._id) !== String(address._id)) && user.addresses.length) {
        // leave it unset; caller may re-mark another
      }
    }
  }

  await user.save();
  return sendSuccess(res, { addresses: user.addresses }, 'Address updated.');
});

export const deleteAddress = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Address not found.');

  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.id);
  if (!address) throw new ApiError(404, 'Address not found.');

  const wasDefault = address.isDefault;
  address.deleteOne();

  // on delete promote next when no default remains
  if (wasDefault && user.addresses.length && !user.addresses.some((a) => a.isDefault)) {
    user.addresses[0].isDefault = true;
  }

  await user.save();
  return sendSuccess(res, { addresses: user.addresses }, 'Address removed.');
});

/* -------------------------------- favorites ------------------------------- */

export const toggleFavorite = asyncHandler(async (req, res) => {
  const { foodId } = req.params;
  if (!isObjectId(foodId)) throw new ApiError(404, 'Dish not found.');

  const food = await FoodItem.findById(foodId);
  if (!food) throw new ApiError(404, 'Dish not found.');

  const user = await User.findById(req.user._id);
  const id = new mongoose.Types.ObjectId(foodId);
  const has = user.favorites.some((f) => String(f) === String(id));
  if (has) user.favorites = user.favorites.filter((f) => String(f) !== String(id));
  else user.favorites.push(id);

  await user.save();
  return sendSuccess(res, { favorites: user.favorites }, has ? 'Removed from favorites.' : 'Added to favorites.');
});

export const listFavorites = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'favorites',
    select: '_id name slug price discountedPrice image isVeg category',
    populate: { path: 'category', select: '_id name slug' },
  });
  return sendSuccess(res, user.favorites);
});

/* -------------------------------- preferences ------------------------------- */

export const updatePreferences = asyncHandler(async (req, res) => {
  await runChecks(req, [
    body('vegOnly').optional().isBoolean().withMessage('vegOnly must be a boolean.'),
    body('spicePreference').optional().isIn(SPICE).withMessage('Invalid spice preference.'),
    body('language').optional().isIn(LANGS).withMessage('Invalid language.'),
  ]);

  const user = await User.findById(req.user._id);
  if (req.body.vegOnly !== undefined) user.preferences.vegOnly = req.body.vegOnly === true || req.body.vegOnly === 'true';
  if (req.body.spicePreference !== undefined) user.preferences.spicePreference = req.body.spicePreference;
  if (req.body.language !== undefined) user.preferences.language = req.body.language;
  await user.save();

  return sendSuccess(res, { preferences: user.preferences }, 'Preferences updated.');
});

/* -------------------------------- dashboard ------------------------------- */

export const dashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const uid = new mongoose.Types.ObjectId(String(userId));

  const [ordersTotal, ordersDelivered, activeOrders, spendAgg, reservationsAgg, eventsAgg, reviews, user] = await Promise.all([
    Order.countDocuments({ user: userId }),
    Order.countDocuments({ user: userId, status: 'delivered' }),
    Order.countDocuments({ user: userId, status: { $nin: ACTIVE_ORDER_EXCLUDE } }),
    Order.aggregate([
      { $match: { user: uid, $or: [{ status: 'delivered' }, { paymentStatus: 'paid' }] } },
      { $group: { _id: null, spend: { $sum: '$pricing.total' } } },
    ]),
    Reservation.aggregate([
      { $match: { user: uid } },
      { $group: { _id: null, total: { $sum: 1 }, pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } }, confirmed: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } } } },
    ]),
    EventBooking.aggregate([
      { $match: { user: uid } },
      { $group: { _id: null, total: { $sum: 1 }, pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } } } },
    ]),
    Review.countDocuments({ user: userId }),
    User.findById(userId).select('loyaltyPoints addresses favorites'),
  ]);

  const r = reservationsAgg[0] || { total: 0, pending: 0, confirmed: 0 };
  const e = eventsAgg[0] || { total: 0, pending: 0 };

  const data = {
    orders: { total: ordersTotal, active: activeOrders, delivered: ordersDelivered },
    reservations: { total: r.total || 0, pending: r.pending || 0, confirmed: r.confirmed || 0 },
    events: { total: e.total || 0, pending: e.pending || 0 },
    reviews,
    loyaltyPoints: user?.loyaltyPoints || 0,
    spend: round2(spendAgg[0]?.spend || 0),
    addresses: user?.addresses?.length || 0,
    favoritesCount: user?.favorites?.length || 0,
  };

  return sendSuccess(res, data);
});

/* --------------------------------- loyalty ------------------------------- */

export const loyalty = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('loyaltyPoints');
  const transactions = await LoyaltyTransaction.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50); // newest 50
  return sendSuccess(res, { points: user?.loyaltyPoints || 0, transactions });
});
