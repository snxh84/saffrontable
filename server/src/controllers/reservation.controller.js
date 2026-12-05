import { body, param } from 'express-validator';
import Reservation from '../models/Reservation.js';
import Table from '../models/Table.js';
import TimeSlot from '../models/TimeSlot.js';
import Setting from '../models/Setting.js';
import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';
import { sendEmail, emailLayout } from '../utils/mailer.js';

const ACTIVE_STATUSES = ['pending', 'confirmed'];
const STATUSES = ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'];
const ADMIN_STATUSES = ['confirmed', 'rejected', 'cancelled', 'completed'];
const OCCASIONS = ['casual', 'birthday', 'anniversary', 'date', 'business', 'family', 'kitty', 'other'];
const RESCHEDULE_WINDOW_MS = 3 * 60 * 60 * 1000; // 3 hours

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
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pageParam = (v, dflt = 1) => Math.max(1, parseInt(v, 10) || dflt);
const limitParam = (v, dflt = 12) => Math.min(50, Math.max(1, parseInt(v, 10) || dflt));
const toBool = (v, dflt = false) => {
  if (v === undefined || v === null || v === '') return dflt;
  if (typeof v === 'boolean') return v;
  return String(v).toLowerCase() === 'true';
};
const isObjectId = (v) => /^[a-fA-F0-9]{24}$/.test(String(v));

const tableFilter = ({ guests, zone } = {}) => {
  const filter = { active: true, status: { $ne: 'maintenance' } };
  if (zone) filter.zone = zone;
  if (guests) filter.capacity = { $gte: Number(guests) };
  return filter;
};

/** Reservations that hold capacity at a given date+time (optionally excluding one). */
const reservationsAt = async (date, time, excludeId = null) => {
  const filter = { date, time, status: { $in: ACTIVE_STATUSES } };
  if (excludeId) filter._id = { $ne: excludeId };
  return Reservation.find(filter).select('table guests').lean();
};

/** Tables that are free (and suitable) for a given date+time. */
const freeTablesFor = async ({ date, time, guests, zone, excludeId = null }) => {
  const [candidates, rows] = await Promise.all([
    Table.find(tableFilter({ guests, zone })).sort({ capacity: 1, tableNumber: 1 }).lean(),
    reservationsAt(date, time, excludeId),
  ]);
  const busy = new Set(rows.map((r) => String(r.table)));
  return candidates.filter((t) => !busy.has(String(t._id)));
};

/** Slot capacity + occupancy check; throws 400/409 when the slot cannot take the party. */
const assertSlotAvailable = async ({ date, time, guests, excludeId = null }) => {
  const slot = await TimeSlot.findOne({ time, active: true }).lean();
  if (!slot) {
    throw new ApiError(400, 'That seating time is not available. Please pick another slot.', {
      time: 'No active seating slot for that time.',
    });
  }
  const rows = await reservationsAt(date, time, excludeId);
  const used = rows.reduce((sum, r) => sum + (r.guests || 0), 0);
  if (used + guests > slot.capacity) {
    throw new ApiError(409, 'That time slot is fully booked. Please choose a different time.', {
      time: 'No capacity left for this slot.',
    });
  }
  return { slot, rows };
};

const notify = (userId, data) =>
  Notification.create({ user: userId, type: 'reservation', ...data }).catch(() => {});

/* ------------------------------------------------------------------ public */

