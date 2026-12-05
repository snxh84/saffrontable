import { useState } from 'react';
import { Search, CalendarCheck, Check, Ban, XCircle } from 'lucide-react';
import { ListSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { Chip, Pagination } from '../../components/ui/controls';
import { BOOKING_STATUS, inr, formatDate, to12h, cn } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { patch } from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function Reservations() {
  const toast = useToast();
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useFetch(`/admin/reservations?limit=12&page=${page}${status !== 'all' ? `&status=${status}` : ''}`);
  const items = data || [];

  const changeStatus = async (id, s) => { try { await patch(`/admin/reservations/${id}`, { status: s }); toast.success('Updated.'); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Reservations</h1><p className="text-sm text-muted">{meta?.total || 0} total</p></div>
      <div className="flex flex-wrap gap-2">{['all', 'pending', 'confirmed', 'rejected', 'cancelled', 'completed'].map((s) => <Chip key={s} active={status === s} onClick={() => { setStatus(s); setPage(1); }}>{s === 'all' ? 'All' : BOOKING_STATUS[s]?.label}</Chip>)}</div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={5} /> : items.length === 0 ? <EmptyState icon={CalendarCheck} title="No reservations" /> : (
        <div className="space-y-3">
          {items.map((r) => { const st = BOOKING_STATUS[r.status] || {}; return (
            <article key={r._id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-display font-bold text-fg">{r.customer?.name}</p><p className="text-xs text-muted">{r.customer?.email} · {r.customer?.phone}</p><p className="mt-1 text-sm text-fg">{formatDate(r.date)} · {to12h(r.time)} · {r.guests} guests · {r.seatingType}</p><p className="text-xs text-muted capitalize">Occasion: {r.occasion}{r.tableNumber ? ` · Table ${r.tableNumber}` : ''}</p>{r.specialRequests && <p className="mt-1 text-xs text-muted">“{r.specialRequests}”</p>}</div>
                <div className="text-right"><span className={`badge ${st.color}`}>{st.label}</span>{r.advanceAmount > 0 && <p className="mt-1 text-xs text-muted">{inr(r.advanceAmount)} · {r.paymentStatus}</p>}</div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
                {r.status === 'pending' && <button onClick={() => changeStatus(r._id, 'confirmed')} className="btn-outline btn-sm"><Check size={13} /> Confirm</button>}
                {r.status === 'pending' && <button onClick={() => changeStatus(r._id, 'rejected')} className="btn btn-sm border border-chili/30 bg-chili/8 text-chili hover:bg-chili/12"><Ban size={13} /> Reject</button>}
                {(r.status === 'pending' || r.status === 'confirmed') && <button onClick={() => changeStatus(r._id, 'cancelled')} className="btn-outline btn-sm"><XCircle size={13} /> Cancel</button>}
                {r.status === 'confirmed' && <button onClick={() => changeStatus(r._id, 'completed')} className="btn-outline btn-sm"><Check size={13} /> Completed</button>}
              </div>
            </article>
          ); })}
        </div>
      )}
      <Pagination page={meta?.page || 1} pages={meta?.pages || 1} onChange={setPage} />
    </div>
  );
}
