import { useState } from 'react';
import { AlertTriangle, RefreshCw, UtensilsCrossed, SearchX } from 'lucide-react';
import { cn } from '../../utils/format';

/* -------------------------------- Spinner -------------------------------- */
export function Spinner({ size = 20, className = '' }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      style={{ width: size, height: size }}
      className={cn('inline-block animate-spin rounded-full border-2 border-current border-t-transparent', className)}
    />
  );
}

/* ----------------------------- Loading button ----------------------------- */
export function LoadingButton({ loading, children, className = '', ...props }) {
  return (
    <button {...props} disabled={loading || props.disabled} className={cn('relative', className)}>
      {loading && <Spinner size={16} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />}
      <span className={cn('inline-flex items-center justify-center gap-2', loading && 'invisible')}>{children}</span>
    </button>
  );
}

/* -------------------------------- Skeletons ------------------------------- */
export function Skeleton({ className = '' }) {
  return <div className={cn('skeleton rounded-lg', className)} aria-hidden="true" />;
}

export function TextSkeleton({ lines = 3, className = '' }) {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn('h-3.5', i === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}

export function FoodCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <Skeleton className="h-48 w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-5 w-4/5" />
        <TextSkeleton lines={2} />
        <div className="flex items-center justify-between pt-1">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-9 w-28 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function CardSkeleton({ count = 8, className = '' }) {
  return (
    <div className={cn('grid gap-6 sm:grid-cols-2 lg:grid-cols-4', className)}>
      {Array.from({ length: count }).map((_, i) => (
        <FoodCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 6, className = '' }) {
  return (
    <div className={cn('space-y-3', className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="card flex items-center gap-4 p-4">
          <Skeleton className="h-14 w-14 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-8 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-muted">
      <Spinner size={34} className="text-saffron" />
      <p className="text-sm font-medium tracking-wide">{label}</p>
    </div>
  );
}

/* ------------------------------ Empty state ------------------------------- */
export function EmptyState({ icon: Icon = UtensilsCrossed, title = 'Nothing here yet', subtitle, action, className = '' }) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-3xl border border-dashed border-line px-6 py-16 text-center', className)}>
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-saffron/10 text-saffron">
        <Icon size={30} strokeWidth={1.6} />
      </div>
      <h3 className="font-display text-xl font-bold text-fg">{title}</h3>
      {subtitle && <p className="mt-2 max-w-sm text-sm text-muted">{subtitle}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/* ------------------------------ Error state ------------------------------- */
export function ErrorState({ title = 'Something went wrong', message, onRetry, className = '' }) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-3xl border border-chili/25 bg-chili/5 px-6 py-14 text-center', className)}>
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-chili/10 text-chili">
        <AlertTriangle size={30} strokeWidth={1.7} />
      </div>
      <h3 className="font-display text-xl font-bold text-fg">{title}</h3>
      {message && <p className="mt-2 max-w-md text-sm text-muted">{message}</p>}
      {onRetry && (
        <button onClick={onRetry} className="btn-outline btn-sm mt-6">
          <RefreshCw size={14} /> Try again
        </button>
      )}
    </div>
  );
}

export function SearchEmpty({ onClear, title = 'No matches found', subtitle = 'Try a different search or clear your filters.' }) {
  return (
    <EmptyState
      icon={SearchX}
      title={title}
      subtitle={subtitle}
      action={
        onClear && (
          <button onClick={onClear} className="btn-outline btn-sm">
            Clear filters
          </button>
        )
      }
    />
  );
}
