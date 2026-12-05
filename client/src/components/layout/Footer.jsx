import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Instagram, Facebook, Twitter, Youtube, MapPin, Phone, Mail, Clock,
  ArrowRight, CheckCircle2, UtensilsCrossed, Sparkles, CalendarDays,
} from 'lucide-react';
import { Logo } from './Navbar';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { post } from '../../api/client';
import { cn } from '../../utils/format';

const SOCIALS = [
  { key: 'instagram', icon: Instagram, label: 'Instagram' },
  { key: 'facebook', icon: Facebook, label: 'Facebook' },
  { key: 'twitter', icon: Twitter, label: 'Twitter / X' },
  { key: 'youtube', icon: Youtube, label: 'YouTube' },
];

const QUICK_LINKS = [
  { to: '/menu', label: 'Full Menu' },
  { to: '/order', label: 'Order Online' },
  { to: '/reservations', label: 'Reserve a Table' },
  { to: '/events', label: 'Celebrations & Events' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/about', label: 'Our Story' },
];

const SUPPORT_LINKS = [
  { to: '/contact', label: 'Contact Us' },
  { to: '/contact#faq', label: 'FAQs' },
  { to: '/account', label: 'My Account' },
  { to: '/account/orders', label: 'Track Order' },
  { to: '/register', label: 'Loyalty Rewards' },
];

export function Footer() {
  const { settings } = useSettings();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const subscribe = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast.error('Please enter a valid email address.');
    setBusy(true);
    try {
      await post('/content/newsletter', { email });
      setDone(true);
      toast.success("You're on the list! Enjoy 10% off your first order.");
      setEmail('');
    } catch (err) {
      toast.error(err.message || 'Could not subscribe.');
    } finally {
      setBusy(false);
    }
  };

  const hours = settings.openingHours?.length
    ? settings.openingHours
    : [
        { day: 'Monday – Thursday', open: '11:30 AM', close: '11:00 PM' },
        { day: 'Friday – Saturday', open: '11:00 AM', close: '12:30 AM' },
        { day: 'Sunday', open: '8:00 AM', close: '12:30 AM' },
      ];

  const a = settings.address || {};

  return (
    <footer className="relative overflow-hidden bg-ink text-cream">
      <div className="texture-dots absolute inset-0 opacity-[0.15]" />
      <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-saffron/10 blur-3xl" />

      {/* Newsletter strip */}
      <div className="relative border-b border-cream/10">
        <div className="container-x flex flex-col items-center justify-between gap-6 py-10 md:flex-row">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-saffron">Join the table</p>
            <h3 className="mt-2 font-display text-2xl font-bold md:text-3xl">Get 10% off your first order</h3>
            <p className="mt-1.5 text-sm text-cream/60">Seasonal menus, secret events and members-only offers — no spam.</p>
          </div>
          <form onSubmit={subscribe} className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
            <label htmlFor="footer-email" className="sr-only">Email address</label>
            <input
              id="footer-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-full border border-cream/20 bg-cream/5 px-5 py-3.5 text-sm text-cream placeholder:text-cream/40 outline-none transition focus:border-saffron focus:ring-4 focus:ring-saffron/20"
            />
            <button type="submit" disabled={busy || done} className="btn-gold shrink-0 px-7">
              {done ? <CheckCircle2 size={16} /> : <ArrowRight size={16} />}
              {done ? 'Subscribed' : busy ? 'Joining…' : 'Subscribe'}
            </button>
          </form>
        </div>
      </div>

      {/* Main footer */}
      <div className="relative container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-cream/60">
            {settings.tagline} — an award-winning fine-dining house serving Indian, Continental & world kitchens since 2012.
            Crafted with saffron, fire and a little patience.
          </p>
          <div className="mt-5 flex gap-2.5">
            {SOCIALS.map(({ key, icon: Icon, label }) => (
              <a
                key={key}
                href={settings.social?.[key] || '#'}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/15 text-cream/70 transition hover:border-saffron hover:bg-saffron hover:text-ink"
              >
                <Icon size={16} />
              </a>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2">
          <h4 className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-saffron">Explore</h4>
          <ul className="space-y-2.5 text-sm text-cream/60">
            {QUICK_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="transition hover:text-saffron">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h4 className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-saffron">Support</h4>
          <ul className="space-y-2.5 text-sm text-cream/60">
            {SUPPORT_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="transition hover:text-saffron">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h4 className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-saffron">Visit Us</h4>
          <ul className="space-y-3 text-sm text-cream/60">
            <li className="flex gap-2.5">
              <MapPin size={15} className="mt-0.5 shrink-0 text-saffron" />
              <span>
                {a.line1}, {a.line2 && <>{a.line2},</>}<br />
                {a.city} {a.zip}
              </span>
            </li>
            <li className="flex gap-2.5">
              <Phone size={15} className="mt-0.5 shrink-0 text-saffron" />
              <a href={`tel:${settings.phone?.replace(/\s/g, '')}`} className="hover:text-saffron">{settings.phone}</a>
            </li>
            <li className="flex gap-2.5">
              <Mail size={15} className="mt-0.5 shrink-0 text-saffron" />
              <a href={`mailto:${settings.email}`} className="hover:text-saffron">{settings.email}</a>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h4 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-saffron">
            <Clock size={13} /> {t_hours()}
          </h4>
          <ul className="space-y-2 text-sm text-cream/60">
            {hours.map((h, i) => (
              <li key={i} className="flex items-start justify-between gap-2">
                <span className="text-cream/50">{h.day}</span>
                <span className="text-right font-medium text-cream/80">
                  {h.closed ? 'Closed' : `${h.open} – ${h.close}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="relative border-t border-cream/10">
        <div className="container-x flex flex-col items-center justify-between gap-4 py-6 text-xs text-cream/45 md:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.restaurantName}. {t_rights()}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="flex items-center gap-1.5"><UtensilsCrossed size={13} className="text-saffron" /> FSSAI Lic. 12345678901234</span>
            <span>GST {settings.gstRate}%</span>
            <span className="flex items-center gap-1.5"><Sparkles size={13} className="text-saffron" /> Razorpay secured</span>
            <span className="flex items-center gap-1.5"><CalendarDays size={13} className="text-saffron" /> Open daily</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* tiny helpers to keep the footer readable */
function t_hours() {
  return 'Opening Hours';
}
function t_rights() {
  return 'All rights reserved.';
}

export default Footer;
