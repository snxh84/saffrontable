# The Saffron Table — Frontend Conventions (read before writing any page)

Root: `/Users/snehaaa/Documents/Default Project/saffron-table`
Client: `client/` (Vite + React 18 + Tailwind 3 + React Router 6 + framer-motion + lucide-react + recharts)
API contract: `docs/API.md` (single source of truth for endpoints/payloads)

```bash
npm run dev          # root: server (API :5050) + client (:5173) together
npm run dev:client   # client only (needs API running for live data)
npm run build        # client production build — MUST pass
```

## 1. Design language
Premium fine-dining brand. Warm, editorial, confident — never generic bootstrap.

- **Fonts** (already loaded): `font-display` = Playfair Display (headings), `font-sans` = Inter (body), `font-accent` = Cormorant Garamond (quotes/accents).
- **Brand palette**: saffron gold `#E0A126` (primary accent), wine `#7B2D26` (secondary), ink `#100C09`, cream `#FBF7F0`, sand `#EADFCF`.
- **Semantic tokens (flip in dark mode — USE THESE for surfaces/text)**: `bg`, `card`, `card2`, `fg`, `muted`, `line`.
  ✅ `<section className="bg-card text-fg border-line">` — ❌ never `bg-white`, `text-black`, `text-espresso`, `text-ink` for surfaces/body text (brand accents on buttons/labels are fine).
- Radii: cards `rounded-2xl`, modals `rounded-3xl`, buttons/chips `rounded-full`.
- Spacing: sections `section-pad` (= `py-16 md:py-24`), content width `container-x` (max-w-7xl), grid gaps `gap-6`/`gap-8`.
- Shadows: `shadow-soft` (rest), `shadow-card` (hover/elevated), `shadow-gold` (gold CTAs).
- Buttons: `.btn-gold` (primary), `.btn-dark`, `.btn-outline`, `.btn-outline-light` (on dark imagery), `.btn-wine`, `.btn-ghost`; sizes `.btn-sm` `.btn-lg`.
- Cards: `.card` + `.card-hover`.
- Inputs: `.field` + `.field-label` + `.field-error`.
- Headings: `<span className="eyebrow">` (gold overline), `<h2 className="section-title">`, or use `<SectionHeading>`.

## 2. Required page anatomy
Every page: `<PageHero image title eyebrow subtitle breadcrumbs>` (from `ui/headings`) OR a custom hero for Home, then `<section className="container-x section-pad">` blocks.
All pages must handle: **loading (skeleton/spinner) → error (ErrorState + retry) → empty (EmptyState) → success**. Use `useToast().success/error` for every mutation outcome. Wrap risky actions in `ConfirmDialog`.

## 3. Component library (import paths relative to your file)

| Component | Path | Props |
|---|---|---|
| `LazyImage` | `components/ui/LazyImage` | `src, alt, className, imgClassName, fallbackLabel, priority, onClick` — **use for EVERY remote image** (handles skeleton + broken-link fallback) |
| `SectionHeading`, `PageHero` | `components/ui/headings` | as named |
| `Skeleton, TextSkeleton, FoodCardSkeleton, CardSkeleton, ListSkeleton, PageLoader, Spinner, LoadingButton, EmptyState, ErrorState, SearchEmpty` | `components/ui/feedback` | as named |
| `Modal, Drawer, ConfirmDialog` | `components/ui/Modal` | `open, onClose, title, subtitle, size:'sm'\|'md'\|'lg'\|'xl'\|'full', footer` |
| `QuantityStepper, Tabs, Chip, Pagination` | `components/ui/controls` | as named |
| `StarRating, VegBadge, SpicyMeter` | `components/ui/StarRating` | `value, onChange?, size, count` |
| `FoodCard` | `components/menu/FoodCard` | `food, compact?, onAdded?` — handles add + customisation modal |
| `AddToCartModal` | `components/menu/AddToCartModal` | `open, onClose, food` |
| `Logo` | `components/layout/Navbar` | `light?, compact?` |
| `SupportChatbot` | `components/SupportChatbot` | already mounted in Layout |

Do NOT recreate these. If you need something new, build it inside your own page file or a component under `components/<your-area>/`.

## 4. Contexts / hooks
```js
const { data, loading, error, reload } = useFetch('/foods?featured=true'); // hooks/useFetch — primary data loader
const { user, isAuthenticated, isAdmin, login, register, logout, refresh, updateProfile } = useAuth();   // context/AuthContext
const { items, count, subtotal, discount, coupon, setCoupon, pricing, addItem, updateQty, removeItem, clear, reload } = useCart();
const { settings, loading } = useSettings(); // gstRate, deliveryFee, openingHours[], social, address, phone…
const { notifications, unread, markRead, markAllRead, reload } = useNotifications();
const { theme, toggle } = useTheme();  const { lang, setLang, t } = useLang();
const toast = useToast();              // toast.success(msg) / error / warning / info
```

## 5. API usage
```js
import { get, post, put, patch, del, postForm, getError } from '../api/client';   // '../..' from nested pages
const data = await get('/foods?category=pizza&page=1');   // returns response.data.data
try { await post('/orders', body); toast.success('Placed!'); }
catch (err) { toast.error(err.message); /* err.errors = {field: msg} */ }
```
Base is `/api` (Vite proxy → :5050). List endpoints return `data` + `meta {page,pages,total}`.
Pagination: `<Pagination page={meta.page} pages={meta.pages} onChange={setPage} />`.

## 6. Images
Remote Unsplash URLs come from the API. Always `<LazyImage>`; for decorative heroes use `className="absolute inset-0 h-full w-full"` + `imgClassName="opacity-45"`.

## 7. Motion
- Page blocks: `className="animate-fade-in-up"` with inline `style={{animationDelay:'80ms'}}` for stagger.
- Use `framer-motion` sparingly for complex sequences (tabs layoutId, hero parallax).
- Respect reduced motion (global CSS handles it).

## 8. Responsiveness & a11y
- Mobile-first: every grid must have a 1-col base. Test 375px / 768px / 1280px mentally.
- Icons: `lucide-react` only. Every icon-only button needs `aria-label`.
- Forms: `<label>` association, `field-error` messages, `required` attrs, disable submit while pending (`LoadingButton`).
- Navbar is fixed (76px) — page content needs top padding (`pt-28`+ if not using `PageHero`).

## 9. Hard rules
1. **No new npm dependencies** without asking.
2. **No `console.log`** left behind; no TODOs; no placeholder lorem text.
3. Don't modify: `main.jsx`, `App.jsx`, `index.css`, `tailwind.config.js`, contexts, `components/ui/*`, `components/layout/*`, or files owned by other agents.
4. Every button must do something real (wire it to a route/API/action).
5. Currency: `inr()` from `utils/format`. Dates: `formatDate/formatDateTime/timeAgo/to12h` from same file. Status labels/colors: `ORDER_STATUS, PAYMENT_STATUS, BOOKING_STATUS, EVENT_TYPES, ORDER_TYPES`.
6. Admin pages live under `/admin` with a sidebar (owned by `pages/admin/AdminLayout.jsx`); customer pages under `/account` with sidebar (`pages/customer/AccountLayout.jsx`).
7. After writing: `cd client && npm run build` must pass, and fix all errors/warnings you introduced.
