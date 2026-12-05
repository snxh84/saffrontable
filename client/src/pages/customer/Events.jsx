import { Link } from 'react-router-dom';
import { Sparkles, CalendarDays, Users, Gift, Palette, PartyPopper, Crown, Wallet, Check, MessageCircle, Plus } from 'lucide-react';
import { ListSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { LazyImage } from '../../components/ui/LazyImage';
import { Chip } from '../../components/ui/controls';
import { BOOKING_STATUS, PAYMENT_STATUS, EVENT_TYPES, inr, formatDate, cn } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { useState } from 'react';

export default function Events() {
  const [filter, setFilter] = useState('all');
  const { data: list, loading, error, reload } = useFetch('/events/bookings/mine');
  let items = Array.isArray(list) ? list : list || [];
  if (filter !== 'all') items = items.filter((e) => e.status === filter);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="font-display text-2xl font-bold text-fg">Event Bookings</h1><p className="text-sm text-muted">Your celebrations & their status.</p></div>
        <Link to="/events" className="btn-gold btn-sm"><Plus size={14} /> Book an event</Link>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {['all', 'pending', 'confirmed', 'cancelled', 'completed'].map((f) => <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>{f}</Chip>)}
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={3} /> : items.length === 0 ? (
        <EmptyState icon={PartyPopper} title="No event bookings" subtitle="Book a birthday, anniversary, corporate event…" action={<Link to="/events" className="btn-gold btn-sm">Explore packages</Link>} />
      ) : (
        <div className="space-y-4">
          {items.map((e) => { const st = BOOKING_STATUS[e.status] || {}; const pst = PAYMENT_STATUS[e.paymentStatus] || {}; return (
            <article key={e._id} className="card overflow-hidden">
              <div className="flex flex-col sm:flex-row">
                {e.referenceImage ? <LazyImage src={e.referenceImage} alt={e.name} className="h-40 w-full sm:h-auto sm:w-44" /> : <div className="hidden sm:flex sm:w-44 sm:items-center sm:justify-center sm:bg-card2"><Sparkles size={28} className="text-saffron" /></div>}
                <div className="flex-1 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><h3 className="font-display text-lg font-bold text-fg capitalize">{EVENT_TYPES[e.eventType] || e.eventType}</h3><p className="text-xs text-muted">{e.packageSnapshot?.name || 'Custom package'}</p></div>
                    <div className="flex gap-2"><span className={`badge ${st.color}`}>{st.label}</span><span className={`badge ${pst.color}`}>{pst.label}</span></div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <Info icon={CalendarDays} label="Date" value={formatDate(e.eventDate)} />
                    <Info icon={Sparkles} label="Time" value={e.eventTime} />
                    <Info icon={Users} label="Guests" value={e.guests} />
                    <Info icon={Wallet} label="Advance" value={inr(e.advanceAmount)} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
                    {e.theme && <span className="badge bg-fg/8">Theme: {e.theme}</span>}
                    {e.decoration && <span className="badge bg-fg/8">Décor: {e.decoration}</span>}
                    {e.cake?.required && <span className="badge bg-saffron/15 text-saffron-700"><Gift size={11} /> Cake</span>}
                  </div>
                  {e.notes && <p className="mt-3 rounded-lg border-l-2 border-saffron bg-card2 px-3 py-2 text-xs text-muted">Our team: {e.notes}</p>}
                </div>
              </div>
            </article>
          ); })}
        </div>
      )}
    </div>
  );
}

function Info({ icon: Icon, label, value }) { return <div className="rounded-lg border border-line p-2.5"><p className="text-[10px] font-bold uppercase tracking-wider text-muted">{label}</p><p className="mt-0.5 flex items-center gap-1.5 font-semibold text-fg"><Icon size={12} className="text-saffron" /> {value}</p></div>; }
