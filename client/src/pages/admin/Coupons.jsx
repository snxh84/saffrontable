import { useState } from 'react';
import { TicketPercent, Plus, Edit2, Trash2, Save, Percent, Gift, Tag } from 'lucide-react';
import { ListSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { Modal } from '../../components/ui/Modal';
import { inr, formatDate, cn } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { post, put, del } from '../../api/client';
import { useToast } from '../../context/ToastContext';

const EMPTY = { code: '', title: '', description: '', type: 'percent', value: 10, minOrder: 0, maxDiscount: '', expiry: '', usageLimit: 100, perUserLimit: 1, appliesTo: 'all', active: true, freeItemName: '' };

export default function Coupons() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/coupons?limit=50');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const items = data || [];

  const openNew = () => { setForm({ ...EMPTY, expiry: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10) }); setEditing('new'); };
  const openEdit = (c) => { setForm({ ...EMPTY, ...c, maxDiscount: c.maxDiscount ?? '', expiry: c.expiry ? new Date(c.expiry).toISOString().slice(0, 10) : '' }); setEditing(c); };

  const save = async (e) => {
    e.preventDefault();
    const payload = { ...form, code: form.code.toUpperCase(), value: Number(form.value), minOrder: Number(form.minOrder) || 0, maxDiscount: form.maxDiscount === '' ? null : Number(form.maxDiscount), usageLimit: Number(form.usageLimit), perUserLimit: Number(form.perUserLimit), expiry: new Date(form.expiry).toISOString() };
    try { if (editing === 'new') await post('/coupons', payload); else await put(`/coupons/${editing._id}`, payload); toast.success('Coupon saved.'); setEditing(null); reload(); } catch (err) { toast.error(err.message); }
  };
  const remove = async (id) => { try { await del(`/coupons/${id}`); toast.success('Deleted.'); reload(); } catch (e) { toast.error(e.message); } };
  const toggle = async (c) => { try { await put(`/coupons/${c._id}`, { active: !c.active }); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Coupons & Offers</h1><button onClick={openNew} className="btn-gold btn-sm"><Plus size={14} /> New coupon</button></div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={4} /> : items.length === 0 ? <EmptyState icon={TicketPercent} title="No coupons" /> : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => { const expired = new Date(c.expiry) < new Date(); return (
            <article key={c._id} className="card p-5">
              <div className="flex items-start justify-between"><div className="flex items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-saffron/12 text-saffron">{c.type === 'percent' ? <Percent size={15} /> : <Tag size={15} />}</span><span className="rounded-lg border border-dashed border-saffron/50 px-2.5 py-1 font-mono font-bold text-saffron-700">{c.code}</span></div><button onClick={() => toggle(c)} className={cn('badge', c.active && !expired ? 'bg-leaf/12 text-leaf' : 'bg-fg/8 text-muted')}>{c.active ? (expired ? 'Expired' : 'Active') : 'Off'}</button></div>
              <p className="mt-3 font-bold text-fg">{c.title}</p><p className="mt-0.5 line-clamp-2 text-xs text-muted">{c.description}</p>
              <p className="mt-3 font-display text-2xl font-bold text-fg">{c.type === 'percent' ? `${c.value}%` : c.type === 'flat' ? inr(c.value) : c.type === 'free_item' ? 'Free item' : 'Free add-on'}</p>
              <div className="mt-2 space-y-1 text-[11px] text-muted"><p>Min order {inr(c.minOrder || 0)} · {c.usedCount}/{c.usageLimit} used · {c.perUserLimit}/user</p><p>Expires {formatDate(c.expiry)}</p></div>
              <div className="mt-3 flex gap-2 border-t border-line pt-3"><button onClick={() => openEdit(c)} className="btn-outline btn-sm flex-1"><Edit2 size={13} /> Edit</button><button onClick={() => remove(c._id)} className="btn btn-sm border border-chili/30 bg-chili/8 text-chili hover:bg-chili/12"><Trash2 size={13} /></button></div>
            </article>
          ); })}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === 'new' ? 'New coupon' : 'Edit coupon'} size="md">
        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-2 gap-3"><div><label className="field-label">Code</label><input className="field uppercase" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div><div><label className="field-label">Title</label><input className="field" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div></div>
          <div><label className="field-label">Description</label><input className="field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="grid grid-cols-3 gap-3"><div><label className="field-label">Type</label><select className="field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="percent">Percent</option><option value="flat">Flat ₹</option><option value="free_item">Free item</option><option value="free_addon">Free add-on</option></select></div><div><label className="field-label">Value</label><input type="number" className="field" value={form.value} onChange={(e) => setForm({ ...form, value: +e.target.value })} /></div><div><label className="field-label">Applies to</label><select className="field" value={form.appliesTo} onChange={(e) => setForm({ ...form, appliesTo: e.target.value })}><option value="all">Everyone</option><option value="first_order">First order</option></select></div></div>
          <div className="grid grid-cols-3 gap-3"><div><label className="field-label">Min order ₹</label><input type="number" className="field" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: +e.target.value })} /></div><div><label className="field-label">Max discount ₹</label><input type="number" className="field" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} /></div><div><label className="field-label">Expiry</label><input type="date" className="field" required value={form.expiry} onChange={(e) => setForm({ ...form, expiry: e.target.value })} /></div></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="field-label">Usage limit</label><input type="number" className="field" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: +e.target.value })} /></div><div><label className="field-label">Per user</label><input type="number" className="field" value={form.perUserLimit} onChange={(e) => setForm({ ...form, perUserLimit: +e.target.value })} /></div></div>
          <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="rounded text-saffron" /> Active</label>
          <button type="submit" className="btn-gold w-full"><Save size={14} /> Save coupon</button>
        </form>
      </Modal>
    </div>
  );
}
