import mongoose from 'mongoose';
import { body } from 'express-validator';
import Coupon from '../models/Coupon.js';
import Order from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { couponDiscount, round2 } from '../utils/pricing.js';

/* ----------------------------- local helpers ----------------------------- */

const fieldError = (field, message) => {
  throw new ApiError(400, 'Please check the highlighted fields.', { [field]: message });
};

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v));
const COUPON_TYPES = ['percent', 'flat', 'free_item', 'free_addon'];

const parseDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const isFreebie = (coupon) => coupon.type === 'free_item' || coupon.type === 'free_addon';

const freebieInfo = (coupon) => ({
  type: coupon.type,
  name: coupon.freeItemName || (coupon.type === 'free_addon' ? 'Complimentary add-on' : 'Complimentary dish'),
  value: coupon.value,
});

const publicView = (coupon) => ({
  _id: coupon._id,
  code: coupon.code,
  title: coupon.title,
  description: coupon.description || '',
  type: coupon.type,
  value: coupon.value,
  minOrder: coupon.minOrder || 0,
  maxDiscount: coupon.maxDiscount ?? null,
  expiry: coupon.expiry,
  active: coupon.active,
});

/** Counts a user's orders that used a given coupon code. */
const usedByUserCount = async (userId, code) =>
  Order.countDocuments({ user: userId, 'coupon.code': code });

/** User has 0 paid/delivered orders. */
const hasPriorOrder = async (userId) =>
  (await Order.countDocuments({ user: userId, $or: [{ status: 'delivered' }, { paymentStatus: 'paid' }] })) > 0;

/**
 * Validates a coupon against its rules and the (optional) user, returning
 * `{ coupon, discount, freebie? }` or throwing an ApiError explaining why it is invalid.
 * Shared by /coupons/validate, /orders and /orders/quote.
 */
export const evaluateCoupon = async (code, subtotal, user = null) => {
  if (!code) return null;

  const coupon = await Coupon.findOne({ code: String(code).trim().toUpperCase() });
  if (!coupon) throw new ApiError(404, 'That coupon code does not exist.');

  if (!coupon.active) throw new ApiError(400, 'This coupon is no longer active.');
  if (coupon.expiry && coupon.expiry < new Date()) throw new ApiError(400, 'This coupon has expired.');
  if (round2(subtotal) < (coupon.minOrder || 0)) {
    throw new ApiError(400, `This coupon needs a minimum order of ₹${coupon.minOrder} — your cart total is ₹${round2(subtotal)}.`);
  }
  if ((coupon.usedCount || 0) >= (coupon.usageLimit ?? Number.MAX_SAFE_INTEGER)) {
    throw new ApiError(400, 'This coupon has reached its usage limit.');
  }

  if (user) {
    const usedByUser = await usedByUserCount(user._id, coupon.code);
    if (usedByUser >= (coupon.perUserLimit ?? 1)) {
      throw new ApiError(400, 'You have already used this coupon the maximum number of times.');
    }
    if (coupon.appliesTo === 'first_order' && (await hasPriorOrder(user._id))) {
      throw new ApiError(400, 'This coupon is valid for first-time orders only.');
    }
    if (coupon.forEmails?.length && !coupon.forEmails.includes(String(user.email || '').toLowerCase())) {
      throw new ApiError(400, 'This coupon is not valid for your account.');
    }
  }

  const result = { coupon, discount: couponDiscount(coupon, subtotal) }; // discount via utils/pricing
  if (isFreebie(coupon)) result.freebie = freebieInfo(coupon);
  return result;
};

/* -------------------------------- endpoints ------------------------------- */

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal } = req.body;
  if (!code || typeof code !== 'string' || !code.trim()) fieldError('code', 'Coupon code is required.');
  const sub = Number(subtotal);
  if (!Number.isFinite(sub) || sub < 0) fieldError('subtotal', 'A valid cart subtotal is required.');

  const { coupon, discount, freebie } = await evaluateCoupon(code, sub, req.user || null);

  const message =
    discount > 0
      ? `Coupon applied — you save ₹${discount}!`
      : isFreebie(coupon)
        ? 'Coupon applied — your complimentary item will be added to the order.'
        : 'Coupon applied.';

  const data = {
    coupon: {
      _id: coupon._id,
      code: coupon.code,
      title: coupon.title,
      type: coupon.type,
      value: coupon.value,
      minOrder: coupon.minOrder || 0,
      maxDiscount: coupon.maxDiscount ?? null,
      expiry: coupon.expiry,
    },
    discount,
    message,
  };
  if (freebie) {
    data.freebie = freebie; // free_item / free_addon info
    data.freeItem = freebie;
  }

  return sendSuccess(res, data, message);
});

