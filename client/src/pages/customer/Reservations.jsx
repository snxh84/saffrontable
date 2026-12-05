import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Clock, Users, MapPin, Sparkles, ArrowRight, XCircle, Phone, Mail, PartyPopper, User as UserIcon, CalendarX, Plus } from 'lucide-react';
import { ListSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { Chip } from '../../components/ui/controls';
import { BOOKING_STATUS, inr, formatDate, to12h, cn } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { del } from '../../api/client';
import { useToast } from '../../context/ToastContext';

const OCCASION = { casual: 'Casual', birthday: 'Birthday', anniversary: 'Anniversary', date: 'Date', business: 'Business', family: 'Family', kitty: 'Kitty party', other: 'Other' };

export default function Reservations() {
  const toast = useToast();
  const [filter, setFilter] = useState('all');
  const { data: list, loading, error, reload } = useFetch('/reservations/mine');

  let items = Array.isArray(list) ? list : list || [];
  const today = new Date().toISOString().slice(0, 10);
  if (filter === 'upcoming') items = items.filter((r) => r.date >= today && r.status !== 'cancelled' && r.status !== 'rejected');
  if (filter === 'past') items = items.filter((r) => r.date < today || r.status === 'cancelled' || r.status === 'rejected' || r.status === 'completed');

  const cancel = async (id) => {
    try { await del(`/reservations/${id}`); toast.success('Reservation cancelled.'); reload(); } catch (e) { toast.error(e.message); }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="font-display text-2xl font-bold text-fg">Reservations</h1><p className="text-sm text-muted">Your tables, modifications and cancellations.</p></div>
        <Link to="/reservations" className="btn-gold btn-sm"><Plus size={14} /> Book a table</Link>
      </div>

      <div className="mb-5 flex gap-2"><Chip active={filter === 'all'} onClick={() => setFilter('all')}>All</Chip><Chip active={filter === 'upcoming'} onClick={() => setFilter('upcoming')}>Upcoming</Chip><Chip active={filter === 'past'} onClick={() => setFilter('past')}>Past</Chip></div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={4} /> : items.length === 0 ? (
        <EmptyState icon={CalendarCheck} title="No reservations" subtitle="Book a table for your next visit." action={<Link to="/reservations" className="btn-gold btn-sm">Reserve</Link>} />
      ) : (
        <div className="space-y-4">
          {items.map((r) => { const st = BOOKING_STATUS[r.status] || {}; return (
            <article key={r._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-saffron/10 text-saffron"><CalendarCheck size={18} /></span>
                  <div><p className="font-display font-bold text-fg">{formatDate(r.date)}</p><p className="text-xs text-muted">{to12h(r.time)} · {OCCASION[r.occasion] || r.occasion}</p></div>
                </div>
                <span className={`badge ${st.color}`}>{st.label}</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <Info icon={Clock} label="Time" value={to12h(r.time)} />
                <Info icon={Users} label="Guests" value={r.guests} />
                <Info icon={MapPin} label="Seating" value={r.seatingType} />
                <Info icon={Sparkles} label="Table" value={r.tableNumber || 'Assigned'} />
              </div>
              {r.specialRequests && <p className="mt-3 rounded-lg bg-card2 px-3 py-2 text-xs text-muted">Note: {r.specialRequests}</p>}
              {(r.status === 'pending' || r.status === 'confirmed') && r.date >= today && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  <Link to={`/reservations`} className="btn-outline btn-sm">Modify</Link>
                  <button onClick={() => cancel(r._id)} className="btn btn-sm border border-chili/30 bg-chili/8 text-chili hover:bg-chili/12"><XCircle size={13} /> Cancel</button>
                </div>
              )}
            </article>
          ); })}
        </div>
      )}
    </div>
  );
}

function Info({ icon: Icon, label, value }) { return <div className="rounded-lg border border-line p-2.5"><p className="text-[10px] font-bold uppercase tracking-wider text-muted">{label}</p><p className="mt-0.5 flex items-center gap-1.5 font-semibold text-fg capitalize"><Icon size={12} className="text-saffron" /> {value}</p></div>; }
