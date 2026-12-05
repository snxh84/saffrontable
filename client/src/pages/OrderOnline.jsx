import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UtensilsCrossed, Bike, ShoppingBag, Store, ShoppingCart, ArrowRight, ReceiptText } from 'lucide-react';
import { PageHero } from '../components/ui/headings';
import { FoodCard } from '../components/menu/FoodCard';
import { CardSkeleton, EmptyState, ErrorState } from '../components/ui/feedback';
import { Chip, Pagination } from '../components/ui/controls';
import { LazyImage } from '../components/ui/LazyImage';
import { Tabs } from '../components/ui/controls';
import useFetch from '../hooks/useFetch';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { inr, cn } from '../utils/format';
import { computePricing } from '../utils/pricing';

export default function OrderOnline() {
  const { settings } = useSettings();
  const { items, count, subtotal, discount, pricing } = useCart();
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [orderType, setOrderType] = useState('pickup');

  const { data: categories } = useFetch('/categories');

  const q = new URLSearchParams({ page: String(page), limit: '12', sort: 'popularity' });
  if (category !== 'all') q.set('category', category);
  const { data: foods, meta, loading, error, reload } = useFetch(`/foods?${q.toString()}`);

  const totals = computePricing({
    subtotal,
    discount,
    orderType,
    gstRate: settings.gstRate,
    serviceRate: settings.serviceChargeRate,
    deliveryFee: settings.deliveryFee,
  });

  return (
    <>
      <PageHero
        compact
        eyebrow="Order online · 18-min kitchen"
        title="Order Online"
        subtitle="Pick up, get delivered, or order to your table. No minimums on pickup."
        image="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1800&q=80"
        breadcrumbs={[{ to: '/', label: 'Home' }, { label: 'Order Online' }]}
      >
        <Link to="/cart" className="btn-dark">
          <ShoppingCart size={16} /> Cart {count > 0 && `(${count})`}
        </Link>
      </PageHero>

      {/* Order type */}
      <section className="container-x pt-8">
        <div className="grid grid-cols-3 gap-3">
          {[
            { id: 'pickup', icon: ShoppingBag, label: 'Pickup', sub: 'Ready in ~18 min' },
            { id: 'delivery', icon: Bike, label: 'Delivery', sub: `₹${settings.deliveryFee} · 30-40 min` },
            { id: 'dinein', icon: UtensilsCrossed, label: 'Dine-in', sub: 'Order to your table' },
          ].map((t) => {
            const active = orderType === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setOrderType(t.id)}
                className={cn('card flex flex-col items-center gap-1.5 p-4 text-center transition', active ? 'border-saffron ring-2 ring-saffron bg-saffron/5' : 'hover:border-saffron/40')}
              >
                <t.icon size={20} className={active ? 'text-saffron' : 'text-muted'} />
                <span className="text-sm font-bold text-fg">{t.label}</span>
                <span className="text-[11px] text-muted">{t.sub}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="container-x grid gap-8 py-10 lg:grid-cols-[1fr_320px]">
        {/* Menu */}
        <div>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <Chip active={category === 'all'} onClick={() => { setCategory('all'); setPage(1); }}>All</Chip>
            {(categories || []).slice(0, 10).map((c) => (
              <Chip key={c._id} active={category === c.slug} onClick={() => { setCategory(c.slug); setPage(1); }}>{c.name}</Chip>
            ))}
          </div>

          {error ? (
            <ErrorState message={error.message} onRetry={reload} />
          ) : loading ? (
            <CardSkeleton count={9} />
          ) : !foods?.length ? (
            <EmptyState title="No dishes here" />
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {foods.map((f) => <FoodCard key={f._id} food={f} />)}
              </div>
              <Pagination page={meta?.page || 1} pages={meta?.pages || 1} onChange={setPage} />
            </>
          )}
        </div>

        {/* Cart summary */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="card p-5">
            <div className="mb-4 flex items-center gap-2">
              <ShoppingBag size={17} className="text-saffron" />
              <h2 className="font-display text-lg font-bold text-fg">Your order</h2>
              {count > 0 && <span className="badge ml-auto bg-saffron text-ink">{count}</span>}
            </div>

            {items.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">Your order is empty. Add dishes to begin.</p>
            ) : (
              <>
                <ul className="max-h-72 space-y-3 overflow-y-auto">
                  {items.slice(0, 5).map((i) => (
                    <li key={i._id || i.food} className="flex items-center gap-3">
                      <LazyImage src={i.image} alt={i.name} fallbackLabel={i.name} className="h-11 w-11 shrink-0 rounded-lg" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-fg">{i.name}</p>
                        <p className="text-xs text-muted">{i.qty} × {inr(i.price)}</p>
                      </div>
                      <span className="text-sm font-bold text-fg">{inr(i.price * i.qty)}</span>
                    </li>
                  ))}
                  {items.length > 5 && <li className="text-xs text-muted">+{items.length - 5} more…</li>}
                </ul>

                <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
                  <Row label="Subtotal" value={inr(totals.subtotal)} />
                  {totals.discount > 0 && <Row label="Discount" value={`−${inr(totals.discount)}`} accent />}
                  <Row label={`GST ${settings.gstRate}%`} value={inr(totals.gst)} />
                  <Row label={`Service ${settings.serviceChargeRate}%`} value={inr(totals.serviceCharge)} />
                  {totals.deliveryFee > 0 && <Row label="Delivery" value={inr(totals.deliveryFee)} />}
                  <div className="flex items-center justify-between border-t border-line pt-2.5 font-display text-lg font-bold text-fg">
                    <dt>Total</dt>
                    <dd>{inr(totals.total)}</dd>
                  </div>
                </dl>
              </>
            )}

            <div className="mt-5 space-y-2">
              <Link to="/cart" className="btn-outline btn-sm w-full">Review cart</Link>
              <Link to="/checkout" className={cn('btn-gold btn-sm w-full', items.length === 0 && 'pointer-events-none opacity-50')}>
                Checkout <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </aside>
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
