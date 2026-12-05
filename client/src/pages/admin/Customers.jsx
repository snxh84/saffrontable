import { useState } from 'react';
import { Users, Search, Ban, Check, ShoppingBag, CalendarCheck, Sparkles, ArrowLeft, Wallet } from 'lucide-react';
import { ListSkeleton, EmptyState, ErrorState, Skeleton } from '../../components/ui/feedback';
import { Chip, Pagination } from '../../components/ui/controls';
import { inr, formatDate, timeAgo, ORDER_STATUS } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { patch } from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function Customers() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const { data, meta, loading, error, reload } = useFetch(`/admin/customers?limit=12&page=${page}${search ? `&search=${encodeURIComponent(search)}` : ''}`);
  const items = data || [];

  const toggleBlock = async (c) => { try { await patch(`/admin/customers/${c._id}`, { isBlocked: !c.isBlocked }); toast.success(c.isBlocked ? 'Unblocked.' : 'Blocked.'); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Customers</h1><p className="text-sm text-muted">{meta?.total || 0} total</p></div>
      <div className="relative w-full max-w-sm"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="field py-2 pl-9" placeholder="Search name / email / phone…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={5} /> : items.length === 0 ? <EmptyState icon={Users} title="No customers" /> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line bg-card2 text-left text-[11px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Spent</th><th className="px-4 py-3">Points</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3"></th></tr></thead>
            <tbody>
              {items.map((c) => (
                <tr key={c._id} className="border-b border-line/60 last:border-0 hover:bg-fg/[0.02]">
                  <td className="px-4 py-3"><div className="flex items-center gap-2.5"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-gradient text-xs font-bold text-ink">{(c.name || '?').charAt(0)}</span><div><p className="font-semibold text-fg">{c.name}</p>{c.isBlocked && <span className="text-[10px] font-bold text-chili">BLOCKED</span>}</div></div></td>
                  <td className="px-4 py-3 text-muted">{c.email}<br /><span className="text-xs">{c.phone}</span></td>
                  <td className="px-4 py-3 font-semibold text-fg">{c.orderCount ?? 0}</td>
                  <td className="px-4 py-3 text-fg">{inr(c.totalSpent ?? 0)}</td>
                  <td className="px-4 py-3 text-muted">{c.loyaltyPoints ?? 0}</td>
                  <td className="px-4 py-3 text-muted">{formatDate(c.createdAt)}</td>
                  <td className="px-4 py-3"><div className="flex gap-1.5"><button onClick={() => setSelected(c)} className="btn-outline btn-sm">View</button><button onClick={() => toggleBlock(c)} className={`btn btn-sm ${c.isBlocked ? 'btn-outline' : 'border border-chili/30 bg-chili/8 text-chili hover:bg-chili/12'}`}>{c.isBlocked ? <Check size={12} /> : <Ban size={12} />}</button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={meta?.page || 1} pages={meta?.pages || 1} onChange={setPage} />

      <CustomerDetail id={selected?._id} open={Boolean(selected)} onClose={() => setSelected(null)} />
    </div>
  );
}

function CustomerDetail({ id, open, onClose }) {
  const { data, loading } = useFetch(id ? `/admin/customers/${id}` : null, { enabled: open });
  const c = data?.customer || data?.user || data || {};
  const orders = data?.orders || data?.recentOrders || [];
  const reservations = data?.reservations || [];
  const events = data?.events || data?.eventBookings || [];

  return (
    <div className={open ? '' : 'hidden'}>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" onClick={onClose}>
          <div className="overlay-backdrop absolute inset-0" />
          <div className="relative z-10 max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-card p-6 shadow-card" onClick={(e) => e.stopPropagation()}>
            <button onClick={onClose} className="float-right rounded-full p-1.5 text-muted hover:bg-fg/10" aria-label="Close">✕</button>
            <h3 className="font-display text-xl font-bold text-fg">{c.name}</h3>
            <p className="text-sm text-muted">{c.email} · {c.phone}</p>
            {loading ? <Skeleton className="mt-4 h-40 w-full rounded-xl" /> : (
              <div className="mt-5 space-y-4 text-sm">
                <div className="grid grid-cols-3 gap-2">
                  <Mini label="Orders" value={orders.length} icon={ShoppingBag} />
                  <Mini label="Reservations" value={reservations.length} icon={CalendarCheck} />
                  <Mini label="Events" value={events.length} icon={Sparkles} />
                </div>
                <div><p className="mb-2 font-bold text-fg">Recent orders</p>{orders.slice(0, 5).map((o, i) => <div key={i} className="flex items-center justify-between border-b border-line/60 py-1.5 text-xs"><span>{o.orderNumber}</span><span className={`badge ${ORDER_STATUS[o.status]?.color}`}>{ORDER_STATUS[o.status]?.label}</span><span className="text-fg">{inr(o.pricing?.total)}</span></div>)}{orders.length === 0 && <p className="text-xs text-muted">No orders.</p>}</div>
                <p className="text-xs text-muted">Member since {formatDate(c.createdAt)} · {c.loyaltyPoints ?? 0} points · spent {inr(c.totalSpent ?? 0)}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Mini({ label, value, icon: Icon }) { return <div className="rounded-lg border border-line p-2.5 text-center"><Icon size={15} className="mx-auto text-saffron" /><p className="mt-1 font-bold text-fg">{value}</p><p className="text-[10px] text-muted">{label}</p></div>; }
