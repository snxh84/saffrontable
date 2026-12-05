import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search, SlidersHorizontal, X, Star, Flame, Award, Leaf, Clock, ArrowDownUp, SearchX, LayoutGrid, Rows3,
} from 'lucide-react';
import { PageHero, SectionHeading } from '../components/ui/headings';
import { FoodCard } from '../components/menu/FoodCard';
import { CardSkeleton, ErrorState, EmptyState, Spinner } from '../components/ui/feedback';
import { Chip, Pagination } from '../components/ui/controls';
import { LazyImage } from '../components/ui/LazyImage';
import { Drawer } from '../components/ui/Modal';
import useFetch from '../hooks/useFetch';
import api from '../api/client';
import { inr, cn } from '../utils/format';

const SORTS = [
  { value: 'popularity', label: 'Popularity' },
  { value: 'rating', label: 'Top rated' },
  { value: 'price_asc', label: 'Price: low → high' },
  { value: 'price_desc', label: 'Price: high → low' },
  { value: 'newest', label: 'Newest' },
  { value: 'name', label: 'A – Z' },
];

const PRICE_BANDS = [
  { label: 'Under ₹150', min: 0, max: 150 },
  { label: '₹150 – ₹300', min: 150, max: 300 },
  { label: '₹300 – ₹500', min: 300, max: 500 },
  { label: '₹500 & above', min: 500, max: 100000 },
];

