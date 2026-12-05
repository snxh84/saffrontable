import { body, param } from 'express-validator';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Reservation from '../models/Reservation.js';
import EventBooking from '../models/EventBooking.js';
import Review from '../models/Review.js';
import ContactMessage from '../models/ContactMessage.js';
import Payment from '../models/Payment.js';
import FoodItem from '../models/FoodItem.js';
import Category from '../models/Category.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';

const ORDER_STATUSES = ['placed', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled', 'rejected'];
const PAID = 'paid';
const EXPORT_ENTITIES = ['orders', 'customers', 'reservations', 'events', 'payments', 'reviews', 'messages'];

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

const pad = (n) => String(n).padStart(2, '0');
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pageParam = (v, dflt = 1) => Math.max(1, parseInt(v, 10) || dflt);
const limitParam = (v, dflt = 12) => Math.min(100, Math.max(1, parseInt(v, 10) || dflt));
const toBool = (v, dflt = false) => {
  if (v === undefined || v === null || v === '') return dflt;
  if (typeof v === 'boolean') return v;
  return ['true', '1', 'on', 'yes'].includes(String(v).toLowerCase());
};

const dayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const endOfDay = (d) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; };

const orderTotal = (o) => Number(o?.pricing?.total) || 0;

/* ------------------------------------------------------------------ shared computations */

/** Revenue + counts per food category from a list of paid orders. */
async function salesByCategoryFrom(orders) {
  const foodIds = new Set();
  for (const o of orders) for (const i of o.items || []) if (i.food) foodIds.add(String(i.food));

  const foods = foodIds.size
    ? await FoodItem.find({ _id: { $in: [...foodIds] } }).select('category').lean()
    : [];
  const foodCat = new Map(foods.map((f) => [String(f._id), String(f.category || '')]));

  const catIds = [...new Set(foods.map((f) => String(f.category || '')).filter(Boolean))];
  const cats = catIds.length ? await Category.find({ _id: { $in: catIds } }).select('name').lean() : [];
  const catName = new Map(cats.map((c) => [String(c._id), c.name]));

  const byName = new Map();
  for (const o of orders) {
    for (const i of o.items || []) {
      const catId = foodCat.get(String(i.food)) || '';
      const name = catName.get(catId) || 'Uncategorized';
      const value = (Number(i.lineTotal) || (Number(i.price) || 0) * (Number(i.qty) || 0));
      const entry = byName.get(name) || { name, value: 0 };
      entry.value += value;
      byName.set(name, entry);
    }
  }
  return [...byName.values()]
    .map((e) => ({ name: e.name, value: round2(e.value) }))
    .sort((a, b) => b.value - a.value);
}

/** Top selling items by quantity + revenue from a list of orders. */
function topItemsFrom(orders, limit = 5) {
  const byItem = new Map();
  for (const o of orders) {
    for (const i of o.items || []) {
      const key = String(i.food || i.name);
      const entry = byItem.get(key) || { name: i.name || 'Item', qty: 0, revenue: 0 };
      entry.qty += Number(i.qty) || 0;
      entry.revenue += Number(i.lineTotal) || (Number(i.price) || 0) * (Number(i.qty) || 0);
      byItem.set(key, entry);
    }
  }
  return [...byItem.values()]
    .map((e) => ({ name: e.name, qty: e.qty, revenue: round2(e.revenue) }))
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, limit);
}

/* ------------------------------------------------------------------ stats */

