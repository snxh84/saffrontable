import { useState } from 'react';
import { Search, Plus, Edit2, Trash2, Save, Upload, Star, Eye, EyeOff, UtensilsCrossed, Tag } from 'lucide-react';
import { ListSkeleton, ErrorState } from '../../components/ui/feedback';
import { Modal } from '../../components/ui/Modal';
import { Chip, Pagination, Tabs } from '../../components/ui/controls';
import { LazyImage } from '../../components/ui/LazyImage';
import { VegBadge } from '../../components/ui/StarRating';
import { inr } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { post, put, del, postForm } from '../../api/client';
import { useToast } from '../../context/ToastContext';

const CUISINES = ['Indian', 'Chinese', 'Italian', 'Continental', 'Mexican', 'Cafe', 'Bakery', 'Beverages', 'Other'];
const EMPTY = { name: '', description: '', price: '', discountedPrice: '', category: '', cuisine: 'Indian', image: '', isVeg: true, isBestseller: false, isSpicy: false, isAvailable: true, featured: false, chefSpecial: false, seasonal: false, preparationTime: 20, calories: '', tags: '', customizations: [], addOns: [] };

export default function Foods() {
  const [tab, setTab] = useState('foods');
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Food & Menu</h1>
      <Tabs tabs={[{ value: 'foods', label: 'Food items' }, { value: 'categories', label: 'Categories' }]} active={tab} onChange={setTab} />
      {tab === 'foods' ? <FoodsTab /> : <CategoriesTab />}
    </div>
  );
}