export default function MenuPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [query, setQuery] = useState(params.get('search') || '');
  const [suggestions, setSuggestions] = useState([]);
  const [showSug, setShowSug] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [view, setView] = useState('grid');
  const [debounced, setDebounced] = useState('');
  const sugRef = useRef(null);

  const category = params.get('category') || 'all';
  const veg = params.get('veg') === 'true';
  const bestseller = params.get('bestseller') === 'true';
  const chefSpecial = params.get('chefSpecial') === 'true';
  const available = params.get('available') === 'true';
  const minRating = Number(params.get('minRating') || 0);
  const band = Number(params.get('band') ?? -1);
  const sort = params.get('sort') || 'popularity';

  /* ------------------------- URL param helpers ------------------------- */
  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value === null || value === undefined || value === '' || value === 'all' || value === false) next.delete(key);
    else next.set(key, String(value));
    setParams(next, { replace: true });
    setPage(1);
  };

  const toggleBool = (key, current) => setParam(key, !current ? 'true' : null);

  const clearFilters = () => {
    setParams(new URLSearchParams(), { replace: true });
    setSearch('');
    setQuery('');
    setPage(1);
  };

  const activeCount =
    (category !== 'all' ? 1 : 0) + (veg ? 1 : 0) + (bestseller ? 1 : 0) + (chefSpecial ? 1 : 0) +
    (available ? 1 : 0) + (minRating ? 1 : 0) + (band >= 0 ? 1 : 0) + (query ? 1 : 0);

  /* --------------------------- search box ------------------------------ */
  useEffect(() => {
    const id = setTimeout(() => setDebounced(search.trim()), 320);
    return () => clearTimeout(id);
  }, [search]);

  useEffect(() => {
    if (debounced) setParam('search', debounced);
    else if (params.get('search')) setParam('search', null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  useEffect(() => {
    const onClick = (e) => {
      if (sugRef.current && !sugRef.current.contains(e.target)) setShowSug(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  /* suggestions (debounced fetch) */
  useEffect(() => {
    if (!search.trim() || search.trim().length < 2) {
      setSuggestions([]);
      return undefined;
    }
    const ctrl = new AbortController();
    const id = setTimeout(async () => {
      try {
        const res = await api.get(`/foods/suggestions?q=${encodeURIComponent(search.trim())}`, { signal: ctrl.signal });
        const json = res.data;
        if (json.success) setSuggestions(json.data || []);
      } catch {
        /* ignore aborts */
      }
    }, 250);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [search]);

  /* ----------------------------- data ---------------------------------- */
  const { data: categories } = useFetch('/categories');

  const foodQuery = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), limit: '12', sort });
    if (query) p.set('search', query);
    if (category !== 'all') p.set('category', category);
    if (veg) p.set('veg', 'true');
    if (bestseller) p.set('bestseller', 'true');
    if (chefSpecial) p.set('chefSpecial', 'true');
    if (available) p.set('available', 'true');
    if (minRating) p.set('minRating', String(minRating));
    if (band >= 0) {
      p.set('minPrice', String(PRICE_BANDS[band].min));
      p.set('maxPrice', String(PRICE_BANDS[band].max));
    }
    return `/foods?${p.toString()}`;
  }, [page, sort, query, category, veg, bestseller, chefSpecial, available, minRating, band]);

  const { data: foods, meta, loading, error, reload } = useFetch(foodQuery);

  /* scroll to top on page change */
  useEffect(() => {
    if (page > 1) window.scrollTo({ top: 320, behavior: 'smooth' });
  }, [page]);

  /* --------------------------- filter panel ---------------------------- */
  const FilterPanel = (
    <div className="space-y-7">
      <FilterGroup title="Dietary">
        <div className="flex flex-wrap gap-2">
          <Chip active={!veg && category === 'all' && !params.get('diet')} onClick={() => setParam('veg', null)}>
            All
          </Chip>
          <Chip active={veg} onClick={() => setParam('veg', veg ? null : 'true')} icon={Leaf}>
            Pure Veg
          </Chip>
          <Chip active={params.get('diet') === 'nonveg'} onClick={() => { const n = new URLSearchParams(params); n.set('veg', 'false'); n.set('diet', 'nonveg'); setParams(n); setPage(1); }} icon={Flame}>
            Non-Veg
          </Chip>
        </div>
        {params.get('veg') === 'false' && (
          <p className="mt-2 text-xs text-muted">Showing non-vegetarian dishes only.</p>
        )}
      </FilterGroup>

      <FilterGroup title="Price">
        <div className="space-y-2">
          {PRICE_BANDS.map((b, i) => (
            <button
              key={b.label}
              onClick={() => setParam('band', band === i ? null : String(i))}
              className={cn(
                'flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition',
                band === i ? 'border-saffron bg-saffron/10 font-semibold text-fg' : 'border-line bg-card text-muted hover:border-saffron/50'
              )}
            >
              {b.label}
              {band === i && <X size={13} />}
            </button>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Rating">
        <div className="space-y-2">
          {[4.5, 4, 3.5].map((r) => (
            <button
              key={r}
              onClick={() => setParam('minRating', minRating === r ? null : String(r))}
              className={cn(
                'flex w-full items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm transition',
                minRating === r ? 'border-saffron bg-saffron/10 font-semibold text-fg' : 'border-line bg-card text-muted hover:border-saffron/50'
              )}
            >
              <Star size={14} className="fill-saffron text-saffron" /> {r}+ stars
            </button>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Preferences">
        <div className="space-y-2">
          <ToggleRow icon={Award} label="Bestsellers only" active={bestseller} onClick={() => toggleBool('bestseller', bestseller)} />
          <ToggleRow icon={Flame} label="Chef’s specials" active={chefSpecial} onClick={() => toggleBool('chefSpecial', chefSpecial)} />
          <ToggleRow icon={Clock} label="Available now" active={available} onClick={() => toggleBool('available', available)} />
        </div>
      </FilterGroup>

      {activeCount > 0 && (
        <button onClick={clearFilters} className="btn-outline btn-sm w-full">
          <X size={14} /> Clear all filters ({activeCount})
        </button>
      )}
    </div>
  );

  return (
    <>
      <PageHero
        compact
        eyebrow="160+ dishes · 30 kitchens"
        title="Our Menu"
        subtitle="Filter by mood, diet and budget — every dish is cooked to order."
        image="https://images.unsplash.com/photo-1493770348161-369560ae357d?auto=format&fit=crop&w=1800&q=80"
        breadcrumbs={[{ to: '/', label: 'Home' }, { label: 'Menu' }]}
      >
        {/* Search with suggestions */}
        <div className="relative w-full max-w-xl" ref={sugRef}>
          <Search size={17} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setShowSug(true); }}
            onFocus={() => suggestions.length && setShowSug(true)}
            placeholder="Search biryani, pasta, cold coffee…"
            aria-label="Search the menu"
            className="w-full rounded-full border border-cream/25 bg-cream/10 py-4 pl-12 pr-12 text-sm text-cream placeholder:text-cream/45 outline-none backdrop-blur-md transition focus:border-saffron focus:bg-cream/15 focus:ring-4 focus:ring-saffron/20"
          />
          {search && (
            <button
              onClick={() => { setSearch(''); setQuery(''); }}
              aria-label="Clear search"
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full p-1 text-cream/60 hover:text-cream"
            >
              <X size={15} />
            </button>
          )}

          {showSug && suggestions.length > 0 && (
            <div className="absolute inset-x-0 top-[calc(100%+8px)] z-30 animate-slide-down overflow-hidden rounded-2xl border border-line bg-card shadow-card">
              {suggestions.map((s) => (
                <button
                  key={s._id}
                  onClick={() => { setSearch(s.name); setQuery(s.name); setShowSug(false); setPage(1); }}
                  className="flex w-full items-center gap-3 border-b border-line/60 px-4 py-3 text-left transition last:border-0 hover:bg-fg/[0.04]"
                >
                  <LazyImage src={s.image} alt={s.name} fallbackLabel={s.name} className="h-10 w-10 shrink-0 rounded-lg" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-fg">{s.name}</span>
                    <span className="block text-xs text-muted">{s.category?.name || 'Dish'}</span>
                  </span>
                  <span className="text-sm font-bold text-saffron-600">{inr(s.discountedPrice || s.price)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </PageHero>

      {/* Category rail */}
      <div className="sticky top-[68px] z-30 border-b border-line bg-bg/95 backdrop-blur-xl">
        <div className="container-x flex items-center gap-2 overflow-x-auto py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Chip active={category === 'all'} onClick={() => setParam('category', 'all')}>
            All
          </Chip>
          {(categories || []).map((c) => (
            <Chip key={c._id} active={category === c.slug} onClick={() => setParam('category', c.slug)}>
              {c.name}
            </Chip>
          ))}
        </div>
      </div>

      <div className="container-x py-10">
        <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
          {/* Desktop sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-40 rounded-2xl border border-line bg-card p-5">
              <div className="mb-5 flex items-center gap-2 border-b border-line pb-4">
                <SlidersHorizontal size={16} className="text-saffron" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-fg">Filters</h2>
                {activeCount > 0 && <span className="badge ml-auto bg-saffron text-ink">{activeCount}</span>}
              </div>
              {FilterPanel}
            </div>
          </aside>

          {/* Results */}
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">
                {loading ? (
                  <span className="flex items-center gap-2"><Spinner size={14} className="text-saffron" /> Plating your results…</span>
                ) : (
                  <>
                    <strong className="text-fg">{meta?.total ?? foods?.length ?? 0}</strong> dish
                    {(meta?.total ?? 0) !== 1 ? 'es' : ''} found
                    {query && (
                      <>
                        {' '}for “<strong className="text-fg">{query}</strong>”
                      </>
                    )}
                  </>
                )}
              </p>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFiltersOpen(true)}
                  className="btn-outline btn-sm lg:hidden"
                >
                  <SlidersHorizontal size={14} /> Filters {activeCount > 0 && `(${activeCount})`}
                </button>

                <label className="sr-only" htmlFor="sort-select">Sort by</label>
                <select
                  id="sort-select"
                  value={sort}
                  onChange={(e) => setParam('sort', e.target.value === 'popularity' ? null : e.target.value)}
                  className="field cursor-pointer rounded-full py-2 pl-4 pr-9 text-sm"
                >
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>

                <div className="hidden overflow-hidden rounded-full border border-line sm:flex">
                  <button
                    onClick={() => setView('grid')}
                    aria-label="Grid view"
                    className={cn('p-2.5 transition', view === 'grid' ? 'bg-ink text-cream' : 'text-muted hover:text-fg')}
                  >
                    <LayoutGrid size={15} />
                  </button>
                  <button
                    onClick={() => setView('list')}
                    aria-label="List view"
                    className={cn('p-2.5 transition', view === 'list' ? 'bg-ink text-cream' : 'text-muted hover:text-fg')}
                  >
                    <Rows3 size={15} />
                  </button>
                </div>
              </div>
            </div>

            {activeCount > 0 && (
              <div className="mb-5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">Active:</span>
                {query && <ActiveTag label={`“${query}”`} onClear={() => { setSearch(''); setQuery(''); }} />}
                {category !== 'all' && (
                  <ActiveTag
                    label={categories?.find((c) => c.slug === category)?.name || category}
                    onClear={() => setParam('category', 'all')}
                  />
                )}
                {veg && <ActiveTag label="Veg" onClear={() => setParam('veg', null)} />}
                {params.get('veg') === 'false' && <ActiveTag label="Non-veg" onClear={() => setParam('veg', null)} />}
                {bestseller && <ActiveTag label="Bestseller" onClear={() => toggleBool('bestseller', bestseller)} />}
                {chefSpecial && <ActiveTag label="Chef’s special" onClear={() => toggleBool('chefSpecial', chefSpecial)} />}
                {available && <ActiveTag label="Available now" onClear={() => toggleBool('available', available)} />}
                {minRating > 0 && <ActiveTag label={`${minRating}★ & up`} onClear={() => setParam('minRating', null)} />}
                {band >= 0 && <ActiveTag label={PRICE_BANDS[band].label} onClear={() => setParam('band', null)} />}
                <button onClick={clearFilters} className="text-xs font-bold text-chili hover:underline">
                  Clear all
                </button>
              </div>
            )}

            {error ? (
              <ErrorState message={error.message} onRetry={reload} />
            ) : loading ? (
              <CardSkeleton count={9} />
            ) : !foods?.length ? (
              <EmptyState
                icon={SearchX}
                title="No dishes match your filters"
                subtitle="Try widening the price range or clearing a filter or two."
                action={
                  <button onClick={clearFilters} className="btn-gold btn-sm">
                    Clear all filters
                  </button>
                }
              />
            ) : (
              <div
                className={cn(
                  view === 'grid'
                    ? 'grid gap-6 sm:grid-cols-2 xl:grid-cols-3'
                    : 'flex flex-col gap-4'
                )}
              >
                {foods.map((f, i) => (
                  <div key={f._id} className="animate-fade-in-up" style={{ animationDelay: `${(i % 9) * 45}ms` }}>
                    <FoodCard food={f} compact={view === 'list'} className={view === 'list' ? 'flex-row sm:flex' : ''} />
                  </div>
                ))}
              </div>
            )}

            <Pagination page={meta?.page || 1} pages={meta?.pages || 1} onChange={setPage} />
          </div>
        </div>
      </div>

      {/* Mobile filter drawer */}
      <Drawer open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters" side="left" width="max-w-xs">
        {FilterPanel}
      </Drawer>

      {/* Promo strip */}
      <section className="container-x pb-16">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-dark-gradient px-8 py-10 text-cream md:flex-row">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-saffron">Hungry yet?</span>
            <h3 className="mt-2 font-display text-2xl font-bold">Order in the next 30 minutes — dinner’s on us (well, 10% off).</h3>
            <p className="mt-1.5 text-sm text-cream/60">Use code <strong className="text-saffron">SAFFRON20</strong> at checkout.</p>
          </div>
          <div className="flex gap-3">
            <Link to="/order" className="btn-gold">Order now</Link>
            <Link to="/reservations" className="btn-outline-light">Dine with us</Link>
          </div>
        </div>
      </section>
    </>
  );
}

/* ------------------------------ helpers ------------------------------ */
function FilterGroup({ title, children }) {
  return (
    <div>
      <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-muted">{title}</h3>
      {children}
    </div>
  );
}

function ToggleRow({ icon: Icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      role="switch"
      aria-checked={active}
      className={cn(
        'flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition',
        active ? 'border-saffron bg-saffron/10 font-semibold text-fg' : 'border-line bg-card text-muted hover:border-saffron/50'
      )}
    >
      <span className="flex items-center gap-2">
        <Icon size={14} className={active ? 'text-saffron' : 'text-muted'} /> {label}
      </span>
      <span className={cn('relative h-5 w-9 rounded-full transition', active ? 'bg-saffron' : 'bg-line')}>
        <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all', active ? 'left-[18px]' : 'left-0.5')} />
      </span>
    </button>
  );
}

function ActiveTag({ label, onClear }) {
  return (
    <span className="chip border border-saffron/50 bg-saffron/10 text-fg">
      {label}
      <button onClick={onClear} aria-label={`Remove ${label} filter`} className="ml-1 rounded-full p-0.5 hover:bg-ink/10">
        <X size={12} />
      </button>
    </span>
  );
}
