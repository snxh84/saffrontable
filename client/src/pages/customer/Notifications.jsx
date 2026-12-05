import { Bell, Check, Sparkles, ShoppingBag, CalendarCheck, CreditCard, Gift, MessageSquare } from 'lucide-react';
import { ListSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { Chip } from '../../components/ui/controls';
import { timeAgo, cn } from '../../utils/format';
import { useNotifications } from '../../context/NotificationContext';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ICONS = { order: ShoppingBag, payment: CreditCard, reservation: CalendarCheck, event: Sparkles, promo: Gift, system: MessageSquare };
const TYPES = { order: 'Orders', payment: 'Payments', reservation: 'Reservations', event: 'Events', promo: 'Offers', system: 'System' };

export default function Notifications() {
  const { notifications, loading, reload, markRead, markAllRead } = useNotifications();
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  let items = notifications || [];
  if (filter === 'unread') items = items.filter((n) => !n.read);
  else if (filter !== 'all') items = items.filter((n) => n.type === filter);

  const onClick = (n) => { markRead(n._id); if (n.link) navigate(n.link); };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="font-display text-2xl font-bold text-fg">Notifications</h1><p className="text-sm text-muted">Order updates, reminders & offers.</p></div>
        <button onClick={markAllRead} className="btn-outline btn-sm"><Check size={14} /> Mark all read</button>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {[{ v: 'all', l: 'All' }, { v: 'unread', l: 'Unread' }, ...Object.entries(TYPES).map(([v, l]) => ({ v, l }))].map((f) => <Chip key={f.v} active={filter === f.v} onClick={() => setFilter(f.v)}>{f.l}</Chip>)}
      </div>

      {loading ? <ListSkeleton rows={4} /> : items.length === 0 ? (
        <EmptyState icon={Bell} title="You're all caught up" subtitle="No notifications here." />
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => { const Icon = ICONS[n.type] || Bell; return (
            <button key={n._id} onClick={() => onClick(n)} className={cn('card flex w-full items-start gap-3.5 p-4 text-left transition hover:border-saffron/40', !n.read && 'border-saffron/30 bg-saffron/[0.04]')}>
              <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', !n.read ? 'bg-saffron text-ink' : 'bg-card2 text-saffron')}><Icon size={17} /></span>
              <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><p className="text-sm font-bold text-fg">{n.title}</p>{!n.read && <span className="h-1.5 w-1.5 rounded-full bg-saffron" />}</div><p className="mt-0.5 text-sm text-muted">{n.message}</p><p className="mt-1 text-[11px] text-muted/70">{timeAgo(n.createdAt)}</p></div>
            </button>
          ); })}
        </div>
      )}
    </div>
  );
}
