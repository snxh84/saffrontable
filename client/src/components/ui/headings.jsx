import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../utils/format';
import { LazyImage } from './LazyImage';

/** Section heading: eyebrow + display title + subtitle (+ optional CTA). */
export function SectionHeading({ eyebrow, title, subtitle, align = 'center', action, className = '' }) {
  return (
    <div
      className={cn(
        'mb-10 flex flex-col gap-4 md:mb-14',
        align === 'center' ? 'items-center text-center' : 'items-start text-left',
        className
      )}
    >
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2 className="section-title max-w-3xl">{title}</h2>
      {subtitle && <p className="max-w-2xl text-base leading-relaxed text-muted">{subtitle}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

/** Shared inner-page hero with breadcrumb. */
export function PageHero({ eyebrow, title, subtitle, image, breadcrumbs = [], children, compact = false, className = '' }) {
  return (
    <header
      className={cn(
        'relative isolate flex items-center overflow-hidden bg-ink pt-28 text-cream md:pt-32',
        compact ? 'pb-14' : 'pb-20 md:pb-24',
        className
      )}
    >
      {image && (
        <LazyImage src={image} alt="" className="absolute inset-0 -z-10 h-full w-full" imgClassName="opacity-45" priority />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/85 via-ink/60 to-ink/90" />
      <div className="texture-dots absolute inset-0 -z-10 opacity-30" />

      <div className="container-x relative">
        {breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-medium text-cream/60">
            {breadcrumbs.map((b, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {i > 0 && <ChevronRight size={12} />}
                {b.to ? (
                  <Link to={b.to} className="transition hover:text-saffron">
                    {b.label}
                  </Link>
                ) : (
                  <span className="text-saffron">{b.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        {eyebrow && <span className="mb-3 block text-xs font-semibold uppercase tracking-[0.3em] text-saffron">{eyebrow}</span>}
        <h1 className="max-w-4xl font-display text-4xl font-bold leading-[1.08] md:text-6xl">{title}</h1>
        {subtitle && <p className="mt-4 max-w-2xl text-base leading-relaxed text-cream/75 md:text-lg">{subtitle}</p>}
        {children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}
      </div>
    </header>
  );
}
