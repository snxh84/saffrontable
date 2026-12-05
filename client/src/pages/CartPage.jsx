import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, ArrowRight, TicketPercent, Plus, Minus, Bike, UtensilsCrossed } from 'lucide-react';
import { PageHero } from '../components/ui/headings';
import { LazyImage } from '../components/ui/LazyImage';
import { VegBadge } from '../components/ui/StarRating';
import { EmptyState, Spinner } from '../components/ui/feedback';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { post } from '../api/client';
import { inr, cn } from '../utils/format';
import { computePricing } from '../utils/pricing';

const ORDER_TYPES = [
  { id: 'pickup', label: 'Pickup', icon: ShoppingBag },
  { id: 'dinein', label: 'Dine-in', icon: UtensilsCrossed },
  { id: 'delivery', label: 'Delivery', icon: Bike },
];

export default function CartPage() {
  const { settings } = useSettings();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { items, count, subtotal, discount, setCoupon, coupon, updateQty, removeItem, clear, loading } = useCart();

  const [orderType, setOrderType] = useState('pickup');
  const [code, setCode] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const totals = useMemo(
    () => computePricing({ subtotal, discount, orderType, gstRate: settings.gstRate, serviceRate: settings.serviceChargeRate, deliveryFee: settings.deliveryFee }),
    [subtotal, discount, orderType, settings]
  );

  const applyCoupon = async () => {
    if (!code.trim()) return;
    if (!isAuthenticated) return toast.warning('Please login to apply coupons.');
    setApplyingCoupon(true);
    try {
      const data = await post('/coupons/validate', { code: code.trim().toUpperCase(), subtotal });
      setCoupon(data.coupon);
      toast.success(data.message || `Coupon ${data.coupon.code} applied!`);
    } catch (err) {
      toast.error(err.message || 'Invalid coupon.');
      setCoupon(null);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const goCheckout = () => {
    if (!items.length) return;
    try {
      sessionStorage.setItem('st_checkout_order_type', orderType);
    } catch {
      /* ignore */
    }
    navigate(isAuthenticated ? '/checkout' : '/login', { state: { from: '/checkout' } });
  };

  return (
    <>
      <PageHero compact eyebrow="Your order" title="Cart" subtitle="Review every plate before you place your order." image="https://images.unsplash.com/photo-1493770348161-369560ae357d?auto=format&fit=crop&w=1800&q=80" breadcrumbs={[{ to: '/', label: 'Home' }, { label: 'Cart' }]} />

      <div className="container-x section-pad pt-10">
        {items.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            subtitle="Nothing here yet. Let’s fill it with something delicious."
            action={
              <div className="flex gap-3">
                <Link to="/menu" className="btn-gold btn-sm">Explore menu</Link>
                <Link to="/order" className="btn-outline btn-sm">Order online</Link>
              </div>
            }
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            {/* Items */}
            <div>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-fg">{count} item{count > 1 ? 's' : ''}</h2>
                <button onClick={() => { clear(); toast.info('Cart cleared'); }} className="text-xs font-semibold text-chili hover:underline">Clear all</button>
              </div>

              <ul className="space-y-4">
                {items.map((item) => {
                  const id = item._id || item.food;
                  return (
                    <li key={id} className="card flex gap-4 p-4 sm:p-5">
                      <LazyImage src={item.image} alt={item.name} fallbackLabel={item.name} className="h-24 w-24 shrink-0 rounded-2xl sm:h-28 sm:w-28" />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <VegBadge isVeg={item.isVeg} size={13} />
                              <h3 className="line-clamp-1 font-display text-lg font-bold text-fg">{item.name}</h3>
                            </div>
                            {item.customizations?.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {item.customizations.map((c, i) => (
                                  <span key={i} className="badge border border-line bg-card2 text-muted">{c.group}: {c.label}{c.price ? ` +${inr(c.price)}` : ''}</span>
                                ))}
                              </div>
                            )}
                            {item.addOns?.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {item.addOns.map((a, i) => (
                                  <span key={i} className="badge bg-saffron/10 text-saffron-700">+ {a.name} {inr(a.price)}</span>
                                ))}
                              </div>
                            )}
                            {item.instructions && <p className="mt-1.5 text-xs italic text-muted">“{item.instructions}”</p>}
                          </div>
                          <button onClick={() => removeItem(id)} aria-label={`Remove ${item.name}`} className="rounded-full p-2 text-muted transition hover:bg-chili/10 hover:text-chili">
                            <Trash2 size={17} />
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div className="inline-flex items-center gap-1 rounded-full border border-line p-1">
                            <button onClick={() => updateQty(id, item.qty - 1)} disabled={item.qty <= 1} aria-label="Decrease" className="flex h-8 w-8 items-center justify-center rounded-full text-fg transition hover:bg-saffron hover:text-ink disabled:opacity-35"><Minus size={14} /></button>
                            <span className="min-w-[1.5rem] text-center text-sm font-bold tabular-nums">{item.qty}</span>
                            <button onClick={() => updateQty(id, item.qty + 1)} disabled={item.qty >= 50} aria-label="Increase" className="flex h-8 w-8 items-center justify-center rounded-full text-fg transition hover:bg-saffron hover:text-ink disabled:opacity-35"><Plus size={14} /></button>
                          </div>
                          <div className="text-right">
                            <p className="text-[11px] text-muted">{inr(item.price)} × {item.qty}</p>
                            <p className="font-display text-lg font-bold text-fg">{inr(item.price * item.qty)}</p>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <Link to="/menu" className="btn-outline btn-sm mt-5"><ArrowRight size={14} className="rotate-180" /> Continue shopping</Link>
            </div>

            {/* Summary */}
            <aside className="lg:sticky lg:top-28 lg:self-start">
              <div className="card p-6">
                <h2 className="mb-4 font-display text-xl font-bold text-fg">Order summary</h2>

                {/* order type */}
                <div className="mb-4 grid grid-cols-3 gap-2">
                  {ORDER_TYPES.map((t) => (
                    <button key={t.id} onClick={() => setOrderType(t.id)} className={cn('rounded-xl border px-2 py-2.5 text-center text-[11px] font-bold transition', orderType === t.id ? 'border-saffron bg-saffron/10 text-fg' : 'border-line text-muted hover:border-saffron/50')}>
                      <t.icon size={15} className="mx-auto mb-1" /> {t.label}
                    </button>
                  ))}
                </div>

                {/* coupon */}
                <div className="mb-4">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <TicketPercent size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                      <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && applyCoupon()} placeholder="Coupon code" className="field pl-9 py-2.5 text-sm uppercase" />
                    </div>
                    <button onClick={applyCoupon} disabled={applyingCoupon} className="btn-outline btn-sm shrink-0">
                      {applyingCoupon ? <Spinner size={14} /> : 'Apply'}
                    </button>
                  </div>
                  {coupon && (
                    <div className="mt-2 flex items-center justify-between rounded-lg border border-leaf/30 bg-leaf/8 px-3 py-2 text-xs">
                      <span className="font-semibold text-leaf">{coupon.code} applied — you saved {inr(discount)}</span>
                      <button onClick={() => setCoupon(null)} className="font-bold text-chili hover:underline">Remove</button>
                    </div>
                  )}
                </div>

                <dl className="space-y-2.5 border-t border-line pt-4 text-sm">
                  <Row label="Subtotal" value={inr(totals.subtotal)} />
                  {totals.discount > 0 && <Row label="Discount" value={`−${inr(totals.discount)}`} accent />}
                  <Row label={`GST ${settings.gstRate}%`} value={inr(totals.gst)} />
                  <Row label={`Service charge ${settings.serviceChargeRate}%`} value={inr(totals.serviceCharge)} />
                  <Row label="Delivery fee" value={totals.deliveryFee > 0 ? inr(totals.deliveryFee) : 'FREE'} />
                  <div className="flex items-center justify-between border-t border-line pt-3 font-display text-xl font-bold text-fg">
                    <dt>Total</dt>
                    <dd>{inr(totals.total)}</dd>
                  </div>
                </dl>

                <button onClick={goCheckout} className="btn-gold btn-lg mt-5 w-full">
                  Checkout <ArrowRight size={16} />
                </button>
                <p className="mt-3 text-center text-[11px] text-muted">GST & service charges are recalculated securely at checkout.</p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}

function Row({ label, value, accent }) {
  return (
    <div className={cn('flex items-center justify-between', accent && 'text-leaf')}>
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold text-fg">{value}</dd>
    </div>
  );
}
