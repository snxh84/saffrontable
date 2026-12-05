import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Phone, Mail, MapPin, FileText, Clock, ShieldCheck, CreditCard, Wallet, Smartphone, Building2,
  ShoppingBag, UtensilsCrossed, Bike, Tag, Check, Loader2, ArrowLeft,
} from 'lucide-react';
import { PageHero } from '../components/ui/headings';
import { LazyImage } from '../components/ui/LazyImage';
import { VegBadge } from '../components/ui/StarRating';
import { LoadingButton, EmptyState } from '../components/ui/feedback';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { get, post } from '../api/client';
import { inr, cn, todayISO } from '../utils/format';
import { computePricing } from '../utils/pricing';

const PAYMENTS = [
  { id: 'razorpay', label: 'Razorpay', sub: 'UPI · Cards · Netbanking', icon: ShieldCheck },
  { id: 'upi', label: 'UPI', sub: 'GPay, PhonePe, Paytm', icon: Smartphone },
  { id: 'card', label: 'Card', sub: 'Credit / Debit', icon: CreditCard },
  { id: 'netbanking', label: 'Netbanking', sub: 'All major banks', icon: Building2 },
  { id: 'cash', label: 'Cash', sub: 'Pay on delivery / at table', icon: Wallet },
];

export default function Checkout() {
  const { items, count, subtotal, discount, coupon, clear, reload } = useCart();
  const { user } = useAuth();
  const { settings } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();

  const [orderType, setOrderType] = useState(() => sessionStorage.getItem('st_checkout_order_type') || 'pickup');
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [busy, setBusy] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState('');
  const [newAddress, setNewAddress] = useState({ line1: '', line2: '', city: '', state: '', zip: '', phone: '', label: 'Home' });
  const [tableNumber, setTableNumber] = useState(() => JSON.parse(sessionStorage.getItem('st_table') || '{}').tableNumber || '');
  const [guests, setGuests] = useState(2);
  const [pickupTime, setPickupTime] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [instructions, setInstructions] = useState('');

  const [form, setForm] = useState({ name: '', phone: '', email: '' });

  useEffect(() => {
    setForm({ name: user?.name || '', phone: user?.phone || '', email: user?.email || '' });
  }, [user]);

  /* QR table ordering prefill */
  useEffect(() => {
    try {
      const t = JSON.parse(sessionStorage.getItem('st_table') || '{}');
      if (t.orderType === 'dinein') setOrderType('dinein');
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!user) return;
    get('/users/addresses')
      .then((data) => {
        const list = Array.isArray(data) ? data : data || [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setAddressId(def._id);
      })
      .catch(() => {});
  }, [user]);

  const totals = useMemo(
    () => computePricing({ subtotal, discount, orderType, gstRate: settings.gstRate, serviceRate: settings.serviceChargeRate, deliveryFee: settings.deliveryFee }),
    [subtotal, discount, orderType, settings]
  );

  const selectedAddress = addresses.find((a) => a._id === addressId);

  const placeOrder = async (e) => {
    e.preventDefault();
    if (!items.length) return toast.error('Your cart is empty.');
    if (!form.name.trim()) return toast.error('Please enter your name.');
    if (!/^[+\d][\d\s-]{7,15}$/.test(form.phone)) return toast.error('Please enter a valid phone number.');
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return toast.error('Please enter a valid email.');
    if (orderType === 'delivery') {
      const a = selectedAddress || newAddress;
      if (!a.line1 || !a.city || !a.zip) return toast.error('Please complete your delivery address.');
    }

    setBusy(true);
    try {
      const orderItems = items.map((i) => ({
        foodId: i.food,
        qty: i.qty,
        customizations: (i.customizations || []).map((c) => ({ group: c.group, label: c.label })),
        addOns: (i.addOns || []).map((a) => ({ name: a.name })),
        instructions: i.instructions || '',
      }));

      let address;
      if (orderType === 'delivery') {
        address = selectedAddress
          ? { label: selectedAddress.label, line1: selectedAddress.line1, line2: selectedAddress.line2, city: selectedAddress.city, state: selectedAddress.state, zip: selectedAddress.zip, phone: selectedAddress.phone }
          : { ...newAddress };
      }

      const body = {
        customer: { name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() },
        orderType,
        items: orderItems,
        address,
        pickupTime: orderType === 'pickup' ? pickupTime : undefined,
        scheduledAt: scheduledAt || undefined,
        tableNumber: orderType === 'dinein' ? tableNumber : undefined,
        guests: orderType === 'dinein' ? guests : undefined,
        couponCode: coupon?.code || undefined,
        paymentMethod,
        instructions: instructions.trim(),
      };

      const data = await post('/orders', body);
      const order = data.order || data;
      const payment = data.payment;

      const orderId = order._id || order.id;

      if (paymentMethod === 'cash') {
        await clear();
        await reload?.();
        navigate(`/payment/success?order=${order.orderNumber || orderId}&type=cash`, { replace: true });
        return;
      }

      /* ---- online payment ---- */
      let verifyBody = {
        orderId,
        razorpayOrderId: payment?.razorpayOrderId,
        razorpayPaymentId: `pay_${Date.now().toString(36)}`,
        demoAccepted: payment?.demo !== false,
        method: paymentMethod === 'razorpay' ? 'razorpay' : paymentMethod,
      };

      if (payment && !payment.demo) {
        /* real Razorpay checkout */
        const ok = await openRazorpay({
          key: payment.key,
          amount: payment.amount,
          currency: payment.currency || 'INR',
          order_id: payment.razorpayOrderId,
          name: 'The Saffron Table',
          description: `Order ${order.orderNumber}`,
          prefill: { name: form.name, email: form.email, contact: form.phone },
          theme: { color: '#E0A126' },
        });
        if (!ok.success) throw new Error(ok.error || 'Payment cancelled.');
        verifyBody = {
          orderId,
          razorpayOrderId: ok.razorpayOrderId,
          razorpayPaymentId: ok.razorpayPaymentId,
          signature: ok.signature,
          method: paymentMethod === 'razorpay' ? 'razorpay' : paymentMethod,
        };
      }

      const verified = await post('/payments/verify', verifyBody);
      if (!(verified?.verified ?? true)) throw new Error('Payment verification failed.');

      await clear();
      await reload?.();
      sessionStorage.removeItem('st_table');
      sessionStorage.removeItem('st_checkout_order_type');
      navigate(`/payment/success?order=${order.orderNumber || orderId}`, { replace: true });
    } catch (err) {
      toast.error(err.message || 'Could not place your order.');
      navigate(`/payment/failure?message=${encodeURIComponent(err.message || 'Payment failed')}`, { replace: true });
    } finally {
      setBusy(false);
    }
  };

  if (!items.length) {
    return (
      <div className="container-x pt-32 pb-16">
        <EmptyState icon={ShoppingBag} title="Nothing to checkout" subtitle="Add dishes to your cart first." action={<button onClick={() => navigate('/menu')} className="btn-gold btn-sm">Browse menu</button>} />
      </div>
    );
  }

  return (
    <>
      <PageHero compact eyebrow="Secure checkout" title="Checkout" subtitle="Almost there — a few details and we’ll fire your order." image="https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1800&q=80" breadcrumbs={[{ to: '/', label: 'Home' }, { to: '/cart', label: 'Cart' }, { label: 'Checkout' }]} />

      <form onSubmit={placeOrder} className="container-x grid gap-8 py-10 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          {/* Order type */}
          <Section title="1 · Order type" icon={ShoppingBag}>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'dinein', label: 'Dine-in', icon: UtensilsCrossed },
                { id: 'pickup', label: 'Pickup', icon: ShoppingBag },
                { id: 'delivery', label: 'Delivery', icon: Bike },
              ].map((t) => (
                <button type="button" key={t.id} onClick={() => setOrderType(t.id)} className={cn('card flex flex-col items-center gap-1.5 p-4 text-center', orderType === t.id ? 'ring-2 ring-saffron bg-saffron/5' : 'hover:border-saffron/40')}>
                  <t.icon size={19} className={orderType === t.id ? 'text-saffron' : 'text-muted'} />
                  <span className="text-sm font-bold text-fg">{t.label}</span>
                </button>
              ))}
            </div>

            {orderType === 'dinein' && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="Table number" htmlFor="table"><input id="table" className="field" value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} placeholder="e.g. T4" /></Field>
                <Field label="Guests" htmlFor="guests"><input id="guests" type="number" min={1} className="field" value={guests} onChange={(e) => setGuests(+e.target.value)} /></Field>
              </div>
            )}
            {orderType === 'pickup' && (
              <div className="mt-4"><Field label="Pickup time" htmlFor="pickup"><input id="pickup" type="time" className="field" value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} /></Field></div>
            )}
            {orderType === 'delivery' && (
              <div className="mt-4 space-y-3">
                {addresses.length > 0 && (
                  <div>
                    <p className="field-label">Saved addresses</p>
                    <div className="space-y-2">
                      {addresses.map((a) => (
                        <label key={a._id} className={cn('flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition', addressId === a._id ? 'border-saffron bg-saffron/5' : 'border-line')}>
                          <input type="radio" name="address" checked={addressId === a._id} onChange={() => setAddressId(a._id)} className="mt-1 text-saffron" />
                          <span><strong className="text-fg">{a.label}</strong><br /><span className="text-muted">{a.line1}, {a.city} {a.zip}</span></span>
                        </label>
                      ))}
                      <label className={cn('flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm', addressId === '' ? 'border-saffron bg-saffron/5' : 'border-line')}>
                        <input type="radio" name="address" checked={addressId === ''} onChange={() => setAddressId('')} className="text-saffron" /> New address
                      </label>
                    </div>
                  </div>
                )}
                {(addressId === '' || addresses.length === 0) && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Address line 1" htmlFor="line1"><input id="line1" required className="field" value={newAddress.line1} onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })} /></Field>
                    <Field label="Address line 2" htmlFor="line2"><input id="line2" className="field" value={newAddress.line2} onChange={(e) => setNewAddress({ ...newAddress, line2: e.target.value })} /></Field>
                    <Field label="City" htmlFor="city"><input id="city" required className="field" value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} /></Field>
                    <Field label="Pincode" htmlFor="zip"><input id="zip" required className="field" value={newAddress.zip} onChange={(e) => setNewAddress({ ...newAddress, zip: e.target.value })} /></Field>
                  </div>
                )}
              </div>
            )}

            {/* scheduled */}
            <div className="mt-4"><Field label="Scheduled time (optional)" htmlFor="sched" hint="Order for later"><input id="sched" type="datetime-local" min={`${todayISO()}T00:00`} className="field" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} /></Field></div>
          </Section>

          {/* Customer */}
          <Section title="2 · Your details" icon={User}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="name"><div className="relative"><User size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input id="name" required className="field pl-10" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div></Field>
              <Field label="Phone" htmlFor="phone"><div className="relative"><Phone size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input id="phone" required className="field pl-10" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div></Field>
              <Field label="Email" htmlFor="email" full><div className="relative"><Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input id="email" type="email" required className="field pl-10" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div></Field>
            </div>
          </Section>

          {/* Instructions */}
          <Section title="3 · Special instructions" icon={FileText}>
            <div className="relative"><FileText size={15} className="pointer-events-none absolute left-3.5 top-3.5 text-muted" /><textarea rows={3} maxLength={500} className="field resize-none pl-10" value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Allergies, extra spicy, packing…" /></div>
          </Section>

          {/* Payment */}
          <Section title="4 · Payment method" icon={CreditCard}>
            <div className="grid gap-3 sm:grid-cols-2">
              {PAYMENTS.map((p) => (
                <button type="button" key={p.id} onClick={() => setPaymentMethod(p.id)} className={cn('flex items-center gap-3 rounded-xl border p-4 text-left transition', paymentMethod === p.id ? 'border-saffron ring-1 ring-saffron bg-saffron/5' : 'border-line hover:border-saffron/40')}>
                  <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', paymentMethod === p.id ? 'bg-gold-gradient text-ink' : 'bg-card2 text-muted')}><p.icon size={18} /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-fg">{p.label}</span><span className="block text-xs text-muted">{p.sub}</span></span>
                  {paymentMethod === p.id && <Check size={16} className="text-saffron" />}
                </button>
              ))}
            </div>
            <p className="mt-3 flex items-center gap-2 text-xs text-muted"><ShieldCheck size={13} className="text-leaf" /> Secured by Razorpay · 256-bit encryption · card data never touches our servers.</p>
          </Section>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="card p-6">
            <h2 className="mb-4 font-display text-xl font-bold text-fg">Order summary</h2>
            <ul className="max-h-64 space-y-3 overflow-y-auto">
              {items.map((i) => (
                <li key={i._id || i.food} className="flex items-center gap-3">
                  <LazyImage src={i.image} alt={i.name} fallbackLabel={i.name} className="h-12 w-12 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-fg">{i.name}</p><p className="text-xs text-muted">{i.qty} × {inr(i.price)}</p></div>
                  <span className="text-sm font-bold">{inr(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
              <Row label="Subtotal" value={inr(totals.subtotal)} />
              {totals.discount > 0 && <Row label={`Coupon ${coupon?.code || ''}`} value={`−${inr(totals.discount)}`} accent />}
              <Row label={`GST ${settings.gstRate}%`} value={inr(totals.gst)} />
              <Row label={`Service ${settings.serviceChargeRate}%`} value={inr(totals.serviceCharge)} />
              <Row label="Delivery" value={totals.deliveryFee > 0 ? inr(totals.deliveryFee) : 'FREE'} />
              <div className="flex items-center justify-between border-t border-line pt-3 font-display text-xl font-bold text-fg"><dt>Total</dt><dd>{inr(totals.total)}</dd></div>
            </dl>

            {coupon && <p className="mt-3 flex items-center gap-2 rounded-lg bg-leaf/8 px-3 py-2 text-xs text-leaf"><Tag size={13} /> {coupon.title || coupon.code}</p>}

            <LoadingButton type="submit" loading={busy} className="btn-gold btn-lg mt-5 w-full">
              {paymentMethod === 'cash' ? 'Place order' : `Pay ${inr(totals.total)}`}
            </LoadingButton>
            <button type="button" onClick={() => navigate('/cart')} className="btn-ghost btn-sm mt-2 w-full"><ArrowLeft size={14} /> Back to cart</button>
            <p className="mt-3 text-center text-[11px] text-muted">By placing your order you agree to our terms. Server-side price verification protects every order.</p>
          </div>
        </aside>
      </form>
    </>
  );
}

function Section({ title, icon: Icon, children }) {
  return (
    <section className="card p-6">
      <h2 className="mb-4 flex items-center gap-2.5 font-display text-lg font-bold text-fg"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-gradient text-ink"><Icon size={16} /></span> {title}</h2>
      {children}
    </section>
  );
}

function Field({ label, htmlFor, hint, full, children }) {
  return (
    <label htmlFor={htmlFor} className={cn('block', full && 'sm:col-span-2')}>
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

function Row({ label, value, accent }) {
  return <div className={cn('flex items-center justify-between', accent && 'text-leaf')}><dt className="text-muted">{label}</dt><dd className="font-semibold text-fg">{value}</dd></div>;
}

/* --------------------------- Razorpay checkout --------------------------- */
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

async function openRazorpay(options) {
  const ok = await loadRazorpayScript();
  if (!ok || !window.Razorpay) return { success: false, error: 'Could not load payment gateway.' };
  return new Promise((resolve) => {
    try {
      const rzp = new window.Razorpay({
        ...options,
        handler: (response) => resolve({ success: true, ...response }),
        modal: { ondismiss: () => resolve({ success: false, error: 'Payment cancelled.' }) },
      });
      rzp.open();
    } catch (err) {
      resolve({ success: false, error: err.message });
    }
  });
}