/** GET /api/reservations/slots?date&guests&zone */
export const getSlots = async (req, res) => {
  const date = typeof req.query.date === 'string' && req.query.date ? req.query.date.trim() : todayStr();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new ApiError(400, 'Please provide a valid date.', { date: 'Expected format YYYY-MM-DD.' });
  }
  const guests = Math.min(60, Math.max(1, parseInt(req.query.guests, 10) || 1));
  const zone = typeof req.query.zone === 'string' && req.query.zone ? req.query.zone : null;

  const [slots, reservations, candidates] = await Promise.all([
    TimeSlot.find({ active: true }).sort({ order: 1, time: 1 }).lean(),
    Reservation.find({ date, status: { $in: ACTIVE_STATUSES } }).select('time table guests').lean(),
    Table.find(tableFilter({ guests, zone })).sort({ capacity: 1, tableNumber: 1 }).lean(),
  ]);

  const byTime = new Map();
  for (const r of reservations) {
    const entry = byTime.get(r.time) || { used: 0, tables: new Set() };
    entry.used += r.guests || 0;
    if (r.table) entry.tables.add(String(r.table));
    byTime.set(r.time, entry);
  }

  const slotsOut = slots.map((s) => {
    const entry = byTime.get(s.time) || { used: 0, tables: new Set() };
    const guestsRemaining = Math.max(0, (s.capacity || 0) - entry.used);
    return {
      time: s.time,
      label: s.label,
      meal: s.meal,
      available: guestsRemaining >= guests,
      guestsRemaining,
    };
  });

  // Top-level tables: free across every active slot of the day (booking-day overview).
  const dayBusy = new Set(reservations.map((r) => String(r.table)).filter((id) => id && id !== 'null'));
  const tablesOut = candidates
    .filter((t) => !dayBusy.has(String(t._id)))
    .map((t) => ({
      _id: t._id,
      tableNumber: t.tableNumber,
      capacity: t.capacity,
      zone: t.zone,
      location: t.location,
      available: true,
    }));

  sendSuccess(res, { slots: slotsOut, tables: tablesOut });
};

/** GET /api/reservations/tables?date&time&guests&zone */
export const getFreeTables = async (req, res) => {
  const date = typeof req.query.date === 'string' && req.query.date ? req.query.date.trim() : todayStr();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new ApiError(400, 'Please provide a valid date.', { date: 'Expected format YYYY-MM-DD.' });
  }
  const time = typeof req.query.time === 'string' ? req.query.time.trim() : '';
  if (!/^\d{2}:\d{2}$/.test(time)) {
    throw new ApiError(400, 'Please choose a seating time.', { time: 'Expected format HH:mm.' });
  }
  const guests = Math.min(60, Math.max(1, parseInt(req.query.guests, 10) || 1));
  const zone = typeof req.query.zone === 'string' && req.query.zone ? req.query.zone : null;

  const free = await freeTablesFor({ date, time, guests, zone });
  sendSuccess(
    res,
    free.map((t) => ({
      _id: t._id,
      tableNumber: t.tableNumber,
      capacity: t.capacity,
      zone: t.zone,
      location: t.location,
      available: true,
    }))
  );
};

