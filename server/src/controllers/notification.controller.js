import { body, param } from 'express-validator';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';

const NOTIF_TYPES = ['order', 'payment', 'reservation', 'event', 'promo', 'system'];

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

const pageParam = (v, dflt = 1) => Math.max(1, parseInt(v, 10) || dflt);
const limitParam = (v, dflt = 20) => Math.min(50, Math.max(1, parseInt(v, 10) || dflt));
const toBool = (v, dflt = false) => {
  if (v === undefined || v === null || v === '') return dflt;
  if (typeof v === 'boolean') return v;
  return ['true', '1', 'on', 'yes'].includes(String(v).toLowerCase());
};

/* ------------------------------------------------------------------ user */

/** GET /api/notifications?unreadOnly=&page=&limit= (protect) */
export const listNotifications = async (req, res) => {
  const page = pageParam(req.query.page);
  const limit = limitParam(req.query.limit);
  const unreadOnly = toBool(req.query.unreadOnly, false);

  const filter = { user: req.user._id };
  if (unreadOnly) filter.read = false;

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);

  sendSuccess(res, items, '', {
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    total,
    unreadCount,
  });
};

/** PATCH /api/notifications/:id/read (protect, owner) */
export const markNotificationRead = async (req, res) => {
  await collectErrors(req, [param('id').isMongoId().withMessage('Invalid notification id.')]);

  const notification = await Notification.findById(req.params.id);
  if (!notification) throw new ApiError(404, 'Notification not found.');
  if (String(notification.user) !== String(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to update this notification.');
  }

  notification.read = true;
  await notification.save();

  sendSuccess(res, notification, 'Marked as read.');
};

/** POST /api/notifications/read-all (protect, owner) */
export const markAllNotificationsRead = async (req, res) => {
  const result = await Notification.updateMany(
    { user: req.user._id, read: false },
    { $set: { read: true } }
  );
  sendSuccess(res, { updated: result.modifiedCount || 0 }, 'All notifications marked as read.');
};

/* ------------------------------------------------------------------ admin */

/** POST /api/admin/notifications/broadcast {title,message,type,link?} → every non-blocked user. */
export const broadcastNotification = async (req, res) => {
  await collectErrors(req, [
    body('title').trim().notEmpty().withMessage('Title is required.').isLength({ max: 120 }).withMessage('Title is too long.'),
    body('message').trim().notEmpty().withMessage('Message is required.').isLength({ max: 500 }).withMessage('Message is too long.'),
    body('type').isIn(NOTIF_TYPES).withMessage('Invalid notification type.'),
    body('link').optional({ nullable: true }).isLength({ max: 300 }).withMessage('Link is too long.'),
  ]);

  const { title, message, type } = req.body;
  const link = req.body.link || '';

  const users = await User.find({ isBlocked: { $ne: true } }).select('_id').lean();
  const docs = users.map((u) => ({ user: u._id, title, message, type, link, read: false }));
  if (docs.length) await Notification.insertMany(docs);

  sendSuccess(res, { sent: docs.length }, `Notification sent to ${docs.length} user${docs.length === 1 ? '' : 's'}.`, undefined, 201);
};
