import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, ReceiptText, RotateCcw, XCircle, Search, Truck, Package, MapPin } from 'lucide-react';
import { ListSkeleton, EmptyState, ErrorState, Spinner } from '../../components/ui/feedback';
import { Chip, Pagination } from '../../components/ui/controls';
import { LazyImage } from '../../components/ui/LazyImage';
import { ORDER_STATUS, PAYMENT_STATUS, ORDER_TYPES, inr, formatDateTime, cn } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { post } from '../../api/client';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

const FILTERS = [{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'delivered', label: 'Delivered' }, { value: 'cancelled', label: 'Cancelled' }];

export default function Orders() {
  const toast = useToast();
  const navigate = useNavigate();
  const { reload } = useCart();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [cancelling, setCancelling] = useState(null);
  const [reason, setReason] = useState('');

  const statusParam = filter === 'delivered' ? 'delivered' : filter === 'cancelled' ? 'cancelled' : undefined;
  const { data: orders, meta, loading, error, reload: refetch } = useFetch(`/orders/mine?limit=10&page=${page}${statusParam ? `&status=${statusParam}` : ''}`);

  let list = Array.isArray(orders) ? orders : orders || [];
  if (filter === 'active') list = list.filter((o) => ['placed', 'confirmed', 'preparing', 'ready', 'out_for_delivery'].includes(o.status));
  if (filter === 'cancelled') list = list.filter((o) => o.status === 'cancelled' || o.status === 'rejected');
  if (search.trim()) {
    const q = search.toLowerCase();
    list = list.filter((o) => o.orderNumber?.toLowerCase().includes(q) || o.items?.some((i) => i.name.toLowerCase().includes(q)));
  }

  const reorder = async (id) => {
    try {
      await post(`/orders/${id}/reorder`);
      await reload?.();
      toast.success('Items added to your cart!');
      navigate('/cart');
    } catch (err) { toast.error(err.message || 'Could not reorder.'); }
  };

  const cancel = async (id) => {
    try {
      await post(`/orders/${id}/cancel`, { reason: reason.trim() || 'Changed my mind' });
      toast.success('Order cancelled.');
      setCancelling(null); setReason('');
      refetch();
    } catch (err) { toast.error(err.message || 'Could not cancel.'); }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="font-display text-2xl font-bold text-fg">My Orders</h1><p className="text-sm text-muted">Track, reorder and re-download invoices.</p></div>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">{FILTERS.map((f) => <Chip key={f.value} active={filter === f.value} onClick={() => { setFilter(f.value); setPage(1); }}>{f.label}</Chip>)}</div>
        <div className="relative w-full sm:w-56"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="field py-2 pl-9" placeholder="Search orders…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      </div>

      {error ? <ErrorState message={error.message} onRetry={refetch} />
        : loading ? <ListSkeleton rows={5} />
        : list.length === 0 ? (
          <EmptyState icon={ShoppingBag} title="No orders found" subtitle={filter === 'all' ? "You haven't ordered yet." : 'Try a different filter.'} action={<Link to="/menu" className="btn-gold btn-sm">Order now</Link>} />
        ) : (
          <div className="space-y-4">
            {list.map((o) => {
              const st = ORDER_STATUS[o.status] || {};
              const pst = PAYMENT_STATUS[o.paymentStatus] || {};
              return (
                <article key={o._id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-display font-bold text-fg">{o.orderNumber}</p>
                      <p className="text-xs text-muted">{formatDateTime(o.createdAt)} · {ORDER_TYPES[o.orderType] || o.orderType} · {o.items?.length} items</p>
                    </div>
                    <div className="flex flex-wrap gap-2"><span className={`badge ${st.color}`}>{st.label}</span><span className={`badge ${pst.color}`}>{pst.label}</span></div>
                  </div>

                  <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
                    {o.items?.slice(0, 4).map((i, idx) => <LazyImage key={idx} src={i.image} alt={i.name} fallbackLabel={i.name} className="h-12 w-12 shrink-0 rounded-lg" />)}
                    {o.items?.length > 4 && <span className="text-xs text-muted">+{o.items.length - 4}</span>}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                    <p className="font-display text-lg font-bold text-fg">{inr(o.pricing?.total)}</p>
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/account/orders/${o._id}`} className="btn-outline btn-sm"><ReceiptText size={13} /> Details</Link>
                      <button onClick={() => reorder(o._id)} className="btn-outline btn-sm"><RotateCcw size={13} /> Reorder</button>
                      {(o.status === 'placed' || o.status === 'confirmed') && <button onClick={() => setCancelling(o)} className="btn btn-sm border border-chili/30 bg-chili/8 text-chili hover:bg-chili/12"><XCircle size={13} /> Cancel</button>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

      <Pagination page={meta?.page || 1} pages={meta?.pages || 1} onChange={setPage} />

      {/* cancel modal */}
      {cancelling && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" onClick={() => setCancelling(null)}>
          <div className="overlay-backdrop absolute inset-0" />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-line bg-card p-6 shadow-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-lg font-bold text-fg">Cancel order {cancelling.orderNumber}?</h3>
            <p className="mt-1.5 text-sm text-muted">Free while we haven't started preparing. Paid orders are refunded automatically.</p>
            <textarea rows={2} className="field mt-4 resize-none" placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
            <div className="mt-4 flex gap-2"><button onClick={() => setCancelling(null)} className="btn-outline btn-sm flex-1">Keep order</button><button onClick={() => cancel(cancelling._id)} className="btn btn-sm flex-1 bg-chili text-white hover:bg-chili/90">Cancel order</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
