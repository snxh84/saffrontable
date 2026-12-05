import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect, authorize } from '../middleware/auth.js';
import {
  listFaqs, listTestimonials, listGallery, listBanners, getPublicSettings, createContactMessage, subscribeNewsletter,
  faqsCrud, testimonialsCrud, galleryCrud, bannersCrud,
  listMessages, updateMessage, deleteMessage, listNewsletter, deleteNewsletter, getAdminSettings, updateAdminSettings,
} from '../controllers/content.controller.js';

const router = Router();
const admin = [protect, authorize('admin')];

const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 5, message: { success: false, message: 'Too many messages. Please try again later.' } });
const newsletterLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, message: { success: false, message: 'Too many requests.' } });

/* --------------------------------------------------------------- public */
router.get('/content/faqs', asyncHandler(listFaqs));
router.get('/content/testimonials', asyncHandler(listTestimonials));
router.get('/content/gallery', asyncHandler(listGallery));
router.get('/content/banners', asyncHandler(listBanners));
router.get('/content/settings', asyncHandler(getPublicSettings));
router.post('/content/contact', contactLimiter, asyncHandler(createContactMessage));
router.post('/content/newsletter', newsletterLimiter, asyncHandler(subscribeNewsletter));

/* ---------------------------------------------------------------- admin CRUD */
router.get('/admin/faqs', ...admin, asyncHandler(faqsCrud.list));
router.post('/admin/faqs', ...admin, asyncHandler(faqsCrud.create));
router.put('/admin/faqs/:id', ...admin, asyncHandler(faqsCrud.update));
router.delete('/admin/faqs/:id', ...admin, asyncHandler(faqsCrud.remove));

router.get('/admin/testimonials', ...admin, asyncHandler(testimonialsCrud.list));
router.post('/admin/testimonials', ...admin, asyncHandler(testimonialsCrud.create));
router.put('/admin/testimonials/:id', ...admin, asyncHandler(testimonialsCrud.update));
router.delete('/admin/testimonials/:id', ...admin, asyncHandler(testimonialsCrud.remove));

router.get('/admin/gallery', ...admin, asyncHandler(galleryCrud.list));
router.post('/admin/gallery', ...admin, asyncHandler(galleryCrud.create));
router.put('/admin/gallery/:id', ...admin, asyncHandler(galleryCrud.update));
router.delete('/admin/gallery/:id', ...admin, asyncHandler(galleryCrud.remove));

router.get('/admin/banners', ...admin, asyncHandler(bannersCrud.list));
router.post('/admin/banners', ...admin, asyncHandler(bannersCrud.create));
router.put('/admin/banners/:id', ...admin, asyncHandler(bannersCrud.update));
router.delete('/admin/banners/:id', ...admin, asyncHandler(bannersCrud.remove));

/* ----------------------------------------------------------- admin messages */
router.get('/admin/messages', ...admin, asyncHandler(listMessages));
router.patch('/admin/messages/:id', ...admin, asyncHandler(updateMessage));
router.delete('/admin/messages/:id', ...admin, asyncHandler(deleteMessage));

router.get('/admin/newsletter', ...admin, asyncHandler(listNewsletter));
router.delete('/admin/newsletter/:id', ...admin, asyncHandler(deleteNewsletter));

router.get('/admin/settings', ...admin, asyncHandler(getAdminSettings));
router.put('/admin/settings', ...admin, asyncHandler(updateAdminSettings));

export default router;
