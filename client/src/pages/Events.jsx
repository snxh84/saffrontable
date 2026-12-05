import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Sparkles, Users, CalendarDays, Clock, Gift, Wine, Palette, Cake, PartyPopper, Heart, Briefcase, PartyPopper as Party, Crown, GraduationCap, Rocket, Popcorn, Check, Star, ArrowRight, Mail, Phone, MessageCircle, ImagePlus, X,
} from 'lucide-react';
import { PageHero, SectionHeading } from '../components/ui/headings';
import { LazyImage } from '../components/ui/LazyImage';
import { Modal } from '../components/ui/Modal';
import { CardSkeleton, EmptyState, ErrorState, LoadingButton } from '../components/ui/feedback';
import { Chip, Tabs } from '../components/ui/controls';
import { StarRating as Stars } from '../components/ui/StarRating';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { postForm, getError } from '../api/client';
import useFetch from '../hooks/useFetch';
import { inr, cn, todayISO, EVENT_TYPES } from '../utils/format';

const EVENT_ICONS = {
  birthday: PartyPopper, anniversary: Heart, romantic: Heart, valentines: Heart, family: Users,
  kitty: PartyPopper, babyshower: Gift, corporate: Briefcase, engagement: Heart, private: Crown,
  farewell: PartyPopper, wedding: Crown, graduation: GraduationCap,
};

const BUDGETS = ['₹5,000 – 15,000', '₹15,000 – 30,000', '₹30,000 – 50,000', '₹50,000 – 1,00,000', '₹1,00,000+'];

const FEATURES = [
  { icon: Palette, t: 'Custom décor', b: 'Themes, balloons, photo backdrops & floral styling' },
  { icon: Cake, t: 'Cake & desserts', b: 'Custom cake, mocktails & dessert buffet' },
  { icon: Users, t: 'Private dining', b: 'Dedicated rooms, 8 to 100 seats' },
  { icon: Briefcase, t: 'AV & staging', b: 'Sound, lighting, projector & MC optional' },
];