/** GET /api/admin/stats */
export const getStats = async (_req, res) => {
  const now = new Date();
  const startOfToday = startOfDay(now);
  const endOfToday = endOfDay(now);

  const [
    revenueAgg, orders, customers, reservations, events,
    pendingOrders, pendingReservations, pendingEvents, cancelledOrders,
    todayOrders, todayRevenueAgg, statusRows, paidOrders, recentOrders,
    recentReservations, recentEvents, recentReviews, seriesOrders,
  ] = await Promise.all([
    Order.aggregate([{ $match: { paymentStatus: PAID } }, { $group: { _id: null, revenue: { $sum: '$pricing.total' } } }]),
    Order.countDocuments({}),
    User.countDocuments({ role: 'customer' }),
    Reservation.countDocuments({}),
    EventBooking.countDocuments({}),
    Order.countDocuments({ status: 'placed' }),
    Reservation.countDocuments({ status: 'pending' }),
    EventBooking.countDocuments({ status: 'pending' }),
    Order.countDocuments({ status: 'cancelled' }),
    Order.countDocuments({ createdAt: { $gte: startOfToday, $lte: endOfToday } }),
    Order.aggregate([
      { $match: { paymentStatus: PAID, createdAt: { $gte: startOfToday, $lte: endOfToday } } },
      { $group: { _id: null, revenue: { $sum: '$pricing.total' } } },
    ]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.find({ paymentStatus: PAID }).select('items paymentStatus pricing').lean(),
    Order.find({}).sort({ createdAt: -1 }).limit(8).select('orderNumber pricing createdAt status').lean(),
    Reservation.find({}).sort({ createdAt: -1 }).limit(8).select('customer date time createdAt status guests').lean(),
    EventBooking.find({}).sort({ createdAt: -1 }).limit(8).select('name eventType eventDate createdAt status').lean(),
    Review.find({}).sort({ createdAt: -1 }).limit(8).select('comment createdAt rating type').lean(),
    (() => {
      const start = startOfDay(now);
      start.setDate(start.getDate() - 13);
      return Order.find({ createdAt: { $gte: start } }).select('createdAt paymentStatus pricing.total').lean();
    })(),
  ]);

  const totals = {
    revenue: round2(revenueAgg[0]?.revenue || 0),
    orders,
    customers,
    reservations,
    events,
    pendingOrders,
    pendingReservations,
    pendingEvents,
    cancelledOrders,
    todayOrders,
    todayRevenue: round2(todayRevenueAgg[0]?.revenue || 0),
  };

  // revenueSeries — last 14 days, zero-filled
  const seriesMap = new Map();
  for (let i = 13; i >= 0; i -= 1) {
    const d = startOfDay(now);
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    seriesMap.set(key, { date: key, orders: 0, revenue: 0 });
  }
  for (const o of seriesOrders) {
    const key = dayKey(o.createdAt);
    const entry = seriesMap.get(key);
    if (entry) {
      entry.orders += 1;
      if (o.paymentStatus === PAID) entry.revenue += orderTotal(o);
    }
  }
  const revenueSeries = [...seriesMap.values()].map((e) => ({ ...e, revenue: round2(e.revenue) }));

  const salesByCategory = await salesByCategoryFrom(paidOrders);
  const topItems = topItemsFrom(paidOrders, 5);

  const statusCount = new Map(statusRows.map((r) => [r._id, r.count]));
  const orderStatusCounts = ORDER_STATUSES.map((status) => ({ status, count: statusCount.get(status) || 0 }));

  // recentActivity — merge across orders / reservations / events / reviews, newest first
  const activity = [];
  for (const o of recentOrders) {
    activity.push({
      type: 'order',
      label: `Order ${o.orderNumber || ''}`.trim(),
      at: o.createdAt,
      amount: round2(orderTotal(o)),
    });
  }
  for (const r of recentReservations) {
    activity.push({
      type: 'reservation',
      label: `Reservation — ${r.customer?.name || 'Guest'} (${r.date} ${r.time})`,
      at: r.createdAt,
    });
  }
  for (const e of recentEvents) {
    activity.push({
      type: 'event',
      label: `Event — ${e.name || 'Guest'} (${e.eventType})`,
      at: e.createdAt,
    });
  }
  for (const rv of recentReviews) {
    activity.push({
      type: 'review',
      label: `Review — ${String(rv.comment || '').slice(0, 60)}`,
      at: rv.createdAt,
    });
  }
  const recentActivity = activity
    .filter((a) => a.at)
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 8);

  sendSuccess(res, { totals, revenueSeries, salesByCategory, orderStatusCounts, recentActivity, topItems });
};

/* ------------------------------------------------------------------ customers */

/** GET /api/admin/customers?search=&page=&limit= */
export const listCustomers = async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit);
  const filter = { role: 'customer' };
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const ids = users.map((u) => u._id);
  const stats = ids.length
    ? await Order.aggregate([
        { $match: { user: { $in: ids } } },
        {
          $group: {
            _id: '$user',
            orderCount: { $sum: 1 },
            totalSpent: { $sum: { $cond: [{ $eq: ['$paymentStatus', PAID] }, { $ifNull: ['$pricing.total', 0] }, 0] } },
            lastOrderAt: { $max: '$createdAt' },
          },
        },
      ])
    : [];
  const statMap = new Map(stats.map((s) => [String(s._id), s]));

  const data = users.map((u) => {
    const s = statMap.get(String(u._id)) || {};
    return {
      ...u,
      orderCount: s.orderCount || 0,
      totalSpent: round2(s.totalSpent || 0),
      lastOrderAt: s.lastOrderAt || null,
    };
  });

  sendSuccess(res, data, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
};

/** GET /api/admin/customers/:id — profile + orders + reservations + events */
export const getCustomer = async (req, res) => {
  await collectErrors(req, [param('id').isMongoId().withMessage('Invalid customer id.')]);
  const user = await User.findById(req.params.id).lean();
  if (!user) throw new ApiError(404, 'Customer not found.');

  const [orders, reservations, events] = await Promise.all([
    Order.find({ user: user._id }).sort({ createdAt: -1 }).lean(),
    Reservation.find({ user: user._id }).sort({ createdAt: -1 }).populate('table', 'tableNumber capacity zone').lean(),
    EventBooking.find({ user: user._id }).sort({ createdAt: -1 }).populate('package', 'name slug price').lean(),
  ]);

  sendSuccess(res, { ...user, user, orders, reservations, events });
};

