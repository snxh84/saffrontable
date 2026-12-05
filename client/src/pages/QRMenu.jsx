import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QrCode, ShoppingBag, ArrowRight, Clock, Info } from 'lucide-react';
import { Logo } from '../components/layout/Navbar';
import { LazyImage } from '../components/ui/LazyImage';
import { FoodCard } from '../components/menu/FoodCard';
import { Chip, Pagination } from '../components/ui/controls';
import { CardSkeleton, EmptyState, ErrorState, Spinner } from '../components/ui/feedback';
import { SectionHeading } from '../components/ui/headings';
import useFetch from '../hooks/useFetch';
import { useCart } from '../context/CartContext';
import { inr, cn } from '../utils/format';

/**
 * QR table-ordering page (/qr/:tableNumber)
 * Guests scan the code on their table, browse the menu and order dine-in.
 * Table context is stored in sessionStorage for checkout prefill.
 */
export default function QRMenu() {
  const { tableNumber } = useParams();
  const { count, subtotal, reload } = useCart();
  const [category, setCategory] = useState('all');
  const [veg, setVeg] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (tableNumber) sessionStorage.setItem('st_table', JSON.stringify({ tableNumber, orderType: 'dinein' }));
    window.scrollTo({ top: 0 });
    return () => sessionStorage.removeItem('st_table');
  }, [tableNumber]);

  const { data: categories } = useFetch('/categories');
  const query = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), limit: '12', sort: 'popularity' });
    if (category !== 'all') p.set('category', category);
    if (veg) p.set('veg', 'true');
    return `/foods?${p.toString()}`;
  }, [category, veg, page]);

  const { data: foods, meta, loading, error, reload: refetch } = useFetch(query);

  return (
    <div className="min-h-screen bg-bg pb-28">
      {/* Table banner */}
      <header className="sticky top-0 z-40 border-b border-line bg-bg/95 pt-3 backdrop-blur-xl">
        <div className="container-x flex items-center justify-between gap-4 pb-3">
          <Logo />
          <div className="flex items-center gap-2 rounded-full border border-saffron/40 bg-saffron/10 px-3.5 py-1.5 text-xs font-bold text-saffron-700">
            <QrCode size={14} />
            <span>Table {tableNumber || '—'}</span>
          </div>
          <Link to="/menu" className="hidden text-xs font-semibold text-muted hover:text-fg sm:block">
            Full website →
          </Link>
        </div>

        <div className="container-x flex flex-col gap-3 pb-3">
          <div className="flex items-center gap-2 rounded-xl bg-card2 px-3.5 py-2.5 text-[13px] text-muted">
            <Info size={15} className="shrink-0 text-saffron" />
            You’re ordering from <strong className="text-fg">Table {tableNumber}</strong> — dine-in only, served straight
            to your table.
          </div>

          {/* filters */}
          <div className="flex flex-wrap items-center gap-2">
            <Chip active={category === 'all'} onClick={() => { setCategory('all'); setPage(1); }}>
              All
            </Chip>
            {(categories || []).slice(0, 8).map((c) => (
              <Chip
                key={c._id}
                active={category === c.slug}
                onClick={() => { setCategory(c.slug); setPage(1); }}
              >
                {c.name}
              </Chip>
            ))}
            <Chip active={veg} onClick={() => { setVeg((v) => !v); setPage(1); }}>
              Veg only
            </Chip>
          </div>
        </div>
      </header>

      <main className="container-x pt-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Order from your seat</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
              <Clock size={13} /> Average kitchen time 18 minutes
            </p>
          </div>
          <Link to="/reservations" className="btn-outline btn-sm hidden sm:inline-flex">
            Pre-book next time
          </Link>
        </div>

        {error ? (
          <ErrorState message={error.message} onRetry={refetch} />
        ) : loading ? (
          <CardSkeleton count={8} />
        ) : !foods?.length ? (
          <EmptyState
            title="No dishes in this category"
            subtitle="Try another category or clear the veg filter."
            action={
              <button onClick={() => { setCategory('all'); setVeg(false); }} className="btn-outline btn-sm">
                Clear filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {foods.map((f, i) => (
                <div key={f._id} className="animate-fade-in-up" style={{ animationDelay: `${(i % 8) * 50}ms` }}>
                  <FoodCard food={f} onAdded={reload} />
                </div>
              ))}
            </div>
            <Pagination page={meta?.page || 1} pages={meta?.pages || 1} onChange={setPage} />
          </>
        )}
      </main>

      {/* Sticky cart bar */}
      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 px-4 py-3 backdrop-blur-xl">
          <div className="container-x flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold-gradient text-ink">
                <ShoppingBag size={18} />
              </span>
              <div>
                <p className="text-sm font-bold text-fg">
                  {count} item{count > 1 ? 's' : ''}
                </p>
                <p className="text-xs text-muted">{inr(subtotal)} · dine-in · Table {tableNumber}</p>
              </div>
            </div>
            <Link to="/cart" className="btn-gold">
              Review & order <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
