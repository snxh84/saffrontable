import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingBag, CalendarCheck, Sparkles, CreditCard, MapPin, Heart, Star, Bell, Gift, Settings2, LogOut, ShieldCheck, ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useToast } from '../../context/ToastContext';
import { initials, formatDate } from '../../utils/format';
import { LazyImage } from '../../components/ui/LazyImage';

const NAV = [
  { to: '/account', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/account/orders', label: 'My Orders', icon: ShoppingBag },
  { to: '/account/reservations', label: 'Reservations', icon: CalendarCheck },
  { to: '/account/events', label: 'Event Bookings', icon: Sparkles },
  { to: '/account/payments', label: 'Payments', icon: CreditCard },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  { to: '/account/favorites', label: 'Favourites', icon: Heart },
  { to: '/account/reviews', label: 'Reviews', icon: Star },
  { to: '/account/notifications', label: 'Notifications', icon: Bell, badge: 'unread' },
  { to: '/account/rewards', label: 'Rewards', icon: Gift },
  { to: '/account/settings', label: 'Settings', icon: Settings2 },
];

export default function AccountLayout() {
  const { user, isAdmin, logout } = useAuth();
  const { unread } = useNotifications();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = () => { logout(); toast.success('Signed out.'); navigate('/'); };

  return (
    <div className="min-h-screen bg-bg pt-24">
      <div className="container-x py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">My account</p>
            <h1 className="mt-1 font-display text-2xl font-bold text-fg md:text-3xl">Welcome back, {user?.name?.split(' ')[0]}</h1>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && <NavLink to="/admin" className="btn-dark btn-sm"><ShieldCheck size={14} /> Admin panel</NavLink>}
            <NavLink to="/" className="btn-outline btn-sm"><ArrowLeft size={14} /> Home</NavLink>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
          {/* Sidebar */}
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="card mb-4 flex items-center gap-3 p-4">
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold-gradient text-sm font-bold text-ink">
                {user?.avatar ? <LazyImage src={user.avatar} alt={user.name} className="absolute inset-0" /> : initials(user?.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-fg">{user?.name}</p>
                <p className="truncate text-xs text-muted">{user?.email}</p>
                <p className="text-[11px] text-saffron-500">Member since {formatDate(user?.createdAt, { year: 'numeric', month: 'short' })}</p>
              </div>
            </div>

            <nav className="card overflow-hidden" aria-label="Account navigation">
              <ul className="py-1.5">
                {NAV.map((n) => (
                  <li key={n.to}>
                    <NavLink
                      to={n.to}
                      end={n.end}
                      className={({ isActive }) =>
                        `flex items-center gap-3 border-l-2 px-4 py-2.5 text-sm font-medium transition ${isActive ? 'border-saffron bg-saffron/8 text-fg' : 'border-transparent text-muted hover:bg-fg/4 hover:text-fg'}`
                      }
                    >
                      <n.icon size={16} className="shrink-0" />
                      <span className="flex-1 truncate">{n.label}</span>
                      {n.badge === 'unread' && unread > 0 && <span className="badge bg-chili text-white">{unread}</span>}
                    </NavLink>
                  </li>
                ))}
                <li className="my-1.5 border-t border-line" />
                <li>
                  <button onClick={handleLogout} className="flex w-full items-center gap-3 border-l-2 border-transparent px-4 py-2.5 text-sm font-medium text-chili transition hover:bg-chili/8">
                    <LogOut size={16} /> Sign out
                  </button>
                </li>
              </ul>
            </nav>
          </aside>

          {/* Content */}
          <div className="min-w-0 animate-fade-in" key={pathname}>
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