export const availableCoupons = asyncHandler(async (req, res) => {
  const user = req.user;
  const now = new Date();

  const [coupons, usageAgg, priorOrders] = await Promise.all([
    Coupon.find({ active: true, expiry: { $gte: now } }).sort({ expiry: 1, createdAt: -1 }),
    Order.aggregate([
      { $match: { user: user._id, 'coupon.code': { $ne: null } } },
      { $group: { _id: '$coupon.code', n: { $sum: 1 } } },
    ]),
    Order.countDocuments({ user: user._id, $or: [{ status: 'delivered' }, { paymentStatus: 'paid' }] }),
  ]);

  const usage = new Map(usageAgg.map((r) => [String(r._id), r.n]));

  const eligible = [];
  for (const coupon of coupons) {
    if ((coupon.usedCount || 0) >= (coupon.usageLimit ?? Number.MAX_SAFE_INTEGER)) continue;
    if ((usage.get(coupon.code) || 0) >= (coupon.perUserLimit ?? 1)) continue;
    if (coupon.appliesTo === 'first_order' && priorOrders > 0) continue;
    if (coupon.forEmails?.length && !coupon.forEmails.includes(String(user.email || '').toLowerCase())) continue;

    const minOrder = coupon.minOrder || 0;
    const data = { ...publicView(coupon), discount: couponDiscount(coupon, minOrder) };
    if (isFreebie(coupon)) {
      data.freebie = freebieInfo(coupon);
      data.freeItem = data.freebie;
    }
    eligible.push(data);
  }

  return sendSuccess(res, eligible);
});

/* --------------------------------- admin --------------------------------- */

export const listCoupons = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 12));

  const filter = {};
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [{ code: rx }, { title: rx }];
  }
  if (req.query.active === 'true') filter.active = true;
  if (req.query.active === 'false') filter.active = false;

  const [items, total] = await Promise.all([
    Coupon.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Coupon.countDocuments(filter),
  ]);

  return sendSuccess(res, items, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const errors = {};
  const code = typeof req.body.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const type = req.body.type || 'percent';
  const value = Number(req.body.value);
  const expiry = parseDate(req.body.expiry);

  if (!code || !/^[A-Z0-9_-]{3,30}$/.test(code)) errors.code = 'Code must be 3–30 letters, numbers, dashes or underscores.';
  if (!title) errors.title = 'Title is required.';
  if (!COUPON_TYPES.includes(type)) errors.type = 'Invalid coupon type.';
  if (!Number.isFinite(value) || value < 0) errors.value = 'A valid value is required.';
  else if (type === 'percent' && value > 100) errors.value = 'Percent discount cannot exceed 100.';
  if (!expiry) errors.expiry = 'A valid expiry date is required.';
  else if (expiry < new Date()) errors.expiry = 'Expiry must be in the future.';

  const minOrder = req.body.minOrder !== undefined && req.body.minOrder !== '' ? Number(req.body.minOrder) : 0;
  if (!Number.isFinite(minOrder) || minOrder < 0) errors.minOrder = 'Minimum order must be 0 or more.';

  if (req.body.maxDiscount !== undefined && req.body.maxDiscount !== null && req.body.maxDiscount !== '') {
    const maxDiscount = Number(req.body.maxDiscount);
    if (!Number.isFinite(maxDiscount) || maxDiscount < 0) errors.maxDiscount = 'Max discount must be 0 or more.';
  }

  const usageLimit = req.body.usageLimit !== undefined && req.body.usageLimit !== '' ? Number(req.body.usageLimit) : undefined;
  if (usageLimit !== undefined && (!Number.isInteger(usageLimit) || usageLimit < 1)) errors.usageLimit = 'Usage limit must be at least 1.';

  const perUserLimit = req.body.perUserLimit !== undefined && req.body.perUserLimit !== '' ? Number(req.body.perUserLimit) : undefined;
  if (perUserLimit !== undefined && (!Number.isInteger(perUserLimit) || perUserLimit < 1)) errors.perUserLimit = 'Per-user limit must be at least 1.';

  if (Object.keys(errors).length) throw new ApiError(400, 'Please check the highlighted fields.', errors);

  const coupon = new Coupon({
    code,
    title,
    type,
    value,
    expiry,
    minOrder,
    description: typeof req.body.description === 'string' ? req.body.description.trim() : '',
    appliesTo: req.body.appliesTo === 'first_order' ? 'first_order' : 'all',
    freeItemName: typeof req.body.freeItemName === 'string' ? req.body.freeItemName.trim() : '',
    active: req.body.active !== false,
    forEmails: Array.isArray(req.body.forEmails) ? req.body.forEmails.map((e) => String(e).toLowerCase().trim()).filter(Boolean) : [],
  });
  if (req.body.maxDiscount !== undefined && req.body.maxDiscount !== null && req.body.maxDiscount !== '') coupon.maxDiscount = Number(req.body.maxDiscount);
  if (usageLimit !== undefined) coupon.usageLimit = usageLimit;
  if (perUserLimit !== undefined) coupon.perUserLimit = perUserLimit;

  await coupon.save();
  return sendSuccess(res, coupon, 'Coupon created.');
});