/** POST /api/reservations (protect) */
export const createReservation = async (req, res) => {
  await collectErrors(req, [
    body('date')
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .withMessage('Please choose a date (YYYY-MM-DD).')
      .bail()
      .custom((v) => v >= todayStr())
      .withMessage('That date is in the past.'),
    body('time').matches(/^\d{2}:\d{2}$/).withMessage('Please choose a valid time.'),
    body('guests').isInt({ min: 1, max: 60 }).withMessage('Guests must be between 1 and 60.'),
    body('seatingType').optional().isIn(['indoor', 'outdoor', 'private']).withMessage('Invalid seating type.'),
    body('occasion').optional().isIn(OCCASIONS).withMessage('Invalid occasion.'),
    body('tableId')
      .optional()
      .custom((v) => !v || v === 'null' || isObjectId(v))
      .withMessage('Invalid table selection.'),
    body('customer.name').trim().notEmpty().withMessage('Name is required.'),
    body('customer.email').isEmail().withMessage('A valid email is required.').normalizeEmail(),
    body('customer.phone').trim().notEmpty().withMessage('Phone number is required.'),
    body('specialRequests').optional({ nullable: true }).isLength({ max: 500 }).withMessage('Too long.'),
    body('seatingPreference').optional({ nullable: true }).isLength({ max: 200 }).withMessage('Too long.'),
    body('payAdvance').optional().isBoolean({ loose: true }).withMessage('Invalid flag.'),
  ]);

  const date = req.body.date;
  const time = req.body.time;
  const guests = Number(req.body.guests);
  const seatingType = req.body.seatingType || 'indoor';
  const tableId = req.body.tableId && req.body.tableId !== 'null' ? req.body.tableId : null;
  const payAdvance = toBool(req.body.payAdvance, false);

  const { rows } = await assertSlotAvailable({ date, time, guests });

  let table = null;
  if (tableId) {
    table = await Table.findById(tableId);
    if (!table) throw new ApiError(404, 'The selected table no longer exists.');
    if (!table.active || table.status === 'maintenance') {
      throw new ApiError(400, 'The selected table is not available right now.');
    }
    if (rows.some((r) => String(r.table) === String(table._id))) {
      throw new ApiError(409, 'That table was just taken for this slot. Please pick another.');
    }
    if (table.capacity < guests) {
      throw new ApiError(400, `Table ${table.tableNumber} seats at most ${table.capacity} guests.`);
    }
  } else {
    const free = await freeTablesFor({ date, time, guests, zone: seatingType });
    table = free[0] || null; // auto-assign the tightest suitable table
  }

  const settings = await Setting.get();
  const advanceAmount = payAdvance ? settings.reservationAdvance : 0;

  const reservation = await Reservation.create({
    user: req.user._id,
    date,
    time,
    guests,
    seatingType,
    table: table ? table._id : null,
    tableNumber: table ? table.tableNumber : '',
    occasion: req.body.occasion || 'casual',
    status: 'pending',
    specialRequests: req.body.specialRequests || '',
    seatingPreference: req.body.seatingPreference || '',
    customer: {
      name: req.body.customer.name,
      phone: req.body.customer.phone,
      email: req.body.customer.email,
    },
    advanceAmount,
    paymentStatus: advanceAmount > 0 ? 'pending' : 'none',
  });

  await notify(req.user._id, {
    title: 'Reservation received',
    message: `We have your table for ${guests} on ${date} at ${time}. ${table ? `Table ${table.tableNumber} is held for you.` : 'Our team will confirm your table shortly.'}`,
    link: '/reservations',
  });

  try {
    await sendEmail({
      to: reservation.customer.email,
      subject: `Reservation received — The Saffron Table`,
      html: emailLayout(
        'Reservation received',
        `<p>Dear ${reservation.customer.name},</p>
        <p>Your table for <strong>${reservation.guests} guests</strong> on <strong>${reservation.date} at ${reservation.time}</strong> has been received.</p>
        ${reservation.advanceAmount ? `<p>Advance amount due: <strong>₹${reservation.advanceAmount}</strong>.</p>` : ''}
        <p>We look forward to welcoming you.</p>`
      ),
      text: `Reservation for ${reservation.guests} on ${reservation.date} at ${reservation.time}.`,
    });
  } catch {
    /* email delivery must never fail a booking */
  }

  sendSuccess(res, reservation, 'Your table is booked!', undefined, 201);
};

/** GET /api/reservations/mine (protect) */
export const myReservations = async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit);
  const filter = { user: req.user._id };

  const [items, total] = await Promise.all([
    Reservation.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('table', 'tableNumber capacity zone location')
      .lean(),
    Reservation.countDocuments(filter),
  ]);

  const data = items.map((r) => ({ ...r, tableNumber: r.tableNumber || r.table?.tableNumber || '' }));
  sendSuccess(res, data, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
};

