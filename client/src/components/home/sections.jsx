import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Quote, Star, MapPin, Clock, Phone, UtensilsCrossed, PartyPopper, CalendarHeart, Wine, ChefHat } from 'lucide-react';
import { useRef, useState } from 'react';
import { SectionHeading } from '../ui/headings';
import { LazyImage } from '../ui/LazyImage';
import { FoodCard } from '../menu/FoodCard';
import { CardSkeleton, EmptyState, ErrorState, Skeleton } from '../ui/feedback';
import { StarRating, VegBadge } from '../ui/StarRating';
import { inr, cn } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { useSettings } from '../../context/SettingsContext';

/* ============================== MARQUEE ============================== */
const MARQUEE = [
  'Hyderabadi Dum Biryani', 'Wood-Fired Pizza', 'Award-Winning Chefs', 'Farm-to-Table',
  'Private Dining', 'Live Kitchen', 'Sunday Breakfast', 'Celebration Experts',
];

export function MarqueeStrip() {
  const row = [...MARQUEE, ...MARQUEE];
  return (
    <div className="overflow-hidden border-y border-line bg-card2 py-4">
      <div className="marquee-track">
        {row.map((m, i) => (
          <span key={i} className="flex items-center gap-8 whitespace-nowrap px-6 text-sm font-semibold uppercase tracking-[0.2em] text-muted">
            {m}
            <span className="h-1.5 w-1.5 rounded-full bg-saffron" />
          </span>
        ))}
      </div>
    </div>
  );
}

