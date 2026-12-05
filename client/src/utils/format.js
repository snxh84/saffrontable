/* ------------------------------- currency ------------------------------- */
export const inr = (amount, withSymbol = true) => {
  const n = Number(amount) || 0;
  const s = n.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0 });
  return withSymbol ? `₹${s}` : s;
};

/* -------------------------------- dates -------------------------------- */
export const todayISO = () => new Date().toISOString().slice(0, 10);

export const formatDate = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  d ? new Date(d).toLocaleDateString('en-IN', opts) : '—';

export const formatDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export const timeAgo = (d) => {
  if (!d) return '';
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 2592000) return `${Math.floor(s / 86400)}d ago`;
  return formatDate(d);
};

export const to12h = (t) => {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  const hr = h % 12 || 12;
  return `${hr}:${String(m).padStart(2, '0')} ${ap}`;
};

export const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

/* ------------------------------- statuses ------------------------------- */
export const ORDER_STATUS = {
  placed: { label: 'Order Placed', color: 'bg-saffron-100 text-saffron-700', step: 1 },
  confirmed: { label: 'Confirmed', color: 'bg-blue-100 text-blue-700', step: 2 },
  preparing: { label: 'Preparing', color: 'bg-orange-100 text-orange-700', step: 3 },
  ready: { label: 'Ready', color: 'bg-purple-100 text-purple-700', step: 4 },
  out_for_delivery: { label: 'Out for Delivery', color: 'bg-indigo-100 text-indigo-700', step: 5 },
  delivered: { label: 'Delivered', color: 'bg-green-100 text-green-700', step: 6 },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-700', step: 0 },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700', step: 0 },
};

export const PAYMENT_STATUS = {
  pending: { label: 'Pending', color: 'bg-saffron-100 text-saffron-700' },
  cod_pending: { label: 'Pay on Delivery', color: 'bg-blue-100 text-blue-700' },
  paid: { label: 'Paid', color: 'bg-green-100 text-green-700' },
  failed: { label: 'Failed', color: 'bg-red-100 text-red-700' },
  refunded: { label: 'Refunded', color: 'bg-purple-100 text-purple-700' },
};

export const BOOKING_STATUS = {
  pending: { label: 'Pending', color: 'bg-saffron-100 text-saffron-700' },
  confirmed: { label: 'Confirmed', color: 'bg-green-100 text-green-700' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700' },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-700' },
  completed: { label: 'Completed', color: 'bg-blue-100 text-blue-700' },
};

export const ORDER_TYPES = {
  delivery: 'Delivery',
  pickup: 'Pickup',
  dinein: 'Dine-in',
};

export const EVENT_TYPES = {
  birthday: 'Birthday Party',
  anniversary: 'Anniversary',
  romantic: 'Romantic Dinner',
  valentines: "Valentine's Day",
  family: 'Family Gathering',
  kitty: 'Kitty Party',
  babyshower: 'Baby Shower',
  corporate: 'Corporate Event',
  engagement: 'Engagement',
  private: 'Private Party',
  farewell: 'Farewell Party',
  wedding: 'Small Wedding',
  graduation: 'Graduation Party',
};

/* -------------------------------- helpers -------------------------------- */
export const cn = (...parts) => parts.filter(Boolean).join(' ');

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'U';

export const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