/** PATCH /api/reservations/:id (protect, owner) — reschedule. */
export const rescheduleReservation = async (req, res) => {
  await collectErrors(req, [
    param('id').isMongoId().withMessage('Invalid reservation id.'),
    body('date')
      .optional()
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .withMessage('Please choose a date (YYYY-MM-DD).')
      .bail()
      .custom((v) => v >= todayStr())
      .withMessage('That date is in the past.'),
    body('time').optional().matches(/^\d{2}:\d{2}$/).withMessage('Please choose a valid time.'),
    body('guests').optional().isInt({ min: 1, max: 60 }).withMessage('Guests must be between 1 and 60.'),
    body('seatingType').optional().isIn(['indoor', 'outdoor', 'private']).withMessage('Invalid seating type.'),
    body('tableId')
      .optional()
      .custom((v) => !v || v === 'null' || isObjectId(v))
      .withMessage('Invalid table selection.'),
  ]);

  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) throw new ApiError(404, 'Reservation not found.');
  if (String(reservation.user) !== String(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to change this reservation.');
  }
  if (!ACTIVE_STATUSES.includes(reservation.status)) {
    throw new ApiError(400, 'This reservation can no longer be changed.');
  }
  const currentAt = new Date(`${reservation.date}T${reservation.time}:00`);
  if (currentAt.getTime() - Date.now() < RESCHEDULE_WINDOW_MS) {
    throw new ApiError(400, 'Reservations can only be changed at least 3 hours before the seating time.');
  }

  const hasTableKey = Object.prototype.hasOwnProperty.call(req.body, 'tableId');
  const date = req.body.date || reservation.date;
  const time = req.body.time || reservation.time;
  const guests = req.body.guests !== undefined ? Number(req.body.guests) : reservation.guests;
  const seatingType = req.body.seatingType || reservation.seatingType;
  const wantedTable = hasTableKey
    ? req.body.tableId && req.body.tableId !== 'null'
      ? req.body.tableId
      : null
    : reservation.table
      ? String(reservation.table)
      : null;

  const { rows } = await assertSlotAvailable({ date, time, guests, excludeId: reservation._id });

  let table = null;
  if (wantedTable) {
    table = await Table.findById(wantedTable);
    if (!table) throw new ApiError(404, 'The selected table no longer exists.');
    if (!table.active || table.status === 'maintenance') {
      throw new ApiError(400, 'The selected table is not available right now.');
    }
    if (rows.some((r) => String(r.table) === String(table._id))) {
      throw new ApiError(409, 'That table was just taken for this slot. Please pick another.');
    }
    if (table.capacity < guests) {
      throw new ApiError(400, `Table ${table.tableNumber} seats at most ${table.capacity} guests.`);
    }
  } else {
    const free = await freeTablesFor({ date, time, guests, zone: seatingType, excludeId: reservation._id });
    table = free[0] || null;
  }

  reservation.date = date;
  reservation.time = time;
  reservation.guests = guests;
  reservation.seatingType = seatingType;
  reservation.table = table ? table._id : null;
  reservation.tableNumber = table ? table.tableNumber : '';
  await reservation.save();

  await notify(req.user._id, {
    title: 'Reservation updated',
    message: `Your table for ${guests} on ${date} at ${time} has been updated.`,
    link: '/reservations',
  });

  sendSuccess(res, reservation, 'Reservation updated.');
};

/** DELETE /api/reservations/:id (protect, owner) — cancel. */
export const cancelReservation = async (req, res) => {
  await collectErrors(req, [param('id').isMongoId().withMessage('Invalid reservation id.')]);

  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) throw new ApiError(404, 'Reservation not found.');
  if (String(reservation.user) !== String(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to cancel this reservation.');
  }
  if (!ACTIVE_STATUSES.includes(reservation.status)) {
    throw new ApiError(400, 'This reservation can no longer be cancelled.');
  }

  reservation.status = 'cancelled';
  reservation.cancellationReason = (req.body && req.body.reason ? String(req.body.reason) : '') || 'Cancelled by guest';
  reservation.cancelledAt = new Date();
  await reservation.save();

  await notify(req.user._id, {
    title: 'Reservation cancelled',
    message: `Your table on ${reservation.date} at ${reservation.time} has been cancelled.`,
    link: '/reservations',
  });

  sendSuccess(
    res,
    reservation,
    'Reservation cancelled. Complimentary cancellation is available up to 3 hours before seating; any advance amount is refunded to the original payment method within 5–7 business days.'
  );
};

/* ------------------------------------------------------------------ admin */

