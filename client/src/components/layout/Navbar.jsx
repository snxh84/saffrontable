import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu, X, ShoppingBag, Bell, Sun, Moon, ChevronDown, LayoutDashboard, LogOut,
  UserRound, CalendarCheck, Heart, Settings2, ShieldCheck, Languages, Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useNotifications } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { useLang } from '../../context/LangContext';
import { useToast } from '../../context/ToastContext';
import { cn, timeAgo } from '../../utils/format';

export function Logo({ light = false, compact = false }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="The Saffron Table — home">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink ring-1 ring-saffron/40 transition group-hover:ring-saffron dark:bg-card2">
        <svg viewBox="0 0 64 64" className="h-7 w-7" aria-hidden="true">
          <path d="M32 12c-6 8-10 13-10 20a10 10 0 0 0 20 0c0-7-4-12-10-20z" fill="#E0A126" />
          <path d="M32 30c-2.5 3.5-4 6-4 8.6a4 4 0 0 0 8 0c0-2.6-1.5-5.1-4-8.6z" fill="#7B2D26" />
          <path d="M22 50h20" stroke="#E0A126" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className={cn('font-display text-[17px] font-bold tracking-tight', light ? 'text-cream' : 'text-fg')}>
            The Saffron Table
          </span>
          <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.32em] text-saffron">Fine Dining</span>
        </span>
      )}
    </Link>
  );
}

