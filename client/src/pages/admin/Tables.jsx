import { useState } from 'react';
import { Armchair, Plus, Edit2, Trash2, Clock, Save } from 'lucide-react';
import { ListSkeleton, ErrorState } from '../../components/ui/feedback';
import { Modal } from '../../components/ui/Modal';
import { Tabs } from '../../components/ui/controls';
import useFetch from '../../hooks/useFetch';
import { post, put, del } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { to12h, cn } from '../../utils/format';

export default function Tables() {
  const toast = useToast();
  const [tab, setTab] = useState('tables');
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Tables & Slots</h1>
      <Tabs tabs={[{ value: 'tables', label: 'Tables' }, { value: 'slots', label: 'Time slots' }]} active={tab} onChange={setTab} />
      {tab === 'tables' ? <TablesTab /> : <SlotsTab />}
    </div>
  );
}

function TablesTab() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/admin/tables');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ tableNumber: '', capacity: 4, zone: 'indoor', location: '', shape: 'round', active: true });
  const items = data || [];

  const openNew = () => { setForm({ tableNumber: '', capacity: 4, zone: 'indoor', location: '', shape: 'round', active: true }); setEditing('new'); };
  const openEdit = (t) => { setForm({ tableNumber: t.tableNumber, capacity: t.capacity, zone: t.zone, location: t.location || '', shape: t.shape, active: t.active }); setEditing(t); };
  const save = async (e) => { e.preventDefault(); try { if (editing === 'new') await post('/admin/tables', form); else await put(`/admin/tables/${editing._id}`, form); toast.success('Saved.'); setEditing(null); reload(); } catch (err) { toast.error(err.message); } };
  const remove = async (id) => { try { await del(`/admin/tables/${id}`); toast.success('Removed.'); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><button onClick={openNew} className="btn-gold btn-sm"><Plus size={14} /> Add table</button></div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={4} /> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((t) => (
            <article key={t._id} className="card p-4">
              <div className="flex items-start justify-between"><div><p className="font-display text-lg font-bold text-fg">{t.tableNumber}</p><p className="text-xs text-muted capitalize">{t.zone} · {t.capacity} seats · {t.shape}</p>{t.location && <p className="text-xs text-muted">{t.location}</p>}</div><span className={cn('badge', t.active ? 'bg-leaf/12 text-leaf' : 'bg-fg/8 text-muted')}>{t.active ? 'Active' : 'Inactive'}</span></div>
              <div className="mt-3 flex gap-2 border-t border-line pt-3"><button onClick={() => openEdit(t)} className="btn-outline btn-sm flex-1"><Edit2 size={13} /> Edit</button><button onClick={() => remove(t._id)} className="btn btn-sm border border-chili/30 bg-chili/8 text-chili hover:bg-chili/12"><Trash2 size={13} /></button></div>
            </article>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add table' : 'Edit table'} size="sm">
        <form onSubmit={save} className="space-y-3">
          <input className="field" required placeholder="Table number (T1)" value={form.tableNumber} onChange={(e) => setForm({ ...form, tableNumber: e.target.value.toUpperCase() })} />
          <div className="grid grid-cols-2 gap-3"><input type="number" min={1} className="field" placeholder="Capacity" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: +e.target.value })} /><select className="field" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })}>{['indoor', 'outdoor', 'private', 'rooftop'].map((z) => <option key={z} value={z}>{z}</option>)}</select></div>
          <input className="field" placeholder="Location note" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          <div className="grid grid-cols-2 gap-3"><select className="field" value={form.shape} onChange={(e) => setForm({ ...form, shape: e.target.value })}>{['round', 'square', 'rect', 'long'].map((z) => <option key={z}>{z}</option>)}</select><label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="rounded text-saffron" /> Active</label></div>
          <button type="submit" className="btn-gold w-full"><Save size={14} /> Save</button>
        </form>
      </Modal>
    </div>
  );
}

function SlotsTab() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/admin/slots');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ time: '19:00', label: '', meal: 'dinner', capacity: 40, active: true, order: 0 });
  const items = data || [];

  const openNew = () => { setForm({ time: '19:00', label: '', meal: 'dinner', capacity: 40, active: true, order: 0 }); setEditing('new'); };
  const openEdit = (s) => { setForm({ time: s.time, label: s.label, meal: s.meal, capacity: s.capacity, active: s.active, order: s.order }); setEditing(s); };
  const save = async (e) => { e.preventDefault(); try { if (editing === 'new') await post('/admin/slots', form); else await put(`/admin/slots/${editing._id}`, form); toast.success('Saved.'); setEditing(null); reload(); } catch (err) { toast.error(err.message); } };
  const remove = async (id) => { try { await del(`/admin/slots/${id}`); toast.success('Removed.'); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><button onClick={openNew} className="btn-gold btn-sm"><Plus size={14} /> Add slot</button></div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={4} /> : (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((s) => (
            <article key={s._id} className="card flex items-center justify-between p-3.5">
              <div><p className="flex items-center gap-2 font-bold text-fg"><Clock size={14} className="text-saffron" /> {s.label || to12h(s.time)} <span className="text-xs font-normal text-muted">{s.time}</span></p><p className="text-xs text-muted capitalize">{s.meal} · cap {s.capacity}</p></div>
              <div className="flex items-center gap-1.5"><button onClick={() => openEdit(s)} className="rounded-lg p-2 text-muted hover:bg-fg/5"><Edit2 size={14} /></button><button onClick={() => remove(s._id)} className="rounded-lg p-2 text-chili hover:bg-chili/8"><Trash2 size={14} /></button></div>
            </article>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add slot' : 'Edit slot'} size="sm">
        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-2 gap-3"><div><label className="field-label">Time (24h)</label><input type="time" className="field" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></div><div><label className="field-label">Label</label><input className="field" placeholder="7:00 PM" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} /></div></div>
          <div className="grid grid-cols-2 gap-3"><select className="field" value={form.meal} onChange={(e) => setForm({ ...form, meal: e.target.value })}>{['breakfast', 'lunch', 'dinner', 'late'].map((m) => <option key={m}>{m}</option>)}</select><input type="number" className="field" placeholder="Capacity" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: +e.target.value })} /></div>
          <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="rounded text-saffron" /> Active</label>
          <button type="submit" className="btn-gold w-full"><Save size={14} /> Save</button>
        </form>
      </Modal>
    </div>
  );
}