function FoodsTab() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [uploading, setUploading] = useState(false);

  const { data: categories } = useFetch('/categories');
  const { data, meta, loading, error, reload } = useFetch(`/foods?limit=12&page=${page}&sort=newest${search ? `&search=${encodeURIComponent(search)}` : ''}`);
  const items = data || [];

  const openNew = () => { setForm({ ...EMPTY, category: categories?.[0]?._id || '' }); setEditing('new'); };
  const openEdit = (f) => { setForm({ ...EMPTY, ...f, category: f.category?._id || f.category, discountedPrice: f.discountedPrice ?? '', calories: f.calories ?? '', tags: (f.tags || []).join(', ') }); setEditing(f); };

  const save = async (e) => {
    e.preventDefault();
    const payload = { ...form, price: Number(form.price), discountedPrice: form.discountedPrice === '' ? null : Number(form.discountedPrice), calories: form.calories === '' ? null : Number(form.calories), preparationTime: Number(form.preparationTime) || 20, tags: String(form.tags || '').split(',').map((t) => t.trim().toLowerCase()).filter(Boolean) };
    try { if (editing === 'new') await post('/foods', payload); else await put(`/foods/${editing._id}`, payload); toast.success('Saved.'); setEditing(null); reload(); } catch (err) { toast.error(err.message || 'Could not save.'); }
  };

  const remove = async (id) => { try { await del(`/foods/${id}`); toast.success('Deleted.'); reload(); } catch (e) { toast.error(e.message); } };
  const patchField = async (f, field, value) => { try { await put(`/foods/${f._id}`, { [field]: value }); reload(); } catch (e) { toast.error(e.message); } };

  const uploadImage = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try { const fd = new FormData(); fd.append('image', file); const data = await postForm('/uploads', fd); setForm((f) => ({ ...f, image: data?.url || data })); toast.success('Image uploaded.'); } catch (err) { toast.error(err.message || 'Upload failed.'); } finally { setUploading(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="field py-2 pl-9" placeholder="Search dishes…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        <button onClick={openNew} className="btn-gold btn-sm"><Plus size={14} /> Add food</button>
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={6} /> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line bg-card2 text-left text-[11px] uppercase tracking-wider text-muted"><th className="px-4 py-3">Dish</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"></th></tr></thead>
            <tbody>
              {items.map((f) => (
                <tr key={f._id} className="border-b border-line/60 last:border-0 hover:bg-fg/[0.02]">
                  <td className="px-4 py-3"><div className="flex items-center gap-3"><LazyImage src={f.image} alt={f.name} className="h-11 w-11 shrink-0 rounded-lg" /><div className="min-w-0"><p className="flex items-center gap-1.5 font-semibold text-fg"><VegBadge isVeg={f.isVeg} size={12} /> {f.name}</p><p className="line-clamp-1 text-xs text-muted">{f.description}</p></div></div></td>
                  <td className="px-4 py-3 text-muted">{f.category?.name}</td>
                  <td className="px-4 py-3"><span className="font-semibold text-fg">{inr(f.discountedPrice || f.price)}</span>{f.discountedPrice ? <span className="ml-1 text-xs text-muted line-through">{inr(f.price)}</span> : null}</td>
                  <td className="px-4 py-3"><div className="flex flex-wrap gap-1.5"><Toggle on={f.isAvailable} onClick={() => patchField(f, 'isAvailable', !f.isAvailable)} icon={f.isAvailable ? Eye : EyeOff} label={f.isAvailable ? 'Available' : 'Hidden'} />{f.isBestseller && <span className="badge bg-saffron text-ink"><Star size={10} fill="currentColor" /> Best</span>}</div></td>
                  <td className="px-4 py-3"><div className="flex justify-end gap-1.5"><button onClick={() => openEdit(f)} className="rounded-lg p-2 text-muted hover:bg-fg/5"><Edit2 size={14} /></button><button onClick={() => remove(f._id)} className="rounded-lg p-2 text-chili hover:bg-chili/8"><Trash2 size={14} /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={meta?.page || 1} pages={meta?.pages || 1} onChange={setPage} />

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add food item' : 'Edit food item'} size="xl">
        <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><label className="field-label">Name</label><input className="field" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="md:col-span-2"><label className="field-label">Description</label><textarea rows={2} className="field resize-none" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><label className="field-label">Category</label><select className="field" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{(categories || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></div>
          <div><label className="field-label">Cuisine</label><select className="field" value={form.cuisine} onChange={(e) => setForm({ ...form, cuisine: e.target.value })}>{CUISINES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="field-label">Price ₹</label><input type="number" className="field" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
          <div><label className="field-label">Discounted ₹ (optional)</label><input type="number" className="field" value={form.discountedPrice} onChange={(e) => setForm({ ...form, discountedPrice: e.target.value })} /></div>
          <div className="md:col-span-2"><label className="field-label">Image</label><div className="flex gap-2"><input className="field" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="Image URL or upload →" /><label className="btn-outline btn-sm shrink-0 cursor-pointer"><Upload size={14} /> {uploading ? '…' : 'Upload'}<input type="file" accept="image/*" className="hidden" onChange={uploadImage} /></label></div>{form.image && <LazyImage src={form.image} alt="" className="mt-2 h-24 w-24 rounded-lg" />}</div>
          <div><label className="field-label">Prep time (min)</label><input type="number" className="field" value={form.preparationTime} onChange={(e) => setForm({ ...form, preparationTime: e.target.value })} /></div>
          <div><label className="field-label">Calories (optional)</label><input type="number" className="field" value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })} /></div>
          <div className="md:col-span-2"><label className="field-label">Tags (comma separated)</label><input className="field" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="bestseller, spicy, vegan" /></div>
          <div className="md:col-span-2 flex flex-wrap gap-3">
            {[['isVeg', 'Vegetarian'], ['isSpicy', 'Spicy'], ['isAvailable', 'Available'], ['isBestseller', 'Bestseller'], ['featured', 'Featured'], ['chefSpecial', "Chef's special"], ['seasonal', 'Seasonal']].map(([k, l]) => <label key={k} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm text-fg"><input type="checkbox" checked={!!form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.checked })} className="rounded text-saffron" /> {l}</label>)}
          </div>
          <button type="submit" className="btn-gold md:col-span-2"><Save size={14} /> Save food</button>
        </form>
      </Modal>
    </div>
  );
}

function Toggle({ on, onClick, icon: Icon, label }) { return <button onClick={onClick} className={`badge ${on ? 'bg-leaf/12 text-leaf' : 'bg-fg/8 text-muted'}`}><Icon size={10} /> {label}</button>; }

function CategoriesTab() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/categories');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', image: '', order: 0, active: true });
  const items = data || [];

  const openNew = () => { setForm({ name: '', description: '', image: '', order: items.length, active: true }); setEditing('new'); };
  const openEdit = (c) => { setForm({ name: c.name, description: c.description || '', image: c.image || '', order: c.order || 0, active: c.active }); setEditing(c); };
  const save = async (e) => { e.preventDefault(); try { if (editing === 'new') await post('/categories', form); else await put(`/categories/${editing._id}`, form); toast.success('Saved.'); setEditing(null); reload(); } catch (err) { toast.error(err.message); } };
  const remove = async (id) => { try { await del(`/categories/${id}`); toast.success('Removed.'); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><button onClick={openNew} className="btn-gold btn-sm"><Plus size={14} /> Add category</button></div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={4} /> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <article key={c._id} className="card flex items-center gap-3 p-3.5">
              <LazyImage src={c.image} alt={c.name} className="h-12 w-12 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1"><p className="truncate font-bold text-fg">{c.name}</p><p className="text-xs text-muted">{c.count ?? c.foodCount ?? ''} items · {c.active ? 'active' : 'hidden'}</p></div>
              <button onClick={() => openEdit(c)} className="rounded-lg p-2 text-muted hover:bg-fg/5"><Edit2 size={14} /></button><button onClick={() => remove(c._id)} className="rounded-lg p-2 text-chili hover:bg-chili/8"><Trash2 size={14} /></button>
            </article>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add category' : 'Edit category'} size="sm">
        <form onSubmit={save} className="space-y-3">
          <input className="field" required placeholder="Category name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="field" placeholder="Image URL" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
          <textarea rows={2} className="field resize-none" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <input type="number" className="field" placeholder="Order" value={form.order} onChange={(e) => setForm({ ...form, order: +e.target.value })} />
          <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="rounded text-saffron" /> Active</label>
          <button type="submit" className="btn-gold w-full"><Save size={14} /> Save</button>
        </form>
      </Modal>
    </div>
  );
}
