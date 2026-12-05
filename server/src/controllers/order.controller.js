import mongoose from 'mongoose';
import { body } from 'express-validator';
import Order from '../models/Order.js';
import FoodItem from '../models/FoodItem.js';
import Cart from '../models/Cart.js';
import Coupon from '../models/Coupon.js';
import Payment from '../models/Payment.js';
import Setting from '../models/Setting.js';
import Notification from '../models/Notification.js';
import LoyaltyTransaction from '../models/LoyaltyTransaction.js';
import Review from '../models/Review.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { unitPrice, lineTotal, computePricing, round2 } from '../utils/pricing.js';
import { createPaymentOrder } from '../utils/razorpay.js';
import { matchCustomizations, matchAddOns, repriceOptions, lineKey, refreshCart } from './cart.controller.js';
import { evaluateCoupon } from './coupon.controller.js';

/* ----------------------------- local helpers ----------------------------- */

const ORDER_TYPES = ['delivery', 'pickup', 'dinein'];
const PAYMENT_METHODS = ['razorpay', 'upi', 'card', 'netbanking', 'cash'];
const MAX_QTY = 50;

const STATUSES = ['placed', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled', 'rejected'];
const PAYMENT_STATUSES = ['pending', 'cod_pending', 'paid', 'failed', 'refunded'];
const TERMINAL = ['delivered', 'cancelled', 'rejected'];

/** Linear fulfillment flow; forward progress (incl. skipping steps) allowed, no backward moves. */
const FLOW = ['placed', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered'];

/** Validate an admin status transition. */
const canTransition = (from, to) => {
  if (from === to) return false; // no-op
  if (TERMINAL.includes(from)) return false; // terminal states locked
  if (to === 'cancelled') return true; // admin may cancel a non-terminal order
  if (to === 'rejected') return from === 'placed' || from === 'confirmed';
  const fi = FLOW.indexOf(from);
  const ti = FLOW.indexOf(to);
  if (fi === -1 || ti === -1) return false;
  return ti > fi;
};

const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v));
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pageParam = (v, dflt = 1) => Math.max(1, parseInt(v, 10) || dflt);
const limitParam = (v, dflt = 12) => Math.min(100, Math.max(1, parseInt(v, 10) || dflt));
const round = round2;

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

const notify = async (user, title, message, type = 'order', link = '') => {
  try {
    if (!user) return;
    await Notification.create({ user, title, message, type, link });
  } catch (err) {
    console.error('notification failed:', err.message);
  }
};

/* ------------------------------ pricing core ------------------------------ */

/**
 * Validates raw items against the DB and builds server-priced snapshots.
 * Never trusts client-supplied prices. Rejects unknown options + unavailable dishes.
 */
const resolveOrderItems = async (rawItems) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new ApiError(400, 'Please check the highlighted fields.', { items: 'At least one item is required.' });
  }

  const items = [];
  for (const raw of rawItems) {
    const foodId = raw?.foodId ?? raw?.food;
    if (!foodId || !isObjectId(foodId)) fieldError('items', 'A valid foodId is required for every item.');

    const qty = raw?.qty === undefined || raw?.qty === null ? 1 : Number(raw.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) fieldError('qty', `Quantity must be between 1 and ${MAX_QTY}.`);

    const food = await FoodItem.findById(foodId);
    if (!food) throw new ApiError(400, 'A dish in your order could not be found. Please refresh the menu.');
    if (!food.isAvailable) throw new ApiError(400, `${food.name} is currently unavailable.`);

    const customizations = matchCustomizations(food, Array.isArray(raw?.customizations) ? raw.customizations : []);
    const addOns = matchAddOns(food, Array.isArray(raw?.addOns) ? raw.addOns : []);
    const instructions = typeof raw?.instructions === 'string' ? raw.instructions.trim().slice(0, 300) : '';

    const base = Number(food.discountedPrice || food.price) || 0; // effective price from DB only
    const price = unitPrice({ price: base, customizations, addOns });
    const total = lineTotal({ price: base, customizations, addOns, qty });

    items.push({
      food: food._id,
      name: food.name,
      image: food.image || '',
      isVeg: food.isVeg,
      price,
      qty,
      customizations,
      addOns,
      instructions,
      lineTotal: total,
    });
  }
  return items;
};

