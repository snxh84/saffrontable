import { useState } from 'react';
import { Sparkles, Search, Check, Ban, XCircle, Palette, Wallet, Plus, Edit2, Trash2, Save, Users, CalendarDays } from 'lucide-react';
import { ListSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { Chip, Pagination, Tabs } from '../../components/ui/controls';
import { Modal } from '../../components/ui/Modal';
import { LazyImage } from '../../components/ui/LazyImage';
import { BOOKING_STATUS, PAYMENT_STATUS, EVENT_TYPES, inr, formatDate, cn } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { patch, post, put, del } from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function Events() {
  const [tab, setTab] = useState('bookings');
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Celebrations & Events</h1>
      <Tabs tabs={[{ value: 'bookings', label: 'Booking requests' }, { value: 'packages', label: 'Packages' }]} active={tab} onChange={setTab} />
      {tab === 'bookings' ? <Bookings /> : <Packages />}
    </div>
  );
}

function Bookings() {
  const toast = useToast();
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useFetch(`/admin/event-bookings?limit=10&page=${page}${status !== 'all' ? `&status=${status}` : ''}`);
  const items = data || [];

  const changeStatus = async (id, s) => { try { await patch(`/admin/event-bookings/${id}`, { status: s }); toast.success('Updated.'); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">{['all', 'pending', 'confirmed', 'rejected', 'cancelled', 'completed'].map((s) => <Chip key={s} active={status === s} onClick={() => { setStatus(s); setPage(1); }}>{s === 'all' ? 'All' : BOOKING_STATUS[s]?.label}</Chip>)}</div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={4} /> : items.length === 0 ? <EmptyState icon={Sparkles} title="No event requests" /> : (
        <>
          {items.map((e) => { const st = BOOKING_STATUS[e.status] || {}; return (
            <article key={e._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-saffron/10 text-saffron"><Sparkles size={17} /></span><div><p className="font-display font-bold text-fg capitalize">{EVENT_TYPES[e.eventType] || e.eventType}</p><p className="text-xs text-muted">{e.name} · {e.email} · {e.phone}</p><p className="mt-1 text-sm text-fg"><CalendarDays size={12} className="mr-1 inline text-saffron" /> {formatDate(e.eventDate)} · {e.eventTime} · <Users size={12} className="mr-1 inline text-saffron" />{e.guests} guests</p>{e.packageSnapshot?.name && <p className="text-xs text-muted">Package: {e.packageSnapshot.name} · {inr(e.packageSnapshot.price)}</p>}{e.specialRequests && <p className="mt-1 text-xs text-muted">“{e.specialRequests}”</p>}</div></div>
                <div className="text-right"><span className={`badge ${st.color}`}>{st.label}</span><p className="mt-1 text-xs text-muted capitalize">{e.paymentStatus}{e.advanceAmount ? ` · ${inr(e.advanceAmount)}` : ''}</p></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
                {e.status === 'pending' && <button onClick={() => changeStatus(e._id, 'confirmed')} className="btn-outline btn-sm"><Check size={13} /> Accept</button>}
                {e.status === 'pending' && <button onClick={() => changeStatus(e._id, 'rejected')} className="btn btn-sm border border-chili/30 bg-chili/8 text-chili hover:bg-chili/12"><Ban size={13} /> Reject</button>}
                {(e.status === 'pending' || e.status === 'confirmed') && <button onClick={() => changeStatus(e._id, 'cancelled')} className="btn-outline btn-sm"><XCircle size={13} /> Cancel</button>}
                {e.status === 'confirmed' && <button onClick={() => changeStatus(e._id, 'completed')} className="btn-outline btn-sm"><Check size={13} /> Completed</button>}
              </div>
            </article>
          ); })}
          <Pagination page={meta?.page || 1} pages={meta?.pages || 1} onChange={setPage} />
        </>
      )}
    </div>
  );
}

const PKG_EMPTY = { name: '', type: 'birthday', image: '', price: 0, guests: 10, description: '', inclusions: { food: [], drinks: [], decoration: [], services: [] }, features: [], customizationOptions: [], terms: [], durationHours: 3, active: true, popular: false, order: 0, perGuestPrice: 0 };

