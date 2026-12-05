import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, Sparkles, Star, Users, UtensilsCrossed, Award } from 'lucide-react';
import { Logo } from '../components/layout/Navbar';
import { LazyImage } from '../components/ui/LazyImage';
import { Skeleton } from '../components/ui/feedback';
import useFetch from '../hooks/useFetch';
import {
  MarqueeStrip,
  FeaturedSection,
  CategoriesSection,
  ChefSection,
  HighlightsSection,
  BestsellersSection,
  OffersSection,
  CelebrationsSection,
  EventsPreviewSection,
  GalleryStrip,
  TestimonialsSection,
  HoursLocationSection,
} from '../components/home/sections';

const HERO_IMAGE = 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=2000&q=80';

const STATS = [
  { icon: Star, value: '4.8', label: 'Guest rating' },
  { icon: UtensilsCrossed, value: '160+', label: 'Dishes plated' },
  { icon: Users, value: '50k+', label: 'Happy guests' },
  { icon: Award, value: '12', label: 'Years of craft' },
];

export default function Home() {
  const { data: special, loading: specialLoading } = useFetch('/foods?seasonal=true&sort=rating&limit=1');

  return (
    <>
      {/* ============================== HERO ============================== */}
      <section className="relative isolate flex min-h-[92vh] items-center overflow-hidden bg-ink pt-24 text-cream">
        <LazyImage src={HERO_IMAGE} alt="The Saffron Table dining room" className="absolute inset-0 -z-10 h-full w-full" imgClassName="opacity-55" priority />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/90 via-ink/55 to-ink" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(16,12,9,0.55)_100%)]" />

        {/* floating dish card */}
        <div className="absolute right-8 top-32 hidden w-64 animate-float rounded-2xl border border-cream/15 bg-ink/70 p-3 backdrop-blur-md xl:block">
          <div className="flex items-center gap-3">
            {specialLoading ? (
              <Skeleton className="h-14 w-14 rounded-xl bg-cream/10" />
            ) : (
              <LazyImage
                src={special?.image}
                alt={special?.name || "Today's special"}
                fallbackLabel="Special"
                className="h-14 w-14 shrink-0 rounded-xl"
              />
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-saffron">Today’s special</p>
              <p className="truncate text-sm font-bold text-cream">{special?.name || 'Chef’s seasonal plate'}</p>
              <p className="text-xs text-cream/60">Rated {special?.rating || 4.8} ★ by guests</p>
            </div>
          </div>
        </div>

        <div className="container-x relative py-16">
          <div className="max-w-3xl">
            <div className="mb-6 flex animate-fade-in items-center gap-4">
              <Logo light />
              <span className="hidden h-8 w-px bg-cream/25 sm:block" />
              <span className="hidden text-[11px] font-semibold uppercase tracking-[0.28em] text-cream/55 sm:block">
                Est. 2012 · Banjara Hills, Hyderabad
              </span>
            </div>

            <p className="eyebrow animate-fade-in-up">Fine dining · World kitchens · Celebrations</p>

            <h1 className="mt-5 animate-fade-in-up font-display text-5xl font-bold leading-[1.04] tracking-tight sm:text-6xl lg:text-7xl" style={{ animationDelay: '80ms' }}>
              Where every meal
              <br />
              tells a <span className="text-gold-gradient">story</span>.
            </h1>

            <p className="mt-6 max-w-xl animate-fade-in-up text-base leading-relaxed text-cream/70 md:text-lg" style={{ animationDelay: '160ms' }}>
              Twelve years of slow-cooked classics, fire-kissed grills and celebrations worth remembering — served in a
              room that glows gold after dark. Dine in, order in, or let us host your biggest moments.
            </p>

            <div className="mt-9 flex flex-wrap animate-fade-in-up gap-3.5" style={{ animationDelay: '240ms' }}>
              <Link to="/reservations" className="btn-gold btn-lg">
                Book a Table <ArrowRight size={16} />
              </Link>
              <Link to="/order" className="btn-dark btn-lg border border-cream/20">
                Order Now
              </Link>
              <Link to="/menu" className="btn-outline-light btn-lg">
                Explore Menu
              </Link>
            </div>

            <dl className="mt-14 grid max-w-lg animate-fade-in-up grid-cols-2 gap-6 border-t border-cream/15 pt-8 sm:grid-cols-4" style={{ animationDelay: '320ms' }}>
              {STATS.map((s) => (
                <div key={s.label}>
                  <dt className="flex items-center gap-1.5 font-display text-2xl font-bold text-saffron">
                    <s.icon size={15} fill="currentColor" /> {s.value}
                  </dt>
                  <dd className="mt-1 text-[11px] uppercase tracking-wider text-cream/50">{s.label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <a
          href="#featured"
          aria-label="Scroll to content"
          className="absolute bottom-7 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1.5 text-cream/45 transition hover:text-saffron md:flex"
        >
          <span className="text-[10px] font-semibold uppercase tracking-[0.3em]">Scroll</span>
          <ChevronDown size={17} className="animate-bounce" />
        </a>
      </section>

      {/* ============================= SECTIONS ============================ */}
      <MarqueeStrip />
      <div id="featured">
        <FeaturedSection />
      </div>
      <CategoriesSection />
      <ChefSection />
      <HighlightsSection />
      <BestsellersSection />
      <OffersSection />
      <CelebrationsSection />
      <EventsPreviewSection />
      <GalleryStrip />
      <TestimonialsSection />
      <HoursLocationSection />

      {/* ============================ APP CTA ============================= */}
      <section className="container-x py-16 md:py-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-wine-gradient px-8 py-14 text-cream md:px-14">
          <div className="texture-dots absolute inset-0 opacity-25" />
          <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-saffron">
                <Sparkles size={14} /> Loyalty rewards
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold leading-tight md:text-4xl">
                Earn 5 points for every ₹100 — redeem them for free dishes.
              </h2>
              <p className="mt-3 text-cream/70">
                Join the table free, unlock members-only menus, birthday treats and priority reservations.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link to="/register" className="btn-gold btn-lg">
                Join the table
              </Link>
              <Link to="/menu" className="btn-outline-light btn-lg">
                Start ordering
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
