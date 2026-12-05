import { Minus, Plus } from 'lucide-react';
import { cn } from '../../utils/format';

/** Quantity stepper used on food cards, cart rows and modals. */
export function QuantityStepper({ value = 1, onChange, min = 1, max = 50, size = 'md', className = '' }) {
  const dim = size === 'sm' ? 'h-7 w-7 text-xs' : 'h-9 w-9 text-sm';
  return (
    <div className={cn('inline-flex items-center gap-1 rounded-full border border-line bg-card p-1', className)}>
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className={cn('flex items-center justify-center rounded-full transition disabled:opacity-35', dim, 'text-fg hover:bg-saffron hover:text-ink')}
      >
        <Minus size={size === 'sm' ? 12 : 14} />
      </button>
      <span className={cn('min-w-[1.6rem] text-center font-bold tabular-nums text-fg', size === 'sm' ? 'text-xs' : 'text-sm')}>
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className={cn('flex items-center justify-center rounded-full transition disabled:opacity-35', dim, 'text-fg hover:bg-saffron hover:text-ink')}
      >
        <Plus size={size === 'sm' ? 12 : 14} />
      </button>
    </div>
  );
}

/** Pill tabs. */
export function Tabs({ tabs, active, onChange, className = '', scrollable = true }) {
  return (
    <div
      className={cn(
        'flex gap-2',
        scrollable && 'overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        className
      )}
      role="tablist"
    >
      {tabs.map((t) => {
        const key = t.value ?? t;
        const label = t.label ?? t;
        const isActive = key === active;
        return (
          <button
            key={key}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(key)}
            className={cn(
              'shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-200',
              isActive
                ? 'border-ink bg-ink text-cream shadow-soft'
                : 'border-line bg-card text-muted hover:border-saffron hover:text-fg'
            )}
          >
            {label}
            {t.count !== undefined && (
              <span className={cn('ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]', isActive ? 'bg-saffron text-ink' : 'bg-fg/10')}>
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Filter chip (toggleable). */
export function Chip({ active, onClick, children, className = '', icon: Icon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={Boolean(active)}
      className={cn(
        'chip border',
        active ? 'border-saffron bg-saffron text-ink shadow-soft' : 'border-line bg-card text-muted hover:border-saffron/50 hover:text-fg',
        className
      )}
    >
      {Icon && <Icon size={13} />}
      {children}
    </button>
  );
}

/** Pagination (page numbers). */
export function Pagination({ page, pages, onChange, className = '' }) {
  if (!pages || pages <= 1) return null;
  const nums = [];
  const push = (n) => nums.push(n);
  if (pages <= 7) for (let i = 1; i <= pages; i++) push(i);
  else {
    push(1);
    if (page > 3) push('…');
    for (let i = Math.max(2, page - 1); i <= Math.min(pages - 1, page + 1); i++) push(i);
    if (page < pages - 2) push('…');
    push(pages);
  }

  return (
    <nav className={cn('mt-10 flex items-center justify-center gap-1.5', className)} aria-label="Pagination">
      <button
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page === 1}
        className="rounded-full border border-line px-3.5 py-2 text-sm font-semibold text-muted transition hover:border-saffron hover:text-fg disabled:opacity-35"
      >
        Prev
      </button>
      {nums.map((n, i) =>
        n === '…' ? (
          <span key={`e${i}`} className="px-1 text-muted">
            …
          </span>
        ) : (
          <button
            key={n}
            onClick={() => onChange(n)}
            aria-current={n === page ? 'page' : undefined}
            className={cn(
              'h-9 w-9 rounded-full text-sm font-semibold transition',
              n === page ? 'bg-ink text-cream shadow-soft' : 'border border-line text-muted hover:border-saffron hover:text-fg'
            )}
          >
            {n}
          </button>
        )
      )}
      <button
        onClick={() => onChange(Math.min(pages, page + 1))}
        disabled={page === pages}
        className="rounded-full border border-line px-3.5 py-2 text-sm font-semibold text-muted transition hover:border-saffron hover:text-fg disabled:opacity-35"
      >
        Next
      </button>
    </nav>
  );
}