const LINKS = [
  { to: '/', label: 'nav.home' },
  { to: '/about', label: 'nav.about' },
  { to: '/menu', label: 'nav.menu' },
  { to: '/order', label: 'nav.order' },
  { to: '/reservations', label: 'nav.reservations' },
  { to: '/events', label: 'nav.events' },
  { to: '/gallery', label: 'nav.gallery' },
  { to: '/contact', label: 'nav.contact' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const { pathname } = useLocation();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const { notifications, unread, markRead, markAllRead } = useNotifications();
  const { theme, toggle } = useTheme();
  const { lang, toggle: toggleLang, t } = useLang();
  const toast = useToast();
  const navigate = useNavigate();
  const menuRef = useRef(null);
  const bellRef = useRef(null);

  const isHome = pathname === '/';
  const transparent = isHome && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
    setBellOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
      if (bellRef.current && !bellRef.current.contains(e.target)) setBellOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleLogout = () => {
    logout();
    toast.success('Signed out. See you soon!');
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    cn(
      'relative text-[13.5px] font-semibold tracking-wide transition-colors duration-200 after:absolute after:-bottom-1.5 after:left-0 after:h-[2px] after:w-0 after:bg-saffron after:transition-all after:duration-300 hover:after:w-full',
      transparent ? 'text-cream/85 hover:text-cream' : isActive ? 'text-fg after:w-full' : 'text-muted hover:text-fg'
    );

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-all duration-300',
          transparent
            ? 'bg-transparent py-3'
            : 'border-b border-line bg-bg/90 py-2 shadow-soft backdrop-blur-xl'
        )}
      >
        <div className="container-x flex items-center justify-between gap-4">
          <Logo light={transparent} />

          {/* Desktop nav */}
          <nav className="hidden items-center gap-6 xl:flex" aria-label="Primary">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === '/'} className={navLinkClass}>
                {t(l.label)}
              </NavLink>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              onClick={toggleLang}
              aria-label="Switch language"
              title="Switch language (EN/हिं)"
              className={cn(
                'hidden h-9 items-center gap-1 rounded-full px-2.5 text-xs font-bold transition sm:flex',
                transparent ? 'text-cream/80 hover:bg-cream/10' : 'text-muted hover:bg-fg/8 hover:text-fg'
              )}
            >
              <Languages size={15} /> {lang === 'en' ? 'EN' : 'हिं'}
            </button>

            <button
              onClick={toggle}
              aria-label="Toggle dark mode"
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full transition',
                transparent ? 'text-cream/80 hover:bg-cream/10' : 'text-muted hover:bg-fg/8 hover:text-fg'
              )}
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            {isAuthenticated && (
              <div className="relative" ref={bellRef}>
                <button
                  onClick={() => setBellOpen((o) => !o)}
                  aria-label={`Notifications (${unread} unread)`}
                  className={cn(
                    'relative flex h-9 w-9 items-center justify-center rounded-full transition',
                    transparent ? 'text-cream/80 hover:bg-cream/10' : 'text-muted hover:bg-fg/8 hover:text-fg'
                  )}
                >
                  <Bell size={17} />
                  {unread > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-chili px-1 text-[9px] font-bold text-white">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </button>

                {bellOpen && (
                  <div className="absolute right-0 top-11 w-80 animate-slide-down overflow-hidden rounded-2xl border border-line bg-card shadow-card">
                    <div className="flex items-center justify-between border-b border-line px-4 py-3">
                      <span className="text-sm font-bold text-fg">Notifications</span>
                      {unread > 0 && (
                        <button onClick={markAllRead} className="text-[11px] font-semibold text-saffron hover:underline">
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-muted">You're all caught up ✨</p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <button
                            key={n._id}
                            onClick={() => markRead(n._id)}
                            className={cn(
                              'flex w-full flex-col gap-0.5 border-b border-line/60 px-4 py-3 text-left transition hover:bg-fg/[0.04]',
                              !n.read && 'bg-saffron/5'
                            )}
                          >
                            <span className="flex items-center gap-2 text-[13px] font-semibold text-fg">
                              {!n.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-saffron" />}
                              {n.title}
                            </span>
                            <span className="line-clamp-2 text-xs text-muted">{n.message}</span>
                            <span className="text-[10px] text-muted/70">{timeAgo(n.createdAt)}</span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <Link
              to="/cart"
              aria-label={`Cart with ${count} items`}
              className={cn(
                'relative flex h-9 w-9 items-center justify-center rounded-full transition',
                transparent ? 'text-cream/80 hover:bg-cream/10' : 'text-muted hover:bg-fg/8 hover:text-fg'
              )}
            >
              <ShoppingBag size={17} />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-saffron px-1 text-[9px] font-bold text-ink">
                  {count > 9 ? '9+' : count}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <div className="relative hidden sm:block" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  className={cn(
                    'ml-1 flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 transition',
                    transparent ? 'hover:bg-cream/10' : 'hover:bg-fg/8'
                  )}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-gradient text-xs font-bold text-ink">
                    {(user?.name || 'U').charAt(0).toUpperCase()}
                  </span>
                  <span className={cn('hidden max-w-[86px] truncate text-[13px] font-semibold lg:block', transparent ? 'text-cream' : 'text-fg')}>
                    {user?.name?.split(' ')[0]}
                  </span>
                  <ChevronDown size={14} className={cn('transition', menuOpen ? 'rotate-180' : '', transparent ? 'text-cream' : 'text-muted')} />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-12 w-60 animate-slide-down overflow-hidden rounded-2xl border border-line bg-card py-1.5 shadow-card">
                    <div className="border-b border-line px-4 pb-2 pt-1.5">
                      <p className="truncate text-sm font-bold text-fg">{user?.name}</p>
                      <p className="truncate text-xs text-muted">{user?.email}</p>
                    </div>
                    <MenuLink to="/account" icon={LayoutDashboard} label={t('nav.dashboard')} onClick={() => setMenuOpen(false)} />
                    <MenuLink to="/account/orders" icon={ShoppingBag} label="My Orders" onClick={() => setMenuOpen(false)} />
                    <MenuLink to="/account/reservations" icon={CalendarCheck} label="Reservations" onClick={() => setMenuOpen(false)} />
                    <MenuLink to="/account/events" icon={Sparkles} label="Event Bookings" onClick={() => setMenuOpen(false)} />
                    <MenuLink to="/account/favorites" icon={Heart} label="Favourites" onClick={() => setMenuOpen(false)} />
                    <MenuLink to="/account/settings" icon={Settings2} label="Settings" onClick={() => setMenuOpen(false)} />
                    {isAdmin && (
                      <>
                        <div className="my-1.5 border-t border-line" />
                        <MenuLink to="/admin" icon={ShieldCheck} label={t('nav.admin')} onClick={() => setMenuOpen(false)} />
                      </>
                    )}
                    <div className="my-1.5 border-t border-line" />
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-chili transition hover:bg-chili/8"
                    >
                      <LogOut size={16} /> {t('nav.logout')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link to="/login" className={cn('btn btn-sm', transparent ? 'btn-outline-light' : 'btn-ghost')}>
                  {t('nav.login')}
                </Link>
                <Link to="/register" className="btn btn-sm btn-gold">
                  {t('nav.register')}
                </Link>
              </div>
            )}

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className={cn(
                'ml-1 flex h-9 w-9 items-center justify-center rounded-full transition xl:hidden',
                transparent ? 'bg-cream/10 text-cream' : 'bg-fg/8 text-fg'
              )}
            >
              <Menu size={19} />
            </button>
          </div>
        </div>
      </header>

      {/* ------------------------- Mobile panel ------------------------- */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] xl:hidden">
          <div className="overlay-backdrop absolute inset-0 animate-fade-in" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[86%] max-w-sm animate-fade-in flex-col border-l border-line bg-bg shadow-card">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <Logo />
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-full p-2 text-muted hover:bg-fg/10 hover:text-fg"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-5 py-4" aria-label="Mobile">
              <ul className="space-y-1">
                {LINKS.map((l, i) => (
                  <li key={l.to} style={{ animationDelay: `${i * 30}ms` }} className="animate-fade-in-up">
                    <NavLink
                      to={l.to}
                      end={l.to === '/'}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center justify-between rounded-xl px-4 py-3 text-[15px] font-semibold transition',
                          isActive ? 'bg-saffron/12 text-fg' : 'text-muted hover:bg-fg/6 hover:text-fg'
                        )
                      }
                    >
                      {t(l.label)}
                    </NavLink>
                  </li>
                ))}
              </ul>

              <div className="mt-5 border-t border-line pt-4">
                {isAuthenticated ? (
                  <ul className="space-y-1">
                    <li>
                      <NavLink to="/account" className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-muted hover:bg-fg/6 hover:text-fg">
                        <UserRound size={16} /> {t('nav.account')}
                      </NavLink>
                    </li>
                    {isAdmin && (
                      <li>
                        <NavLink to="/admin" className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-saffron hover:bg-saffron/10">
                          <ShieldCheck size={16} /> {t('nav.admin')}
                        </NavLink>
                      </li>
                    )}
                    <li>
                      <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-chili hover:bg-chili/8"
                      >
                        <LogOut size={16} /> {t('nav.logout')}
                      </button>
                    </li>
                  </ul>
                ) : (
                  <div className="grid grid-cols-2 gap-3 px-1">
                    <Link to="/login" className="btn-outline btn-sm">
                      {t('nav.login')}
                    </Link>
                    <Link to="/register" className="btn-gold btn-sm">
                      {t('nav.register')}
                    </Link>
                  </div>
                )}
              </div>
            </nav>

            <div className="border-t border-line px-5 py-4 text-xs text-muted">
              <p className="font-semibold text-fg">{t('footer.contact')}</p>
              <a href="tel:+919876543210" className="mt-1 block hover:text-saffron">
                +91 98765 43210
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function MenuLink({ to, icon: Icon, label, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-muted transition hover:bg-fg/[0.05] hover:text-fg"
    >
      <Icon size={16} className="text-saffron" />
      {label}
    </NavLink>
  );
}

export default Navbar;
