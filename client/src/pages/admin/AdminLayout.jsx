import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingBag, CalendarCheck, Armchair, Sparkles, Users, UtensilsCrossed, TicketPercent, Star, Palette, Mail, BarChart3, Settings2, LogOut, ArrowLeft, Bell, Store,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { inr } from '../../utils/format';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/reservations', label: 'Reservations', icon: CalendarCheck },
  { to: '/admin/tables', label: 'Tables & Slots', icon: Armchair },
  { to: '/admin/events', label: 'Events', icon: Sparkles },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/foods', label: 'Food & Menu', icon: UtensilsCrossed },
  { to: '/admin/coupons', label: 'Coupons', icon: TicketPercent },
  { to: '/admin/reviews', label: 'Reviews', icon: Star },
  { to: '/admin/content', label: 'Content', icon: Palette },
  { to: '/admin/messages', label: 'Messages', icon: Mail },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings2 },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const handleLogout = () => { logout(); toast.success('Signed out.'); navigate('/'); };

  return (
    <div className="min-h-screen bg-card2">
      <div className="flex">
        {/* Sidebar */}
        <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-card lg:flex">
          <div className="flex h-16 items-center gap-2.5 border-b border-line px-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink"><Store size={17} className="text-saffron" /></span>
            <div><p className="font-display text-sm font-bold leading-none text-fg">Saffron</p><p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-saffron">Admin</p></div>
          </div>
          <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${isActive ? 'bg-ink text-cream' : 'text-muted hover:bg-fg/5 hover:text-fg'}`}>
                <n.icon size={16} className="shrink-0" /> {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-line p-3">
            <div className="mb-2 rounded-xl bg-card2 px-3 py-2.5 text-xs"><p className="truncate font-bold text-fg">{user?.name}</p><p className="truncate text-muted">{user?.email}</p></div>
            <button onClick={() => navigate('/')} className="mb-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-muted hover:bg-fg/5 hover:text-fg"><ArrowLeft size={15} /> Back to site</button>
            <button onClick={handleLogout} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-chili hover:bg-chili/8"><LogOut size={15} /> Logout</button>
          </div>
        </aside>

        {/* Content */}
        <div className="min-w-0 flex-1">
          {/* mobile top bar */}
          <header className="no-print sticky top-0 z-30 flex items-center gap-2 overflow-x-auto border-b border-line bg-card/95 px-4 py-2 backdrop-blur lg:hidden">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${isActive ? 'bg-ink text-cream' : 'text-muted'}`}>{n.label}</NavLink>)}
          </header>
          <main className="p-4 md:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