function Packages() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/admin/event-packages');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(PKG_EMPTY);
  const items = data || [];

  const openNew = () => { setForm(PKG_EMPTY); setEditing('new'); };
  const openEdit = (p) => { setForm({ ...PKG_EMPTY, ...p, inclusions: { food: [], drinks: [], decoration: [], services: [], ...p.inclusions } }); setEditing(p); };
  const csv = (arr) => (arr || []).join(', ');
  const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

  const save = async (e) => {
    e.preventDefault();
    const payload = { ...form, inclusions: { food: list(csv(form.inclusions.food)), drinks: list(csv(form.inclusions.drinks)), decoration: list(csv(form.inclusions.decoration)), services: list(csv(form.inclusions.services)) }, features: list(csv(form.features)), customizationOptions: list(csv(form.customizationOptions)), terms: list(csv(form.terms)) };
    // lists may have been entered as CSV strings
    payload.inclusions.food = asList(form.inclusions.food); payload.inclusions.drinks = asList(form.inclusions.drinks); payload.inclusions.decoration = asList(form.inclusions.decoration); payload.inclusions.services = asList(form.inclusions.services);
    payload.features = asList(form.features); payload.customizationOptions = asList(form.customizationOptions); payload.terms = asList(form.terms);
    try { if (editing === 'new') await post('/admin/event-packages', payload); else await put(`/admin/event-packages/${editing._id}`, payload); toast.success('Saved.'); setEditing(null); reload(); } catch (err) { toast.error(err.message); }
  };
  const remove = async (id) => { try { await del(`/admin/event-packages/${id}`); toast.success('Removed.'); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><button onClick={openNew} className="btn-gold btn-sm"><Plus size={14} /> Add package</button></div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={3} /> : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <article key={p._id} className="card flex flex-col overflow-hidden">
              <LazyImage src={p.image} alt={p.name} className="h-36 w-full" />
              <div className="flex flex-1 flex-col p-4"><div className="flex items-start justify-between gap-2"><p className="font-display font-bold text-fg">{p.name}</p>{p.popular && <span className="badge bg-saffron text-ink">Popular</span>}</div><p className="mt-1 text-xs text-muted capitalize">{p.type} · {p.guests} guests · {p.durationHours || 3}h</p><p className="mt-2 font-display text-xl font-bold text-fg">{inr(p.price)}</p><div className="mt-auto flex gap-2 border-t border-line pt-3"><button onClick={() => openEdit(p)} className="btn-outline btn-sm flex-1"><Edit2 size={13} /> Edit</button><button onClick={() => remove(p._id)} className="btn btn-sm border border-chili/30 bg-chili/8 text-chili hover:bg-chili/12"><Trash2 size={13} /></button></div></div>
            </article>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add package' : 'Edit package'} size="lg">
        <form onSubmit={save} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2"><input className="field" required placeholder="Package name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /><select className="field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{Object.entries(EVENT_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div className="grid gap-3 sm:grid-cols-3"><input className="field" placeholder="Image URL" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} /><input type="number" className="field" placeholder="Price ₹" value={form.price} onChange={(e) => setForm({ ...form, price: +e.target.value })} /><input type="number" className="field" placeholder="Guests incl." value={form.guests} onChange={(e) => setForm({ ...form, guests: +e.target.value })} /></div>
          <textarea rows={2} className="field resize-none" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <p className="text-[11px] text-muted">Comma-separate lists.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <ListField label="Food inclusions" value={form.inclusions.food} onChange={(v) => setForm({ ...form, inclusions: { ...form.inclusions, food: v } })} />
            <ListField label="Drinks inclusions" value={form.inclusions.drinks} onChange={(v) => setForm({ ...form, inclusions: { ...form.inclusions, drinks: v } })} />
            <ListField label="Decoration" value={form.inclusions.decoration} onChange={(v) => setForm({ ...form, inclusions: { ...form.inclusions, decoration: v } })} />
            <ListField label="Services" value={form.inclusions.services} onChange={(v) => setForm({ ...form, inclusions: { ...form.inclusions, services: v } })} />
          </div>
          <ListField label="Features" value={form.features} onChange={(v) => setForm({ ...form, features: v })} />
          <ListField label="Customisation options" value={form.customizationOptions} onChange={(v) => setForm({ ...form, customizationOptions: v })} />
          <ListField label="Terms & conditions" value={form.terms} onChange={(v) => setForm({ ...form, terms: v })} />
          <div className="flex gap-4"><label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="rounded text-saffron" /> Active</label><label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={form.popular} onChange={(e) => setForm({ ...form, popular: e.target.checked })} className="rounded text-saffron" /> Popular</label></div>
          <button type="submit" className="btn-gold w-full"><Save size={14} /> Save package</button>
        </form>
      </Modal>
    </div>
  );
}

const asList = (v) => (Array.isArray(v) ? v : String(v || '').split(',').map((x) => x.trim()).filter(Boolean));

function ListField({ label, value, onChange }) {
  return <div><label className="field-label">{label}</label><input className="field" value={asList(value).join(', ')} onChange={(e) => onChange(e.target.value)} placeholder="Comma separated" /></div>;
}
