import mongoose from 'mongoose';
import { body } from 'express-validator';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import LoyaltyTransaction from '../models/LoyaltyTransaction.js';
import Setting from '../models/Setting.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { round2 } from '../utils/pricing.js';
import { createPaymentOrder, verifyPaymentSignature, razorpayEnabled } from '../utils/razorpay.js';
import { awardLoyalty } from './order.controller.js';

/* ----------------------------- local helpers ----------------------------- */

const PAYMENT_METHODS = ['razorpay', 'upi', 'card', 'netbanking', 'cash', 'demo'];
const PAYMENT_STATUSES = ['created', 'captured', 'failed', 'refunded'];
const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v));
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pageParam = (v, dflt = 1) => Math.max(1, parseInt(v, 10) || dflt);
const limitParam = (v, dflt = 12) => Math.min(100, Math.max(1, parseInt(v, 10) || dflt));
const money = (n) => `₹${Number(n || 0).toFixed(2)}`;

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

const notify = async (user, title, message, type = 'payment', link = '') => {
  try {
    if (!user) return;
    await Notification.create({ user, title, message, type, link });
  } catch (err) {
    console.error('notification failed:', err.message);
  }
};

const orderLink = (id) => `/orders/${id}`;

/* ============================ CREATE ORDER ============================ */