export default function Events() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { settings } = useSettings();
  const toast = useToast();
  const bookRef = useRef(null);

  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [modalPackage, setModalPackage] = useState(null);
  const [savedPackages, setSavedPackages] = useState(new Set());

  const { data: types } = useFetch('/events/types');
  const pkgQuery = typeFilter === 'all' ? '/events/packages?active=true' : `/events/packages?active=true&type=${typeFilter}`;
  const { data: packages, loading: pkgLoading, error: pkgError, reload } = useFetch(pkgQuery);

  /* booking form */
  const [form, setForm] = useState({
    name: '', email: '', phone: '', eventType: 'birthday', eventDate: '', eventTime: '19:30', guests: 10, budget: BUDGETS[0],
    packageId: '', foodPreference: 'both', decoration: '', theme: '', cake: false, cakeMessage: '', cakeFlavour: 'Chocolate',
    specialRequests: '', contactPreference: 'phone', advancePayment: true,
  });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm((f) => ({ ...f, name: user?.name || f.name, email: user?.email || f.email, phone: user?.phone || f.phone }));
  }, [user]);

  /* prefill package from URL ?package= */
  useEffect(() => {
    const pkg = params.get('package');
    if (pkg && packages?.length) {
      const match = packages.find((p) => p.slug === pkg || p._id === pkg);
      if (match) { setSelectedPackage(match); setForm((f) => ({ ...f, packageId: match._id, eventType: match.type })); }
    }
  }, [params, packages]);

  const scrollToBook = (pkg) => {
    if (pkg) {
      setSelectedPackage(pkg);
      setForm((f) => ({ ...f, packageId: pkg._id, eventType: pkg.type }));
      setModalPackage(null);
    }
    bookRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const onPickType = (type) => { setTypeFilter(type); setForm((f) => ({ ...f, eventType: type === 'all' ? f.eventType : type })); };

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Name is required.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Valid email required.';
    if (!/^[+\d][\d\s-]{7,15}$/.test(form.phone)) e.phone = 'Valid phone required.';
    if (!form.eventDate) e.eventDate = 'Pick a date.';
    else if (form.eventDate < todayISO()) e.eventDate = 'Date must be in the future.';
    if (!form.eventTime) e.eventTime = 'Pick a time.';
    if (!form.guests || form.guests < 2) e.guests = 'At least 2 guests.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) { toast.error('Please check the highlighted fields.'); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      const fields = {
        name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), eventType: form.eventType,
        eventDate: form.eventDate, eventTime: form.eventTime, guests: String(form.guests), budget: form.budget,
        packageId: form.packageId || undefined, foodPreference: form.foodPreference, decoration: form.decoration.trim(),
        theme: form.theme.trim(), specialRequests: form.specialRequests.trim(), contactPreference: form.contactPreference,
        advancePayment: String(form.advancePayment), advanceAmount: String(settings.eventAdvance ?? 5000),
        cake: JSON.stringify({ required: form.cake, message: form.cakeMessage, flavour: form.cakeFlavour }),
      };
      Object.entries(fields).forEach(([k, v]) => v !== undefined && fd.append(k, v));
      if (image) fd.append('referenceImage', image);

      const data = await postForm('/events/bookings', fd);
      setConfirmation(data?.booking || data);
      toast.success('Celebration request sent! We’ll confirm within 24 hours.');
    } catch (err) {
      const e2 = getError(err);
      toast.error(e2.message || 'Could not submit your request.');
      if (e2.errors) setErrors(e2.errors);
    } finally {
      setBusy(false);
    }
  };

  if (confirmation) {
    return (
      <div className="container-x flex min-h-[70vh] items-center justify-center py-16 pt-32">
        <div className="card w-full max-w-lg animate-scale-in overflow-hidden p-0 text-center">
          <div className="bg-dark-gradient px-8 py-10 text-cream">
            <PartyPopper size={48} className="mx-auto text-saffron" />
            <h1 className="mt-4 font-display text-3xl font-bold">Request received!</h1>
            <p className="mt-2 text-cream/70">Our events team will reach out within 24 hours to finalise your celebration.</p>
          </div>
          <div className="p-8">
            <div className="rounded-2xl border border-line bg-card2 p-5 text-left text-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Booking reference</p>
              <p className="mt-1 font-display text-lg font-bold text-fg">{confirmation._id || 'Pending'}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="badge bg-saffron/15 text-saffron-700 capitalize">{confirmation.eventType}</span>
                <span className="badge bg-fg/8 text-muted">{confirmation.guests} guests</span>
                <span className="badge bg-fg/8 text-muted">{confirmation.status || 'pending'}</span>
              </div>
            </div>
            {confirmation.advanceAmount > 0 && <p className="mt-4 rounded-lg bg-saffron/8 px-4 py-2.5 text-sm text-saffron-700">Advance: {inr(confirmation.advanceAmount)} · payable on confirmation</p>}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link to="/account/events" className="btn-gold flex-1"><ArrowRight size={15} /> My events</Link>
              <button onClick={() => { setConfirmation(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="btn-outline flex-1">Book another</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHero
        eyebrow="Celebrations & Events"
        title="Make your moment unforgettable"
        subtitle="Birthdays, anniversaries, corporate evenings, kitty parties & small weddings — with custom décor, chef-curated menus and a dedicated host. From ₹4,999."
        image="https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1800&q=80"
        breadcrumbs={[{ to: '/', label: 'Home' }, { label: 'Celebrations & Events' }]}
      >
        <button onClick={() => scrollToBook()} className="btn-gold btn-lg">Book an event <ArrowRight size={16} /></button>
        <a href="#packages" className="btn-outline-light btn-lg">View packages</a>
      </PageHero>

      {/* ---------------------- Event types ---------------------- */}
      <section className="container-x section-pad">
        <SectionHeading eyebrow="13 ways to celebrate" title="Event Types" subtitle="Pick your moment — we handle everything else." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {(types || Object.entries(EVENT_TYPES).map(([type, name]) => ({ type, name }))).map((t, i) => {
            const Icon = EVENT_ICONS[t.type] || Sparkles;
            return (
              <button
                key={t.type}
                onClick={() => onPickType(t.type)}
                className="card card-hover group animate-fade-in-up overflow-hidden text-left"
                style={{ animationDelay: `${i * 45}ms` }}
              >
                <div className="relative h-40 overflow-hidden">
                  <LazyImage src={t.image || PACKAGE_IMG[t.type]} alt={t.name} fallbackLabel={t.name} className="h-full w-full" imgClassName="transition duration-700 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
                  <span className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-saffron text-ink"><Icon size={16} /></span>
                  {t.capacityFrom && <span className="absolute right-3 top-3 badge bg-ink/70 text-cream">{t.capacityFrom}+ guests</span>}
                </div>
                <div className="p-4">
                  <h3 className="font-display text-base font-bold text-fg">{t.name || EVENT_TYPES[t.type]}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{t.description || 'Bespoke styling & chef-curated menus.'}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ---------------------- Features ---------------------- */}
      <section className="bg-card2 section-pad">
        <div className="container-x grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <div key={f.t} className="card animate-fade-in-up p-6 text-center" style={{ animationDelay: `${i * 60}ms` }}>
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-gradient text-ink"><f.icon size={22} /></span>
              <h3 className="mt-4 font-display text-base font-bold text-fg">{f.t}</h3>
              <p className="mt-1.5 text-sm text-muted">{f.b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------------- Packages ---------------------- */}
      <section id="packages" className="container-x section-pad scroll-mt-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Everything included" title="Event Packages" subtitle="Transparent pricing, customisable inclusions." className="mb-0" align="left" />
        </div>

        <div className="mb-8">
          <Tabs
            tabs={[{ value: 'all', label: 'All packages' }, ...Object.entries(EVENT_TYPES).map(([v, l]) => ({ value: v, label: l }))]}
            active={typeFilter}
            onChange={onPickType}
          />
        </div>

        {pkgError ? (
          <ErrorState message={pkgError.message} onRetry={reload} />
        ) : pkgLoading ? (
          <CardSkeleton count={3} />
        ) : !packages?.length ? (
          <EmptyState title="No packages in this category" subtitle="Try another event type." />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {packages.map((p, i) => (
              <article key={p._id} className="card card-hover flex animate-fade-in-up flex-col overflow-hidden" style={{ animationDelay: `${i * 70}ms` }}>
                <div className="relative">
                  <LazyImage src={p.image} alt={p.name} fallbackLabel={p.name} className="h-48 w-full" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 to-transparent p-3" />
                  {p.popular && <span className="absolute left-3 top-3 badge bg-saffron text-ink"><Star size={11} fill="currentColor" /> Popular</span>}
                  <span className="absolute right-3 top-3 badge bg-ink/70 text-cream capitalize">{EVENT_TYPES[p.type] || p.type}</span>
                  <button
                    onClick={() => setSavedPackages((s) => { const n = new Set(s); n.has(p._id) ? n.delete(p._id) : n.add(p._id); return n; })}
                    aria-label="Save package"
                    className={cn('absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-cream/95 shadow transition hover:scale-110', savedPackages.has(p._id) ? 'text-wine' : 'text-ink')}
                  >
                    <Heart size={15} fill={savedPackages.has(p._id) ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-display text-xl font-bold text-fg">{p.name}</h3>
                  <p className="mt-2 line-clamp-2 text-sm text-muted">{p.description}</p>

                  <div className="mt-4 flex items-center gap-4 text-xs text-muted">
                    <span className="flex items-center gap-1.5"><Users size={13} /> {p.guests} guests incl.</span>
                    <span className="flex items-center gap-1.5"><Clock size={13} /> {p.durationHours || 3} hrs</span>
                  </div>

                  <ul className="mt-4 space-y-1.5 text-[13px] text-fg">
                    {[...(p.inclusions?.food || []).slice(0, 2), ...(p.inclusions?.decoration || []).slice(0, 1)].map((x, i) => (
                      <li key={i} className="flex items-center gap-2"><Check size={13} className="shrink-0 text-leaf" /> <span className="truncate">{x}</span></li>
                    ))}
                  </ul>

                  <div className="mt-auto flex items-end justify-between border-t border-line pt-4">
                    <div><p className="text-[11px] uppercase tracking-wider text-muted">Starting at</p><p className="font-display text-2xl font-bold text-fg">{inr(p.price)}</p>{p.perGuestPrice > 0 && <p className="text-[11px] text-muted">+{inr(p.perGuestPrice)}/extra guest</p>}</div>
                    <div className="flex gap-2">
                      <button onClick={() => setModalPackage(p)} className="btn-outline btn-sm">Details</button>
                      <button onClick={() => scrollToBook(p)} className="btn-gold btn-sm">Book now</button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ---------------------- Booking form ---------------------- */}
      <section id="book" ref={bookRef} className="scroll-mt-24 bg-dark-gradient py-16 text-cream md:py-24">
        <div className="container-x">
          <div className="mx-auto max-w-3xl">
            <div className="mb-8 text-center">
              <span className="eyebrow">Tell us everything</span>
              <h2 className="mt-3 font-display text-3xl font-bold md:text-4xl">Book your celebration</h2>
              <p className="mt-3 text-cream/65">No obligation. Advance of {inr(settings.eventAdvance ?? 5000)} on confirmation, fully refundable up to 7 days before.</p>
            </div>

            <form onSubmit={submit} noValidate className="space-y-6 rounded-3xl border border-cream/10 bg-cream/[0.04] p-6 backdrop-blur md:p-8">
              {selectedPackage && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-saffron/40 bg-saffron/10 px-4 py-3">
                  <span className="text-sm"><strong>{selectedPackage.name}</strong> · {inr(selectedPackage.price)} · {selectedPackage.guests} guests incl.</span>
                  <button type="button" onClick={() => { setSelectedPackage(null); setForm((f) => ({ ...f, packageId: '' })); }} className="text-xs font-bold text-saffron hover:underline">Remove</button>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <F label="Full name" id="name" error={errors.name} value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
                <F label="Email" id="email" type="email" error={errors.email} value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
                <F label="Phone number" id="phone" error={errors.phone} value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} placeholder="+91 98765 43210" />
                <label className="block"><span className="field-label text-cream/60">Event type</span>
                  <select className="field" value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value })}>
                    {Object.entries(EVENT_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select></label>
                <F label="Event date" id="eventDate" type="date" min={todayISO()} error={errors.eventDate} value={form.eventDate} onChange={(v) => setForm({ ...form, eventDate: v })} />
                <F label="Event time" id="eventTime" type="time" error={errors.eventTime} value={form.eventTime} onChange={(v) => setForm({ ...form, eventTime: v })} />
                <F label="Number of guests" id="guests" type="number" min={2} error={errors.guests} value={form.guests} onChange={(v) => setForm({ ...form, guests: +v })} />
                <label className="block"><span className="field-label text-cream/60">Budget</span>
                  <select className="field" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })}>
                    {BUDGETS.map((b) => <option key={b}>{b}</option>)}
                  </select></label>
                <label className="block"><span className="field-label text-cream/60">Selected package</span>
                  <select className="field" value={form.packageId} onChange={(e) => { const pkg = packages?.find((p) => p._id === e.target.value); setForm({ ...form, packageId: e.target.value }); setSelectedPackage(pkg || null); }}>
                    <option value="">No package / custom</option>
                    {(packages || []).map((p) => <option key={p._id} value={p._id}>{p.name} — {inr(p.price)}</option>)}
                  </select></label>
                <label className="block"><span className="field-label text-cream/60">Food preference</span>
                  <select className="field" value={form.foodPreference} onChange={(e) => setForm({ ...form, foodPreference: e.target.value })}>
                    <option value="both">Veg + Non-Veg</option><option value="veg">Vegetarian</option><option value="nonveg">Non-Vegetarian</option>
                  </select></label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <F label="Decoration requirements" id="decoration" value={form.decoration} onChange={(v) => setForm({ ...form, decoration: v })} placeholder="Balloons, floral arch, photo backdrop…" />
                <F label="Theme preferences" id="theme" value={form.theme} onChange={(v) => setForm({ ...form, theme: v })} placeholder="Royal, rustic, pastel…" />
              </div>

              {/* cake */}
              <div className="rounded-2xl border border-cream/10 bg-cream/[0.03] p-4">
                <label className="flex items-center gap-3">
                  <input type="checkbox" checked={form.cake} onChange={(e) => setForm({ ...form, cake: e.target.checked })} className="h-4 w-4 rounded text-saffron" />
                  <span className="text-sm font-semibold">Cake requirements</span>
                </label>
                {form.cake && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input className="field" placeholder="Cake message" value={form.cakeMessage} onChange={(e) => setForm({ ...form, cakeMessage: e.target.value })} />
                    <select className="field" value={form.cakeFlavour} onChange={(e) => setForm({ ...form, cakeFlavour: e.target.value })}>
                      {['Chocolate', 'Vanilla', 'Red Velvet', 'Pineapple', 'Black Forest', 'Eggless'].map((f) => <option key={f}>{f}</option>)}
                    </select>
                  </div>
                )}
              </div>

              <label className="block"><span className="field-label text-cream/60">Special requests</span>
                <textarea rows={3} maxLength={800} className="field resize-none" value={form.specialRequests} onChange={(e) => setForm({ ...form, specialRequests: e.target.value })} placeholder="Dietary needs, seating, AV, timing…" /></label>

              {/* reference image */}
              <div>
                <span className="field-label text-cream/60">Reference image (optional)</span>
                <label className={cn('flex cursor-pointer items-center justify-center gap-3 rounded-2xl border border-dashed border-cream/25 bg-cream/[0.03] px-5 py-6 text-sm transition hover:border-saffron', imagePreview && 'p-3')}>
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setImage(f); setImagePreview(URL.createObjectURL(f)); } }} />
                  {imagePreview ? <img src={imagePreview} alt="Reference" className="h-24 rounded-xl object-cover" /> : <><ImagePlus size={20} className="text-saffron" /> <span className="text-cream/60">Upload a moodboard / reference photo (≤5MB)</span></>}
                </label>
                {imagePreview && <button type="button" onClick={() => { setImage(null); setImagePreview(null); }} className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-saffron"><X size={13} /> Remove image</button>}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block"><span className="field-label text-cream/60">Contact preference</span>
                  <select className="field" value={form.contactPreference} onChange={(e) => setForm({ ...form, contactPreference: e.target.value })}>
                    <option value="phone">Phone call</option><option value="email">Email</option><option value="whatsapp">WhatsApp</option>
                  </select></label>
                <label className="mt-6 flex items-center gap-3 rounded-xl border border-cream/15 bg-cream/[0.03] p-3.5">
                  <input type="checkbox" checked={form.advancePayment} onChange={(e) => setForm({ ...form, advancePayment: e.target.checked })} className="h-4 w-4 rounded text-saffron" />
                  <span className="text-sm"><strong>Advance payment</strong><span className="block text-xs text-cream/55">{inr(settings.eventAdvance ?? 5000)} on confirmation</span></span>
                </label>
              </div>

              <LoadingButton type="submit" loading={busy} className="btn-gold btn-lg w-full">
                <Sparkles size={16} /> Send celebration request
              </LoadingButton>
              <p className="text-center text-xs text-cream/45">By submitting you agree to our terms. Advance refundable up to 7 days prior; date changes free up to 7 days before.</p>
            </form>
          </div>
        </div>
      </section>

      {/* ---------------------- Testimonials ---------------------- */}
      <CelebrationStories />

      {/* ---------------------- Package modal ---------------------- */}
      <Modal open={Boolean(modalPackage)} onClose={() => setModalPackage(null)} size="lg" title={modalPackage?.name}>
        {modalPackage && (
          <div>
            <LazyImage src={modalPackage.image} alt={modalPackage.name} fallbackLabel={modalPackage.name} className="-mx-6 -mt-5 mb-5 h-48 w-[calc(100%+3rem)]" />
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="font-display text-2xl font-bold text-fg">{inr(modalPackage.price)}</span>
              <span className="badge bg-saffron/15 text-saffron-700">{modalPackage.guests} guests incl.</span>
              <span className="badge bg-fg/8 text-muted">{modalPackage.durationHours || 3} hours</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">{modalPackage.description}</p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Includes title="Food" items={modalPackage.inclusions?.food} />
              <Includes title="Drinks" items={modalPackage.inclusions?.drinks} />
              <Includes title="Decoration" items={modalPackage.inclusions?.decoration} />
              <Includes title="Services" items={modalPackage.inclusions?.services} />
            </div>

            {(modalPackage.features?.length || 0) > 0 && <div className="mt-4"><Includes title="Features" items={modalPackage.features} /></div>}
            {(modalPackage.customizationOptions?.length || 0) > 0 && <div className="mt-4"><Includes title="Customisation options" items={modalPackage.customizationOptions} /></div>}
            {(modalPackage.terms?.length || 0) > 0 && (
              <div className="mt-5 rounded-xl border border-line bg-card2 p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Terms & conditions</p>
                <ul className="space-y-1.5 text-xs text-muted">{modalPackage.terms.map((t, i) => <li key={i}>• {t}</li>)}</ul>
              </div>
            )}

            <button onClick={() => scrollToBook(modalPackage)} className="btn-gold btn-lg mt-6 w-full">Book this package <ArrowRight size={16} /></button>
          </div>
        )}
      </Modal>
    </>
  );
}

function F({ label, id, type = 'text', error, value, onChange, placeholder, min }) {
  return (
    <label htmlFor={id} className="block">
      <span className="field-label text-cream/60">{label}</span>
      <input id={id} type={type} min={min} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="field" />
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

function Includes({ title, items }) {
  if (!items?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-card2 p-4">
      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">{title}</p>
      <ul className="space-y-1.5 text-[13px] text-fg">{items.map((x, i) => <li key={i} className="flex gap-2"><Check size={13} className="mt-0.5 shrink-0 text-leaf" /> {x}</li>)}</ul>
    </div>
  );
}

function CelebrationStories() {
  const { data } = useFetch('/content/testimonials?featured=true');
  const list = (data || []).filter((t) => /birthday|wedding|anniversary|event|party|kitty/i.test(t.comment) || true).slice(0, 3);
  if (!list.length) return null;
  return (
    <section className="container-x section-pad pt-10">
      <SectionHeading eyebrow="Guests' celebrations" title="They celebrated with us" />
      <div className="grid gap-5 md:grid-cols-3">
        {list.map((t) => (
          <figure key={t._id} className="card p-6">
            <Stars value={t.rating} size={15} />
            <blockquote className="mt-3 font-accent text-base italic leading-relaxed text-fg">“{t.comment}”</blockquote>
            <figcaption className="mt-4 text-sm font-bold text-fg">{t.name}<span className="ml-2 text-xs font-normal text-muted">{t.role || ''}</span></figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

const PACKAGE_IMG = {
  birthday: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=600&q=80',
  anniversary: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=600&q=80',
  romantic: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=600&q=80',
  family: 'https://images.unsplash.com/photo-1495592822108-9e6261896da1?auto=format&fit=crop&w=600&q=80',
  corporate: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=600&q=80',
  kitty: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=600&q=80',
  private: 'https://images.unsplash.com/photo-1530062845289-9109b2c9c868?auto=format&fit=crop&w=600&q=80',
};
