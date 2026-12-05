import mongoose from 'mongoose';
import { pathToFileURL } from 'url';

import User from '../models/User.js';
import Category from '../models/Category.js';
import FoodItem from '../models/FoodItem.js';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Coupon from '../models/Coupon.js';
import Table from '../models/Table.js';
import TimeSlot from '../models/TimeSlot.js';
import Reservation from '../models/Reservation.js';
import EventPackage from '../models/EventPackage.js';
import EventBooking from '../models/EventBooking.js';
import Review from '../models/Review.js';
import Notification from '../models/Notification.js';
import Gallery from '../models/Gallery.js';
import ContactMessage from '../models/ContactMessage.js';
import NewsletterSubscriber from '../models/NewsletterSubscriber.js';
import FAQ from '../models/FAQ.js';
import Testimonial from '../models/Testimonial.js';
import Banner from '../models/Banner.js';
import Setting from '../models/Setting.js';
import LoyaltyTransaction from '../models/LoyaltyTransaction.js';

import { connectDB } from '../config/db.js';
import { computePricing } from '../utils/pricing.js';
import { CATEGORY_META } from './data/categories.js';
import { buildFoods } from './data/foods.js';
import { TABLES, TIME_SLOTS } from './data/tables.js';
import { EVENT_PACKAGES } from './data/eventPackages.js';
import { COUPONS } from './data/coupons.js';
import { TESTIMONIALS } from './data/testimonials.js';
import { GALLERY } from './data/gallery.js';
import { FAQS } from './data/faqs.js';
import { BANNERS } from './data/banners.js';
import { RESTAURANT_SETTINGS } from './data/settings.js';

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(19, 30, 0, 0);
  return d;
};
const iso = (d, addDays = 0) => {
  const x = new Date(d);
  x.setDate(x.getDate() + addDays);
  return x.toISOString().slice(0, 10);
};