const pricingView = (p) => ({
  subtotal: round(p.subtotal),
  discount: round(p.discount),
  gst: round(p.gst),
  serviceCharge: round(p.serviceCharge),
  deliveryFee: round(p.deliveryFee),
  total: round(p.total),
});

/** Computes full pricing for resolved items + optional coupon, using live Settings. */
const priceOrder = async ({ items, couponCode, orderType, user }) => {
  const settings = await Setting.get();
  const subtotal = round(items.reduce((s, i) => s + i.lineTotal, 0));

  let couponResult = null;
  if (couponCode) couponResult = await evaluateCoupon(couponCode, subtotal, user || null);
  const discount = couponResult ? couponResult.discount : 0;

  const pricing = computePricing({
    subtotal,
    discount,
    orderType,
    settings: {
      gstRate: settings.gstRate,
      serviceChargeRate: settings.serviceChargeRate,
      deliveryFee: settings.deliveryFee,
    },
  });

  const coupon = couponResult
    ? { code: couponResult.coupon.code, discount: round(couponResult.discount), title: couponResult.coupon.title || null }
    : null;

  return { settings, pricing, coupon, couponDoc: couponResult?.coupon || null, freebie: couponResult?.freebie || null };
};

/* ------------------------------ loyalty ------------------------------ */

/** Awards loyalty points once per order. points = floor(total * loyaltyEarnRate / 100). */
export const awardLoyalty = async (order) => {
  try {
    if (!order?.user) return;
    const orderId = order._id;
    // already awarded for this order?
    const existing = await LoyaltyTransaction.findOne({ user: order.user, order: orderId, type: 'earn' });
    if (existing) return;

    const settings = await Setting.get();
    const rate = Number(settings.loyaltyEarnRate);
    const earnRate = Number.isFinite(rate) ? rate : 5;
    const points = Math.floor((Number(order.pricing?.total || 0) * earnRate) / 100);
    if (points <= 0) return;

    const user = await User.findById(order.user);
    if (!user) return;
    user.loyaltyPoints = (user.loyaltyPoints || 0) + points;
    await user.save();

    await LoyaltyTransaction.create({
      user: user._id,
      points,
      type: 'earn',
      reason: `Order ${order.orderNumber} — ${points} points earned`,
      balanceAfter: user.loyaltyPoints,
      order: orderId,
    });

    await notify(
      user._id,
      'Loyalty points earned',
      `You earned ${points} loyalty points on order ${order.orderNumber}.`,
      'payment',
      `/orders/${orderId}`
    );
  } catch (err) {
    console.error('loyalty award failed:', err.message);
  }
};

/* ------------------------------ order snapshot ------------------------------ */

const orderLink = (id) => `/orders/${id}`;

/* ================================ QUOTE ================================ */

export const quote = asyncHandler(async (req, res) => {
  const orderType = ORDER_TYPES.includes(req.body?.orderType) ? req.body.orderType : 'pickup';

  const items = await resolveOrderItems(req.body?.items);
  const { pricing, coupon, freebie } = await priceOrder({
    items,
    couponCode: req.body?.couponCode,
    orderType,
    user: req.user || null,
  });

  const data = { pricing: pricingView(pricing), items };
  if (coupon) data.coupon = coupon;
  if (freebie) data.freebie = freebie;
  return sendSuccess(res, data);
});

/* ============================= CREATE ORDER ============================= */