/** GET /api/admin/reservations?status=&date=&search=&page=&limit= */
export const adminListReservations = async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit);
  const filter = {};

  const status = typeof req.query.status === 'string' ? req.query.status : '';
  if (status && STATUSES.includes(status)) filter.status = status;

  const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';
  if (date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new ApiError(400, 'Please provide a valid date.', { date: 'Expected format YYYY-MM-DD.' });
    }
    filter.date = date;
  }

  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ 'customer.name': rx }, { 'customer.phone': rx }, { 'customer.email': rx }];
  }

  const [items, total] = await Promise.all([
    Reservation.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('table', 'tableNumber capacity zone')
      .lean(),
    Reservation.countDocuments(filter),
  ]);

  sendSuccess(res, items, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
};

/** GET /api/admin/reservations/calendar?month=YYYY-MM */
export const adminReservationCalendar = async (req, res) => {
  const now = new Date();
  const fallback = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const month = typeof req.query.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.month)
    ? req.query.month
    : fallback;
  const [y, m] = month.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const start = `${month}-01`;
  const end = `${month}-${pad(lastDay)}`;

  const rows = await Reservation.aggregate([
    { $match: { date: { $gte: start, $lte: end } } },
    { $group: { _id: { date: '$date', status: '$status' }, count: { $sum: 1 } } },
  ]);

  const lookup = new Map();
  for (const r of rows) {
    lookup.set(`${r._id.date}|${r._id.status}`, r.count);
  }

  const days = [];
  for (let d = 1; d <= lastDay; d += 1) {
    const date = `${month}-${pad(d)}`;
    const count = STATUSES.reduce((sum, s) => sum + (lookup.get(`${date}|${s}`) || 0), 0);
    days.push({
      date,
      count,
      pending: lookup.get(`${date}|pending`) || 0,
      confirmed: lookup.get(`${date}|confirmed`) || 0,
    });
  }

  sendSuccess(res, { month, days });
};

/** PATCH /api/admin/reservations/:id {status, tableId?, notes?} */
export const adminUpdateReservation = async (req, res) => {
  await collectErrors(req, [
    param('id').isMongoId().withMessage('Invalid reservation id.'),
    body('status').isIn(ADMIN_STATUSES).withMessage('Invalid status.'),
    body('tableId')
      .optional({ nullable: true })
      .custom((v) => !v || v === 'null' || isObjectId(v))
      .withMessage('Invalid table selection.'),
    body('notes').optional({ nullable: true }).isLength({ max: 500 }).withMessage('Notes are too long.'),
  ]);

  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) throw new ApiError(404, 'Reservation not found.');

  const { status } = req.body;
  const hasTableKey = Object.prototype.hasOwnProperty.call(req.body, 'tableId');

  if (hasTableKey) {
    const tableId = req.body.tableId && req.body.tableId !== 'null' ? req.body.tableId : null;
    if (tableId) {
      const table = await Table.findById(tableId);
      if (!table) throw new ApiError(404, 'The selected table no longer exists.');
      const clash = await Reservation.findOne({
        _id: { $ne: reservation._id },
        date: reservation.date,
        time: reservation.time,
        status: { $in: ACTIVE_STATUSES },
        table: table._id,
      }).lean();
      if (clash) throw new ApiError(409, 'That table is already taken for this slot. Please pick another.');
      if (table.capacity < reservation.guests) {
        throw new ApiError(400, `Table ${table.tableNumber} seats at most ${table.capacity} guests.`);
      }
      reservation.table = table._id;
      reservation.tableNumber = table.tableNumber;
    } else {
      reservation.table = null;
      reservation.tableNumber = '';
    }
  }

  // Approving a booking must not double-book a table for the same slot.
  if (status === 'confirmed' && reservation.table) {
    const clash = await Reservation.findOne({
      _id: { $ne: reservation._id },
      date: reservation.date,
      time: reservation.time,
      status: { $in: ACTIVE_STATUSES },
      table: reservation.table,
    }).lean();
    if (clash) throw new ApiError(409, 'That table is already taken for this slot. Please pick another.');
  }

  if (req.body.notes !== undefined && req.body.notes !== null) reservation.notes = req.body.notes;
  if (status === 'cancelled' && reservation.status !== 'cancelled') {
    reservation.cancelledAt = new Date();
    reservation.cancellationReason = reservation.cancellationReason || 'Cancelled by the restaurant';
  }
  reservation.status = status;
  await reservation.save();

  if (reservation.user) {
    await notify(reservation.user, {
      title: `Reservation ${status}`,
      message: `Your reservation on ${reservation.date} at ${reservation.time} is now ${status}.`,
      link: '/reservations',
    });
  }

  sendSuccess(res, reservation, 'Reservation updated.');
};

