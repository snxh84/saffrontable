import crypto from 'crypto';
import { body } from 'express-validator';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { sendEmail, emailLayout } from '../utils/mailer.js';
import { signToken } from '../middleware/auth.js';

/* ----------------------------- local helpers ----------------------------- */

const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
const randomToken = () => crypto.randomBytes(32).toString('hex');
const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
/** devToken is exposed only when no SMTP is configured AND not in production. */
const isDev = () => !process.env.SMTP_HOST && process.env.NODE_ENV !== 'production';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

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

const notify = async (user, title, message, type = 'system', link = '') => {
  try {
    await Notification.create({ user, title, message, type, link });
  } catch (err) {
    console.error('notification failed:', err.message);
  }
};

const sendVerification = async (user, rawToken) => {
  const link = `${clientUrl()}/verify-email?token=${rawToken}`;
  try {
    await sendEmail({
      to: user.email,
      subject: 'Verify your email — The Saffron Table',
      text: `Hi ${user.name}, please verify your email by opening: ${link} (valid for 24 hours).`,
      html: emailLayout(
        'Verify your email',
        `<p>Hi ${esc(user.name)},</p>
         <p>Welcome to <strong>The Saffron Table</strong>. Please confirm your email address to activate your account and unlock order history, offers and loyalty points.</p>
         <p style="margin:26px 0"><a href="${link}" style="background:#E0A126;color:#100C09;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold">Verify my email</a></p>
         <p style="color:#6b5c4e;font-size:13px">This link expires in 24 hours. If the button does not work, paste this link into your browser:<br>${esc(link)}</p>`
      ),
    });
  } catch (err) {
    console.error('verification email failed:', err.message);
  }
};

/* --------------------------------- auth ---------------------------------- */

export const register = asyncHandler(async (req, res) => {
  await runChecks(req, [
    body('name').trim().notEmpty().withMessage('Name is required.').isLength({ max: 80 }).withMessage('Name is too long.'),
    body('email').trim().notEmpty().withMessage('Email is required.').isEmail().withMessage('Please enter a valid email.').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('phone').optional({ checkFalsy: true }).trim().matches(/^[+\d][\d\s-]{7,15}$/).withMessage('Please enter a valid phone number.'),
  ]);

  const { name, email, password, phone } = req.body;
  const existing = await User.exists({ email: String(email).toLowerCase() });
  if (existing) throw new ApiError(409, 'An account with this email already exists.');

  const rawToken = randomToken();
  const user = await User.create({
    name: String(name).trim(),
    email,
    password,
    phone: phone ? String(phone).trim() : '',
    role: 'customer',
    verificationToken: sha256(rawToken),
    verificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000), // +24h
  });

  await sendVerification(user, rawToken);
  await notify(
    user._id,
    'Welcome to The Saffron Table',
    'Your account is ready. Verify your email to unlock offers, order history and loyalty points.',
    'system',
    '/verify-email'
  );

  const token = signToken(user);
  const data = { user, token };
  if (isDev()) data.devToken = rawToken;

  return sendSuccess(res, data, 'Account created. Please check your email to verify your address.');
});

export const login = asyncHandler(async (req, res) => {
  await runChecks(req, [
    body('email').trim().notEmpty().withMessage('Email is required.').isEmail().withMessage('Please enter a valid email.').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required.'),
  ]);

  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  const valid = user ? await user.comparePassword(password) : false;
  if (!user || !valid) throw new ApiError(401, 'Invalid email or password.');
  if (user.isBlocked) throw new ApiError(403, 'Your account has been suspended. Please contact support.');

  user.lastLoginAt = new Date();
  await user.save();

  return sendSuccess(res, { user, token: signToken(user) }, 'Logged in successfully.');
});

export const me = asyncHandler(async (req, res) => sendSuccess(res, req.user));