export const createOrder = asyncHandler(async (req, res) => {
  await runChecks(req, [
    body('customer').isObject().withMessage('Customer details are required.'),
    body('customer.name').trim().notEmpty().withMessage('Name is required.'),
    body('customer.phone').trim().notEmpty().withMessage('Phone is required.'),
    body('customer.email').trim().notEmpty().withMessage('Email is required.').isEmail().withMessage('Please enter a valid email.'),
    body('orderType').notEmpty().isIn(ORDER_TYPES).withMessage('Order type must be delivery, pickup or dinein.'),
    body('paymentMethod').notEmpty().isIn(PAYMENT_METHODS).withMessage('Invalid payment method.'),
    body('items').isArray({ min: 1 }).withMessage('At least one item is required.'),
  ]);

  const {
    customer,
    orderType,
    items: rawItems,
    address,
    pickupTime,
    scheduledAt,
    couponCode,
    paymentMethod,
    instructions,
    tableNumber,
    guests,
  } = req.body;

  // server-priced snapshots, validate availability + price against DB
  const items = await resolveOrderItems(rawItems);
  const { settings, pricing, coupon, couponDoc } = await priceOrder({ items, couponCode, orderType, user: req.user });

  // minimum order value (subtotal before discounts/taxes)
  const minOrderValue = Number(settings.minOrderValue) || 0;
  if (pricing.subtotal < minOrderValue) {
    throw new ApiError(400, `Minimum order value is ₹${minOrderValue}. Add ₹${round(minOrderValue - pricing.subtotal)} more.`, {
      items: `Minimum order value is ₹${minOrderValue}.`,
    });
  }

  const isCash = paymentMethod === 'cash';
  const order = new Order({
    user: req.user._id,
    customer: {
      name: String(customer.name).trim(),
      phone: String(customer.phone).trim(),
      email: String(customer.email).trim().toLowerCase(),
    },
    orderType,
    status: 'placed',
    paymentStatus: isCash ? 'cod_pending' : 'pending',
    paymentMethod,
    items,
    address: orderType === 'delivery' && address ? sanitizeAddress(address) : undefined,
    pickupTime: pickupTime ? String(pickupTime) : '',
    scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
    tableNumber: tableNumber ? String(tableNumber) : '',
    guests: Number.isFinite(Number(guests)) ? Number(guests) : 0,
    instructions: typeof instructions === 'string' ? instructions.trim().slice(0, 500) : '',
    coupon: coupon || { code: null, discount: 0, title: null },
    pricing: pricingView(pricing),
    timeline: [{ status: 'placed', at: new Date() }], // timeline[placed]
  });

  await order.save();

  // record coupon usage
  if (couponDoc) await Coupon.updateOne({ _id: couponDoc._id }, { $inc: { usedCount: 1 } });

  const data = { order };

  if (isCash) {
    // cash → cod_pending, NO payment record created
  } else {
    // create Payment(status created) + gateway order
    const paymentOrder = await createPaymentOrder({
      amountInRupees: order.pricing.total,
      receipt: order.orderNumber,
      notes: { orderNumber: order.orderNumber, orderId: String(order._id) },
    });

    const payment = await Payment.create({
      user: req.user._id,
      order: order._id,
      purpose: 'order',
      razorpayOrderId: paymentOrder.razorpayOrderId,
      amount: order.pricing.total,
      currency: paymentOrder.currency || 'INR',
      method: paymentMethod,
      status: 'created',
    });

    order.paymentStatus = 'pending';
    await order.save();

    data.payment = {
      key: paymentOrder.key,
      razorpayOrderId: paymentOrder.razorpayOrderId,
      amount: paymentOrder.amount, // paise
      currency: paymentOrder.currency || 'INR',
      demo: Boolean(paymentOrder.demo),
      paymentId: payment._id,
    };
  }

  // clear user's cart
  await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });

  await notify(
    req.user._id,
    'Order placed',
    `Your order ${order.orderNumber} has been placed. Total ₹${order.pricing.total}.`,
    'order',
    orderLink(order._id)
  );

  return sendSuccess(res, data, 'Order placed successfully.', undefined, 201);
});

const sanitizeAddress = (a) => ({
  label: a.label ? String(a.label) : undefined,
  line1: a.line1 ? String(a.line1) : undefined,
  line2: a.line2 ? String(a.line2) : undefined,
  city: a.city ? String(a.city) : undefined,
  state: a.state ? String(a.state) : undefined,
  zip: a.zip ? String(a.zip) : undefined,
  phone: a.phone ? String(a.phone) : undefined,
});

/* ============================= LIST / GET ============================= */

export const listMine = asyncHandler(async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit, 12);
  const filter = { user: req.user._id };
  if (req.query.status && STATUSES.includes(req.query.status)) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Order.countDocuments(filter),
  ]);

  return sendSuccess(res, items, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
});

export const getOrder = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Order not found.');
  const order = await Order.findById(req.params.id).populate('user', 'name email phone');
  if (!order) throw new ApiError(404, 'Order not found.');

  const isOwner = order.user && String(order.user._id || order.user) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) throw new ApiError(403, 'You do not have permission to view this order.');

  return sendSuccess(res, order);
});

/* ============================= CANCEL ============================= */

