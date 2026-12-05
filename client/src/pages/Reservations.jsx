import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarDays, Users, MapPin, Clock, Sparkles, Cake, Heart, Briefcase, PartyPopper, User, Phone, Mail,
  CheckCircle2, Info, Armchair, Trees, Crown, ArrowRight,
} from 'lucide-react';
import { PageHero } from '../components/ui/headings';
import { LazyImage } from '../components/ui/LazyImage';
import { LoadingButton, Spinner } from '../components/ui/feedback';
import { QuantityStepper } from '../components/ui/controls';
import { Chip } from '../components/ui/controls';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { post, getError } from '../api/client';
import useFetch from '../hooks/useFetch';
import { cn, todayISO, inr, to12h, formatDate } from '../utils/format';

const SEATING = [
  { id: 'indoor', label: 'Indoor', sub: 'Main dining hall', icon: Armchair, img: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=600&q=80' },
  { id: 'outdoor', label: 'Outdoor', sub: 'Garden patio', icon: Trees, img: 'https://images.unsplash.com/photo-1592861956120-e524fc739696?auto=format&fit=crop&w=600&q=80' },
  { id: 'private', label: 'Private', sub: 'Dedicated room', icon: Crown, img: 'https://images.unsplash.com/photo-1530062845289-9109b2c9c868?auto=format&fit=crop&w=600&q=80' },
];

const OCCASIONS = [
  { id: 'casual', label: 'Casual', icon: Armchair },
  { id: 'birthday', label: 'Birthday', icon: Cake },
  { id: 'anniversary', label: 'Anniversary', icon: Heart },
  { id: 'date', label: 'Date night', icon: Sparkles },
  { id: 'family', label: 'Family', icon: Users },
  { id: 'business', label: 'Business', icon: Briefcase },
  { id: 'kitty', label: 'Kitty party', icon: PartyPopper },
  { id: 'other', label: 'Other', icon: Info },
];

export default function Reservations() {
  const { user, isAuthenticated } = useAuth();
  const { settings } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();

  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState('');
  const [guests, setGuests] = useState(2);
  const [seatingType, setSeatingType] = useState('indoor');
  const [tableId, setTableId] = useState('');
  const [occasion, setOccasion] = useState('casual');
  const [specialRequests, setSpecialRequests] = useState('');
  const [seatingPreference, setSeatingPreference] = useState('');
  const [payAdvance, setPayAdvance] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });

  useEffect(() => {
    setForm({ name: user?.name || '', phone: user?.phone || '', email: user?.email || '' });
  }, [user]);

  const slotsUrl = useMemo(() => `/reservations/slots?date=${date}&guests=${guests}&zone=${seatingType}`, [date, guests, seatingType]);
  const { data: avail, loading: slotsLoading, reload: refreshSlots } = useFetch(slotsUrl);
  const slots = avail?.slots || [];
  const tables = avail?.tables || [];

  const submit = async (e) => {
    e.preventDefault();
    if (!time) return toast.error('Please choose a time slot.');
    if (!isAuthenticated) {
      toast.warning('Please login to reserve a table.');
      return navigate('/login', { state: { from: '/reservations' } });
    }
    if (!form.name.trim() || !/^[+\d][\d\s-]{7,15}$/.test(form.phone) || !/^\S+@\S+\.\S+$/.test(form.email)) {
      return toast.error('Please complete your name, phone and email.');
    }

    setBusy(true);
    try {
      const data = await post('/reservations', {
        date, time, guests, seatingType, tableId: tableId || undefined, occasion,
        customer: { name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() },
        specialRequests: specialRequests.trim(), seatingPreference: seatingPreference.trim(), payAdvance,
      });
      setConfirmation(data);
      toast.success('Table reserved! Confirmation is on its way.');
    } catch (err) {
      const e2 = getError(err);
      toast.error(e2.message || 'Could not reserve.');
      if (e2.status === 409) refreshSlots(); // refresh availability on conflict
    } finally {
      setBusy(false);
    }
  };

  const advance = settings.reservationAdvance ?? 500;

  if (confirmation) {
    const r = confirmation.reservation || confirmation;
    return (
      <div className="container-x flex min-h-[70vh] items-center justify-center py-16 pt-32">
        <div className="card w-full max-w-lg animate-scale-in overflow-hidden p-0 text-center">
          <div className="bg-dark-gradient px-8 py-10 text-cream">
            <CheckCircle2 size={48} className="mx-auto text-leaf" />
            <h1 className="mt-4 font-display text-3xl font-bold">Table reserved!</h1>
            <p className="mt-2 text-cream/70">A confirmation has been sent. We hold your table for 15 minutes past the slot.</p>
          </div>
          <div className="p-8">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              {[
                ['Date', formatDate(r.date || date)],
                ['Time', to12h(r.time || time)],
                ['Guests', r.guests ?? guests],
                ['Seating', (r.seatingType || seatingType)],
                ['Table', r.tableNumber || 'Assigned on arrival'],
                ['Status', r.status || 'confirmed'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-line bg-card2 px-4 py-3 text-left">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">{k}</dt>
                  <dd className="mt-1 font-bold text-fg capitalize">{v}</dd>
                </div>
              ))}
            </dl>
            {(r.advanceAmount > 0) && <p className="mt-4 rounded-lg bg-saffron/8 px-4 py-2.5 text-sm text-saffron-700">Advance due: {inr(r.advanceAmount)} · {r.paymentStatus}</p>}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link to="/account/reservations" className="btn-gold flex-1"><ArrowRight size={15} /> My reservations</Link>
              <button onClick={() => setConfirmation(null)} className="btn-outline flex-1">Book another</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHero
        compact
        eyebrow="Reserve your table"
        title="Table Reservations"
        subtitle="Pick a night, a party size and your seating — we confirm instantly and hold your table."
        image="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1800&q=80"
        breadcrumbs={[{ to: '/', label: 'Home' }, { label: 'Reservations' }]}
      />

      <div className="container-x grid gap-8 py-10 lg:grid-cols-[1fr_340px]">
        <form onSubmit={submit} className="space-y-6">
          {/* when */}
          <section className="card p-6">
            <h2 className="mb-5 flex items-center gap-2.5 font-display text-lg font-bold text-fg"><CalendarDays size={18} className="text-saffron" /> When & who</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="field-label" htmlFor="res-date">Date</label>
                <input id="res-date" type="date" required min={todayISO()} className="field" value={date} onChange={(e) => { setDate(e.target.value); setTime(''); }} />
              </div>
              <div className="sm:col-span-2">
                <label className="field-label">Guests</label>
                <div className="flex items-center gap-3 pt-1"><QuantityStepper value={guests} onChange={setGuests} min={1} max={20} /><span className="text-sm text-muted">people</span></div>
              </div>
            </div>

            {/* slots */}
            <div className="mt-5">
              <label className="field-label">Time slot {slotsLoading && <Spinner size={12} className="ml-1 inline text-saffron" />}</label>
              {!slotsLoading && slots.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">No slots available on this date. Try another day.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {slots.map((s) => (
                    <button
                      type="button"
                      key={s.time}
                      disabled={!s.available}
                      onClick={() => setTime(s.time)}
                      className={cn(
                        'rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition',
                        time === s.time ? 'border-saffron bg-saffron text-ink' : s.available ? 'border-line text-fg hover:border-saffron' : 'cursor-not-allowed border-line bg-card2 text-muted line-through opacity-50'
                      )}
                    >
                      {s.label || to12h(s.time)}
                      {!s.available && <span className="ml-1 text-[10px]">Full</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* seating */}
          <section className="card p-6">
            <h2 className="mb-5 flex items-center gap-2.5 font-display text-lg font-bold text-fg"><MapPin size={18} className="text-saffron" /> Seating</h2>
            <div className="grid grid-cols-3 gap-3">
              {SEATING.map((s) => (
                <button type="button" key={s.id} onClick={() => { setSeatingType(s.id); setTableId(''); }} className={cn('overflow-hidden rounded-2xl border text-center transition', seatingType === s.id ? 'border-saffron ring-2 ring-saffron' : 'border-line hover:border-saffron/50')}>
                  <LazyImage src={s.img} alt={s.label} className="h-24 w-full" />
                  <div className="p-2.5"><p className="text-sm font-bold text-fg">{s.label}</p><p className="text-[11px] text-muted">{s.sub}</p></div>
                </button>
              ))}
            </div>

            {/* table */}
            {tables.length > 0 && (
              <div className="mt-5">
                <label className="field-label">Preferred table (optional)</label>
                <div className="flex flex-wrap gap-2">
                  <Chip active={tableId === ''} onClick={() => setTableId('')}>No preference</Chip>
                  {tables.map((t) => (
                    <Chip key={t._id} active={tableId === t._id} onClick={() => setTableId(t._id)}>
                      {t.tableNumber} · {t.capacity} seats{t.location ? ` · ${t.location}` : ''}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* occasion */}
          <section className="card p-6">
            <h2 className="mb-5 flex items-center gap-2.5 font-display text-lg font-bold text-fg"><Sparkles size={18} className="text-saffron" /> Occasion & preferences</h2>
            <div className="mb-4 flex flex-wrap gap-2">
              {OCCASIONS.map((o) => (
                <Chip key={o.id} active={occasion === o.id} onClick={() => setOccasion(o.id)} icon={o.icon}>{o.label}</Chip>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="field-label" htmlFor="seat-pref">Seating preference</label><input id="seat-pref" className="field" value={seatingPreference} onChange={(e) => setSeatingPreference(e.target.value)} placeholder="Quiet corner, near window…" /></div>
              <div><label className="field-label" htmlFor="occ-req">Special requests</label><input id="occ-req" className="field" value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} placeholder="Wheelchair access, high chair…" /></div>
            </div>
          </section>

          {/* contact */}
          <section className="card p-6">
            <h2 className="mb-5 flex items-center gap-2.5 font-display text-lg font-bold text-fg"><User size={18} className="text-saffron" /> Your details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" icon={User} id="name" required value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
              <Field label="Phone" icon={Phone} id="phone" required value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} placeholder="+91 98765 43210" />
              <div className="sm:col-span-2"><Field label="Email" icon={Mail} id="email" required type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} /></div>
            </div>

            {/* advance */}
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4">
              <input type="checkbox" checked={payAdvance} onChange={(e) => setPayAdvance(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-line text-saffron" />
              <span className="text-sm"><strong className="text-fg">Reserve with ₹{advance} advance</strong><br /><span className="text-muted">Added to your final bill; fully refundable if you cancel ≥3h before. Optional.</span></span>
            </label>
          </section>

          <LoadingButton type="submit" loading={busy} className="btn-gold btn-lg w-full">
            {time ? `Reserve for ${to12h(time)} · ${guests} guests` : 'Choose a time slot'} <ArrowRight size={16} />
          </LoadingButton>
        </form>

        {/* Policy */}
        <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
          <div className="card p-6">
            <h3 className="font-display text-lg font-bold text-fg">Good to know</h3>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              <li className="flex gap-2.5"><Clock size={16} className="shrink-0 text-saffron" /> <span><strong className="text-fg">15-minute grace</strong> — we hold your table past the slot.</span></li>
              <li className="flex gap-2.5"><CheckCircle2 size={16} className="shrink-0 text-saffron" /> <span><strong className="text-fg">Free cancellation</strong> up to 3 hours before.</span></li>
              <li className="flex gap-2.5"><PartyPopper size={16} className="shrink-0 text-saffron" /> <span>Birthdays & anniversaries? Mention it — we might surprise you.</span></li>
              <li className="flex gap-2.5"><Users size={16} className="shrink-0 text-saffron" /> <span>Parties of <strong className="text-fg">10+</strong>? See <Link to="/events" className="font-semibold text-saffron hover:underline">event packages</Link>.</span></li>
              <li className="flex gap-2.5"><Phone size={16} className="shrink-0 text-saffron" /> <span>Larger groups — call {settings.phone}.</span></li>
            </ul>
          </div>
          <div className="card p-6">
            <h3 className="font-display text-lg font-bold text-fg">Find us</h3>
            <p className="mt-2 text-sm text-muted">{settings.address?.line1}, {settings.address?.line2 && <>{settings.address.line2},</>} {settings.address?.city}</p>
            <Link to="/contact" className="btn-outline btn-sm mt-4 w-full">Get directions</Link>
          </div>
        </aside>
      </div>
    </>
  );
}

function Field({ label, icon: Icon, id, required, type = 'text', value, onChange, placeholder }) {
  return (
    <label htmlFor={id} className="block">
      <span className="field-label">{label}</span>
      <div className="relative">
        {Icon && <Icon size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />}
        <input id={id} type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cn('field', Icon && 'pl-10')} />
      </div>
    </label>
  );
}