export const updateProfile = asyncHandler(async (req, res) => {
  await runChecks(req, [
    body('name').optional({ checkFalsy: true }).trim().isLength({ min: 1, max: 80 }).withMessage('Please enter a valid name.'),
    body('phone').optional({ checkFalsy: true }).trim().matches(/^[+\d][\d\s-]{7,15}$/).withMessage('Please enter a valid phone number.'),
  ]);

  const user = req.user;
  if (typeof req.body.name === 'string' && req.body.name.trim()) user.name = req.body.name.trim();
  if (typeof req.body.phone === 'string') user.phone = req.body.phone.trim();
  if (typeof req.body.avatar === 'string') user.avatar = req.body.avatar;
  await user.save();

  return sendSuccess(res, user, 'Profile updated.');
});

export const changePassword = asyncHandler(async (req, res) => {
  await runChecks(req, [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
  ]);

  const user = await User.findById(req.user._id).select('+password');
  if (!user) throw new ApiError(401, 'Account no longer exists.');

  const valid = await user.comparePassword(req.body.currentPassword);
  if (!valid) throw new ApiError(401, 'Your current password is incorrect.');

  user.password = req.body.newPassword;
  await user.save();

  return sendSuccess(res, null, 'Password changed successfully.');
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await runChecks(req, [
    body('email').trim().notEmpty().withMessage('Email is required.').isEmail().withMessage('Please enter a valid email.').normalizeEmail(),
  ]);

  const user = await User.findOne({ email: String(req.body.email).toLowerCase().trim() });
  const generic = 'If an account exists for that email, a password reset link has been sent.';

  // Generic success regardless of whether the account exists (no account enumeration).
  if (!user) return sendSuccess(res, undefined, generic);

  const rawToken = randomToken();
  user.resetPasswordToken = sha256(rawToken);
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // +15min
  await user.save();

  const link = `${clientUrl()}/reset-password?token=${rawToken}`;
  try {
    await sendEmail({
      to: user.email,
      subject: 'Reset your password — The Saffron Table',
      text: `Hi ${user.name}, reset your password here: ${link} (valid for 15 minutes).`,
      html: emailLayout(
        'Reset your password',
        `<p>Hi ${esc(user.name)},</p>
         <p>We received a request to reset your password. The link below is valid for <strong>15 minutes</strong>.</p>
         <p style="margin:26px 0"><a href="${link}" style="background:#E0A126;color:#100C09;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold">Reset password</a></p>
         <p style="color:#6b5c4e;font-size:13px">If you did not request this, you can safely ignore this email.</p>`
      ),
    });
  } catch (err) {
    console.error('reset email failed:', err.message);
  }

  const data = isDev() ? { devToken: rawToken } : undefined;
  return sendSuccess(res, data, generic);
});

export const resetPassword = asyncHandler(async (req, res) => {
  await runChecks(req, [
    body('token').notEmpty().withMessage('Reset token is required.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
  ]);

  const user = await User.findOne({
    resetPasswordToken: sha256(req.body.token),
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) throw new ApiError(400, 'This password reset link is invalid or has expired. Please request a new one.');

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  return sendSuccess(res, null, 'Password reset successfully. You can now login.');
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await User.findOne({ verificationToken: sha256(req.params.token) });
  if (!user) throw new ApiError(400, 'This verification link is invalid or has already been used.');
  if (user.verificationExpires && user.verificationExpires < new Date()) {
    throw new ApiError(400, 'This verification link has expired. Please resend the verification email.');
  }

  user.emailVerified = true;
  user.verificationToken = undefined;
  user.verificationExpires = undefined;
  await user.save();

  return sendSuccess(res, { verified: true }, 'Email verified successfully.');
});

export const resendVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(401, 'Account no longer exists.');
  if (user.emailVerified) throw new ApiError(400, 'Your email is already verified.');

  const rawToken = randomToken();
  user.verificationToken = sha256(rawToken);
  user.verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // +24h
  await user.save();

  await sendVerification(user, rawToken);

  const data = isDev() ? { devToken: rawToken } : undefined;
  return sendSuccess(res, data, 'Verification email sent. Please check your inbox.');
});