export async function seedIfEmpty() {
  const existing = await User.estimatedDocumentCount();
  if (existing > 0) return { seeded: false, skipped: true };

  // ---- wipe ordered ----
  const collections = [
    Setting, User, Category, FoodItem, Cart, Order, Payment, Coupon, Table, TimeSlot, Reservation,
    EventPackage, EventBooking, Review, Notification, Gallery, ContactMessage, NewsletterSubscriber,
    FAQ, Testimonial, Banner, LoyaltyTransaction,
  ];
  for (const C of collections) await C.deleteMany({});

  // ---- settings ----
  const settingsDoc = await Setting.create({ key: 'restaurant', ...RESTAURANT_SETTINGS });
  const GST = settingsDoc.gstRate ?? 5;
  const SVC = settingsDoc.serviceChargeRate ?? 3;
  const DELIVERY = settingsDoc.deliveryFee ?? 49;

  // ---- users ----
  const admin = await User.create({ name: 'Saffron Admin', email: 'admin@saffrontable.in', phone: '+919876543210', password: 'Admin@123', role: 'admin', emailVerified: true, avatar: 'https://i.pravatar.cc/120?img=12' });
  const priya = await User.create({
    name: 'Priya Sharma', email: 'priya@example.com', phone: '+919812345678', password: 'User@123', emailVerified: true,
    avatar: 'https://i.pravatar.cc/120?img=5', loyaltyPoints: 1240,
    addresses: [
      { label: 'Home', line1: '12 Koramangala 4th Block', city: 'Bengaluru', state: 'Karnataka', zip: '560034', phone: '+919812345678', isDefault: true },
      { label: 'Work', line1: 'WeWork Prestige Trade Tower', line2: 'Palace Road', city: 'Bengaluru', state: 'Karnataka', zip: '560001', phone: '+919812345678' },
    ],
    preferences: { vegOnly: false, spicePreference: 'medium', language: 'en' },
  });
  const rahul = await User.create({ name: 'Rahul Verma', email: 'rahul@example.com', password: 'User@123', emailVerified: true, avatar: 'https://i.pravatar.cc/120?img=13', loyaltyPoints: 380 });
  const meera = await User.create({ name: 'Meera Iyer', email: 'meera@example.com', password: 'User@123', emailVerified: true, avatar: 'https://i.pravatar.cc/120?img=9', loyaltyPoints: 90 });

  // ---- categories ----
  const categories = await Category.insertMany(
    CATEGORY_META.map((c, i) => ({ name: c.name, description: c.description, image: c.image, order: i, active: true }))
  );

  // ---- foods ----
  const foodDocs = await FoodItem.insertMany(buildFoods(categories));
  const catName = new Map(categories.map((c) => [String(c._id), c.name]));

  // ---- tables & slots ----
  await Table.insertMany(TABLES);
  await TimeSlot.insertMany(TIME_SLOTS);
  const tables = await Table.find({}).lean();

  // ---- event packages & coupons & content ----
  const packages = await EventPackage.insertMany(EVENT_PACKAGES);
  await Coupon.insertMany(COUPONS);
  await Testimonial.insertMany(TESTIMONIALS || []);
  await Gallery.insertMany(GALLERY || []);
  await FAQ.insertMany(FAQS || []);
  await Banner.insertMany(BANNERS || []);

  // ---- sample orders ----
  const snap = (f, qty = 1) => ({
    food: f._id, name: f.name, image: f.image, isVeg: f.isVeg,
    price: f.discountedPrice || f.price, qty, customizations: [], addOns: [], instructions: '',
    lineTotal: Math.round((f.discountedPrice || f.price) * qty * 100) / 100,
  });

  const paid = (subtotal, orderType = 'delivery') => computePricing({ subtotal, discount: 0, orderType, settings: { gstRate: GST, serviceChargeRate: SVC, deliveryFee: DELIVERY } });

  const orderSpecs = [
    { status: 'delivered', pay: 'paid', method: 'upi', type: 'delivery', user: priya, days: 1, items: [0, 1] },
    { status: 'delivered', pay: 'paid', method: 'card', type: 'dinein', user: rahul, days: 2, items: [5, 8] },
    { status: 'delivered', pay: 'paid', method: 'razorpay', type: 'pickup', user: meera, days: 3, items: [12, 40] },
    { status: 'delivered', pay: 'paid', method: 'netbanking', type: 'delivery', user: priya, days: 4, items: [20, 22, 30] },
    { status: 'delivered', pay: 'paid', method: 'cash', type: 'dinein', user: null, days: 5, items: [3] },
    { status: 'preparing', pay: 'paid', method: 'upi', type: 'delivery', user: priya, days: 0, items: [2, 14] },
    { status: 'confirmed', pay: 'paid', method: 'card', type: 'pickup', user: rahul, days: 0, items: [9] },
    { status: 'placed', pay: 'pending', method: 'razorpay', type: 'delivery', user: meera, days: 0, items: [1, 2, 3] },
    { status: 'out_for_delivery', pay: 'paid', method: 'upi', type: 'delivery', user: priya, days: 0, items: [10, 11] },
    { status: 'cancelled', pay: 'refunded', method: 'card', type: 'delivery', user: rahul, days: 1, items: [4, 6] },
    { status: 'rejected', pay: 'failed', method: 'upi', type: 'delivery', user: meera, days: 2, items: [7] },
    { status: 'delivered', pay: 'cod_pending', method: 'cash', type: 'delivery', user: null, days: 6, items: [15] },
    { status: 'ready', pay: 'paid', method: 'razorpay', type: 'dinein', user: priya, days: 0, items: [0, 3, 18] },
    { status: 'delivered', pay: 'paid', method: 'upi', type: 'pickup', user: rahul, days: 8, items: [21, 23] },
  ];

  const createdOrders = [];
  for (const [idx, s] of orderSpecs.entries()) {
    const items = s.items.map((n, i) => snap(foodDocs[n % foodDocs.length], (i % 2) + 1));
    const subtotal = items.reduce((t, i) => t + i.lineTotal, 0);
    const pricing = paid(subtotal, s.type);
    const coupon = idx % 4 === 0 ? { code: 'SAFFRON20', discount: 0, title: '20% off' } : null;
    const order = await Order.create({
      orderNumber: `ST-SEED-${1000 + idx}`,
      user: s.user?._id,
      customer: { name: s.user?.name || 'Walk-in Guest', phone: s.user?.phone || '+919800000000', email: s.user?.email || 'guest@example.com' },
      orderType: s.type, status: s.status, paymentStatus: s.pay, paymentMethod: s.method,
      items, pricing, coupon,
      instructions: idx % 3 === 0 ? 'No onions please' : '',
      tableNumber: s.type === 'dinein' ? `T${(idx % 8) + 1}` : '',
      timeline: [{ status: 'placed', at: daysAgo(s.days) }, ...(s.status !== 'placed' ? [{ status: s.status, at: daysAgo(s.days) }] : [])],
      cancellation: s.status === 'cancelled' ? { reason: 'Changed my mind', at: daysAgo(s.days), by: 'customer' } : undefined,
      createdAt: daysAgo(s.days), updatedAt: daysAgo(s.days),
    });
    createdOrders.push(order);
    if (s.pay === 'paid') {
      await Payment.create({
        user: s.user?._id || admin._id, order: order._id, purpose: 'order', amount: pricing.total, currency: 'INR',
        method: s.method, status: 'captured', razorpayOrderId: `order_seed${1000 + idx}`, razorpayPaymentId: `pay_seed${1000 + idx}`,
        createdAt: daysAgo(s.days),
      });
    }
  }

  // ---- reservations ----
  const resSpecs = [
    { status: 'confirmed', guests: 4, user: priya, days: -1, time: '19:30', occ: 'anniversary' },
    { status: 'confirmed', guests: 2, user: rahul, days: -2, time: '20:00', occ: 'date' },
    { status: 'confirmed', guests: 8, user: meera, days: 1, time: '13:00', occ: 'family' },
    { status: 'confirmed', guests: 6, user: priya, days: 3, time: '19:00', occ: 'birthday' },
    { status: 'pending', guests: 5, user: null, days: 2, time: '20:30', occ: 'casual' },
    { status: 'pending', guests: 10, user: meera, days: 4, time: '19:30', occ: 'business' },
    { status: 'completed', guests: 3, user: rahul, days: 5, time: '12:30', occ: 'casual' },
    { status: 'cancelled', guests: 2, user: null, days: 3, time: '13:30', occ: 'casual' },
    { status: 'rejected', guests: 25, user: meera, days: 6, time: '20:00', occ: 'kitty' },
  ];
  for (const [i, s] of resSpecs.entries()) {
    const table = tables[i % tables.length];
    await Reservation.create({
      user: s.user?._id, date: iso(new Date(), s.days), time: s.time, guests: s.guests,
      seatingType: i % 5 === 2 ? 'outdoor' : i % 7 === 3 ? 'private' : 'indoor',
      table: table._id, tableNumber: table.tableNumber, occasion: s.occ, status: s.status,
      customer: { name: s.user?.name || 'Guest', phone: s.user?.phone || '+919800000001', email: s.user?.email || 'guest@example.com' },
      advanceAmount: s.status === 'confirmed' ? (settingsDoc.reservationAdvance ?? 500) : 0, paymentStatus: s.status === 'confirmed' ? 'paid' : 'none',
      createdAt: daysAgo(s.days + 1),
    });
  }

  // ---- event bookings ----
  const evSpecs = [
    { type: 'birthday', status: 'pending', guests: 20, user: priya, days: 5 },
    { type: 'anniversary', status: 'confirmed', guests: 12, user: rahul, days: 7 },
    { type: 'corporate', status: 'pending', guests: 40, user: meera, days: 10 },
    { type: 'kitty', status: 'confirmed', guests: 15, user: priya, days: 3 },
    { type: 'family', status: 'completed', guests: 18, user: rahul, days: -2 },
    { type: 'wedding', status: 'pending', guests: 60, user: null, days: 14 },
  ];
  for (const [i, s] of evSpecs.entries()) {
    const pkg = packages[i % packages.length];
    await EventBooking.create({
      user: s.user?._id, name: s.user?.name || 'Event Planner', email: s.user?.email || 'events@example.com', phone: '+919876500000',
      eventType: s.type, eventDate: iso(new Date(), s.days), eventTime: '19:30', guests: s.guests, budget: '₹50k+',
      package: pkg._id, packageSnapshot: { name: pkg.name, price: pkg.price }, foodPreference: 'both', decoration: 'Floral + gold', theme: 'Elegant',
      cake: { required: s.type === 'birthday', message: s.type === 'birthday' ? 'Happy Birthday!' : '', flavour: 'Chocolate' },
      contactPreference: 'phone', status: s.status, paymentStatus: s.status === 'confirmed' ? 'paid' : 'none',
      advanceAmount: s.status === 'confirmed' ? (settingsDoc.eventAdvance ?? 5000) : 0, createdAt: daysAgo(s.days + 1),
    });
  }

  // ---- reviews ----
  const reviewData = [
    { name: 'Priya Sharma', rating: 5, comment: 'The Hyderabadi biryani was to die for. Service felt personal, the room glowed.', type: 'restaurant', user: priya },
    { name: 'Rahul Verma', rating: 5, comment: 'We booked a birthday room for my partner — decoration, cake, the lot. Flawless.', type: 'event', user: rahul },
    { name: 'Meera Iyer', rating: 4, comment: 'Paneer tikka is the best in the city. A little slow at peak, worth it.', type: 'restaurant', user: meera },
  ];
  const foodSample = foodDocs.slice(0, 6);
  for (let i = 0; i < 14; i++) {
    const rd = reviewData[i % reviewData.length];
    const isFood = i % 2 === 0;
    const food = foodSample[i % foodSample.length];
    const rating = i % 5 === 4 ? 3 : rating5(i);
    await Review.create({
      user: rd.user._id, type: isFood ? 'food' : rd.type, food: isFood ? food._id : undefined,
      order: createdOrders[i % createdOrders.length]._id,
      rating, title: isFood ? `Loved the ${food.name}` : rd.name, comment: rd.comment,
      status: i === 13 ? 'pending' : 'approved', reply: i % 7 === 3 ? 'Thank you! We appreciate your kindness.' : '',
      images: i === 4 ? [food.image] : [], createdAt: daysAgo(i + 1),
    });
  }
  for (const foodId of new Set(foodSample.map((f) => String(f._id)))) await Review.syncFoodRating(foodId);

  // ---- notifications ----
  const notifs = [
    [priya, 'order', 'Order delivered', 'Your order ST-SEED-1000 has been delivered. Enjoy!'],
    [priya, 'payment', 'Payment received', '₹1,240 paid for order ST-SEED-1003.'],
    [priya, 'reservation', 'Table confirmed', 'Your reservation for 4 is confirmed.'],
    [priya, 'event', 'Birthday booking approved', 'Your birthday package is confirmed!'],
    [priya, 'promo', 'Weekend offer', 'SAFFRON20: 20% off — limited time.'],
    [rahul, 'order', 'Order ready', 'Your order is ready for pickup.'],
    [rahul, 'event', 'Event confirmed', 'Anniversary dinner confirmed.'],
    [rahul, 'reservation', 'Reminder', 'Your table is tomorrow at 8 PM.'],
    [meera, 'order', 'Order placed', 'We received your order ST-SEED-1007.'],
    [meera, 'payment', 'Refund processed', 'Your refund of ₹480 was processed.'],
    [meera, 'promo', 'New menu', 'Try our new seasonal specials!'],
    [admin, 'system', 'New reservation', 'A new reservation is pending review.'],
  ];
  for (const [user, type, title, message] of notifs) {
    await Notification.create({ user: user._id, type, title, message, read: Math.random() > 0.5, link: type === 'order' ? '/account/orders' : type === 'reservation' ? '/account/reservations' : type === 'event' ? '/account/events' : '' });
  }

  // ---- loyalty for priya ----
  const pts = [200, 150, 300, 100, 250, 240, 0, 0].filter(Boolean);
  let bal = 0;
  const entries = pts.map((p) => ({ p, type: 'earn' }));
  entries.push({ p: -240, type: 'redeem' });
  for (const [i, e] of entries.entries()) {
    bal += e.p;
    await LoyaltyTransaction.create({ user: priya._id, points: e.p, type: e.type, reason: e.type === 'earn' ? 'Order reward' : 'Redeemed at checkout', balanceAfter: bal, createdAt: daysAgo(entries.length - i + 1) });
  }
  await priya.updateOne({ loyaltyPoints: bal }); // resync actual balance (safe)

  // ---- contact + newsletter ----
  await ContactMessage.insertMany([
    { name: 'Aarav Singh', email: 'aarav@example.com', subject: 'Large group', message: 'Can you host 30 for my anniversary?', status: 'new' },
    { name: 'Nisha Rao', email: 'nisha@example.com', phone: '+919800000002', subject: 'Feedback', message: 'Loved the place! One suggestion…', status: 'read' },
    { name: 'Karan', email: 'karan@example.com', subject: 'Careers', message: 'Are you hiring chefs?', status: 'replied' },
  ]);
  await NewsletterSubscriber.insertMany(
    ['a@example.com', 'b@example.com', 'c@example.com', 'd@example.com', 'e@example.com', 'f@example.com'].map((email) => ({ email }))
  );

  const counts = {
    users: await User.countDocuments(),
    categories: await Category.countDocuments(),
    foods: await FoodItem.countDocuments(),
    tables: await Table.countDocuments(),
    slots: await TimeSlot.countDocuments(),
    eventPackages: await EventPackage.countDocuments(),
    coupons: await Coupon.countDocuments(),
    testimonials: await Testimonial.countDocuments(),
    gallery: await Gallery.countDocuments(),
    faqs: await FAQ.countDocuments(),
    banners: await Banner.countDocuments(),
    orders: await Order.countDocuments(),
    reservations: await Reservation.countDocuments(),
    eventBookings: await EventBooking.countDocuments(),
    reviews: await Review.countDocuments(),
    payments: await Payment.countDocuments(),
  };

  return { seeded: true, counts };
}

const rating5 = (i) => 5 - (i % 2);

/* ------------------------------- CLI mode ------------------------------- */
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  (async () => {
    await connectDB();
    const result = await seedIfEmpty();
    console.log('\n✦ Seed result:', JSON.stringify(result, null, 2));
    if (!result.seeded && !process.env.MONGODB_URI) console.log('(in-memory DB is ephemeral — server auto-seeds on boot; set MONGODB_URI to persist)');
    await mongoose.connection.close();
  })().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
