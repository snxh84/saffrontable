import { Link } from 'react-router-dom';
import { Compass, Home, Menu as MenuIcon, CalendarDays } from 'lucide-react';
import { Logo } from '../components/layout/Navbar';

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink pt-24 text-cream">
      <div className="texture-dots absolute inset-0 opacity-25" />
      <div className="absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-saffron/10 blur-3xl" />
      <div className="absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-wine/25 blur-3xl" />

      <div className="container-x relative py-16 text-center">
        <div className="mx-auto mb-8 w-fit">
          <Logo light />
        </div>

        <p className="font-display text-[9rem] font-bold leading-none text-gold-gradient sm:text-[13rem]">404</p>

        <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">This table isn’t set</h1>
        <p className="mx-auto mt-4 max-w-md text-cream/60">
          The page you’re looking for has moved, been reserved, or never existed. Let’s get you back to good food.
        </p>

        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-gold btn-lg">
            <Home size={16} /> Back home
          </Link>
          <Link to="/menu" className="btn-outline-light btn-lg">
            <MenuIcon size={16} /> Browse menu
          </Link>
          <Link to="/reservations" className="btn-outline-light btn-lg">
            <CalendarDays size={16} /> Book a table
          </Link>
        </div>

        <p className="mx-auto mt-10 flex max-w-sm items-center justify-center gap-2 text-xs text-cream/40">
          <Compass size={14} className="text-saffron" />
          Lost more than once? Our concierge chat is one click away — bottom right.
        </p>
      </div>
    </div>
  );
}
