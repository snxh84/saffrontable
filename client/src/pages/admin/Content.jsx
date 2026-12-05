import { useState } from 'react';
import { Palette, Plus, Edit2, Trash2, Save, HelpCircle, Quote, Image, Megaphone } from 'lucide-react';
import { ListSkeleton, ErrorState } from '../../components/ui/feedback';
import { Modal } from '../../components/ui/Modal';
import { Tabs } from '../../components/ui/controls';
import { LazyImage } from '../../components/ui/LazyImage';
import useFetch from '../../hooks/useFetch';
import { post, put, del } from '../../api/client';
import { useToast } from '../../context/ToastContext';

const TABS = [
  { value: 'faqs', label: 'FAQs', endpoint: '/admin/faqs', icon: HelpCircle },
  { value: 'testimonials', label: 'Testimonials', endpoint: '/admin/testimonials', icon: Quote },
  { value: 'gallery', label: 'Gallery', endpoint: '/admin/gallery', icon: Image },
  { value: 'banners', label: 'Banners', endpoint: '/admin/banners', icon: Megaphone },
];

const FIELDS = {
  faqs: [{ k: 'question', l: 'Question' }, { k: 'answer', l: 'Answer', type: 'textarea' }, { k: 'category', l: 'Category', type: 'select', options: ['general', 'ordering', 'reservations', 'events', 'payments'] }, { k: 'order', l: 'Order', type: 'number' }, { k: 'active', l: 'Active', type: 'check' }],
  testimonials: [{ k: 'name', l: 'Name' }, { k: 'role', l: 'Role' }, { k: 'avatar', l: 'Avatar URL' }, { k: 'rating', l: 'Rating', type: 'number' }, { k: 'comment', l: 'Comment', type: 'textarea' }, { k: 'featured', l: 'Featured', type: 'check' }, { k: 'approved', l: 'Approved', type: 'check' }],
  gallery: [{ k: 'title', l: 'Title' }, { k: 'category', l: 'Category', type: 'select', options: ['interior', 'exterior', 'food', 'chef', 'birthday', 'anniversary', 'private', 'event', 'moments'] }, { k: 'image', l: 'Image URL' }, { k: 'description', l: 'Description' }, { k: 'featured', l: 'Featured', type: 'check' }, { k: 'order', l: 'Order', type: 'number' }, { k: 'active', l: 'Active', type: 'check' }],
  banners: [{ k: 'title', l: 'Title' }, { k: 'subtitle', l: 'Subtitle' }, { k: 'image', l: 'Image URL' }, { k: 'cta', l: 'Button label' }, { k: 'link', l: 'Link' }, { k: 'type', l: 'Type', type: 'select', options: ['promo', 'offer', 'event'] }, { k: 'code', l: 'Coupon code' }, { k: 'active', l: 'Active', type: 'check' }, { k: 'order', l: 'Order', type: 'number' }],
};

export default function Content() {
  const [tab, setTab] = useState('faqs');
  const active = TABS.find((t) => t.value === tab);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Content</h1>
      <Tabs tabs={TABS} active={tab} onChange={setTab} />
      <CrudList key={tab} tab={active} />
    </div>
  );
}

function CrudList({ tab }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(`${tab.endpoint}?limit=50`);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const items = data || [];

  const openNew = () => { const f = {}; FIELDS[tab.value].forEach((x) => { f[x.k] = x.type === 'check' ? true : x.type === 'number' ? 0 : ''; }); setForm(f); setEditing('new'); };
  const openEdit = (item) => { setForm({ ...item }); setEditing(item); };
  const save = async (e) => { e.preventDefault(); try { if (editing === 'new') await post(tab.endpoint, form); else await put(`${tab.endpoint}/${editing._id}`, form); toast.success('Saved.'); setEditing(null); reload(); } catch (err) { toast.error(err.message); } };
  const remove = async (id) => { try { await del(`${tab.endpoint}/${id}`); toast.success('Deleted.'); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><button onClick={openNew} className="btn-gold btn-sm"><Plus size={14} /> Add</button></div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={4} /> : (
        <div className="space-y-2">
          {items.map((item) => (
            <article key={item._id} className="card flex items-center gap-3 p-3.5">
              {(item.image || item.avatar) ? <LazyImage src={item.image || item.avatar} alt="" className="h-11 w-11 shrink-0 rounded-lg" /> : <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-saffron/10 text-saffron"><tab.icon size={16} /></span>}
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-fg">{item.title || item.question || item.name}</p><p className="line-clamp-1 text-xs text-muted">{item.comment || item.answer || item.subtitle || item.category || ''}</p></div>
              <button onClick={() => openEdit(item)} className="rounded-lg p-2 text-muted hover:bg-fg/5"><Edit2 size={14} /></button><button onClick={() => remove(item._id)} className="rounded-lg p-2 text-chili hover:bg-chili/8"><Trash2 size={14} /></button>
            </article>
          ))}
          {items.length === 0 && <p className="text-sm text-muted">Nothing here yet.</p>}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit" size="md">
        <form onSubmit={save} className="space-y-3">
          {FIELDS[tab.value].map((x) => (
            <div key={x.k}>
              {x.type === 'check' ? (
                <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={!!form[x.k]} onChange={(e) => setForm({ ...form, [x.k]: e.target.checked })} className="rounded text-saffron" /> {x.l}</label>
              ) : (
                <>
                  <label className="field-label">{x.l}</label>
                  {x.type === 'textarea' ? <textarea rows={3} className="field resize-none" value={form[x.k] || ''} onChange={(e) => setForm({ ...form, [x.k]: e.target.value })} /> :
                    x.type === 'select' ? <select className="field" value={form[x.k] || ''} onChange={(e) => setForm({ ...form, [x.k]: e.target.value })}>{x.options.map((o) => <option key={o}>{o}</option>)}</select> :
                    <input type={x.type === 'number' ? 'number' : 'text'} className="field" value={form[x.k] ?? ''} onChange={(e) => setForm({ ...form, [x.k]: x.type === 'number' ? +e.target.value : e.target.value })} />}
                </>
              )}
            </div>
          ))}
          <button type="submit" className="btn-gold w-full"><Save size={14} /> Save</button>
        </form>
      </Modal>
    </div>
  );
}
