# 🍽️ The Saffron Table

**A complete, premium, production-grade restaurant platform — MERN stack.**

Online food ordering · table reservations · celebration & event bookings · Razorpay payments ·
customer dashboard · powerful admin dashboard · reviews & rewards · real-time notifications.

Built with **React 18 + Vite + Tailwind CSS** (frontend) and **Node.js + Express + MongoDB/Mongoose** (backend).

---

## ✨ Feature tour

### Customer-facing
- **Premium homepage** — full-width hero, featured dishes, popular categories, chef's specials, today's specials, breakfast/lunch/dinner highlights, best sellers, promo banners, birthday/anniversary section, event packages, ambience gallery, testimonials, opening hours, map, newsletter, socials.
- **Complete menu** — **30 categories, 160+ dishes** (Breakfast, Starters, Soups, Salads, Indian, Chinese, Italian, Continental, Main Course, Biryani, Breads, Pizza, Burgers, Sandwiches, Pasta, Snacks, Street Food, Desserts, Cakes, Ice Creams, Mocktails, Juices, Milkshakes, Coffee, Tea, Hot/Cold Beverages, Chef's Specials, Combos, Seasonal).
  - Each dish: image, name, description, price, discount, category, veg/non-veg, rating, bestseller, spicy, availability, **customizations, add-ons, qty, add-to-cart**.
  - **Search** (with live suggestions), category filter, veg/non-veg, price band, rating, **sort** (popularity/price/rating/newest/name), bestseller, available, clear filters, pagination, grid/list.
- **Online ordering** — pickup / delivery / dine-in, pickup & scheduled time, special instructions, **coupons**, cart persistence, **GST + service charge + delivery**, order type, payment method, order confirmation, **reorder**, **invoice**, **cancellation**, order history.
- **Checkout** — name/phone/email, saved addresses + new address, order summary, scheduled order, payment method (**Razorpay · UPI · card · netbanking · cash**), payment confirmation, **server-side price re-validation**.
- **Payments (Razorpay)** — order create + **HMAC signature verification**, demo mode with no keys, UPI/card/netbanking/cash, **payment success/failure pages**, payment history, **refund management**.
- **Table reservations** — date, time slots, guests, indoor/outdoor/private, preferred table, occasion, special requests, seating preferences, advance fee, confirmation, modify, cancel, **server-side no-double-booking**.
- **Celebrations & Events** — 13 event types (birthday, anniversary, romantic, Valentine's, family, kitty, baby shower, corporate, engagement, private, farewell, small wedding, graduation), detailed booking form (all fields + reference image upload + advance payment), **7+ event packages** with inclusions/terms/customisation, booking confirmation, status tracking.
- **Authentication** — register, login, logout, **email verification**, forgot/reset password, **JWT**, role-based, profile, password change, secure sessions, saved addresses.
- **Customer dashboard** (`/account`) — profile + picture, orders, active orders, order history, reservations, event bookings, booking status, payments, saved addresses, **favourites**, **reviews & ratings**, **notifications**, **coupons & rewards / loyalty points**, invoices, settings.
- **Reviews & ratings** — food + restaurant + event, star ratings, photo-ready, moderation, report, sorting, average + distribution, admin replies.
- **Coupons & offers** — percent/flat/free-item, min order, expiry, usage limits, per-user, first-order, customer-specific, admin management.
- **Notifications** — order confirmation/status, payment, reservation, event approval/rejection, cancellation, promo, **in-app** + (**email** when SMTP configured).
- **Gallery** — interiors, exteriors, food, chef, birthday, anniversary, private, events, customer moments; categories + **lightbox**.
- **Contact** — form, address, phone, email, hours, Google Maps, socials, inquiry, **FAQ accordion**, **WhatsApp**.
- **Advanced** — **QR table ordering** (`/qr/:table`), loyalty points, dark/light mode, multi-language (EN/हिं), AI-style support chatbot, recently viewed/favourites, scheduled orders, mobile-first responsive, skeletons, toasts, modals, empty/error states, accessible.

### Admin dashboard (`/admin`)
- **Overview** — total revenue, orders, customers, reservations, events, pending/cancelled, **revenue & sales charts**, orders-by-status, sales-by-category, top items, recent activity.
- **Food** — add/edit/delete dishes, **image upload**, categories, pricing, discounts, availability, customizations, add-ons, bestseller, featured, chef's specials.
- **Orders** — list/filter/search, details, accept/reject, status pipeline, cancel, payment status, customer info, invoice, **refunds**.
- **Reservations** — list, approve/reject/cancel, status, tables, capacity, slots, seating, **no-overlap**, calendar data.
- **Events** — requests, accept/reject, packages CRUD, pricing, decorations, availability, capacity, payment.
- **Customers** — list, search, order/booking history, block/unblock.
- **Coupons**, **reviews moderation**, **content** (gallery/testimonials/FAQ/banners), **messages**, **newsletter**, **settings** (hours/contact/fees/socials), **reports**, **CSV export**.

---

## 🚀 Tech stack
| Layer | Tech |
|---|---|
| Frontend | React 18, Vite 6, Tailwind CSS 3, React Router 6, Framer Motion, Recharts, Axios, Lucide |
| Backend | Node.js, Express 4, Mongoose 8 |
| Database | MongoDB (Atlas or local) — **auto in-memory fallback for zero-config dev** |
| Auth | JWT + bcryptjs, role-based (`customer` / `admin`), httpOnly-safe storage, rate limiting |
| Payments | Razorpay (orders + webhook-style HMAC verify), **demo mode** without keys |
| Uploads | Multer (5 MB images, safe names) |
| Security | helmet, CORS, express-rate-limit, validation, no `select:false` leaks, server-side pricing, no-secret logging |

---

## 📁 Project structure
```
saffron-table/
├── client/                     # React + Vite + Tailwind SPA
│   └── src/
│       ├── api/client.js       # axios instance + envelope helpers
│       ├── components/         # ui kit, layout, menu, home, auth, admin
│       ├── context/            # Auth · Cart · Toast · Theme · Settings · Notifications · Lang
│       ├── hooks/              # useFetch
│       ├── pages/              # Home · Menu · Order · Events · Reservations · account · admin · auth …
│       └── utils/              # format, pricing, i18n
├── server/                     # Express + Mongoose API
│   └── src/
│       ├── config/db.js        # Mongo + in-memory fallback + seed hook
│       ├── controllers/        # 14 controllers (+admin)
│       ├── middleware/         # auth · roles · upload · error · rate-limit
│       ├── models/             # 22 mongoose models
│       ├── routes/             # REST route registry
│       ├── seeds/              # full demo dataset (+ seedIfEmpty)
│       └── utils/              # pricing · mailer · razorpay · response · slugify
└── docs/
    ├── API.md                  # REST contract
    └── DESIGN.md               # UI/UX conventions
```

---

## ⚙️ Requirements
- **Node.js ≥ 18** (tested on 22)
- **MongoDB** (optional — see below)

---

## 🛠️ Installation
```bash
# 1. clone & enter
cd saffron-table

# 2. install everything (root + server + client)
npm run install:all

# 3. environment
cp server/.env.example server/.env
#    …edit server/.env (see below). Nothing is strictly required to run in dev.
```

### Zero-config database
If `MONGODB_URI` is empty **or unreachable**, the server automatically boots an **in-memory MongoDB**
(`mongodb-memory-server`, downloaded once) **and auto-seeds full demo data** on startup. No Atlas / no
local `mongod` needed. Data is ephemeral; restarts re-seed.

### Real MongoDB + persistent seed
```bash
# server/.env
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/saffron_table
# (local: mongodb://127.0.0.1:27017/saffron_table)
```
```bash
npm run seed        # wipe + insert full demo dataset into your DB
```

### Run
```bash
npm run dev         # server :5050 + client :5173 together
# or separately:
npm run dev:server
npm run dev:client
```

### Build & production
```bash
npm run build       # builds client → client/dist
npm start           # serves API + built SPA from :5050 (Express static + SPA fallback)
```

---

## 🔐 Environment variables — `server/.env`

| Var | Default | Notes |
|---|---|---|
| `PORT` | `5050` | API port |
| `NODE_ENV` | `development` | `production` hardens messages |
| `CLIENT_URL` | `http://localhost:5173` | CORS + email links |
| `MONGODB_URI` | — | leave empty → in-memory DB |
| `USE_MEMORY_DB` | `false` | force in-memory DB |
| `JWT_SECRET` | dev fallback | **set a long random string in prod** |
| `JWT_EXPIRES` | `7d` | token TTL |
| `COOKIE_SECRET` | dev fallback | signed cookies |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | — | blank → **demo payments**; set both for real Razorpay + HMAC verify |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` `MAIL_FROM` | — | blank → emails logged to console (dev mailbox) |
| `GST_RATE` | `5` | applied via `Setting` (admin-editable) |
| `SERVICE_CHARGE_RATE` | `3` | applied via `Setting` (admin-editable) |

**Frontend** `client/.env`: `VITE_API_URL` (default proxied `/api`).

---

## 🌱 Demo data
Auto-seeded when the DB is empty (or `npm run seed`):
- **30 categories · 160+ dishes**, 18 tables, 12 time slots, 16 event packages, 8 coupons
- gallery, testimonials, FAQs, banners, restaurant settings, 8 loyalty entries, sample orders / payments / reservations / event bookings / reviews / notifications

### Demo accounts
| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@saffrontable.in` | `Admin@123` |
| **Customer** | `priya@example.com` | `User@123` |
| Customer | `rahul@example.com` | `User@123` |
| Customer | `meera@example.com` | `User@123` |

### Demo payments
With no Razorpay keys, `POST /api/payments/order` returns `demo: true`; verification accepts a simulated
payment — the full order→pay→confirm→loyalty flow works end-to-end. Add real `RAZORPAY_KEY_ID`/`SECRET`
to use the live Razorpay checkout + HMAC-SHA256 signature verification.

### Demo coupons
`WELCOME10` · `FLAT150` · `SAFFRON20` · `FIRSTBITE` · `BIRTHDAY50` · `FREEDESSERT` · `CORP10` (try `EXPIREDSOON` to see expiry handling).

---

## 🔌 API
REST API under `/api`. **Full contract: [`docs/API.md`](docs/API.md)**.
Uniform envelope `{ success, message?, data, meta? }`. `Authorization: Bearer <jwt>`. Modules:
`auth · foods · categories · cart · coupons · orders · payments · reservations · events · reviews ·
content · notifications · users · uploads · admin`. Health: `GET /api/health`.

**Money** is always recomputed server-side (never trusted from the client): unit = base + extras,
+GST (`Setting.gstRate`), +service (`Setting.serviceChargeRate`), +delivery (`Setting.deliveryFee`).
**Booking safety**: transactional availability check + unique partial indexes → no double-booking.
**Rate limiting** on global + sensitive routes. **Validation** on every mutation. **Role checks** on all admin routes.

---

## 🎨 UI/UX
Premium editorial design — Playfair Display + Inter, warm saffron/wine/ink on cream, glass navbar,
hero + parallax-style sections, micro-interactions, staggered reveals, hover lifts, skeleton loaders,
toasts, modals/drawers, professional cards, lightbox, responsive 375→1920, **dark mode**,
**reduced-motion** support, WCAG-minded contrast + `aria-*`, `LazyImage` with broken-image fallback.
Conventions: [`docs/DESIGN.md`](docs/DESIGN.md).

---

## 🚢 Deploy
**Ready-made configs are included** (nothing else to write):
- **Unified single origin (recommended):** `render.yaml` (Render Blueprint), `Dockerfile` + `.dockerignore`, `fly.toml`, `Procfile`. `npm run build && npm start` — Express serves `client/dist` + `/api` + `/uploads`. Verified.
- **Split:** static frontend `client/vercel.json` (Vercel) or `client/netlify.toml` (Netlify) + separate API host. Set `VITE_API_URL=https://your-api…` at **build time** and `CLIENT_URL` on the API; `/uploads` are resolved against `VITE_API_URL`.
- **Docker:** `docker build -t saffron-table . && docker run -p 5050:5050 --env-file server/.env saffron-table` (+ mount `server/uploads`).
- Set `NODE_ENV=production`, strong `JWT_SECRET`, real **`MONGODB_URI` → MongoDB Atlas**, real Razorpay keys, SMTP; allowlist your domain in CORS. See step-by-step guide in chat / `docs`. 

---

## 📜 License
MIT — built as a premium reference implementation. Restaurant name/assets are placeholders.
