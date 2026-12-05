import { body, param } from 'express-validator';
import EventBooking from '../models/EventBooking.js';
import EventPackage from '../models/EventPackage.js';
import Setting from '../models/Setting.js';
import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';
import { sendEmail, emailLayout } from '../utils/mailer.js';

const EVENT_TYPES = [
  'birthday', 'anniversary', 'romantic', 'valentines', 'family', 'kitty', 'babyshower',
  'corporate', 'engagement', 'private', 'farewell', 'wedding', 'graduation',
];
const BOOKING_STATUSES = ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'];
const ADMIN_BOOKING_STATUSES = ['confirmed', 'rejected', 'cancelled', 'completed'];
const PAYMENT_STATUSES = ['none', 'pending', 'paid', 'refunded'];
const UNSPLASH = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=80`;

/** The 13 event verticals surfaced on the events landing page (see docs/API.md §9). */
const EVENT_TYPE_CATALOG = [
  {
    type: 'birthday',
    name: 'Birthday Bashes',
    description:
      'From candle-lit surprises to grand milestone bashes, we craft birthdays with bespoke décor, a curated menu and a cake moment worth the candles. Every detail — from the first toast to the last slice — is planned around your guest of honour.',
    image: UNSPLASH('photo-1530103862676-de8c9debad1d'),
    capacityFrom: 10,
  },
  {
    type: 'anniversary',
    name: 'Anniversary Evenings',
    description:
      'Celebrate the years behind you and the ones still to come in a warm, intimate setting designed for two. Champagne toasts, a tasting menu and personalised touches make the evening unmistakably yours.',
    image: UNSPLASH('photo-1519671482749-fd09be7ccebf'),
    capacityFrom: 2,
  },
  {
    type: 'romantic',
    name: 'Romantic Tables',
    description:
      'Candlelight, quiet corners and a menu that lingers like a love story — our romantic setups are made for two. Let our team choreograph the evening, from the first amuse-bouche to the last glass of wine.',
    image: UNSPLASH('photo-1414235077428-338989a2e8c0'),
    capacityFrom: 2,
  },
  {
    type: 'valentines',
    name: "Valentine's Day",
    description:
      "Our Valentine's evening is a love letter told in courses — seasonal menus, florals and a table reserved for romance. Arrive to rose-petal details and leave with a memory made for the two of you.",
    image: UNSPLASH('photo-1518199266791-5375a83190b7'),
    capacityFrom: 2,
  },
  {
    type: 'family',
    name: 'Family Feasts',
    description:
      'Generations around one generous table, with family-style feasting and plenty of room for the little ones to roam. We balance comfort classics and regional favourites so every age finds a favourite.',
    image: UNSPLASH('photo-1511895426328-dc8714191300'),
    capacityFrom: 6,
  },
  {
    type: 'kitty',
    name: 'Kitty Parties',
    description:
      'The perfect host for your kitty — themed décor, a progressive menu and games to keep the conversation sparkling. Sit back: we manage the menu, the timing and the laughter.',
    image: UNSPLASH('photo-1543007630-9710e4a00a20'),
    capacityFrom: 8,
  },
  {
    type: 'babyshower',
    name: 'Baby Showers',
    description:
      'Welcome the little one in soft, elegant style with tea-service spreads, signature mocktails and photo-ready styling. Our team handles every detail so you can simply savour the anticipation.',
    image: UNSPLASH('photo-1519689680058-324335c77eba'),
    capacityFrom: 10,
  },
  {
    type: 'corporate',
    name: 'Corporate Events',
    description:
      'From boardroom dinners to product launches, we deliver polished hospitality with seamless AV, flexible seating and menus that keep energy high. Your agenda, our stage — timed to the minute.',
    image: UNSPLASH('photo-1511578314322-379afb476865'),
    capacityFrom: 15,
  },
  {
    type: 'engagement',
    name: 'Engagements',
    description:
      'Mark the moment with fireworks of flavour, floral styling and a reveal your families will remember forever. We coordinate the proposal, the photographs and the celebration that follows.',
    image: UNSPLASH('photo-1519225421980-715cb0215aed'),
    capacityFrom: 20,
  },
  {
    type: 'private',
    name: 'Private Dining',
    description:
      'Take over a wing, the rooftop or the whole house — private dining tailored to your circle, your menu and your rhythm. Dedicated hosts, bespoke pricing and absolute discretion come as standard.',
    image: UNSPLASH('photo-1517248135467-4c7edcad34c4'),
    capacityFrom: 15,
  },
  {
    type: 'farewell',
    name: 'Farewell Nights',
    description:
      'Send them off in style with a send-off feast, memory boards and a menu built around their favourite dishes. We make the last dinner together feel like the first of many.',
    image: UNSPLASH('photo-1522202176988-66273c2fd55f'),
    capacityFrom: 12,
  },
  {
    type: 'wedding',
    name: 'Weddings',
    description:
      'From intimate nikah lunches to grand receptions, our wedding team choreographs menus, décor and seating with white-glove precision. One dedicated planner, endless possibilities.',
    image: UNSPLASH('photo-1529636798458-92182e662485'),
    capacityFrom: 50,
  },
  {
    type: 'graduation',
    name: 'Graduation Parties',
    description:
      'Celebrate the cap toss with a feast worthy of the journey — bubbly toasts, shareable spreads and space for the whole cohort. We handle the proud parents; you enjoy the applause.',
    image: UNSPLASH('photo-1523050854058-8df90110c9f1'),
    capacityFrom: 12,
  },
];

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
  return ['true', '1', 'on', 'yes'].includes(String(v).toLowerCase());
};
const isObjectId = (v) => /^[a-fA-F0-9]{24}$/.test(String(v));

const notify = (userId, data) =>
  Notification.create({ user: userId, type: 'event', ...data }).catch(() => {});

/** Accepts JSON objects, multipart strings ('true'/'false') or explicit cake fields. */
const parseCake = (body) => {
  const raw = body.cake;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return {
      required: toBool(raw.required, false),
      message: String(raw.message || ''),
      flavour: String(raw.flavour || ''),
    };
  }
  if (raw !== undefined && raw !== null && raw !== '') {
    return {
      required: toBool(raw, false),
      message: String(body.cakeMessage || ''),
      flavour: String(body.cakeFlavour || ''),
    };
  }
  if (body.cakeFlavour) return { required: true, message: '', flavour: String(body.cakeFlavour) };
  return null;
};

/* ------------------------------------------------------------------ public */

/** GET /api/events/types */
export const listEventTypes = async (_req, res) => {
  sendSuccess(res, EVENT_TYPE_CATALOG);
};

/** GET /api/events/packages?type=&active= */
export const listPackages = async (req, res) => {
  const filter = {};
  const active = typeof req.query.active === 'string' ? req.query.active : 'true';
  if (active === 'true') filter.active = true;
  else if (active === 'false') filter.active = false;
  const type = typeof req.query.type === 'string' ? req.query.type : '';
  if (type) {
    if (!EVENT_TYPES.includes(type)) throw new ApiError(400, 'Unknown event type.', { type: 'Invalid event type.' });
    filter.type = type;
  }
  const items = await EventPackage.find(filter).sort({ order: 1, price: 1 }).lean();
  sendSuccess(res, items);
};

/** GET /api/events/packages/:id — accepts id or slug. */
export const getPackage = async (req, res) => {
  const { id } = req.params;
  const query = isObjectId(id) ? { _id: id } : { slug: String(id).toLowerCase() };
  const pkg = await EventPackage.findOne(query).lean();
  if (!pkg) throw new ApiError(404, 'Event package not found.');
  sendSuccess(res, pkg);
};

/** POST /api/events/bookings — public, accepts multipart (file: referenceImage) or JSON. */
export const createEventBooking = async (req, res) => {
  await collectErrors(req, [
    body('name').trim().notEmpty().withMessage('Name is required.'),
    body('email').isEmail().withMessage('A valid email is required.').normalizeEmail(),
    body('phone').trim().notEmpty().withMessage('Phone number is required.'),
    body('eventType').isIn(EVENT_TYPES).withMessage('Please choose a valid event type.'),
    body('eventDate')
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .withMessage('Please choose a date (YYYY-MM-DD).')
      .bail()
      .custom((v) => v >= todayStr())
      .withMessage('The event date cannot be in the past.'),
    body('eventTime').trim().notEmpty().withMessage('Event time is required.'),
    body('guests').isInt({ min: 2 }).withMessage('Minimum 2 guests required.'),
    body('foodPreference').optional().isIn(['veg', 'nonveg', 'both']).withMessage('Invalid food preference.'),
    body('contactPreference').optional().isIn(['email', 'phone', 'whatsapp']).withMessage('Invalid preference.'),
    body('packageId')
      .optional({ nullable: true })
      .custom((v) => !v || v === 'null' || isObjectId(v))
      .withMessage('Invalid package selection.'),
    body('budget').optional({ nullable: true }).isLength({ max: 120 }).withMessage('Too long.'),
    body('decoration').optional({ nullable: true }).isLength({ max: 400 }).withMessage('Too long.'),
    body('theme').optional({ nullable: true }).isLength({ max: 200 }).withMessage('Too long.'),
    body('specialRequests').optional({ nullable: true }).isLength({ max: 800 }).withMessage('Too long.'),
  ]);

  const packageId = req.body.packageId && req.body.packageId !== 'null' ? req.body.packageId : null;
  let pkg = null;
  if (packageId) {
    pkg = await EventPackage.findOne({ _id: packageId, active: true });
    if (!pkg) throw new ApiError(400, 'The selected package is no longer available.', { packageId: 'Package not found.' });
  }

  const advancePayment = toBool(req.body.advancePayment, true);
  const settings = await Setting.get();
  const advanceAmount = advancePayment ? settings.eventAdvance : 0;
  const cake = parseCake(req.body);
  const referenceImage = req.file ? `/uploads/${req.file.filename}` : String(req.body.referenceImage || '');

  const booking = await EventBooking.create({
    user: req.user ? req.user._id : undefined,
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone,
    eventType: req.body.eventType,
    eventDate: req.body.eventDate,
    eventTime: req.body.eventTime,
    guests: Number(req.body.guests),
    budget: req.body.budget || '',
    package: pkg ? pkg._id : null,
    packageSnapshot: pkg ? { name: pkg.name, price: pkg.price } : undefined,
    foodPreference: req.body.foodPreference || 'both',
    decoration: req.body.decoration || '',
    theme: req.body.theme || '',
    ...(cake ? { cake } : {}),
    specialRequests: req.body.specialRequests || '',
    referenceImage,
    contactPreference: req.body.contactPreference || 'phone',
    advancePayment,
    advanceAmount,
    paymentStatus: advanceAmount > 0 ? 'pending' : 'none',
    status: 'pending',
  });

  if (req.user) {
    await notify(req.user._id, {
      title: 'Event enquiry received',
      message: `We received your ${booking.eventType} enquiry for ${booking.eventDate}. Our events team will confirm shortly.`,
      link: '/events',
    });
  }

  try {
    await sendEmail({
      to: booking.email,
      subject: 'Event enquiry received — The Saffron Table',
      html: emailLayout(
        'Event enquiry received',
        `<p>Dear ${booking.name},</p>
        <p>Thank you for considering The Saffron Table for your <strong>${booking.eventType}</strong> on <strong>${booking.eventDate}</strong> for <strong>${booking.guests} guests</strong>.</p>
        <p>Our events manager will call you within 24 hours to shape the menu, décor and run of the day.</p>`
      ),
      text: `We received your ${booking.eventType} enquiry for ${booking.eventDate}.`,
    });
  } catch {
    /* email delivery must never fail a booking */
  }

  sendSuccess(res, { booking }, 'Event booking request received! Our team will confirm within 24 hours.', undefined, 201);
};

/** GET /api/events/bookings/mine (protect) */
export const myEventBookings = async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit);
  const filter = { user: req.user._id };
  const [items, total] = await Promise.all([
    EventBooking.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('package', 'name slug price image type')
      .lean(),
    EventBooking.countDocuments(filter),
  ]);
  sendSuccess(res, items, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
};

/* ------------------------------------------------------------------ admin bookings */

/** GET /api/admin/event-bookings?status=&type=&date=&search=&page=&limit= */
export const adminListEventBookings = async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit);
  const filter = {};

  const status = typeof req.query.status === 'string' ? req.query.status : '';
  if (status && BOOKING_STATUSES.includes(status)) filter.status = status;

  const type = typeof req.query.type === 'string' ? req.query.type : '';
  if (type) {
    if (!EVENT_TYPES.includes(type)) throw new ApiError(400, 'Unknown event type.', { type: 'Invalid event type.' });
    filter.eventType = type;
  }

  const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';
  if (date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new ApiError(400, 'Please provide a valid date.', { date: 'Expected format YYYY-MM-DD.' });
    }
    filter.eventDate = date;
  }

  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }

  const [items, total] = await Promise.all([
    EventBooking.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('package', 'name slug price image type')
      .populate('user', 'name email')
      .lean(),
    EventBooking.countDocuments(filter),
  ]);

  sendSuccess(res, items, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
};

const STATUS_MESSAGES = {
  confirmed: 'has been confirmed',
  rejected: 'could not be accommodated',
  cancelled: 'has been cancelled',
  completed: 'is now complete',
  pending: 'is awaiting confirmation',
};

/** PATCH /api/admin/event-bookings/:id {status, notes?, paymentStatus?} */
export const adminUpdateEventBooking = async (req, res) => {
  await collectErrors(req, [
    param('id').isMongoId().withMessage('Invalid booking id.'),
    body('status').isIn(ADMIN_BOOKING_STATUSES).withMessage('Invalid status.'),
    body('paymentStatus').optional().isIn(PAYMENT_STATUSES).withMessage('Invalid payment status.'),
    body('notes').optional({ nullable: true }).isLength({ max: 600 }).withMessage('Notes are too long.'),
  ]);

  const booking = await EventBooking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Event booking not found.');

  const { status } = req.body;
  booking.status = status;
  if (req.body.notes !== undefined && req.body.notes !== null) booking.notes = req.body.notes;
  if (req.body.paymentStatus !== undefined) booking.paymentStatus = req.body.paymentStatus;
  if (status === 'cancelled' && !booking.cancelledAt) booking.cancelledAt = new Date();
  await booking.save();

  if (booking.user) {
    await notify(booking.user, {
      title: `Event ${status}`,
      message: `Your ${booking.eventType} on ${booking.eventDate} ${STATUS_MESSAGES[status]}.`,
      link: '/events',
    });
  }

  sendSuccess(res, booking, 'Event booking updated.');
};

/* ------------------------------------------------------------------ admin packages */

/** GET /api/admin/event-packages */
export const adminListPackages = async (req, res) => {
  const filter = {};
  const type = typeof req.query.type === 'string' ? req.query.type : '';
  if (type) {
    if (!EVENT_TYPES.includes(type)) throw new ApiError(400, 'Unknown event type.', { type: 'Invalid event type.' });
    filter.type = type;
  }
  if (req.query.active === 'true') filter.active = true;
  if (req.query.active === 'false') filter.active = false;
  const items = await EventPackage.find(filter).sort({ order: 1, price: 1 }).lean();
  sendSuccess(res, items);
};

const packageRules = (req, { partial }) => {
  const r = [];
  r.push(
    partial
      ? body('name').optional().trim().notEmpty().withMessage('Name is required.')
      : body('name').trim().notEmpty().withMessage('Name is required.')
  );
  r.push(
    partial
      ? body('type').optional().isIn(EVENT_TYPES).withMessage('Please choose a valid event type.')
      : body('type').isIn(EVENT_TYPES).withMessage('Please choose a valid event type.')
  );
  r.push(
    partial
      ? body('price').optional().isFloat({ min: 0 }).withMessage('Price must be 0 or more.')
      : body('price').isFloat({ min: 0 }).withMessage('Price must be 0 or more.')
  );
  r.push(
    partial
      ? body('guests').optional().isInt({ min: 1 }).withMessage('Guest count must be at least 1.')
      : body('guests').isInt({ min: 1 }).withMessage('Guest count must be at least 1.')
  );
  r.push(
    partial
      ? body('description').optional().trim().notEmpty().withMessage('Description is required.')
      : body('description').trim().notEmpty().withMessage('Description is required.')
  );
  r.push(body('image').optional({ nullable: true }).isLength({ max: 600 }).withMessage('Image URL is too long.'));
  r.push(body('order').optional().isInt({ min: 0 }).withMessage('Invalid order.'));
  r.push(body('perGuestPrice').optional().isFloat({ min: 0 }).withMessage('Invalid per-guest price.'));
  r.push(body('durationHours').optional().isFloat({ min: 0 }).withMessage('Invalid duration.'));
  return r;
};

const coercePackage = (body, target = {}) => {
  const out = target;
  const scalars = ['name', 'type', 'image', 'description', 'active', 'popular', 'order', 'perGuestPrice', 'durationHours'];
  for (const key of scalars) {
    if (body[key] !== undefined && body[key] !== null) {
      if (key === 'active' || key === 'popular') out[key] = toBool(body[key], out[key]);
      else if (['order', 'durationHours'].includes(key)) out[key] = Number(body[key]);
      else if (key === 'perGuestPrice') out[key] = Number(body[key]);
      else out[key] = body[key];
    }
  }
  if (body.price !== undefined && body.price !== null) out.price = Number(body.price);
  if (body.guests !== undefined && body.guests !== null) out.guests = Number(body.guests);
  const arrays = ['features', 'customizationOptions', 'terms'];
  for (const key of arrays) {
    if (Array.isArray(body[key])) out[key] = body[key].map(String).filter(Boolean);
  }
  if (body.inclusions && typeof body.inclusions === 'object') {
    out.inclusions = {
      food: Array.isArray(body.inclusions.food) ? body.inclusions.food.map(String) : [],
      drinks: Array.isArray(body.inclusions.drinks) ? body.inclusions.drinks.map(String) : [],
      decoration: Array.isArray(body.inclusions.decoration) ? body.inclusions.decoration.map(String) : [],
      services: Array.isArray(body.inclusions.services) ? body.inclusions.services.map(String) : [],
    };
  }
  return out;
};

/** GET /api/admin/event-packages/:id */
export const adminGetPackage = async (req, res) => {
  await collectErrors(req, [param('id').isMongoId().withMessage('Invalid package id.')]);
  const pkg = await EventPackage.findById(req.params.id).lean();
  if (!pkg) throw new ApiError(404, 'Event package not found.');
  sendSuccess(res, pkg);
};

/** POST /api/admin/event-packages */
export const adminCreatePackage = async (req, res) => {
  await collectErrors(req, packageRules(req, { partial: false }));
  try {
    const pkg = await EventPackage.create(coercePackage(req.body, {}));
    sendSuccess(res, pkg, 'Event package created.', undefined, 201);
  } catch (err) {
    if (err && err.code === 11000) throw new ApiError(409, 'A package with that name already exists.');
    if (err && err.name === 'ValidationError') {
      const field = Object.keys(err.errors || {})[0] || 'form';
      throw new ApiError(400, 'Please check the highlighted fields.', { [field]: err.message });
    }
    throw err;
  }
};

/** PUT /api/admin/event-packages/:id */
export const adminUpdatePackage = async (req, res) => {
  await collectErrors(req, [param('id').isMongoId().withMessage('Invalid package id.'), ...packageRules(req, { partial: true })]);
  const pkg = await EventPackage.findById(req.params.id);
  if (!pkg) throw new ApiError(404, 'Event package not found.');
  coercePackage(req.body, pkg);
  try {
    await pkg.save();
  } catch (err) {
    if (err && err.code === 11000) throw new ApiError(409, 'A package with that name already exists.');
    if (err && err.name === 'ValidationError') {
      const field = Object.keys(err.errors || {})[0] || 'form';
      throw new ApiError(400, 'Please check the highlighted fields.', { [field]: err.message });
    }
    throw err;
  }
  sendSuccess(res, pkg, 'Event package updated.');
};

/** DELETE /api/admin/event-packages/:id */
export const adminDeletePackage = async (req, res) => {
  await collectErrors(req, [param('id').isMongoId().withMessage('Invalid package id.')]);
  const pkg = await EventPackage.findById(req.params.id);
  if (!pkg) throw new ApiError(404, 'Event package not found.');

  const referenced = await EventBooking.exists({ package: pkg._id });
  if (referenced) {
    pkg.active = false;
    await pkg.save();
    return sendSuccess(res, pkg, 'This package has bookings on record, so it was deactivated instead of deleted.');
  }
  await pkg.deleteOne();
  return sendSuccess(res, null, 'Event package deleted.');
};
