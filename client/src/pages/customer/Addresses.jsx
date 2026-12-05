import { useState } from 'react';
import { MapPin, Plus, Edit2, Trash2, Check, Star, Home, Briefcase } from 'lucide-react';
import { ListSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { Modal } from '../../components/ui/Modal';
import useFetch from '../../hooks/useFetch';
import { post, put, del } from '../../api/client';
import { useToast } from '../../context/ToastContext';

const EMPTY = { label: 'Home', line1: '', line2: '', city: '', state: '', zip: '', phone: '', isDefault: false };

export default function Addresses() {
  const toast = useToast();
  const { data: list, loading, error, reload } = useFetch('/users/addresses');
  const [editing, setEditing] = useState(null); // null | 'new' | address
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);

  const items = Array.isArray(list) ? list : list || [];

  const openNew = () => { setForm(EMPTY); setEditing('new'); };
  const openEdit = (a) => { setForm({ label: a.label, line1: a.line1, line2: a.line2 || '', city: a.city, state: a.state || '', zip: a.zip || '', phone: a.phone || '', isDefault: a.isDefault }); setEditing(a); };

  const save = async (e) => {
    e.preventDefault();
    if (!form.line1 || !form.city || !form.zip) return toast.error('Line, city and pincode are required.');
    setBusy(true);
    try {
      if (editing === 'new') await post('/users/addresses', form);
      else await put(`/users/addresses/${editing._id}`, form);
      toast.success('Address saved!'); setEditing(null); reload();
    } catch (err) { toast.error(err.message || 'Could not save.'); } finally { setBusy(false); }
  };

  const remove = async (id) => { try { await del(`/users/addresses/${id}`); toast.success('Removed.'); reload(); } catch (e) { toast.error(e.message); } };
  const setDefault = async (a) => { try { await put(`/users/addresses/${a._id}`, { isDefault: true }); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="font-display text-2xl font-bold text-fg">Addresses</h1><p className="text-sm text-muted">Saved delivery addresses ({items.length}/6).</p></div>
        <button onClick={openNew} disabled={items.length >= 6} className="btn-gold btn-sm"><Plus size={14} /> Add address</button>
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={3} /> : items.length === 0 ? (
        <EmptyState icon={MapPin} title="No addresses saved" subtitle="Add one for faster checkout." action={<button onClick={openNew} className="btn-gold btn-sm">Add address</button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((a) => (
            <article key={a._id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-saffron/10 text-saffron">{a.label === 'Work' ? <Briefcase size={15} /> : <Home size={15} />}</span>
                  <div><p className="font-bold text-fg">{a.label}</p>{a.isDefault && <span className="text-[11px] font-semibold text-saffron">Default</span>}</div>
                </div>
                {a.isDefault ? <span className="badge bg-leaf/12 text-leaf"><Check size={11} /> Default</span> : <button onClick={() => setDefault(a)} className="text-xs font-semibold text-muted hover:text-saffron"><Star size={13} /></button>}
              </div>
              <p className="mt-3 text-sm text-muted">{a.line1}{a.line2 && <>, {a.line2}</>}<br />{a.city} {a.zip}</p>
              {a.phone && <p className="mt-1 text-xs text-muted">{a.phone}</p>}
              <div className="mt-4 flex gap-2 border-t border-line pt-3">
                <button onClick={() => openEdit(a)} className="btn-outline btn-sm flex-1"><Edit2 size={13} /> Edit</button>
                <button onClick={() => remove(a._id)} className="btn btn-sm border border-chili/30 bg-chili/8 text-chili hover:bg-chili/12"><Trash2 size={13} /></button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add address' : 'Edit address'} size="sm">
        <form onSubmit={save} className="space-y-3">
          <input className="field" placeholder="Label (Home, Work…)" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
          <input className="field" required placeholder="Address line 1" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} />
          <input className="field" placeholder="Address line 2" value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} />
          <div className="grid grid-cols-2 gap-3"><input className="field" required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /><input className="field" placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3"><input className="field" required placeholder="Pincode" value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} /><input className="field" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} className="rounded text-saffron" /> Set as default</label>
          <button type="submit" disabled={busy} className="btn-gold w-full">{busy ? 'Saving…' : 'Save address'}</button>
        </form>
      </Modal>
    </div>
  );
}
