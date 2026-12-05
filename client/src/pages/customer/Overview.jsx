import { Link } from 'react-router-dom';
import { ShoppingBag, CalendarCheck, Sparkles, Gift, CreditCard, MapPin, Heart, Clock, ArrowRight, TrendingUp, Wallet, Star, UtensilsCrossed } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { FoodCard } from '../../components/menu/FoodCard';
import { CardSkeleton, Skeleton, ListSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { ORDER_STATUS, BOOKING_STATUS, inr, timeAgo, formatDate } from '../../utils/format';
import useFetch from '../../hooks/useFetch';

export default function Overview() {
  const { user } = useAuth();
  const { notifications } = useNotifications();
  const { data: dash, loading, error, reload } = useFetch('/users/dashboard');
  const { data: orders } = useFetch('/orders/mine?limit=3');
  const { data: reservations } = useFetch('/reservations/mine');
  const { data: foods, loading: fLoading } = useFetch(`/foods?sort=popularity&limit=4${user?.preferences?.vegOnly ? '&veg=true' : ''}`);

  const orderList = Array.isArray(orders) ? orders : orders || [];
  const resList = (Array.isArray(reservations) ? reservations : reservations || []).filter((r) => r.status !== 'cancelled' && r.status !== 'rejected');
  const activeOrder = orderList.find((o) => ['placed', 'confirmed', 'preparing', 'ready', 'out_for_delivery'].includes(o.status));
  const upcoming = resList.filter((r) => r.date >= new Date().toISOString().slice(0, 10)).slice(0, 3);

  const stats = [
    { icon: ShoppingBag, label: 'Total orders', value: dash?.orders?.total ?? 0, sub: `${dash?.orders?.active ?? 0} active`, to: '/account/orders', color: 'text-saffron' },
    { icon: CalendarCheck, label: 'Reservations', value: dash?.reservations?.total ?? 0, sub: `${dash?.reservations?.pending ?? 0} pending`, to: '/account/reservations', color: 'text-blue-500' },
    { icon: Sparkles, label: 'Events', value: dash?.events?.total ?? 0, sub: `${dash?.events?.pending ?? 0} pending`, to: '/account/events', color: 'text-purple-500' },
    { icon: Gift, label: 'Loyalty points', value: dash?.loyaltyPoints ?? user?.loyaltyPoints ?? 0, sub: '1 pt = ₹1', to: '/account/rewards', color: 'text-leaf' },
    { icon: Wallet, label: 'Total spend', value: inr(dash?.spend ?? 0), sub: 'with us', to: '/account/payments', color: 'text-saffron' },
  ];

  return (
    <div className="space-y-8">
      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          { to: '/order', label: 'Order food', icon: UtensilsCrossed },
          { to: '/reservations', label: 'Book a table', icon: CalendarCheck },
          { to: '/events', label: 'Celebrate', icon: Sparkles },
          { to: '/menu', label: 'Browse menu', icon: ShoppingBag },
          { to: '/account/rewards', label: 'My rewards', icon: Gift },
          { to: '/account/favorites', label: 'Favourites', icon: Heart },
        ].map((a) => (
          <Link key={a.to} to={a.to} className="card card-hover flex items-center gap-3 p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-saffron/10 text-saffron"><a.icon size={17} /></span>
            <span className="text-sm font-semibold text-fg">{a.label}</span>
          </Link>
        ))}
      </div>

      {/* Stats */}
      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {stats.map((s) => (
            <Link key={s.label} to={s.to} className="card card-hover p-5">
              <div className="flex items-center justify-between"><span className={`flex h-9 w-9 items-center justify-center rounded-lg bg-card2 ${s.color}`}><s.icon size={17} /></span><TrendingUp size={14} className="text-muted/50" /></div>
              <p className="mt-3 font-display text-2xl font-bold text-fg">{s.value}</p>
              <p className="text-xs text-muted">{s.label}</p>
              <p className="text-[11px] text-saffron-500">{s.sub}</p>
            </Link>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Active order */}
        <section className="card p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-lg font-bold text-fg">Active order</h2><Link to="/account/orders" className="text-xs font-semibold text-saffron hover:underline">All orders</Link></div>
          {activeOrder ? (
            <div>
              <div className="flex items-center justify-between">
                <div><p className="font-bold text-fg">{activeOrder.orderNumber}</p><p className="text-xs text-muted">{activeOrder.items?.length} items · {inr(activeOrder.pricing?.total)}</p></div>
                <span className={`badge ${ORDER_STATUS[activeOrder.status]?.color}`}>{ORDER_STATUS[activeOrder.status]?.label}</span>
              </div>
              <OrderProgress status={activeOrder.status} />
              <Link to={`/account/orders/${activeOrder._id}`} className="btn-outline btn-sm mt-4 w-full">Track order <ArrowRight size={13} /></Link>
            </div>
          ) : (
            <EmptyState icon={ShoppingBag} title="No active order" subtitle="Place an order to track it here." action={<Link to="/order" className="btn-gold btn-sm">Order now</Link>} className="py-10" />
          )}
        </section>

        {/* Upcoming reservations */}
        <section className="card p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-lg font-bold text-fg">Upcoming</h2><Link to="/account/reservations" className="text-xs font-semibold text-saffron hover:underline">All</Link></div>
          {upcoming.length ? (
            <ul className="space-y-3">
              {upcoming.map((r) => (
                <li key={r._id} className="flex items-center gap-3 rounded-xl border border-line p-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-saffron/10 text-saffron"><CalendarCheck size={17} /></span>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-fg capitalize">{r.occasion || 'Reservation'}</p><p className="text-xs text-muted">{formatDate(r.date)} · {r.time} · {r.guests} guests</p></div>
                  <span className={`badge ${BOOKING_STATUS[r.status]?.color}`}>{BOOKING_STATUS[r.status]?.label}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={CalendarCheck} title="Nothing booked" subtitle="Reserve a table." action={<Link to="/reservations" className="btn-gold btn-sm">Book table</Link>} className="py-10" />
          )}
        </section>
      </div>

      {/* Recommended */}
      <section>
        <div className="mb-5 flex items-center justify-between"><h2 className="font-display text-lg font-bold text-fg">Recommended for you</h2><Link to="/menu" className="text-xs font-semibold text-saffron hover:underline">Menu</Link></div>
        {fLoading ? <CardSkeleton count={4} /> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{(foods || []).map((f) => <FoodCard key={f._id} food={f} />)}</div>}
      </section>

      {/* Activity */}
      {(notifications?.length || 0) > 0 && (
        <section className="card p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-fg">Recent activity</h2>
          <ul className="space-y-2.5">
            {notifications.slice(0, 6).map((n) => (
              <li key={n._id} className="flex items-start gap-3 text-sm">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-line' : 'bg-saffron'}`} />
                <div className="min-w-0 flex-1"><p className="font-semibold text-fg">{n.title}</p><p className="truncate text-xs text-muted">{n.message}</p></div>
                <span className="shrink-0 text-[11px] text-muted/70">{timeAgo(n.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function OrderProgress({ status }) {
  const steps = ['placed', 'confirmed', 'preparing', 'ready', 'delivered'];
  const current = ORDER_STATUS[status]?.step || 0;
  const cancelled = status === 'cancelled' || status === 'rejected';
  return (
    <div className="mt-4">
      <div className="flex items-center gap-1">
        {steps.map((s, i) => {
          const idx = i + 1;
          const reached = !cancelled && current >= idx;
          return (
            <div key={s} className="flex flex-1 items-center gap-1">
              <div className={`h-1.5 flex-1 rounded-full ${reached ? 'bg-saffron' : 'bg-line'}`} />
            </div>
          );
        })}
      </div>
      <p className="mt-1.5 text-[11px] text-muted">{cancelled ? 'Cancelled' : ORDER_STATUS[status]?.label}</p>
    </div>
  );
}