/** PATCH /api/admin/customers/:id {isBlocked} — never block admins. */
export const updateCustomer = async (req, res) => {
  await collectErrors(req, [
    param('id').isMongoId().withMessage('Invalid customer id.'),
    body('isBlocked').isBoolean({ loose: true }).withMessage('isBlocked must be a boolean.'),
  ]);

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Customer not found.');

  const blocked = toBool(req.body.isBlocked, false);
  if (user.role === 'admin' && blocked) throw new ApiError(403, 'Admin accounts cannot be blocked.');

  user.isBlocked = blocked;
  await user.save();

  sendSuccess(res, user, blocked ? 'Account blocked.' : 'Account activated.');
};

/* ------------------------------------------------------------------ reports */

/** GET /api/admin/reports?from=&to= */
export const getReports = async (req, res) => {
  const match = {};
  const createdAt = {};
  if (typeof req.query.from === 'string' && req.query.from.trim()) {
    const from = new Date(req.query.from.trim());
    if (!Number.isNaN(from.getTime())) createdAt.$gte = startOfDay(from);
  }
  if (typeof req.query.to === 'string' && req.query.to.trim()) {
    const to = new Date(req.query.to.trim());
    if (!Number.isNaN(to.getTime())) createdAt.$lte = endOfDay(to);
  }
  if (createdAt.$gte || createdAt.$lte) match.createdAt = createdAt;

  const paidMatch = { ...match, paymentStatus: PAID };

  const [paidAgg, orders, cancellations, paidOrders, paidByMethod] = await Promise.all([
    Order.aggregate([{ $match: paidMatch }, { $group: { _id: null, revenue: { $sum: '$pricing.total' } } }]),
    Order.countDocuments(match),
    Order.countDocuments({ ...match, status: 'cancelled' }),
    Order.find(paidMatch).select('items paymentMethod pricing').lean(),
    Order.aggregate([
      { $match: paidMatch },
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          revenue: { $sum: { $ifNull: ['$pricing.total', 0] } },
        },
      },
    ]),
  ]);

  const revenue = round2(paidAgg[0]?.revenue || 0);
  const paidCount = paidOrders.length;
  const avgOrderValue = paidCount ? round2(revenue / paidCount) : 0;
  const byCategory = await salesByCategoryFrom(paidOrders);
  const topItems = topItemsFrom(paidOrders, 5);
  const byPaymentMethod = paidByMethod
    .map((m) => ({ method: m._id || 'unknown', count: m.count, revenue: round2(m.revenue) }))
    .sort((a, b) => b.revenue - a.revenue);

  sendSuccess(res, { revenue, orders, avgOrderValue, byCategory, byPaymentMethod, cancellations, topItems });
};

/* ------------------------------------------------------------------ CSV export */

const csvEscape = (v) => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const toCsv = (header, rows) => {
  const lines = [header.map(csvEscape).join(',')];
  for (const row of rows) lines.push(header.map((h) => csvEscape(row[h])).join(','));
  return lines.join('\r\n');
};

const iso = (d) => (d ? new Date(d).toISOString() : '');

