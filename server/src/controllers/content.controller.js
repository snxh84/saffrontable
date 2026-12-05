import { body, param } from 'express-validator';
import FAQ from '../models/FAQ.js';
import Testimonial from '../models/Testimonial.js';
import Gallery from '../models/Gallery.js';
import Banner from '../models/Banner.js';
import ContactMessage from '../models/ContactMessage.js';
import NewsletterSubscriber from '../models/NewsletterSubscriber.js';
import Setting from '../models/Setting.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';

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
const toBool = (v, dflt = false) => {
  if (v === undefined || v === null || v === '') return dflt;
  if (typeof v === 'boolean') return v;
  return ['true', '1', 'on', 'yes'].includes(String(v).toLowerCase());
};

/** The singleton Setting doc minus internal fields (docs/API.md §11). */
const publicSetting = async () => {
  const doc = await Setting.get();
  const obj = doc.toObject();
  delete obj.__v;
  delete obj.key;
  delete obj.createdAt;
  delete obj.updatedAt;
  return obj;
};

/* ------------------------------------------------------------------ public content */

/** GET /api/content/faqs?active=&order= */
export const listFaqs = async (req, res) => {
  const filter = {};
  if (req.query.active !== undefined) filter.active = toBool(req.query.active, true);
  else filter.active = true;
  const items = await FAQ.find(filter).sort({ order: 1, createdAt: 1 }).lean();
  sendSuccess(res, items);
};

/** GET /api/content/testimonials?approved=&featured=true */
export const listTestimonials = async (req, res) => {
  const filter = {};
  if (req.query.approved !== undefined) filter.approved = toBool(req.query.approved, true);
  else filter.approved = true;
  if (req.query.featured === 'true' || req.query.featured === '1') filter.featured = true;
  const items = await Testimonial.find(filter).sort({ order: 1, createdAt: -1 }).lean();
  sendSuccess(res, items);
};

