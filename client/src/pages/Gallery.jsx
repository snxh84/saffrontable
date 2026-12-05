import { useEffect, useMemo, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { PageHero } from '../components/ui/headings';
import { Chip, Pagination } from '../components/ui/controls';
import { CardSkeleton, EmptyState, ErrorState } from '../components/ui/feedback';
import { LazyImage } from '../components/ui/LazyImage';
import useFetch from '../hooks/useFetch';
import { createPortal } from 'react-dom';

const CATEGORIES = [
  { value: 'all', label: 'All' },
  { value: 'interior', label: 'Interiors' },
  { value: 'exterior', label: 'Exteriors' },
  { value: 'food', label: 'Food' },
  { value: 'chef', label: "Chef's Specials" },
  { value: 'birthday', label: 'Birthdays' },
  { value: 'anniversary', label: 'Anniversaries' },
  { value: 'private', label: 'Private Dining' },
  { value: 'event', label: 'Events' },
  { value: 'moments', label: 'Customer Moments' },
];

export default function Gallery() {
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [lightbox, setLightbox] = useState(null); // index

  const url = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), limit: '18' });
    if (category !== 'all') p.set('category', category);
    return `/content/gallery?${p.toString()}`;
  }, [category, page]);

  const { data: items, meta, loading, error, reload } = useFetch(url);

  /* lightbox keyboard nav */
  useEffect(() => {
    if (lightbox === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowRight') setLightbox((i) => (i + 1) % items.length);
      if (e.key === 'ArrowLeft') setLightbox((i) => (i - 1 + items.length) % items.length);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [lightbox, items?.length]);

  const current = lightbox !== null && items ? items[lightbox] : null;

  return (
    <>
      <PageHero
        compact
        eyebrow="A visual table of contents"
        title="Gallery"
        subtitle="Our rooms, our kitchens, our plates — and your celebrations, through the night."
        image="https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1800&q=80"
        breadcrumbs={[{ to: '/', label: 'Home' }, { label: 'Gallery' }]}
      />

      <section className="container-x section-pad pt-10">
        <div className="-mx-4 mb-8 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:flex-wrap md:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {CATEGORIES.map((c) => (
            <div key={c.value} className="snap-start">
              <Chip active={category === c.value} onClick={() => { setCategory(c.value); setPage(1); }}>{c.label}</Chip>
            </div>
          ))}
        </div>

        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton aspect-[4/3] rounded-2xl" />)}
          </div>
        ) : !items?.length ? (
          <EmptyState title="No photos in this category yet" subtitle="Try another filter." action={<button onClick={() => { setCategory('all'); setPage(1); }} className="btn-outline btn-sm">View all</button>} />
        ) : (
          <>
            {/* masonry-ish grid */}
            <div className="columns-2 gap-4 md:columns-3 lg:columns-4 [&>*]:mb-4">
              {items.map((g, i) => (
                <button
                  key={g._id}
                  onClick={() => setLightbox(i)}
                  className="group relative block w-full animate-fade-in-up break-inside-avoid overflow-hidden rounded-2xl ring-1 ring-line transition hover:ring-saffron"
                  style={{ animationDelay: `${(i % 12) * 45}ms` }}
                >
                  <LazyImage src={g.image} alt={g.title} fallbackLabel={g.title} className="h-auto min-h-[140px] w-full" imgClassName="!h-auto !object-cover" />
                  <div className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-ink/85 via-ink/10 to-transparent p-4 opacity-0 transition duration-300 group-hover:opacity-100">
                    <span className="text-left text-sm font-semibold text-cream">{g.title}</span>
                    <Maximize2 size={15} className="shrink-0 text-cream/70" />
                  </div>
                  {g.category && <span className="absolute right-2 top-2 badge bg-ink/70 text-cream opacity-0 transition group-hover:opacity-100">{g.category}</span>}
                </button>
              ))}
            </div>
            <Pagination page={meta?.page || 1} pages={meta?.pages || 1} onChange={setPage} />
          </>
        )}
      </section>

      {/* Lightbox */}
      {current &&
        createPortal(
          <div className="overlay-backdrop fixed inset-0 z-[100] flex animate-fade-in items-center justify-center p-4" onClick={() => setLightbox(null)} role="dialog" aria-modal="true" aria-label={current.title}>
            <button onClick={() => setLightbox(null)} aria-label="Close" className="absolute right-5 top-5 rounded-full bg-cream/10 p-2.5 text-cream transition hover:bg-cream/20">
              <X size={22} />
            </button>

            <button
              onClick={(e) => { e.stopPropagation(); setLightbox((i) => (i - 1 + items.length) % items.length); }}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-cream/10 p-3 text-cream transition hover:bg-cream/20 md:left-6"
            >
              <ChevronLeft size={24} />
            </button>

            <figure className="animate-scale-in max-h-[85vh] max-w-5xl" onClick={(e) => e.stopPropagation()}>
              <img src={current.image} alt={current.title} className="max-h-[78vh] w-full rounded-2xl object-contain" />
              <figcaption className="mt-3 text-center text-sm text-cream/80">
                <span className="font-semibold text-cream">{current.title}</span>
                {current.description && <span className="text-cream/60"> — {current.description}</span>}
                <span className="mx-auto mt-1 block text-xs text-cream/45">{lightbox + 1} / {items.length}</span>
              </figcaption>
            </figure>

            <button
              onClick={(e) => { e.stopPropagation(); setLightbox((i) => (i + 1) % items.length); }}
              aria-label="Next image"
              className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-cream/10 p-3 text-cream transition hover:bg-cream/20 md:right-6"
            >
              <ChevronRight size={24} />
            </button>
          </div>,
          document.body
        )}
    </>
  );
}