export const updateCoupon = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Coupon not found.');
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found.');

  const errors = {};
  if (req.body.code !== undefined) {
    const code = String(req.body.code).trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) errors.code = 'Code must be 3–30 letters, numbers, dashes or underscores.';
    else coupon.code = code;
  }
  if (req.body.title !== undefined) {
    const title = String(req.body.title).trim();
    if (!title) errors.title = 'Title is required.';
    else coupon.title = title;
  }
  if (req.body.type !== undefined) {
    if (!COUPON_TYPES.includes(req.body.type)) errors.type = 'Invalid coupon type.';
    else coupon.type = req.body.type;
  }
  if (req.body.value !== undefined) {
    const value = Number(req.body.value);
    if (!Number.isFinite(value) || value < 0) errors.value = 'A valid value is required.';
    else if (coupon.type === 'percent' && value > 100) errors.value = 'Percent discount cannot exceed 100.';
    else coupon.value = value;
  }
  if (req.body.expiry !== undefined) {
    const expiry = parseDate(req.body.expiry);
    if (!expiry) errors.expiry = 'A valid expiry date is required.';
    else coupon.expiry = expiry;
  }
  if (req.body.minOrder !== undefined && req.body.minOrder !== '') {
    const minOrder = Number(req.body.minOrder);
    if (!Number.isFinite(minOrder) || minOrder < 0) errors.minOrder = 'Minimum order must be 0 or more.';
    else coupon.minOrder = minOrder;
  }
  if (req.body.maxDiscount !== undefined) {
    if (req.body.maxDiscount === null || req.body.maxDiscount === '') coupon.maxDiscount = null;
    else {
      const maxDiscount = Number(req.body.maxDiscount);
      if (!Number.isFinite(maxDiscount) || maxDiscount < 0) errors.maxDiscount = 'Max discount must be 0 or more.';
      else coupon.maxDiscount = maxDiscount;
    }
  }
  if (req.body.usageLimit !== undefined && req.body.usageLimit !== '') {
    const usageLimit = Number(req.body.usageLimit);
    if (!Number.isInteger(usageLimit) || usageLimit < 1) errors.usageLimit = 'Usage limit must be at least 1.';
    else coupon.usageLimit = usageLimit;
  }
  if (req.body.perUserLimit !== undefined && req.body.perUserLimit !== '') {
    const perUserLimit = Number(req.body.perUserLimit);
    if (!Number.isInteger(perUserLimit) || perUserLimit < 1) errors.perUserLimit = 'Per-user limit must be at least 1.';
    else coupon.perUserLimit = perUserLimit;
  }
  if (Object.keys(errors).length) throw new ApiError(400, 'Please check the highlighted fields.', errors);

  if (req.body.description !== undefined) coupon.description = String(req.body.description).trim();
  if (req.body.freeItemName !== undefined) coupon.freeItemName = String(req.body.freeItemName).trim();
  if (req.body.appliesTo !== undefined) coupon.appliesTo = req.body.appliesTo === 'first_order' ? 'first_order' : 'all';
  if (req.body.active !== undefined) coupon.active = Boolean(req.body.active);
  if (Array.isArray(req.body.forEmails)) coupon.forEmails = req.body.forEmails.map((e) => String(e).toLowerCase().trim()).filter(Boolean);

  await coupon.save();
  return sendSuccess(res, coupon, 'Coupon updated.');
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Coupon not found.');
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found.');
  await Coupon.deleteOne({ _id: coupon._id });
  return sendSuccess(res, null, 'Coupon deleted.');
});