/** GET /api/content/gallery?category=&page=&limit= */
export const listGallery = async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit);
  const filter = { active: true };
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  if (category) filter.category = category;

  const [items, total] = await Promise.all([
    Gallery.find(filter).sort({ featured: -1, order: 1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Gallery.countDocuments(filter),
  ]);
  sendSuccess(res, items, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
};

/** GET /api/content/banners?active=&order= */
export const listBanners = async (req, res) => {
  const filter = {};
  if (req.query.active !== undefined) filter.active = toBool(req.query.active, true);
  else filter.active = true;
  const items = await Banner.find(filter).sort({ order: 1, createdAt: -1 }).lean();
  sendSuccess(res, items);
};

/** GET /api/content/settings */
export const getPublicSettings = async (_req, res) => {
  sendSuccess(res, await publicSetting());
};

/** POST /api/content/contact (rate limited in the route) */
export const createContactMessage = async (req, res) => {
  await collectErrors(req, [
    body('name').trim().notEmpty().withMessage('Name is required.'),
    body('email').isEmail().withMessage('A valid email is required.').normalizeEmail(),
    body('phone').optional({ nullable: true }).isLength({ max: 40 }).withMessage('Invalid phone.'),
    body('subject').optional({ nullable: true }).isLength({ max: 150 }).withMessage('Subject is too long.'),
    body('message').trim().notEmpty().withMessage('Message is required.').isLength({ max: 2000 }).withMessage('Message is too long.'),
  ]);

  await ContactMessage.create({
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone || '',
    subject: req.body.subject || 'General enquiry',
    message: req.body.message,
    status: 'new',
  });

  // Generic acknowledgement — never leaks whether an address exists.
  sendSuccess(
    res,
    { received: true },
    'Thank you for reaching out! Our team will get back to you within one business day.',
    undefined,
    201
  );
};

/** POST /api/content/newsletter (rate limited in the route) — idempotent. */
export const subscribeNewsletter = async (req, res) => {
  await collectErrors(req, [body('email').isEmail().withMessage('A valid email is required.').normalizeEmail()]);
  const email = req.body.email;

  const existing = await NewsletterSubscriber.findOne({ email });
  if (existing) {
    if (!existing.active) {
      existing.active = true;
      existing.unsubscribedAt = null;
      await existing.save();
    }
    return sendSuccess(res, { email: existing.email, alreadySubscribed: true }, 'You are already on the list — welcome back!');
  }

  await NewsletterSubscriber.create({ email, active: true, source: 'website' });
  return sendSuccess(res, { email, alreadySubscribed: false }, 'Subscribed! Watch your inbox for stories and offers.', undefined, 201);
};

/* ------------------------------------------------------------------ admin CRUD */

/**
 * Builds list/create/update/remove handlers for a content collection.
 * spec = { field: 'str' | 'int' | 'float' | 'bool' } — how the body is coerced.
 */
const buildAdminCrud = ({ model, label, searchFields, sort, rules, spec }) => {
  const applyBody = (target, src) => {
    for (const [key, kind] of Object.entries(spec)) {
      const v = src[key];
      if (v === undefined || v === null) continue;
      if (kind === 'bool') target[key] = toBool(v, target[key]);
      else if (kind === 'int' || kind === 'float') {
        const n = Number(v);
        if (!Number.isNaN(n)) target[key] = n;
      } else target[key] = v;
    }
    return target;
  };

  const handleWriteError = (err) => {
    if (err && err.code === 11000) throw new ApiError(409, `A ${label.toLowerCase()} with that value already exists.`);
    if (err && err.name === 'ValidationError') {
      const field = Object.keys(err.errors || {})[0] || 'form';
      throw new ApiError(400, 'Please check the highlighted fields.', { [field]: err.message });
    }
    throw err;
  };

  const list = async (req, res) => {
    const page = pageParam(req.query.page);
    const limit = limitParam(req.query.limit);
    const filter = {};
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search && searchFields.length) {
      filter.$or = searchFields.map((f) => ({ [f]: new RegExp(escapeRegex(search), 'i') }));
    }
    if (req.query.active === 'true') filter.active = true;
    if (req.query.active === 'false') filter.active = false;
    if (req.query.featured === 'true') filter.featured = true;

    const [items, total] = await Promise.all([
      model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      model.countDocuments(filter),
    ]);
    sendSuccess(res, items, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
  };

  const create = async (req, res) => {
    await collectErrors(req, rules);
    try {
      const doc = await model.create(applyBody({}, req.body));
      sendSuccess(res, doc, `${label} created.`, undefined, 201);
    } catch (err) {
      handleWriteError(err);
    }
  };

  const update = async (req, res) => {
    await collectErrors(req, [param('id').isMongoId().withMessage(`Invalid ${label.toLowerCase()} id.`), ...rules]);
    const doc = await model.findById(req.params.id);
    if (!doc) throw new ApiError(404, `${label} not found.`);
    applyBody(doc, req.body);
    try {
      await doc.save();
    } catch (err) {
      handleWriteError(err);
    }
    sendSuccess(res, doc, `${label} updated.`);
  };

  const remove = async (req, res) => {
    await collectErrors(req, [param('id').isMongoId().withMessage(`Invalid ${label.toLowerCase()} id.`)]);
    const doc = await model.findById(req.params.id);
    if (!doc) throw new ApiError(404, `${label} not found.`);
    await doc.deleteOne();
    sendSuccess(res, null, `${label} deleted.`);
  };

  return { list, create, update, remove };
};

const CRUD_SORT = { order: 1, createdAt: -1 };

export const faqsCrud = buildAdminCrud({
  model: FAQ,
  label: 'FAQ',
  searchFields: ['question', 'answer'],
  sort: CRUD_SORT,
  spec: { question: 'str', answer: 'str', category: 'str', order: 'int', active: 'bool' },
  rules: [
    body('question').trim().notEmpty().withMessage('Question is required.'),
    body('answer').trim().notEmpty().withMessage('Answer is required.'),
    body('category').optional().isIn(['general', 'ordering', 'reservations', 'events', 'payments']).withMessage('Invalid category.'),
    body('order').optional().isInt({ min: 0 }).withMessage('Invalid order.'),
    body('active').optional().isBoolean({ loose: true }).withMessage('Invalid flag.'),
  ],
});

export const testimonialsCrud = buildAdminCrud({
  model: Testimonial,
  label: 'Testimonial',
  searchFields: ['name', 'comment'],
  sort: CRUD_SORT,
  spec: {
    name: 'str', role: 'str', avatar: 'str', rating: 'int', comment: 'str',
    featured: 'bool', approved: 'bool', order: 'int',
  },
  rules: [
    body('name').trim().notEmpty().withMessage('Name is required.'),
    body('comment').trim().notEmpty().withMessage('Comment is required.').isLength({ max: 600 }).withMessage('Too long.'),
    body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.'),
    body('role').optional({ nullable: true }).isLength({ max: 80 }).withMessage('Too long.'),
    body('order').optional().isInt({ min: 0 }).withMessage('Invalid order.'),
    body('featured').optional().isBoolean({ loose: true }).withMessage('Invalid flag.'),
    body('approved').optional().isBoolean({ loose: true }).withMessage('Invalid flag.'),
  ],
});

export const galleryCrud = buildAdminCrud({
  model: Gallery,
  label: 'Gallery item',
  searchFields: ['title', 'description'],
  sort: CRUD_SORT,
  spec: { title: 'str', category: 'str', image: 'str', description: 'str', featured: 'bool', active: 'bool', order: 'int' },
  rules: [
    body('title').trim().notEmpty().withMessage('Title is required.'),
    body('category')
      .isIn(['interior', 'exterior', 'food', 'chef', 'birthday', 'anniversary', 'private', 'event', 'moments'])
      .withMessage('Invalid category.'),
    body('image').trim().notEmpty().withMessage('Image is required.'),
    body('description').optional({ nullable: true }).isLength({ max: 300 }).withMessage('Too long.'),
    body('order').optional().isInt({ min: 0 }).withMessage('Invalid order.'),
    body('featured').optional().isBoolean({ loose: true }).withMessage('Invalid flag.'),
    body('active').optional().isBoolean({ loose: true }).withMessage('Invalid flag.'),
  ],
});

export const bannersCrud = buildAdminCrud({
  model: Banner,
  label: 'Banner',
  searchFields: ['title', 'subtitle'],
  sort: CRUD_SORT,
  spec: {
    title: 'str', subtitle: 'str', image: 'str', cta: 'str', link: 'str',
    type: 'str', code: 'str', active: 'bool', order: 'int',
  },
  rules: [
    body('title').trim().notEmpty().withMessage('Title is required.'),
    body('subtitle').optional({ nullable: true }).isLength({ max: 240 }).withMessage('Too long.'),
    body('type').optional().isIn(['promo', 'offer', 'event']).withMessage('Invalid banner type.'),
    body('order').optional().isInt({ min: 0 }).withMessage('Invalid order.'),
    body('active').optional().isBoolean({ loose: true }).withMessage('Invalid flag.'),
  ],
});

/* ------------------------------------------------------------------ admin messages */

const MESSAGE_STATUSES = ['new', 'read', 'replied'];

/** GET /api/admin/messages?status=&page=&limit= */
export const listMessages = async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit);
  const filter = {};
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  if (status && MESSAGE_STATUSES.includes(status)) filter.status = status;

  const [items, total] = await Promise.all([
    ContactMessage.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    ContactMessage.countDocuments(filter),
  ]);
  sendSuccess(res, items, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
};

/** PATCH /api/admin/messages/:id {status} */
export const updateMessage = async (req, res) => {
  await collectErrors(req, [
    param('id').isMongoId().withMessage('Invalid message id.'),
    body('status').isIn(MESSAGE_STATUSES).withMessage('Invalid status.'),
  ]);
  const message = await ContactMessage.findById(req.params.id);
  if (!message) throw new ApiError(404, 'Message not found.');
  message.status = req.body.status;
  await message.save();
  sendSuccess(res, message, 'Message updated.');
};

/** DELETE /api/admin/messages/:id */
export const deleteMessage = async (req, res) => {
  await collectErrors(req, [param('id').isMongoId().withMessage('Invalid message id.')]);
  const message = await ContactMessage.findById(req.params.id);
  if (!message) throw new ApiError(404, 'Message not found.');
  await message.deleteOne();
  sendSuccess(res, null, 'Message deleted.');
};

/* ------------------------------------------------------------------ admin newsletter */

/** GET /api/admin/newsletter?page=&limit= */
export const listNewsletter = async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit);
  const [items, total] = await Promise.all([
    NewsletterSubscriber.find({}).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    NewsletterSubscriber.countDocuments({}),
  ]);
  sendSuccess(res, items, '', { page, pages: Math.max(1, Math.ceil(total / limit)), total });
};