export const cancelOrder = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Order not found.');
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  const isOwner = String(order.user) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) throw new ApiError(403, 'You do not have permission to cancel this order.');

  if (!['placed', 'confirmed'].includes(order.status)) {
    throw new ApiError(400, `Order cannot be cancelled once it is ${order.status}.`);
  }

  const reason = typeof req.body?.reason === 'string' && req.body.reason.trim() ? req.body.reason.trim().slice(0, 300) : 'Cancelled by customer';
  const wasPaid = order.paymentStatus === 'paid';
  const at = new Date();

  order.status = 'cancelled';
  order.cancellation = { reason, at, by: isAdmin ? 'admin' : 'customer' };
  order.timeline.push({ status: 'cancelled', at, note: wasPaid ? `${reason} — refund pending admin processing` : reason });
  await order.save();

  await notify(order.user, 'Order cancelled', `Your order ${order.orderNumber} was cancelled. Reason: ${reason}`, 'order', orderLink(order._id));

  if (wasPaid) {
    // refund flagged for admin — order paymentStatus left as-is pending admin action
    await notify(
      order.user,
      'Refund pending',
      `Your paid order ${order.orderNumber} was cancelled. A refund is pending admin processing.`,
      'payment',
      orderLink(order._id)
    );
  }

  return sendSuccess(res, order, wasPaid ? 'Order cancelled. A refund is pending admin processing.' : 'Order cancelled.');
});

/* ============================= REORDER ============================= */

export const reorder = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Order not found.');
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (String(order.user) !== String(req.user._id)) throw new ApiError(403, 'You can only reorder your own orders.');

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = new Cart({ user: req.user._id, items: [] });

  for (const item of order.items) {
    const food = await FoodItem.findById(item.food);
    if (!food || !food.isAvailable) continue; // only available items re-added

    const { customizations, addOns } = repriceOptions(food, item.customizations, item.addOns); // re-resolve vs current food
    const base = Number(food.discountedPrice || food.price) || 0;
    const price = unitPrice({ price: base, customizations, addOns });
    const note = (item.instructions || '').trim();
    const key = lineKey(food._id, customizations, addOns, note);

    const existing = cart.items.find((i) => lineKey(i.food, i.customizations, i.addOns, i.instructions) === key);
    if (existing) {
      existing.qty = Math.min(existing.qty + (item.qty || 1), MAX_QTY);
      existing.price = price;
    } else {
      cart.items.push({
        food: food._id,
        name: food.name,
        image: food.image || '',
        isVeg: food.isVeg,
        price,
        qty: Math.min(item.qty || 1, MAX_QTY),
        customizations,
        addOns,
        instructions: note,
      });
    }
  }

  await cart.save();
  const payload = await refreshCart(req.user);
  return sendSuccess(res, payload, 'Items added back to your cart.');
});

/* ============================= CAN REVIEW ============================= */

export const canReview = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) return sendSuccess(res, { canReview: false });
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  const isOwner = String(order.user) === String(req.user._id);
  let canReview = false;
  if (isOwner && order.status === 'delivered' && !order.reviewed) {
    const existing = await Review.findOne({ user: req.user._id, order: order._id });
    canReview = !existing;
  }
  return sendSuccess(res, { canReview });
});

/* ============================= INVOICE ============================= */

export const invoiceHTML = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Order not found.');
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  const isOwner = String(order.user) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) throw new ApiError(403, 'You do not have permission to view this invoice.');

  const settings = await Setting.get();
  const html = renderInvoice(order, settings);
  res.set('Content-Type', 'text/html; charset=utf-8');
  return res.send(html);
});

