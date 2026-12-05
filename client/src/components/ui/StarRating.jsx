import { Star } from 'lucide-react';
import { cn } from '../../utils/format';

/** Read-only or interactive star rating. */
export function StarRating({ value = 0, onChange, size = 15, count, className = '', readOnlyLabel = false }) {
  const stars = [1, 2, 3, 4, 5];

  if (onChange) {
    return (
      <div className={cn('inline-flex items-center gap-1', className)} role="radiogroup" aria-label="Rating">
        {stars.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={value === s}
            aria-label={`${s} star${s > 1 ? 's' : ''}`}
            onClick={() => onChange(s)}
            className="transition-transform hover:scale-115"
          >
            <Star
              size={size + 6}
              className={cn('transition-colors', s <= value ? 'fill-saffron text-saffron' : 'text-line hover:text-saffron/60')}
            />
          </button>
        ))}
        <span className="ml-1.5 text-sm font-semibold text-muted">{value ? `${value}.0` : 'Rate'}</span>
      </div>
    );
  }

  return (
    <span className={cn('inline-flex items-center gap-1', className)} aria-label={`${value} out of 5 stars`}>
      <span className="inline-flex">
        {stars.map((s) => (
          <Star key={s} size={size} className={cn(s <= Math.round(value) ? 'fill-saffron text-saffron' : 'text-line')} />
        ))}
      </span>
      {typeof value === 'number' && value > 0 && <span className="text-xs font-bold text-fg">{Number(value).toFixed(1)}</span>}
      {count !== undefined && <span className="text-xs text-muted">({count})</span>}
      {readOnlyLabel && <span className="sr-only">{value} stars</span>}
    </span>
  );
}

/** Veg / Non-veg indicator per FSSAI convention. */
export function VegBadge({ isVeg, size = 15, className = '' }) {
  return (
    <span
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      aria-label={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[4px] border-2 bg-white p-[2px]',
        isVeg ? 'border-leaf' : 'border-chili',
        className
      )}
      style={{ width: size + 6, height: size + 6 }}
    >
      <span className={cn('block h-1.5 w-1.5 rounded-full', isVeg ? 'bg-leaf' : 'bg-chili')} />
    </span>
  );
}

/** Spicy heat indicator (chilli icons). */
export function SpicyMeter({ level = 0, size = 12 }) {
  if (!level) return null;
  return (
    <span className="inline-flex items-center gap-0.5 text-chili" title={`Spice level ${level}/3`}>
      {Array.from({ length: 3 }).map((_, i) => (
        <span key={i} className={cn('block rounded-sm', i < level ? 'bg-chili' : 'bg-line')} style={{ width: size / 2.2, height: size }} />
      ))}
    </span>
  );
}