/* ------------------------------------------------------------------ tables CRUD */

export const adminListTables = async (req, res) => {
  const filter = {};
  const zone = typeof req.query.zone === 'string' ? req.query.zone : '';
  if (zone) filter.zone = zone;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) filter.tableNumber = new RegExp(escapeRegex(search), 'i');
  const items = await Table.find(filter).sort({ tableNumber: 1 }).lean();
  sendSuccess(res, items);
};

export const adminCreateTable = async (req, res) => {
  await collectErrors(req, [
    body('tableNumber').trim().notEmpty().withMessage('Table number is required.'),
    body('capacity').isInt({ min: 1, max: 60 }).withMessage('Capacity must be between 1 and 60.'),
    body('zone').optional().isIn(['indoor', 'outdoor', 'private', 'rooftop']).withMessage('Invalid zone.'),
    body('shape').optional().isIn(['round', 'square', 'rect', 'long']).withMessage('Invalid shape.'),
    body('status').optional().isIn(['available', 'reserved', 'maintenance']).withMessage('Invalid status.'),
    body('location').optional({ nullable: true }).isLength({ max: 200 }).withMessage('Too long.'),
  ]);

  try {
    const table = await Table.create({
      tableNumber: req.body.tableNumber,
      capacity: Number(req.body.capacity),
      zone: req.body.zone || 'indoor',
      location: req.body.location || '',
      shape: req.body.shape || 'round',
      status: req.body.status || 'available',
      active: toBool(req.body.active, true),
    });
    sendSuccess(res, table, 'Table added.', undefined, 201);
  } catch (err) {
    if (err && err.code === 11000) throw new ApiError(409, 'A table with that number already exists.');
    if (err && err.name === 'ValidationError') throw new ApiError(400, 'Please check the highlighted fields.', { [Object.keys(err.errors || {})[0] || 'form']: err.message });
    throw err;
  }
};

export const adminUpdateTable = async (req, res) => {
  await collectErrors(req, [
    param('id').isMongoId().withMessage('Invalid table id.'),
    body('capacity').optional().isInt({ min: 1, max: 60 }).withMessage('Capacity must be between 1 and 60.'),
    body('zone').optional().isIn(['indoor', 'outdoor', 'private', 'rooftop']).withMessage('Invalid zone.'),
    body('shape').optional().isIn(['round', 'square', 'rect', 'long']).withMessage('Invalid shape.'),
    body('status').optional().isIn(['available', 'reserved', 'maintenance']).withMessage('Invalid status.'),
    body('tableNumber').optional().trim().notEmpty().withMessage('Table number is required.'),
  ]);

  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, 'Table not found.');

  const allowed = ['tableNumber', 'capacity', 'zone', 'location', 'shape', 'status'];
  for (const key of allowed) {
    if (req.body[key] !== undefined && req.body[key] !== null) {
      table[key] = key === 'capacity' ? Number(req.body[key]) : req.body[key];
    }
  }
  if (req.body.active !== undefined) table.active = toBool(req.body.active, table.active);

  try {
    await table.save();
  } catch (err) {
    if (err && err.code === 11000) throw new ApiError(409, 'A table with that number already exists.');
    if (err && err.name === 'ValidationError') throw new ApiError(400, err.message);
    throw err;
  }
  sendSuccess(res, table, 'Table updated.');
};