/** DELETE /api/admin/newsletter/:id */
export const deleteNewsletter = async (req, res) => {
  await collectErrors(req, [param('id').isMongoId().withMessage('Invalid id.')]);
  const sub = await NewsletterSubscriber.findById(req.params.id);
  if (!sub) throw new ApiError(404, 'Subscriber not found.');
  await sub.deleteOne();
  sendSuccess(res, null, 'Subscriber removed.');
};

/* ------------------------------------------------------------------ admin settings */

/** GET /api/admin/settings */
export const getAdminSettings = async (_req, res) => {
  const doc = await Setting.get();
  sendSuccess(res, doc.toObject());
};

/** PUT /api/admin/settings */
export const updateAdminSettings = async (req, res) => {
  const doc = await Setting.get();
  const editable = [
    'restaurantName', 'tagline', 'tagline2', 'phone', 'email', 'whatsapp',
    'address', 'geo', 'mapEmbedUrl', 'openingHours', 'social',
    'gstRate', 'serviceChargeRate', 'deliveryFee', 'reservationAdvance', 'eventAdvance',
    'minOrderValue', 'about', 'mission', 'vision', 'deliveryRadiusKm',
    'tableOrderingEnabled', 'loyaltyEarnRate',
  ];
  for (const key of editable) {
    if (req.body[key] !== undefined && req.body[key] !== null) doc.set(key, req.body[key]);
  }
  try {
    await doc.save();
  } catch (err) {
    if (err && err.name === 'ValidationError') {
      const field = Object.keys(err.errors || {})[0] || 'form';
      throw new ApiError(400, 'Please check the highlighted fields.', { [field]: err.message });
    }
    throw err;
  }
  sendSuccess(res, doc.toObject(), 'Settings updated.');
};