const money = (n) => `₹${Number(n || 0).toFixed(2)}`;
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const renderInvoice = (order, settings) => {
  const restaurantName = esc(settings?.restaurantName || 'The Saffron Table');
  const lines = order.items
    .map(
      (i) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #EADFCF">
          <strong>${esc(i.name)}</strong>
          ${i.customizations?.length ? `<div style="color:#6b5c4e;font-size:12px">${i.customizations.map((c) => `${esc(c.group)}: ${esc(c.label)}`).join(', ')}</div>` : ''}
          ${i.addOns?.length ? `<div style="color:#6b5c4e;font-size:12px">Add-ons: ${i.addOns.map((a) => esc(a.name)).join(', ')}</div>` : ''}
          ${i.instructions ? `<div style="color:#6b5c4e;font-size:12px">Note: ${esc(i.instructions)}</div>` : ''}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #EADFCF;text-align:center">${i.qty}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #EADFCF;text-align:right">${money(i.price)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #EADFCF;text-align:right">${money(i.lineTotal)}</td>
      </tr>`
    )
    .join('');

  const addr = order.address
    ? [order.address.line1, order.address.line2, order.address.city, order.address.state, order.address.zip].filter(Boolean).map(esc).join(', ')
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Invoice ${esc(order.invoiceNumber || order.orderNumber)}</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; color:#1B1410; background:#FBF7F0; margin:0; padding:32px; }
  .sheet { max-width:760px; margin:auto; background:#fff; border:1px solid #EADFCF; border-radius:16px; overflow:hidden; }
  .brand { background:#100C09; color:#FBF7F0; padding:24px 32px; }
  .brand .eyebrow { color:#E0A126; letter-spacing:4px; font-size:11px; text-transform:uppercase; }
  .brand h1 { margin:4px 0 0; font-size:24px; }
  .body { padding:28px 32px; }
  table { width:100%; border-collapse:collapse; margin-top:18px; font-size:14px; }
  th { text-align:left; background:#F5EFE5; padding:10px 12px; }
  .totals { margin-top:18px; margin-left:auto; width:280px; font-size:14px; }
  .totals td { padding:6px 0; }
  .totals .grand { font-size:18px; font-weight:bold; border-top:2px solid #E0A126; padding-top:10px; }
  .meta { display:flex; justify-content:space-between; flex-wrap:wrap; gap:16px; margin-bottom:8px; font-size:13px; color:#6b5c4e; }
  .badge { display:inline-block; padding:3px 12px; border-radius:999px; background:#F5EFE5; color:#1B1410; font-size:12px; }
  @media print { body { background:#fff; padding:0; } .sheet { border:0; } }
</style>
</head>
<body>
  <div class="sheet">
    <div class="brand">
      <div class="eyebrow">${restaurantName}</div>
      <h1>Invoice</h1>
    </div>
    <div class="body">
      <div class="meta">
        <div>
          <div><strong>${esc(order.customer?.name || '')}</strong></div>
          <div>${esc(order.customer?.email || '')}</div>
          <div>${esc(order.customer?.phone || '')}</div>
          ${addr ? `<div>${addr}</div>` : ''}
        </div>
        <div style="text-align:right">
          <div>Invoice: <strong>${esc(order.invoiceNumber || '')}</strong></div>
          <div>Order: <strong>${esc(order.orderNumber || '')}</strong></div>
          <div>Date: ${new Date(order.createdAt).toLocaleString('en-IN')}</div>
          <div>Order type: ${esc(order.orderType)}</div>
        </div>
      </div>
      <div>
        <span class="badge">Status: ${esc(order.status)}</span>
        <span class="badge">Payment: ${esc(order.paymentStatus)} (${esc(order.paymentMethod)})</span>
      </div>
      <table>
        <thead><tr><th>Item</th><th style="text-align:center">Qty</th><th style="text-align:right">Unit</th><th style="text-align:right">Total</th></tr></thead>
        <tbody>${lines}</tbody>
      </table>
      <table class="totals">
        <tr><td>Subtotal</td><td style="text-align:right">${money(order.pricing.subtotal)}</td></tr>
        <tr><td>Discount${order.coupon?.code ? ` (${esc(order.coupon.code)})` : ''}</td><td style="text-align:right">− ${money(order.pricing.discount)}</td></tr>
        <tr><td>GST</td><td style="text-align:right">${money(order.pricing.gst)}</td></tr>
        <tr><td>Service charge</td><td style="text-align:right">${money(order.pricing.serviceCharge)}</td></tr>
        <tr><td>Delivery fee</td><td style="text-align:right">${money(order.pricing.deliveryFee)}</td></tr>
        <tr class="grand"><td>Total</td><td style="text-align:right">${money(order.pricing.total)}</td></tr>
      </table>
    </div>
  </div>
</body>
</html>`;
};

/* ============================= ADMIN ============================= */

export const adminListOrders = asyncHandler(async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit, 12);

  const filter = {};
  if (req.query.status && STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (req.query.orderType && ORDER_TYPES.includes(req.query.orderType)) filter.orderType = req.query.orderType;
  if (req.query.paymentStatus && PAYMENT_STATUSES.includes(req.query.paymentStatus)) filter.paymentStatus = req.query.paymentStatus;

  if (req.query.from || req.query.to) {
    filter.createdAt = {};
    if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
    if (req.query.to) {
      const to = new Date(req.query.to);
      to.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = to;
    }
  }

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [
      { orderNumber: rx },
      { invoiceNumber: rx },
      { 'customer.name': rx },
      { 'customer.email': rx },
      { 'customer.phone': rx },
    ];
  }

  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), // newest first
    Order.countDocuments(filter),
  ]);

  return sendSuccess(res, items, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
});

