import { Link } from 'react-router-dom';
import {
  Leaf, Sprout, Sun, UtensilsCrossed, ChefHat, Award, Heart, Clock, Sparkles,
  ShieldCheck, Smile, Wine, Cookie, Star, Quote,
} from 'lucide-react';
import { PageHero, SectionHeading } from '../components/ui/headings';
import { LazyImage } from '../components/ui/LazyImage';
import { StarRating } from '../components/ui/StarRating';
import { CardSkeleton, EmptyState } from '../components/ui/feedback';
import useFetch from '../hooks/useFetch';

const IMG = {
  hero: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1800&q=80',
  story: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=80',
  ambience: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1600&q=80',
  chef: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=900&q=80',
  plate: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1000&q=80',
};

const TEAM = [
  { name: 'Chef Arjun Menon', role: 'Executive Chef & Co-Founder', bio: '16 years plating Kerala tradition with French rigour.', img: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=600&q=80' },
  { name: 'Rhea Kapoor', role: 'Pastry Chef', bio: 'Award-winning in-house baker; our cakes sell out nightly.', img: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80' },
  { name: 'Kabir Shah', role: 'Mixologist', bio: 'Crafts the mocktails and cocktails with house-made syrups.', img: 'https://images.unsplash.com/photo-1530268729831-4b0b9e170218?auto=format&fit=crop&w=600&q=80' },
  { name: 'Sunita Rao', role: 'Maître D’', bio: 'Your table, always perfectly set. 14 years of grace under pressure.', img: 'https://images.unsplash.com/photo-1594744803329-e58b31de8bf5?auto=format&fit=crop&w=600&q=80' },
];

const AWARDS = [
  { year: '2015', title: 'Best Regional Kitchen', note: 'South Indian Culinary Circle' },
  { year: '2018', title: 'Times Food Awards', note: 'Best Fine-Dining Restaurant, Telangana' },
  { year: '2021', title: 'Dinesafe Excellence', note: 'Food safety & hygiene certification' },
  { year: '2023', title: 'Guests’ Choice Gold', note: '4.8★ across 2,400+ verified reviews' },
  { year: '2024', title: 'Chef of the Year', note: 'Chef Arjun Menon — finalist nationally' },
];

export default function About() {
  const { data: gallery, loading: gLoading } = useFetch('/content/gallery?limit=6');

  return (
    <>
      <PageHero
        eyebrow="Est. 2012 · Banjara Hills, Hyderabad"
        title={<>Slow food. Long tables.<br /><span className="text-gold-gradient">Long memories.</span></>}
        subtitle="Twelve years of sourcing the season, firing the grill and pulling long meals into short ones. This is The Saffron Table."
        image={IMG.hero}
        breadcrumbs={[{ to: '/', label: 'Home' }, { label: 'About Us' }]}
      >
        <Link to="/reservations" className="btn-gold">Reserve a table</Link>
        <Link to="/menu" className="btn-outline-light">View the menu</Link>
      </PageHero>

      {/* Story */}
      <section className="container-x section-pad">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="eyebrow">Our story</span>
            <h2 className="section-title mt-4">A kitchen built on patience, not speed.</h2>
            <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-muted">
              <p>
                The Saffron Table began in 2012 as a ninety-seat bistro in the heart of Banjara Hills, founded by
                Chef Arjun Menon — a Kerala native who apprenticed under three-starred kitchens in Paris — and a
                restaurateur determined to prove Indian cuisine could be both reverent and relaxed.
              </p>
              <p>
                We never bought pre-made anything. We have hands-shaped pizzas, an in-house patisserie, our own
                pickle cellar, a 10,000-litre fish tank, and a farmer’s market round-up every morning. Our house
                biryani has been the same recipe since day one; so has our saffron.
              </p>
              <blockquote className="border-l-2 border-saffron pl-4 font-accent text-lg italic text-fg">
                “We don’t cook to impress. We cook to remember.” <span className="not-italic text-sm font-sans text-muted">— Chef Arjun</span>
              </blockquote>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <LazyImage src={IMG.story} alt="Dining hall" className="mt-8 h-72 rounded-3xl" />
            <LazyImage src={IMG.plate} alt="Chef plating" className="h-72 rounded-3xl" />
            <LazyImage src={IMG.ambience} alt="Ambience" className="h-48 rounded-3xl" />
            <LazyImage src={IMG.chef} alt="Chef" className="mt-[-3rem] h-48 rounded-3xl" />
          </div>
        </div>
      </section>

      {/* Mission / vision / values */}
      <section className="bg-card2 section-pad">
        <div className="container-x grid gap-6 md:grid-cols-3">
          {[
            { icon: Sparkles, title: 'Our Mission', body: 'To turn every meal into a moment worth keeping — honest ingredients, flawless service, unforgettable celebrations.' },
            { icon: Sun, title: 'Our Vision', body: 'A dining room where India’s kitchens sit beside the world’s, where a stranger leaves a friend, and families make anniversaries here.' },
            { icon: Heart, title: 'Our Values', body: 'Respect for the farmer, the chef, the guest. Zero compromise on safety. Always say hello by name when we know it.' },
          ].map((m, i) => (
            <div key={m.title} className="card card-hover animate-fade-in-up p-8" style={{ animationDelay: `${i * 80}ms` }}>
              <div className="mb-5 flex h-13 w-13 items-center justify-center rounded-2xl bg-gold-gradient p-3.5 text-ink"><m.icon size={24} /></div>
              <h3 className="font-display text-2xl font-bold text-fg">{m.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{m.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Chef */}
      <section className="container-x section-pad">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <LazyImage src={IMG.chef} alt="Chef Arjun Menon" className="aspect-[4/5] w-full rounded-[2rem]" />
          </div>
          <div className="lg:col-span-7">
            <span className="eyebrow">Meet your chef</span>
            <h2 className="section-title mt-4">Chef Arjun Menon</h2>
            <p className="mt-5 text-[15px] leading-relaxed text-muted">
              Executive Chef and co-founder. Sixteen years from Kerala coastal kitchens to three-starred Paris to his
              own pass here in Hyderabad. Chef Arjun plates breakfast at 7 AM and closes service personally whenever
              he can. His signature is <em>restraint</em>: one star ingredient, perfectly treated.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {['Chef of the Year 2024 finalist', 'Trained in Kerala & Paris', 'Personal kitchen visits', 'Seasonal 38-dish tasting menu'].map((t) => (
                <span key={t} className="flex items-center gap-2.5 rounded-xl border border-line bg-card px-4 py-3 text-sm font-medium text-fg">
                  <ChefHat size={15} className="shrink-0 text-saffron" /> {t}
                </span>
              ))}
            </div>
            <Link to="/menu?chefSpecial=true" className="btn-gold mt-7">Taste his specials</Link>
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="bg-dark-gradient text-cream section-pad">
        <div className="container-x">
          <SectionHeading eyebrow="The brigade" title="The team behind your table" subtitle="The people who cook, mix, bake and seat you." className="[&_.section-title]:text-cream [&_p]:text-cream/60" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM.map((m, i) => (
              <div key={m.name} className="animate-fade-in-up overflow-hidden rounded-3xl border border-cream/10 bg-cream/[0.04]" style={{ animationDelay: `${i * 70}ms` }}>
                <LazyImage src={m.img} alt={m.name} className="aspect-square w-full" />
                <div className="p-5">
                  <h3 className="font-display text-lg font-bold">{m.name}</h3>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wider text-saffron">{m.role}</p>
                  <p className="mt-2 text-sm text-cream/60">{m.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ambience */}
      <section className="relative isolate overflow-hidden">
        <LazyImage src={IMG.ambience} alt="Ambience" className="absolute inset-0 -z-10 h-full w-full" imgClassName="opacity-50" />
        <div className="absolute inset-0 -z-10 bg-ink/75" />
        <div className="container-x py-20 text-center text-cream">
          <span className="eyebrow">The room</span>
          <h2 className="mx-auto mt-4 max-w-3xl font-display text-4xl font-bold md:text-5xl">Mahogany, brass, low golden light.</h2>
          <div className="mx-auto mt-10 grid max-w-3xl grid-cols-3 gap-4">
            {[{ n: '140', l: 'seats' }, { n: '2', l: 'private rooms' }, { n: 'Fri–Sat', l: 'live music' }].map((s) => (
              <div key={s.l} className="rounded-2xl border border-cream/15 bg-cream/[0.06] py-5">
                <p className="font-display text-3xl font-bold text-saffron">{s.n}</p>
                <p className="mt-1 text-xs uppercase tracking-wider text-cream/55">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quality */}
      <section className="container-x section-pad">
        <SectionHeading eyebrow="No shortcuts" title="Food quality & ingredients" subtitle="What lands on your plate starts with a farmer, a vendor or a bakery." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Leaf, t: 'Daily market sourcing', b: 'Ordered the night before, delivered at dawn from local farms.' },
            { icon: Sprout, t: 'No artificial anything', b: 'No colours, no flavour enhancers. Real butter, real cream.' },
            { icon: ShieldCheck, t: 'Separate veg kitchen', b: 'Vegetarian dishes are prepared in a separate zone with separate utensils.' },
            { icon: Wine, t: 'In-house marinades & spices', b: 'Whole-spice blends ground weekly. Our saffron is Kashmiri Mongra.' },
            { icon: Cookie, t: 'In-house patisserie', b: 'Cakes, desserts and breads baked on site, every day.' },
            { icon: UtensilsCrossed, t: 'Cold-pressed & filtered', b: 'No reused oil; filtered water; sourced, ethical seafood.' },
          ].map((q, i) => (
            <div key={q.t} className="card card-hover animate-fade-in-up flex gap-4 p-5" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-saffron/12 text-saffron"><q.icon size={19} /></div>
              <div>
                <p className="font-display text-base font-bold text-fg">{q.t}</p>
                <p className="mt-1 text-sm text-muted">{q.b}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Why visit */}
      <section className="bg-card2 section-pad">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <div>
            <span className="eyebrow">Why visit</span>
            <h2 className="section-title mt-4">Five reasons you’ll come back.</h2>
            <p className="mt-4 text-muted">It’s not just the food. It’s how it feels.</p>
          </div>
          <ol className="space-y-4">
            {[
              'A kitchen you can watch working from the pass.',
              'One menu for every appetite — veg, halal, gluten-free, kids.',
              'Friends-first service. No upselling, no rushing dessert.',
              'Rooms, garden, rooftop — pick your kind of evening.',
              'Same great food, ordered to your table or taken home.',
            ].map((r, i) => (
              <li key={i} className="flex items-start gap-4 rounded-2xl border border-line bg-card p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-gradient font-display text-sm font-bold text-ink">{i + 1}</span>
                <span className="text-sm font-medium leading-relaxed text-fg">{r}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Awards */}
      <section className="container-x section-pad">
        <SectionHeading eyebrow="Recognition" title="Awards & achievements" />
        <ol className="relative mx-auto max-w-3xl">
          <span className="absolute bottom-2 left-[15px] top-2 w-px bg-line" />
          {AWARDS.map((a, i) => (
            <li key={a.title} className="relative animate-fade-in-up pb-8 pl-12" style={{ animationDelay: `${i * 70}ms` }}>
              <span className="absolute left-0 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-gold-gradient text-ink"><Award size={15} /></span>
              <span className="text-xs font-bold uppercase tracking-widest text-saffron-500">{a.year}</span>
              <h3 className="mt-1 font-display text-xl font-bold text-fg">{a.title}</h3>
              <p className="text-sm text-muted">{a.note}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Gallery teaser */}
      <section className="bg-card2 section-pad">
        <div className="container-x">
          <SectionHeading
            eyebrow="Inside"
            title="A taste of the table"
            action={<Link to="/gallery" className="btn-outline btn-sm">Full gallery</Link>}
          />
          {gLoading ? (
            <CardSkeleton count={6} />
          ) : (gallery?.length || 0) === 0 ? (
            <EmptyState title="No photos yet" subtitle="Check back soon." />
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {gallery.slice(0, 6).map((g) => (
                <LazyImage key={g._id} src={g.image} alt={g.title} fallbackLabel={g.title} className="aspect-[4/3] w-full rounded-2xl transition hover:scale-[1.01]" />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="container-x pb-16">
        <div className="rounded-[2rem] bg-wine-gradient px-8 py-12 text-center text-cream md:px-14">
          <Star size={28} className="mx-auto text-saffron" fill="currentColor" />
          <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl font-bold md:text-4xl">The table is set. Come sit a while.</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/reservations" className="btn-gold btn-lg">Reserve a table</Link>
            <Link to="/order" className="btn-outline-light btn-lg">Order online</Link>
            <Link to="/events" className="btn-outline-light btn-lg">Celebrate with us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