/* =========================== FEATURED DISHES ========================== */
export function FeaturedSection() {
  const { data, loading, error, reload } = useFetch('/foods?featured=true&limit=8');
  const items = data || [];

  return (
    <section className="container-x section-pad">
      <SectionHeading
        eyebrow="Signature plates"
        title="Featured Dishes"
        subtitle="The plates our guests return for — hand-picked by Chef Arjun from across our kitchens."
        action={
          <Link to="/menu" className="btn-outline btn-sm">
            View full menu <ArrowRight size={14} />
          </Link>
        }
      />
      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : loading ? (
        <CardSkeleton count={4} />
      ) : items.length === 0 ? (
        <EmptyState title="No featured dishes yet" subtitle="Check back soon — our chefs are plating something new." />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.slice(0, 8).map((f, i) => (
            <div key={f._id} className="animate-fade-in-up" style={{ animationDelay: `${i * 60}ms` }}>
              <FoodCard food={f} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* =========================== CATEGORIES ============================== */
const CATEGORY_FALLBACK = ['Breakfast', 'Rice and Biryani', 'Indian Breads', 'Pizza', 'Desserts', 'Mocktails'];

export function CategoriesSection() {
  const { data, loading, error, reload } = useFetch('/categories');
  const cats = (data || []).slice(0, 10);

  return (
    <section className="bg-card2 section-pad">
      <div className="container-x">
        <SectionHeading
          eyebrow="30 kitchens, one table"
          title="Popular Categories"
          subtitle="From street-side classics to slow-cooked fine dining — explore the whole spread."
        />
        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : loading ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square w-full rounded-3xl" />
                <Skeleton className="mx-auto h-4 w-24" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {cats.map((c, i) => (
              <Link
                key={c._id}
                to={`/menu?category=${c.slug}`}
                className="group animate-fade-in-up text-center"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-3xl ring-1 ring-line transition-all duration-300 group-hover:-translate-y-1.5 group-hover:shadow-card group-hover:ring-saffron">
                  <LazyImage src={c.image} alt={c.name} fallbackLabel={c.name} className="h-full w-full" imgClassName="transition duration-500 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <p className="line-clamp-1 text-sm font-bold text-cream">{c.name}</p>
                  </div>
                </div>
                <p className="mt-2.5 text-xs font-semibold uppercase tracking-wider text-muted transition group-hover:text-saffron-500">
                  Explore →
                </p>
              </Link>
            ))}
            {cats.length < 5 &&
              CATEGORY_FALLBACK.slice(0, Math.max(0, 10 - cats.length)).map((name) => (
                <Link key={name} to={`/menu?search=${encodeURIComponent(name)}`} className="group text-center">
                  <div className="flex aspect-square w-full items-center justify-center rounded-3xl border border-dashed border-line text-muted transition group-hover:border-saffron group-hover:text-saffron">
                    <UtensilsCrossed size={26} />
                  </div>
                  <p className="mt-2.5 text-xs font-semibold uppercase tracking-wider">{name}</p>
                </Link>
              ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* =========================== CHEF'S SPECIALS ========================= */
export function ChefSection() {
  const { data, loading, error, reload } = useFetch('/foods?chefSpecial=true&limit=4');
  const items = data || [];

  return (
    <section className="relative overflow-hidden bg-dark-gradient text-cream">
      <div className="texture-dots absolute inset-0 opacity-20" />
      <div className="container-x relative section-pad">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="eyebrow">From the pass</span>
            <h2 className="mt-4 font-display text-4xl font-bold leading-tight md:text-5xl">
              Chef Arjun’s <span className="text-gold-gradient">Specials</span>
            </h2>
            <p className="mt-5 max-w-md text-cream/65 leading-relaxed">
              A rotating selection of dishes plated only when the season is right — smoked, slow-cooked and finished
              table-side. Limited portions each service.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/menu?chefSpecial=true" className="btn-gold">
                Taste the specials <ArrowRight size={15} />
              </Link>
              <Link to="/about" className="btn-outline-light">
                Meet the chef
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-cream/10 pt-8">
              {[
                { n: '16+', l: 'Years plating' },
                { n: '4', l: 'Chef awards' },
                { n: '38', l: 'Seasonal dishes' },
              ].map((s) => (
                <div key={s.l}>
                  <p className="font-display text-3xl font-bold text-saffron">{s.n}</p>
                  <p className="mt-1 text-xs uppercase tracking-wider text-cream/50">{s.l}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            {error ? (
              <ErrorState message={error.message} onRetry={reload} />
            ) : loading ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-56 w-full rounded-3xl bg-cream/10" />
                ))}
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                {items.map((f, i) => (
                  <div key={f._id} className="animate-fade-in-up" style={{ animationDelay: `${i * 70}ms` }}>
                    <ChefCard food={f} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function ChefCard({ food }) {
  return (
    <Link
      to={`/menu/${food.slug}`}
      className="group relative block h-56 overflow-hidden rounded-3xl ring-1 ring-cream/10 transition hover:ring-saffron"
    >
      <LazyImage src={food.image} alt={food.name} fallbackLabel={food.name} className="h-full w-full" imgClassName="transition duration-700 group-hover:scale-110" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5">
        <div className="flex items-center gap-2">
          <VegBadge isVeg={food.isVeg} />
          <StarRating value={food.rating} count={food.numReviews} size={12} />
        </div>
        <h3 className="mt-1.5 font-display text-lg font-bold text-cream">{food.name}</h3>
        <div className="mt-1 flex items-center justify-between">
          <span className="font-display text-lg font-bold text-saffron">{inr(food.discountedPrice || food.price)}</span>
          <span className="text-xs font-semibold text-cream/60 transition group-hover:text-saffron">View dish →</span>
        </div>
      </div>
    </Link>
  );
}

/* ========================= MEAL-TIME HIGHLIGHTS ====================== */
const MEALS = [
  {
    title: 'Breakfast',
    time: '8:00 AM – 11:00 AM',
    copy: 'Eggs done twelve ways, steamed idlis, buttered toast stacks and single-origin filter coffee.',
    image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=900&q=80',
    to: '/menu?category=breakfast',
  },
  {
    title: 'Lunch',
    time: '12:00 PM – 3:30 PM',
    copy: 'The office favourite — thalis, biryanis and quick grills served fast, plated beautifully.',
    image: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80',
    to: '/menu?category=rice-and-biryani',
  },
  {
    title: 'Dinner',
    time: '7:00 PM – 11:30 PM',
    copy: 'Candles, slow courses and our full à la carte menu — the way the table was meant to be set.',
    image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=80',
    to: '/menu?category=main-course',
  },
];

export function HighlightsSection() {
  return (
    <section className="container-x section-pad">
      <SectionHeading
        eyebrow="All day, every day"
        title="Breakfast, Lunch & Dinner"
        subtitle="Three kitchens of mood — pick your moment and we’ll set the table."
      />
      <div className="grid gap-6 md:grid-cols-3">
        {MEALS.map((m, i) => (
          <Link
            key={m.title}
            to={m.to}
            className="group relative h-[420px] animate-fade-in-up overflow-hidden rounded-3xl"
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <LazyImage src={m.image} alt={m.title} fallbackLabel={m.title} className="h-full w-full" imgClassName="transition duration-700 group-hover:scale-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-6">
              <span className="mb-2 flex w-fit items-center gap-1.5 rounded-full bg-saffron px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink">
                <Clock size={11} /> {m.time}
              </span>
              <h3 className="font-display text-3xl font-bold text-cream">{m.title}</h3>
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-cream/70">{m.copy}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-saffron opacity-0 transition group-hover:opacity-100">
                Explore the menu <ArrowRight size={14} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ============================ BEST SELLERS =========================== */
export function BestsellersSection() {
  const { data, loading, error, reload } = useFetch('/foods?bestseller=true&sort=popularity&limit=8');
  const items = data || [];
  const scroller = useRef(null);

  const scroll = (dir) => scroller.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });

  return (
    <section className="bg-card2 section-pad">
      <div className="container-x">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="eyebrow">Most ordered</span>
            <h2 className="section-title mt-4">Best Sellers</h2>
            <p className="mt-3 max-w-xl text-muted">What 50,000+ guests keep coming back for.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => scroll(-1)} aria-label="Scroll left" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-muted transition hover:border-saffron hover:text-fg">
              <ChevronLeft size={18} />
            </button>
            <button onClick={() => scroll(1)} aria-label="Scroll right" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-muted transition hover:border-saffron hover:text-fg">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : loading ? (
          <CardSkeleton count={4} />
        ) : (
          <div ref={scroller} className="-mx-1 flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {items.map((f) => (
              <div key={f._id} className="w-[280px] shrink-0 snap-start sm:w-[300px]">
                <FoodCard food={f} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================== OFFERS =============================== */
export function OffersSection() {
  const { data, loading } = useFetch('/content/banners');
  const banners = (data || []).filter((b) => b.active !== false).slice(0, 3);

  if (loading) {
    return (
      <section className="container-x pb-6">
        <div className="grid gap-6 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-3xl" />
          ))}
        </div>
      </section>
    );
  }
  if (!banners.length) return null;

  const tones = ['bg-wine-gradient', 'bg-dark-gradient', 'bg-gold-gradient'];
  const textTones = ['text-cream', 'text-cream', 'text-ink'];

  return (
    <section className="container-x pb-16 md:pb-24">
      <div className="grid gap-6 md:grid-cols-3">
        {banners.map((b, i) => (
          <div
            key={b._id}
            className={cn(
              'relative flex h-44 animate-fade-in-up flex-col justify-between overflow-hidden rounded-3xl p-6 shadow-card',
              tones[i % 3]
            )}
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className={cn('text-[11px] font-bold uppercase tracking-[0.2em] opacity-80', textTones[i % 3])}>
              {b.type === 'offer' ? 'Limited offer' : b.type === 'event' ? 'Celebrations' : 'Just for you'}
            </div>
            <div>
              <h3 className={cn('font-display text-xl font-bold leading-snug', textTones[i % 3])}>{b.title}</h3>
              {b.subtitle && <p className={cn('mt-1 line-clamp-2 text-sm opacity-80', textTones[i % 3])}>{b.subtitle}</p>}
            </div>
            <div className="flex items-center justify-between">
              {b.code ? (
                <span className={cn('rounded-lg border border-dashed px-3 py-1.5 text-xs font-bold tracking-wider', textTones[i % 3], i % 3 === 2 ? 'border-ink/40' : 'border-cream/40')}>
                  {b.code}
                </span>
              ) : (
                <span />
              )}
              <Link
                to={b.link || '/menu'}
                className={cn(
                  'rounded-full px-4 py-2 text-xs font-bold transition hover:scale-105',
                  i % 3 === 2 ? 'bg-ink text-cream' : 'bg-cream text-ink'
                )}
              >
                {b.cta || 'Grab offer →'}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* =========================== CELEBRATIONS ============================ */
export function CelebrationsSection() {
  return (
    <section className="relative overflow-hidden bg-ink text-cream">
      <div className="grid lg:grid-cols-2">
        <div className="relative h-[380px] lg:h-auto lg:min-h-[560px]">
          <LazyImage
            src="https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=80"
            alt="Birthday celebration at The Saffron Table"
            fallbackLabel="Birthday celebrations"
            className="absolute inset-0 h-full w-full"
            imgClassName="opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ink/40 via-transparent to-ink lg:to-ink" />
        </div>

        <div className="flex items-center px-6 py-16 md:px-14">
          <div className="max-w-xl">
            <span className="eyebrow">Make it unforgettable</span>
            <h2 className="mt-4 font-display text-4xl font-bold leading-tight md:text-5xl">
              Birthdays & Anniversaries, <span className="text-gold-gradient">planned to the last candle</span>
            </h2>
            <p className="mt-5 text-cream/65 leading-relaxed">
              Custom décor, a dedicated celebration host, chef-curated menus and a cake that tastes as good as it looks.
              Tell us the occasion — we’ll handle the rest, from the first invite to the last toast.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                { icon: PartyPopper, title: 'Birthday Parties', copy: 'Balloons, cake & a private corner' },
                { icon: CalendarHeart, title: 'Anniversary Dinners', copy: 'Rose petals, wine & live music' },
                { icon: Wine, title: 'Romantic Evenings', copy: 'Candle-lit table for two' },
                { icon: ChefHat, title: 'Chef’s Tasting Menu', copy: '7 courses, paired perfectly' },
              ].map((f) => (
                <div key={f.title} className="flex items-start gap-3 rounded-2xl border border-cream/10 bg-cream/[0.04] p-4 transition hover:border-saffron/50">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-saffron/15 text-saffron">
                    <f.icon size={16} />
                  </span>
                  <div>
                    <p className="text-sm font-bold">{f.title}</p>
                    <p className="mt-0.5 text-xs text-cream/55">{f.copy}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/events" className="btn-gold">
                Book a celebration <ArrowRight size={15} />
              </Link>
              <Link to="/reservations" className="btn-outline-light">
                Reserve a table
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ========================== EVENT PACKAGES =========================== */
export function EventsPreviewSection() {
  const { data, loading, error, reload } = useFetch('/events/packages?active=true');
  const packages = (data || []).filter((p) => p.popular).slice(0, 3);
  const fallback = (data || []).slice(0, 3);
  const list = packages.length ? packages : fallback;

  return (
    <section className="container-x section-pad">
      <SectionHeading
        eyebrow="Celebrations & events"
        title="Event Packages"
        subtitle="Thoughtfully bundled décor, menus and service for every kind of gathering."
        action={
          <Link to="/events" className="btn-outline btn-sm">
            All packages <ArrowRight size={14} />
          </Link>
        }
      />
      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : loading ? (
        <CardSkeleton count={3} />
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {list.map((p, i) => (
            <div key={p._id} className="card card-hover flex animate-fade-in-up flex-col overflow-hidden" style={{ animationDelay: `${i * 80}ms` }}>
              <LazyImage src={p.image} alt={p.name} fallbackLabel={p.name} className="h-48 w-full" />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="badge bg-saffron/15 text-saffron-700">{p.guests} guests incl.</span>
                  {p.popular && <span className="badge bg-wine text-cream">Popular</span>}
                </div>
                <h3 className="mt-3 font-display text-xl font-bold text-fg">{p.name}</h3>
                <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted">{p.description}</p>
                <div className="mt-4 flex items-end justify-between border-t border-line pt-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-muted">Starting at</p>
                    <p className="font-display text-2xl font-bold text-fg">{inr(p.price)}</p>
                  </div>
                  <Link to={`/events?package=${p.slug}`} className="btn-gold btn-sm">
                    Book now
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ============================= GALLERY =============================== */
export function GalleryStrip() {
  const { data, loading } = useFetch('/content/gallery?limit=6');
  const items = (data || []).slice(0, 6);

  return (
    <section className="bg-card2 section-pad">
      <div className="container-x">
        <SectionHeading
          eyebrow="Inside the room"
          title="Our Ambience"
          subtitle="Marble, mahogany and low golden light — designed for long, unhurried evenings."
          action={
            <Link to="/gallery" className="btn-outline btn-sm">
              Open gallery <ArrowRight size={14} />
            </Link>
          }
        />
        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className={cn('w-full rounded-2xl', i === 0 || i === 5 ? 'h-64' : 'h-40')} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {items.map((g, i) => (
              <Link
                key={g._id}
                to="/gallery"
                className={cn(
                  'group relative animate-fade-in-up overflow-hidden rounded-2xl',
                  i === 0 || i === 5 ? 'h-64 md:row-span-2 md:h-full md:min-h-[340px]' : 'h-40 md:h-[164px]'
                )}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <LazyImage src={g.image} alt={g.title} fallbackLabel={g.title} className="h-full w-full" imgClassName="transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 flex items-end bg-gradient-to-t from-ink/80 to-transparent p-4 opacity-0 transition group-hover:opacity-100">
                  <p className="text-sm font-semibold text-cream">{g.title}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* =========================== TESTIMONIALS ============================ */
export function TestimonialsSection() {
  const { data, loading, error, reload } = useFetch('/content/testimonials?featured=true');
  const items = (data || []).slice(0, 6);

  return (
    <section className="container-x section-pad">
      <SectionHeading
        eyebrow="Guest stories"
        title="What Our Guests Say"
        subtitle="4.8 average across 2,400+ reviews — here are a few of them."
      />
      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : loading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-56 w-full rounded-3xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {items.slice(0, 3).map((t, i) => (
            <figure
              key={t._id}
              className="card relative flex animate-fade-in-up flex-col p-7"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <Quote size={34} className="absolute right-6 top-6 text-saffron/25" fill="currentColor" />
              <StarRating value={t.rating} size={15} />
              <blockquote className="mt-4 flex-1 font-accent text-lg italic leading-relaxed text-fg">
                “{t.comment}”
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold-gradient text-sm font-bold text-ink">
                  {(t.name || '?').charAt(0)}
                </span>
                <div>
                  <p className="text-sm font-bold text-fg">{t.name}</p>
                  <p className="text-xs text-muted">{t.role || 'Verified guest'}</p>
                </div>
                <span className="ml-auto flex items-center gap-0.5 text-xs font-bold text-leaf">
                  <Star size={12} fill="currentColor" /> Verified
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}

/* ========================= HOURS + LOCATION ========================== */
export function HoursLocationSection() {
  const { settings } = useSettings();
  const hours = settings.openingHours?.length
    ? settings.openingHours
    : [
        { day: 'Monday – Thursday', open: '11:30 AM', close: '11:00 PM' },
        { day: 'Friday – Saturday', open: '11:00 AM', close: '12:30 AM' },
        { day: 'Sunday', open: '8:00 AM', close: '12:30 AM' },
      ];
  const a = settings.address || {};
  const mapSrc =
    settings.mapEmbedUrl ||
    `https://www.google.com/maps?q=Banjara+Hills,+Hyderabad&output=embed`;

  return (
    <section className="relative overflow-hidden bg-dark-gradient text-cream">
      <div className="container-x grid gap-12 py-16 md:py-24 lg:grid-cols-2">
        <div>
          <span className="eyebrow">Plan your visit</span>
          <h2 className="mt-4 font-display text-4xl font-bold md:text-5xl">Hours & Location</h2>

          <ul className="mt-8 space-y-3.5">
            {hours.map((h, i) => (
              <li key={i} className="flex items-center justify-between gap-4 border-b border-cream/10 pb-3.5 text-sm">
                <span className="text-cream/60">{h.day}</span>
                <span className="font-semibold text-cream">
                  {h.closed ? 'Closed' : `${h.open} – ${h.close}`}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-8 space-y-3 text-sm text-cream/70">
            <p className="flex items-start gap-3">
              <MapPin size={17} className="mt-0.5 shrink-0 text-saffron" />
              {a.line1}, {a.line2 && <>{a.line2},</>} {a.city} {a.zip}
            </p>
            <p className="flex items-center gap-3">
              <Phone size={17} className="shrink-0 text-saffron" />
              <a href={`tel:${settings.phone?.replace(/\s/g, '')}`} className="hover:text-saffron">
                {settings.phone}
              </a>
            </p>
            <p className="flex items-center gap-3">
              <Clock size={17} className="shrink-0 text-saffron" />
              Kitchen closes 30 minutes before closing time
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/reservations" className="btn-gold">
              Book a table
            </Link>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.line1} ${a.city}`)}`}
              target="_blank"
              rel="noreferrer"
              className="btn-outline-light"
            >
              Get directions
            </a>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl ring-1 ring-cream/15">
          <iframe
            title="Restaurant location map"
            src={mapSrc}
            className="h-[380px] w-full grayscale-[0.2]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
}