export const adminUpdateStatus = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Order not found.');
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  const next = req.body?.status;
  if (!STATUSES.includes(next)) fieldError('status', 'Invalid order status.');

  if (next === order.status) throw new ApiError(400, `Order is already ${next}.`);
  if (!canTransition(order.status, next)) {
    throw new ApiError(400, `Cannot change status from ${order.status} to ${next}.`);
  }

  order.status = next;
  order.timeline.push({ status: next, at: new Date(), note: req.body?.note ? String(req.body.note) : undefined });
  await order.save();

  await notify(order.user, `Order ${next.replace(/_/g, ' ')}`, `Your order ${order.orderNumber} is now ${next.replace(/_/g, ' ')}.`, 'order', orderLink(order._id));

  if (next === 'delivered') {
    // cod_pending → paid + Payment captured (cash)
    if (order.paymentStatus === 'cod_pending') {
      order.paymentStatus = 'paid';
      await order.save();
      await Payment.create({
        user: order.user,
        order: order._id,
        purpose: 'order',
        amount: order.pricing.total,
        currency: 'INR',
        method: 'cash',
        status: 'captured', // Payment captured cash
      });
      await notify(order.user, 'Payment received', `Cash payment for order ${order.orderNumber} has been recorded.`, 'payment', orderLink(order._id));
    }
    await awardLoyalty(order); // loyalty earn via Setting.loyaltyEarnRate + LoyaltyTransaction + Notification
  }

  return sendSuccess(res, order, `Order status updated to ${next}.`);
});

export const adminUpdatePayment = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Order not found.');
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  const paymentStatus = req.body?.paymentStatus;
  if (!PAYMENT_STATUSES.includes(paymentStatus)) fieldError('paymentStatus', 'Invalid payment status.');

  order.paymentStatus = paymentStatus;
  await order.save();

  // mirror onto the payment record
  const payment = await Payment.findOne({ order: order._id }).sort({ createdAt: -1 });
  if (payment) {
    if (paymentStatus === 'paid') payment.status = 'captured';
    else if (paymentStatus === 'refunded') payment.status = 'refunded';
    else if (paymentStatus === 'failed') payment.status = 'failed';
    else if (paymentStatus === 'pending' || paymentStatus === 'cod_pending') payment.status = 'created';
    await payment.save();
  }

  await notify(order.user, 'Payment update', `Payment status for order ${order.orderNumber} is now ${paymentStatus}.`, 'payment', orderLink(order._id));
  return sendSuccess(res, order, `Payment status updated to ${paymentStatus}.`);
});

export const adminRefundOrder = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw new ApiError(404, 'Order not found.');
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  const amount = req.body?.amount !== undefined ? Number(req.body.amount) : order.pricing.total;
  if (!Number.isFinite(amount) || amount < 0) fieldError('amount', 'A valid refund amount is required.');
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';

  order.paymentStatus = 'refunded';
  order.timeline.push({ status: order.status, at: new Date(), note: `Refund ${money(amount)}${reason ? `: ${reason}` : ''}` });
  await order.save();

  const payment = await Payment.findOne({ order: order._id, status: { $in: ['captured', 'created'] } }).sort({ createdAt: -1 });
  if (payment) {
    payment.status = 'refunded';
    payment.refund = { amount, reason, status: 'processed', at: new Date() };
    await payment.save();
  } else {
    await Payment.create({
      user: order.user,
      order: order._id,
      purpose: 'order',
      amount: order.pricing.total,
      currency: 'INR',
      method: order.paymentMethod === 'cash' ? 'cash' : 'razorpay',
      status: 'refunded',
      refund: { amount, reason, status: 'processed', at: new Date() },
    });
  }

  await notify(order.user, 'Refund processed', `A refund of ${money(amount)} for order ${order.orderNumber} has been processed.`, 'payment', orderLink(order._id));
  return sendSuccess(res, order, 'Refund processed.');
});
