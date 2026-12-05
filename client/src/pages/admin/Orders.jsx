import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ReceiptText, XCircle, Check, Ban, Wallet, Truck, Package, UtensilsCrossed, ShoppingBag } from 'lucide-react';
import { ListSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { Chip, Pagination } from '../../components/ui/controls';
import { ORDER_STATUS, PAYMENT_STATUS, ORDER_TYPES, inr, formatDateTime, cn } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { patch, post } from '../../api/client';
import { useToast } from '../../context/ToastContext';

const STATUSES = ['all', 'placed', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled', 'rejected'];

export default function Orders() {
  const toast = useToast();
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useFetch(`/admin/orders?limit=12&page=${page}${status !== 'all' ? `&status=${status}` : ''}${search ? `&search=${encodeURIComponent(search)}` : ''}`);
  const orders = data || [];

  const changeStatus = async (id, s) => { try { await patch(`/admin/orders/${id}/status`, { status: s }); toast.success('Order updated.'); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Orders</h1><p className="text-sm text-muted">{meta?.total || 0} total</p></div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="field py-2 pl-9" placeholder="Search order / customer…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
      </div>
      <div className="flex flex-wrap gap-2">{STATUSES.map((s) => <Chip key={s} active={status === s} onClick={() => { setStatus(s); setPage(1); }}>{s === 'all' ? 'All' : ORDER_STATUS[s]?.label || s}</Chip>)}</div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={6} /> : orders.length === 0 ? <EmptyState icon={ShoppingBag} title="No orders" /> : (
        <div className="space-y-3">
          {orders.map((o) => { const st = ORDER_STATUS[o.status] || {}; const pst = PAYMENT_STATUS[o.paymentStatus] || {}; return (
            <article key={o._id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><Link to={`/admin/orders/${o._id}`} className="font-display font-bold text-fg hover:text-saffron">{o.orderNumber}</Link><p className="text-xs text-muted">{o.customer?.name} · {o.customer?.email} · {formatDateTime(o.createdAt)}</p><p className="text-xs text-muted">{ORDER_TYPES[o.orderType]} · {o.items?.length} items</p></div>
                <div className="flex items-center gap-3"><div className="text-right"><p className="font-display text-lg font-bold text-fg">{inr(o.pricing?.total)}</p><span className={`badge ${pst.color}`}>{pst.label}</span></div></div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <span className={`badge ${st.color}`}>{st.label}</span>
                <div className="flex flex-wrap gap-1.5">
                  {o.status === 'placed' && <Btn label="Confirm" icon={Check} onClick={() => changeStatus(o._id, 'confirmed')} />}
                  {o.status === 'confirmed' && <Btn label="Preparing" icon={UtensilsCrossed} onClick={() => changeStatus(o._id, 'preparing')} />}
                  {o.status === 'preparing' && <Btn label="Ready" icon={Package} onClick={() => changeStatus(o._id, 'ready')} />}
                  {o.status === 'ready' && (o.orderType === 'delivery' ? <Btn label="Out for delivery" icon={Truck} onClick={() => changeStatus(o._id, 'out_for_delivery')} /> : <Btn label="Delivered" icon={Check} onClick={() => changeStatus(o._id, 'delivered')} />)}
                  {o.status === 'out_for_delivery' && <Btn label="Delivered" icon={Check} onClick={() => changeStatus(o._id, 'delivered')} />}
                  {['placed', 'confirmed', 'rejected', 'cancelled'].includes(o.status) === false && null}
                  {(o.status === 'placed' || o.status === 'confirmed') && <Btn label="Reject" icon={Ban} danger onClick={() => changeStatus(o._id, 'rejected')} />}
                  {(o.status === 'placed' || o.status === 'confirmed') && <Btn label="Cancel" icon={XCircle} danger onClick={() => changeStatus(o._id, 'cancelled')} />}
                  <Link to={`/admin/orders/${o._id}`} className="btn-outline btn-sm"><ReceiptText size={13} /> Details</Link>
                </div>
              </div>
            </article>
          ); })}
        </div>
      )}
      <Pagination page={meta?.page || 1} pages={meta?.pages || 1} onChange={setPage} />
    </div>
  );
}

function Btn({ label, icon: Icon, onClick, danger }) { return <button onClick={onClick} className={cn('btn btn-sm', danger ? 'border border-chili/30 bg-chili/8 text-chili hover:bg-chili/12' : 'btn-outline')}><Icon size={13} /> {label}</button>; }
