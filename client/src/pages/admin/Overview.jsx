import { TrendingUp, ShoppingBag, Users, CalendarCheck, Sparkles, Clock, XCircle, Wallet, Package, Star } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, CartesianGrid } from 'recharts';
import { Skeleton, ErrorState } from '../../components/ui/feedback';
import { inr, formatDate, timeAgo, ORDER_STATUS } from '../../utils/format';
import useFetch from '../../hooks/useFetch';

const COLORS = ['#E0A126', '#7B2D26', '#C1663B', '#5E7355', '#3B82F6', '#8B5CF6', '#EF4444', '#10B981'];

export default function Overview() {
  const { data: s, loading, error, reload } = useFetch('/admin/stats');

  const totals = s?.totals || {};
  const series = s?.revenueSeries || [];
  const byCategory = s?.salesByCategory || [];
  const statusCounts = s?.orderStatusCounts || [];

  const statCards = [
    { icon: Wallet, label: 'Total revenue', value: inr(totals.revenue || 0), color: 'text-leaf', bg: 'bg-leaf/12' },
    { icon: ShoppingBag, label: 'Food orders', value: totals.orders || 0, color: 'text-saffron', bg: 'bg-saffron/12' },
    { icon: Users, label: 'Customers', value: totals.customers || 0, color: 'text-blue-500', bg: 'bg-blue-500/12' },
    { icon: CalendarCheck, label: 'Reservations', value: totals.reservations || 0, color: 'text-purple-500', bg: 'bg-purple-500/12' },
    { icon: Sparkles, label: 'Event bookings', value: totals.events || 0, color: 'text-wine', bg: 'bg-wine/12' },
    { icon: Clock, label: 'Pending orders', value: totals.pendingOrders || 0, color: 'text-orange-500', bg: 'bg-orange-500/12' },
    { icon: CalendarCheck, label: 'Pending reservations', value: totals.pendingReservations || 0, color: 'text-orange-500', bg: 'bg-orange-500/12' },
    { icon: Sparkles, label: 'Pending events', value: totals.pendingEvents || 0, color: 'text-orange-500', bg: 'bg-orange-500/12' },
    { icon: XCircle, label: 'Cancelled orders', value: totals.cancelledOrders || 0, color: 'text-chili', bg: 'bg-chili/12' },
    { icon: TrendingUp, label: "Today's revenue", value: inr(totals.todayRevenue || 0), color: 'text-leaf', bg: 'bg-leaf/12' },
  ];

  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Dashboard</h1><p className="mt-1 text-sm text-muted">Restaurant performance at a glance.</p></div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {loading ? Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />) : statCards.map((c) => (
          <div key={c.label} className="card p-4">
            <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${c.bg} ${c.color}`}><c.icon size={17} /></span>
            <p className="mt-3 font-display text-xl font-bold text-fg">{c.value}</p>
            <p className="text-xs text-muted">{c.label}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 font-display text-lg font-bold text-fg">Revenue & orders (14 days)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#E0A126" stopOpacity={0.5} /><stop offset="100%" stopColor="#E0A126" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--c-line))" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#999' }} tickFormatter={(d) => String(d).slice(5)} />
                <YAxis tick={{ fontSize: 10, fill: '#999' }} />
                <Tooltip formatter={(v, n) => (n === 'revenue' ? inr(v) : v)} labelStyle={{ color: '#000' }} />
                <Area type="monotone" dataKey="revenue" stroke="#E0A126" strokeWidth={2.5} fill="url(#g1)" name="revenue" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 font-display text-lg font-bold text-fg">Orders by status</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusCounts} dataKey="count" nameKey="status" innerRadius={50} outerRadius={80} paddingAngle={2}>
                  {statusCounts.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 font-display text-lg font-bold text-fg">Sales by category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory.slice(0, 10)} margin={{ top: 5, right: 5, left: -20, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--c-line))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#999' }} angle={-30} textAnchor="end" interval={0} height={60} />
                <YAxis tick={{ fontSize: 10, fill: '#999' }} />
                <Tooltip formatter={(v) => inr(v)} />
                <Bar dataKey="value" fill="#7B2D26" radius={[6, 6, 0, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 font-display text-lg font-bold text-fg">Top selling items</h2>
          <ul className="space-y-3">
            {(s?.topItems || []).slice(0, 5).map((t, i) => (
              <li key={i} className="flex items-center gap-3 text-sm"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-saffron/12 text-xs font-bold text-saffron">{i + 1}</span><span className="min-w-0 flex-1 truncate font-medium text-fg">{t.name}</span><span className="text-xs text-muted">{t.qty} sold</span></li>
            ))}
            {(!s?.topItems || s.topItems.length === 0) && <p className="text-sm text-muted">No sales data yet.</p>}
          </ul>
        </div>
      </div>

      {/* Recent activity */}
      <div className="card p-5">
        <h2 className="mb-4 font-display text-lg font-bold text-fg">Recent activity</h2>
        <ul className="space-y-2.5">
          {(s?.recentActivity || []).map((a, i) => (
            <li key={i} className="flex items-center gap-3 text-sm">
              <span className="h-2 w-2 shrink-0 rounded-full bg-saffron" />
              <span className="flex-1 text-fg">{a.label}</span>
              {a.amount != null && <span className="font-semibold text-fg">{inr(a.amount)}</span>}
              <span className="text-[11px] text-muted">{timeAgo(a.at)}</span>
            </li>
          ))}
          {(!s?.recentActivity || s.recentActivity.length === 0) && <p className="text-sm text-muted">No recent activity.</p>}
        </ul>
      </div>
    </div>
  );
}