/** Flatten a doc into CSV rows per entity. */
async function rowsForEntity(entity) {
  if (entity === 'orders') {
    const docs = await Order.find({}).sort({ createdAt: -1 }).lean();
    return {
      header: ['orderNumber', 'user', 'customerName', 'customerEmail', 'customerPhone', 'orderType', 'status', 'paymentStatus', 'paymentMethod', 'subtotal', 'discount', 'gst', 'serviceCharge', 'deliveryFee', 'total', 'createdAt'],
      rows: docs.map((o) => ({
        orderNumber: o.orderNumber || '',
        user: o.user ? String(o.user) : '',
        customerName: o.customer?.name || '',
        customerEmail: o.customer?.email || '',
        customerPhone: o.customer?.phone || '',
        orderType: o.orderType || '',
        status: o.status || '',
        paymentStatus: o.paymentStatus || '',
        paymentMethod: o.paymentMethod || '',
        subtotal: o.pricing?.subtotal ?? 0,
        discount: o.pricing?.discount ?? 0,
        gst: o.pricing?.gst ?? 0,
        serviceCharge: o.pricing?.serviceCharge ?? 0,
        deliveryFee: o.pricing?.deliveryFee ?? 0,
        total: o.pricing?.total ?? 0,
        createdAt: iso(o.createdAt),
      })),
    };
  }

  if (entity === 'customers') {
    const docs = await User.find({ role: 'customer' }).sort({ createdAt: -1 }).lean();
    return {
      header: ['name', 'email', 'phone', 'role', 'isBlocked', 'emailVerified', 'loyaltyPoints', 'createdAt'],
      rows: docs.map((u) => ({
        name: u.name || '',
        email: u.email || '',
        phone: u.phone || '',
        role: u.role || '',
        isBlocked: u.isBlocked ? 'true' : 'false',
        emailVerified: u.emailVerified ? 'true' : 'false',
        loyaltyPoints: u.loyaltyPoints ?? 0,
        createdAt: iso(u.createdAt),
      })),
    };
  }

  if (entity === 'reservations') {
    const docs = await Reservation.find({}).sort({ createdAt: -1 }).lean();
    return {
      header: ['date', 'time', 'guests', 'seatingType', 'tableNumber', 'occasion', 'status', 'customerName', 'customerEmail', 'customerPhone', 'advanceAmount', 'paymentStatus', 'createdAt'],
      rows: docs.map((r) => ({
        date: r.date || '',
        time: r.time || '',
        guests: r.guests ?? 0,
        seatingType: r.seatingType || '',
        tableNumber: r.tableNumber || '',
        occasion: r.occasion || '',
        status: r.status || '',
        customerName: r.customer?.name || '',
        customerEmail: r.customer?.email || '',
        customerPhone: r.customer?.phone || '',
        advanceAmount: r.advanceAmount ?? 0,
        paymentStatus: r.paymentStatus || '',
        createdAt: iso(r.createdAt),
      })),
    };
  }

  if (entity === 'events') {
    const docs = await EventBooking.find({}).sort({ createdAt: -1 }).lean();
    return {
      header: ['name', 'email', 'phone', 'eventType', 'eventDate', 'eventTime', 'guests', 'budget', 'status', 'paymentStatus', 'advanceAmount', 'createdAt'],
      rows: docs.map((e) => ({
        name: e.name || '',
        email: e.email || '',
        phone: e.phone || '',
        eventType: e.eventType || '',
        eventDate: e.eventDate || '',
        eventTime: e.eventTime || '',
        guests: e.guests ?? 0,
        budget: e.budget || '',
        status: e.status || '',
        paymentStatus: e.paymentStatus || '',
        advanceAmount: e.advanceAmount ?? 0,
        createdAt: iso(e.createdAt),
      })),
    };
  }

  if (entity === 'payments') {
    const docs = await Payment.find({}).sort({ createdAt: -1 }).lean();
    return {
      header: ['user', 'order', 'purpose', 'razorpayOrderId', 'razorpayPaymentId', 'amount', 'currency', 'method', 'status', 'createdAt'],
      rows: docs.map((p) => ({
        user: p.user ? String(p.user) : '',
        order: p.order ? String(p.order) : '',
        purpose: p.purpose || '',
        razorpayOrderId: p.razorpayOrderId || '',
        razorpayPaymentId: p.razorpayPaymentId || '',
        amount: p.amount ?? 0,
        currency: p.currency || 'INR',
        method: p.method || '',
        status: p.status || '',
        createdAt: iso(p.createdAt),
      })),
    };
  }

  if (entity === 'reviews') {
    const docs = await Review.find({}).sort({ createdAt: -1 }).lean();
    return {
      header: ['user', 'type', 'food', 'order', 'rating', 'title', 'comment', 'status', 'reply', 'createdAt'],
      rows: docs.map((r) => ({
        user: r.user ? String(r.user) : '',
        type: r.type || '',
        food: r.food ? String(r.food) : '',
        order: r.order ? String(r.order) : '',
        rating: r.rating ?? 0,
        title: r.title || '',
        comment: r.comment || '',
        status: r.status || '',
        reply: r.reply || '',
        createdAt: iso(r.createdAt),
      })),
    };
  }

  // messages
  const docs = await ContactMessage.find({}).sort({ createdAt: -1 }).lean();
  return {
    header: ['name', 'email', 'phone', 'subject', 'message', 'status', 'createdAt'],
    rows: docs.map((m) => ({
      name: m.name || '',
      email: m.email || '',
      phone: m.phone || '',
      subject: m.subject || '',
      message: m.message || '',
      status: m.status || '',
      createdAt: iso(m.createdAt),
    })),
  };
}

/** GET /api/admin/export/:entity → CSV download */
export const exportCsv = async (req, res) => {
  const entity = String(req.params.entity || '');
  if (!EXPORT_ENTITIES.includes(entity)) {
    throw new ApiError(400, `Unknown export entity. Use one of: ${EXPORT_ENTITIES.join(', ')}.`);
  }

  const { header, rows } = await rowsForEntity(entity);
  const csv = toCsv(header, rows);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${entity}.csv"`);
  res.status(200).send(csv);
};
