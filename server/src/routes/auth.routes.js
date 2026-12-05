import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/auth.js';
import * as auth from '../controllers/auth.controller.js';

const router = Router();

/* Rate limiting on sensitive auth endpoints: 20 requests / 15 min per IP. */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

/* ------------------------------- public ------------------------------- */
router.post('/register', authLimiter, auth.register);
router.post('/login', authLimiter, auth.login);
router.post('/forgot-password', authLimiter, auth.forgotPassword);
router.post('/reset-password', authLimiter, auth.resetPassword);
router.get('/verify-email/:token', auth.verifyEmail);

/* ---------------------------- authenticated --------------------------- */
router.get('/me', protect, auth.me);
router.put('/profile', protect, auth.updateProfile);
router.put('/password', protect, auth.changePassword);
router.post('/resend-verification', protect, auth.resendVerification);

export default router;