export const createOrderPayment = asyncHandler(async (req, res) => {
  await runChecks(req, [body('orderId').notEmpty().withMessage('orderId is required.')]);

  const { orderId } = req.body;
  if (!isObjectId(orderId)) throw new ApiError(404, 'Order not found.');

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (String(order.user) !== String(req.user._id)) throw new ApiError(403, 'You do not have permission for this order.');

  // payment must be pending
  if (order.paymentStatus !== 'pending') {
    throw new ApiError(409, `Payment for this order is not pending (currently ${order.paymentStatus}).`);
  }
  if (order.paymentMethod === 'cash') throw new ApiError(409, 'Cash orders do not require online payment.');

  const paymentOrder = await createPaymentOrder({
    amountInRupees: order.pricing.total,
    receipt: order.orderNumber,
    notes: { orderNumber: order.orderNumber, orderId: String(order._id) },
  });

  // upsert Payment
  const payment = await Payment.findOneAndUpdate(
    { order: order._id },
    {
      $set: {
        user: req.user._id,
        order: order._id,
        purpose: 'order',
        razorpayOrderId: paymentOrder.razorpayOrderId,
        amount: order.pricing.total,
        currency: paymentOrder.currency || 'INR',
        method: order.paymentMethod === 'cash' ? 'razorpay' : order.paymentMethod,
        status: 'created',
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return sendSuccess(res, {
    key: paymentOrder.key,
    razorpayOrderId: paymentOrder.razorpayOrderId,
    amount: paymentOrder.amount, // paise
    currency: paymentOrder.currency || 'INR',
    demo: Boolean(paymentOrder.demo),
    paymentId: payment._id,
  });
});

/* ============================ VERIFY ============================ */

export const verifyPayment = asyncHandler(async (req, res) => {
  await runChecks(req, [
    body('orderId').notEmpty().withMessage('orderId is required.'),
    body('razorpayOrderId').notEmpty().withMessage('razorpayOrderId is required.'),
    body('razorpayPaymentId').notEmpty().withMessage('razorpayPaymentId is required.'),
  ]);

  const { orderId, razorpayOrderId, razorpayPaymentId, signature, method, demoAccepted } = req.body;

  if (!isObjectId(orderId)) throw new ApiError(404, 'Order not found.');
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (String(order.user) !== String(req.user._id)) throw new ApiError(403, 'You do not have permission for this order.');

  // Payment must match this order + razorpayOrderId
  const payment = await Payment.findOne({ order: order._id, razorpayOrderId: String(razorpayOrderId) });
  if (!payment) {
    // failure path: mark any payment for the order failed
    await markFailed(order, 'Payment record not found for this order.');
    throw new ApiError(400, 'Payment verification failed: no matching payment.');
  }

  // signature verification (HMAC-SHA256) OR demo accept when gateway not configured
  const sigOk = verifyPaymentSignature({ razorpayOrderId, razorpayPaymentId, signature });
  const demoOk = !razorpayEnabled() && demoAccepted === true; // demo accept
  const verified = sigOk || demoOk;

  if (!verified) {
    payment.status = 'failed';
    await payment.save();
    if (order.paymentStatus !== 'paid') {
      order.paymentStatus = 'failed';
      await order.save();
    }
    await notify(order.user, 'Payment failed', `Payment for order ${order.orderNumber} could not be verified.`, 'payment', orderLink(order._id));
    throw new ApiError(400, 'Payment signature verification failed.');
  }

  // success
  const allowedMethod = PAYMENT_METHODS.includes(method) ? method : payment.method || 'razorpay';
  payment.status = 'captured';
  payment.razorpayPaymentId = String(razorpayPaymentId);
  if (signature) payment.signature = String(signature);
  payment.method = allowedMethod === 'cash' ? 'cash' : allowedMethod;
  await payment.save();

  order.paymentStatus = 'paid';
  order.timeline.push({ status: order.status, at: new Date(), note: 'Payment verified' });
  await order.save();

  await notify(order.user, 'Payment successful', `Payment of ${money(order.pricing.total)} for order ${order.orderNumber} was successful.`, 'payment', orderLink(order._id));

  // loyalty earn — Setting.loyaltyEarnRate + LoyaltyTransaction + user points + thanks
  await awardLoyalty(order);

  const fresh = await Order.findById(order._id);
  return sendSuccess(res, { verified: true, order: fresh }, 'Payment verified.');
});

const markFailed = async (order, note) => {
  const payment = await Payment.findOne({ order: order._id }).sort({ createdAt: -1 });
  if (payment) {
    payment.status = 'failed';
    await payment.save();
  }
  if (order.paymentStatus !== 'paid') {
    order.paymentStatus = 'failed';
    await order.save();
  }
};

/* ============================ MINE ============================ */

export const myPayments = asyncHandler(async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit, 12);

  const filter = { user: req.user._id };
  const [items, total] = await Promise.all([
    Payment.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('order', 'orderNumber status'), // populate order {orderNumber,status}
    Payment.countDocuments(filter),
  ]);

  return sendSuccess(res, items, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
});

/* ============================ ADMIN ============================ */

export const adminListPayments = asyncHandler(async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit, 12);

  const filter = {};
  if (req.query.status && PAYMENT_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (req.query.method) filter.method = req.query.method;
  if (req.query.purpose) filter.purpose = req.query.purpose;

  if (req.query.from || req.query.to) {
    filter.createdAt = {};
    if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
    if (req.query.to) {
      const to = new Date(req.query.to);
      to.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = to;
    }
  }

  const [items, total] = await Promise.all([
    Payment.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', 'name email phone')
      .populate('order'), // populate user + order
    Payment.countDocuments(filter),
  ]);

  return sendSuccess(res, items, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
});

export const adminRefundPayment = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Payment not found.');
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new ApiError(404, 'Payment not found.');

  const amount = req.body?.amount !== undefined ? Number(req.body.amount) : payment.amount;
  if (!Number.isFinite(amount) || amount < 0) fieldError('amount', 'A valid refund amount is required.');
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';

  payment.status = 'refunded';
  payment.refund = { amount, reason, status: 'processed', at: new Date() };
  await payment.save();

  // order refunded
  if (payment.order) {
    const order = await Order.findById(payment.order);
    if (order) {
      order.paymentStatus = 'refunded';
      order.timeline.push({ status: order.status, at: new Date(), note: `Refund ${money(amount)}${reason ? `: ${reason}` : ''}` });
      await order.save();
    }
  }

  await notify(payment.user, 'Refund processed', `A refund of ${money(amount)} has been processed.`, 'payment', payment.order ? orderLink(payment.order) : '');

  return sendSuccess(res, payment, 'Refund processed.');
});
