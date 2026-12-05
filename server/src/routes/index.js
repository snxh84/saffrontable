import { Router } from 'express';
import authRoutes from './auth.routes.js';
import foodRoutes from './food.routes.js';
import cartRoutes from './cart.routes.js';
import couponRoutes from './coupon.routes.js';
import orderRoutes from './order.routes.js';
import paymentRoutes from './payment.routes.js';
import userRoutes from './user.routes.js';
import uploadRoutes from './upload.routes.js';
import reservationRoutes from './reservation.routes.js';
import eventRoutes from './event.routes.js';
import reviewRoutes from './review.routes.js';
import contentRoutes from './content.routes.js';
import notificationRoutes from './notification.routes.js';
import adminRoutes from './admin.routes.js';
import publicRoutes from './public.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/', foodRoutes); // /foods, /categories
router.use('/', cartRoutes); // /cart
router.use('/', couponRoutes); // /coupons
router.use('/', orderRoutes); // /orders + /admin/orders
router.use('/', paymentRoutes); // /payments + /admin/payments
router.use('/', userRoutes); // /users, /loyalty
router.use('/', uploadRoutes); // /uploads
router.use('/', reservationRoutes); // /reservations + /admin/{reservations,tables,slots}
router.use('/', eventRoutes); // /events + /admin/event-*
router.use('/', reviewRoutes); // /reviews + /admin/reviews
router.use('/', contentRoutes); // /content + /admin/{faqs,testimonials,gallery,banners,messages,newsletter}
router.use('/', notificationRoutes); // /notifications + /admin/notifications
router.use('/', adminRoutes); // /admin/{stats,customers,orders?,reports,exports,settings}
router.use('/', publicRoutes); // /health, /tables/public/:n

export default router;
