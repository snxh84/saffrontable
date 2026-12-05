import { useState } from 'react';
import { Star, Check, Ban, Trash2, Search, Reply } from 'lucide-react';
import { ListSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { Chip, Pagination } from '../../components/ui/controls';
import { LazyImage } from '../../components/ui/LazyImage';
import { StarRating } from '../../components/ui/StarRating';
import { timeAgo, cn } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { patch, del } from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function Reviews() {
  const toast = useToast();
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useFetch(`/admin/reviews?limit=10&page=${page}${status !== 'all' ? `&status=${status}` : ''}`);
  const items = data || [];
  const [replying, setReplying] = useState(null);
  const [replyText, setReplyText] = useState('');

  const moderate = async (id, s) => { try { await patch(`/admin/reviews/${id}`, { status: s }); toast.success('Updated.'); reload(); } catch (e) { toast.error(e.message); } };
  const remove = async (id) => { try { await del(`/admin/reviews/${id}`); toast.success('Deleted.'); reload(); } catch (e) { toast.error(e.message); } };
  const sendReply = async () => { try { await patch(`/admin/reviews/${replying}`, { reply: replyText }); toast.success('Reply sent.'); setReplying(null); setReplyText(''); reload(); } catch (e) { toast.error(e.message); } };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Reviews</h1></div>
      <div className="flex flex-wrap gap-2">{['all', 'approved', 'pending', 'rejected'].map((s) => <Chip key={s} active={status === s} onClick={() => { setStatus(s); setPage(1); }}>{s}</Chip>)}</div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={4} /> : items.length === 0 ? <EmptyState icon={Star} title="No reviews" /> : (
        <div className="space-y-3">
          {items.map((r) => (
            <article key={r._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-gradient text-xs font-bold text-ink">{(r.user?.name || '?').charAt(0)}</span><div><p className="text-sm font-bold text-fg">{r.user?.name || 'Guest'}</p><p className="text-xs text-muted">{r.type}{r.food?.name ? ` · ${r.food.name}` : ''} · {timeAgo(r.createdAt)}</p></div></div>
                <div className="flex items-center gap-2"><StarRating value={r.rating} size={14} /><span className={cn('badge', r.status === 'approved' ? 'bg-leaf/12 text-leaf' : r.status === 'rejected' ? 'bg-chili/12 text-chili' : 'bg-saffron/12 text-saffron-700')}>{r.status}</span></div>
              </div>
              {r.title && <p className="mt-3 text-sm font-semibold text-fg">{r.title}</p>}
              <p className="mt-1 text-sm text-muted">{r.comment}</p>
              {(r.images?.length || 0) > 0 && <div className="mt-3 flex gap-2">{r.images.slice(0, 4).map((img, i) => <LazyImage key={i} src={img} alt="" className="h-14 w-14 rounded-lg" />)}</div>}
              {r.reports?.length > 0 && <p className="mt-2 text-xs text-chili">{r.reports.length} report(s)</p>}
              {r.reply && <p className="mt-2 rounded-lg border-l-2 border-saffron bg-card2 px-3 py-2 text-xs text-muted"><strong>Reply:</strong> {r.reply}</p>}

              {replying === r._id ? (
                <div className="mt-3 space-y-2"><textarea rows={2} className="field resize-none" value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Public reply…" /><div className="flex gap-2"><button onClick={sendReply} className="btn-gold btn-sm"><Reply size={13} /> Send</button><button onClick={() => setReplying(null)} className="btn-outline btn-sm">Cancel</button></div></div>
              ) : (
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
                  {r.status !== 'approved' && <button onClick={() => moderate(r._id, 'approved')} className="btn-outline btn-sm"><Check size={13} /> Approve</button>}
                  {r.status !== 'rejected' && <button onClick={() => moderate(r._id, 'rejected')} className="btn-outline btn-sm"><Ban size={13} /> Reject</button>}
                  <button onClick={() => { setReplying(r._id); setReplyText(r.reply || ''); }} className="btn-outline btn-sm"><Reply size={13} /> Reply</button>
                  <button onClick={() => remove(r._id)} className="btn btn-sm border border-chili/30 bg-chili/8 text-chili hover:bg-chili/12"><Trash2 size={13} /></button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      <Pagination page={meta?.page || 1} pages={meta?.pages || 1} onChange={setPage} />
    </div>
  );
}