export const adminDeleteTable = async (req, res) => {
  await collectErrors(req, [param('id').isMongoId().withMessage('Invalid table id.')]);
  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, 'Table not found.');

  const referenced = await Reservation.exists({ table: table._id });
  if (referenced) {
    table.active = false;
    await table.save();
    return sendSuccess(res, table, 'This table has reservations on record, so it was deactivated instead of deleted.');
  }
  await table.deleteOne();
  return sendSuccess(res, null, 'Table deleted.');
};

/* ------------------------------------------------------------------ slots CRUD */

export const adminListSlots = async (req, res) => {
  const items = await TimeSlot.find({}).sort({ order: 1, time: 1 }).lean();
  sendSuccess(res, items);
};

export const adminCreateSlot = async (req, res) => {
  await collectErrors(req, [
    body('time').matches(/^\d{2}:\d{2}$/).withMessage('Time must be in HH:mm format.'),
    body('label').optional({ nullable: true }).isLength({ max: 40 }).withMessage('Label is too long.'),
    body('meal').optional().isIn(['breakfast', 'lunch', 'dinner', 'late']).withMessage('Invalid meal.'),
    body('capacity').optional().isInt({ min: 1, max: 500 }).withMessage('Invalid capacity.'),
    body('order').optional().isInt({ min: 0 }).withMessage('Invalid order.'),
  ]);
  try {
    const slot = await TimeSlot.create({
      time: req.body.time,
      label: req.body.label || '',
      meal: req.body.meal || 'dinner',
      capacity: req.body.capacity !== undefined ? Number(req.body.capacity) : 40,
      order: req.body.order !== undefined ? Number(req.body.order) : 0,
      active: toBool(req.body.active, true),
    });
    sendSuccess(res, slot, 'Time slot added.', undefined, 201);
  } catch (err) {
    if (err && err.code === 11000) throw new ApiError(409, 'A slot at that time already exists.');
    if (err && err.name === 'ValidationError') throw new ApiError(400, err.message);
    throw err;
  }
};

export const adminUpdateSlot = async (req, res) => {
  await collectErrors(req, [
    param('id').isMongoId().withMessage('Invalid slot id.'),
    body('time').optional().matches(/^\d{2}:\d{2}$/).withMessage('Time must be in HH:mm format.'),
    body('meal').optional().isIn(['breakfast', 'lunch', 'dinner', 'late']).withMessage('Invalid meal.'),
    body('capacity').optional().isInt({ min: 1, max: 500 }).withMessage('Invalid capacity.'),
    body('order').optional().isInt({ min: 0 }).withMessage('Invalid order.'),
  ]);
  const slot = await TimeSlot.findById(req.params.id);
  if (!slot) throw new ApiError(404, 'Time slot not found.');

  const allowed = ['time', 'label', 'meal', 'capacity', 'order'];
  for (const key of allowed) {
    if (req.body[key] !== undefined && req.body[key] !== null) {
      slot[key] = ['capacity', 'order'].includes(key) ? Number(req.body[key]) : req.body[key];
    }
  }
  if (req.body.active !== undefined) slot.active = toBool(req.body.active, slot.active);

  try {
    await slot.save();
  } catch (err) {
    if (err && err.code === 11000) throw new ApiError(409, 'A slot at that time already exists.');
    if (err && err.name === 'ValidationError') throw new ApiError(400, err.message);
    throw err;
  }
  sendSuccess(res, slot, 'Time slot updated.');
};

export const adminDeleteSlot = async (req, res) => {
  await collectErrors(req, [param('id').isMongoId().withMessage('Invalid slot id.')]);
  const slot = await TimeSlot.findById(req.params.id);
  if (!slot) throw new ApiError(404, 'Time slot not found.');

  const referenced = await Reservation.exists({ time: slot.time });
  if (referenced) {
    slot.active = false;
    await slot.save();
    return sendSuccess(res, slot, 'This slot has reservations on record, so it was deactivated instead of deleted.');
  }
  await slot.deleteOne();
  return sendSuccess(res, null, 'Time slot deleted.');
};
