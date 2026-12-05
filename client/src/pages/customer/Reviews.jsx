import { useState } from 'react';
import { Star, Bell, ChevronDown } from 'lucide-react';
import { ListSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { LazyImage } from '../../components/ui/LazyImage';
import { Chip } from '../../components/ui/controls';
import { StarRating } from '../../components/ui/StarRating';
import { formatDate, timeAgo, cn } from '../../utils/format';
import useFetch from '../../hooks/useFetch';

export default function Reviews() {
  const [tab, setTab] = useState('food');
  const { data: list, loading, error, reload } = useFetch('/reviews?sort=newest&limit=50');

  const all = Array.isArray(list) ? list : list || [];
  const items = all.filter((r) => r.type === tab);

  return (
    <div>
      <div className="mb-6"><h1 className="font-display text-2xl font-bold text-fg">Reviews</h1><p className="text-sm text-muted">Your ratings & feedback.</p></div>

      <div className="mb-5 flex flex-wrap gap-2"><Chip active={tab === 'food'} onClick={() => setTab('food')}>Food</Chip><Chip active={tab === 'restaurant'} onClick={() => setTab('restaurant')}>Restaurant</Chip><Chip active={tab === 'event'} onClick={() => setTab('event')}>Events</Chip></div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={3} /> : items.length === 0 ? (
        <EmptyState icon={Star} title={`No ${tab} reviews yet`} subtitle="Reviews appear here after you submit them." />
      ) : (
        <div className="space-y-4">
          {items.map((r) => (
            <article key={r._id} className="card p-5">
              <div className="flex items-center gap-3">
                {r.food?.image ? <LazyImage src={r.food.image} alt={r.food.name} className="h-12 w-12 rounded-lg" /> : <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-saffron/10 text-saffron"><Star size={17} /></span>}
                <div className="min-w-0 flex-1"><p className="truncate font-bold text-fg">{r.food?.name || (tab === 'restaurant' ? 'The Saffron Table' : 'Event')}</p><p className="text-xs text-muted">{timeAgo(r.createdAt)}</p></div>
                <StarRating value={r.rating} size={14} />
                <span className={cn('badge', r.status === 'approved' ? 'bg-leaf/12 text-leaf' : r.status === 'rejected' ? 'bg-chili/12 text-chili' : 'bg-saffron/12 text-saffron-700')}>{r.status}</span>
              </div>
              {r.title && <p className="mt-3 text-sm font-semibold text-fg">{r.title}</p>}
              <p className="mt-1 text-sm leading-relaxed text-muted">{r.comment}</p>
              {r.reply && <div className="mt-3 rounded-lg border-l-2 border-saffron bg-card2 px-3 py-2 text-xs text-muted"><strong className="text-fg">Response:</strong> {r.reply}</div>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
