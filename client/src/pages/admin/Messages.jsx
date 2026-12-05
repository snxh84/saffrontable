import { useState } from 'react';
import { Mail, Check, BookOpen, Trash2, Send, Search, Users } from 'lucide-react';
import { ListSkeleton, ErrorState } from '../../components/ui/feedback';
import { Tabs } from '../../components/ui/controls';
import { timeAgo, formatDate } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { patch, del, post } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils/format';

export default function Messages() {
  const [tab, setTab] = useState('messages');
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Messages</h1>
      <Tabs tabs={[{ value: 'messages', label: 'Contact messages' }, { value: 'newsletter', label: 'Newsletter' }]} active={tab} onChange={setTab} />
      {tab === 'messages' ? <ContactMessages /> : <Newsletter />}
    </div>
  );
}

function ContactMessages() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/admin/messages?limit=50');
  const items = data || [];
  const [open, setOpen] = useState(null);

  const mark = async (id, status) => { try { await patch(`/admin/messages/${id}`, { status }); reload(); } catch (e) { toast.error(e.message); } };
  const remove = async (id) => { try { await del(`/admin/messages/${id}`); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="space-y-3">
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={4} /> : items.length === 0 ? <p className="text-sm text-muted">No messages.</p> : items.map((m) => (
        <article key={m._id} className="card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3"><span className={cn('flex h-9 w-9 items-center justify-center rounded-full', m.status === 'new' ? 'bg-saffron text-ink' : 'bg-card2 text-saffron')}><Mail size={15} /></span><div><p className="font-bold text-fg">{m.name} <span className="font-normal text-muted">· {m.email}</span></p><p className="text-xs text-muted">{m.subject} · {timeAgo(m.createdAt)}</p></div></div>
            <span className={cn('badge', m.status === 'new' ? 'bg-saffron/12 text-saffron-700' : m.status === 'replied' ? 'bg-leaf/12 text-leaf' : 'bg-fg/8 text-muted')}>{m.status}</span>
          </div>
          {open === m._id && <p className="mt-3 rounded-lg bg-card2 p-3 text-sm text-fg">{m.message}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
            <button onClick={() => setOpen(open === m._id ? null : m._id)} className="btn-outline btn-sm"><BookOpen size={13} /> {open === m._id ? 'Hide' : 'Read'}</button>
            {m.status !== 'replied' && <button onClick={() => mark(m._id, 'replied')} className="btn-outline btn-sm"><Check size={13} /> Mark replied</button>}
            {m.status === 'new' && <button onClick={() => mark(m._id, 'read')} className="btn-outline btn-sm">Mark read</button>}
            <a href={`mailto:${m.email}`} className="btn-outline btn-sm"><Send size={13} /> Reply</a>
            <button onClick={() => remove(m._id)} className="btn btn-sm border border-chili/30 bg-chili/8 text-chili hover:bg-chili/12"><Trash2 size={13} /></button>
          </div>
        </article>
      ))}
    </div>
  );
}

function Newsletter() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/admin/newsletter?limit=100');
  const items = data || [];
  const [broadcast, setBroadcast] = useState('');

  const remove = async (id) => { try { await del(`/admin/newsletter/${id}`); reload(); } catch (e) { toast.error(e.message); } };
  const send = async () => { if (!broadcast.trim()) return; try { await post('/admin/notifications/broadcast', { title: 'Newsletter', message: broadcast, type: 'promo' }); toast.success('Broadcast sent!'); setBroadcast(''); } catch (e) { toast.error(e.message); } };

  return (
    <div className="space-y-5">
      <div className="card p-5"><h3 className="mb-2 font-display font-bold text-fg">Broadcast a message</h3><p className="mb-3 text-xs text-muted">Send an in-app notification to all customers (+ email when SMTP is configured).</p><textarea rows={2} className="field mb-3 resize-none" placeholder="Your message…" value={broadcast} onChange={(e) => setBroadcast(e.target.value)} /><button onClick={send} className="btn-gold btn-sm"><Send size={13} /> Send broadcast</button></div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={4} /> : (
        <div className="overflow-hidden rounded-2xl border border-line bg-card">
          <table className="w-full text-sm"><tbody>{items.map((n, i) => <tr key={n._id || i} className="border-b border-line/60 last:border-0"><td className="px-4 py-3"><Users size={14} className="inline text-saffron" /> <span className="ml-2 text-fg">{n.email}</span></td><td className="px-4 py-3 text-xs text-muted">{formatDate(n.createdAt)}</td><td className="px-4 py-3 text-right"><button onClick={() => remove(n._id)} className="text-chili hover:text-chili/70"><Trash2 size={14} /></button></td></tr>)}</tbody></table>
          {items.length === 0 && <p className="p-4 text-sm text-muted">No subscribers.</p>}
        </div>
      )}
      <p className="text-xs text-muted">{items.length} subscriber{items.length !== 1 ? 's' : ''}</p>
    </div>
  );
}
