import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { cn } from '../../utils/format';
import { assetUrl } from '../../api/client';

/**
 * Image with skeleton loader + graceful fallback (protects against any
 * broken/CDN-blocked food photo). Use for EVERY remote image.
 */
export function LazyImage({
  src,
  alt = '',
  className = '',
  imgClassName = '',
  fallbackLabel,
  priority = false,
  onClick,
  children,
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={cn('relative overflow-hidden bg-card2', onClick && 'cursor-pointer', className)}
      onClick={onClick}
    >
      {!loaded && !failed && <div className="skeleton absolute inset-0 rounded-none" aria-hidden="true" />}

      {failed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-saffron-100 via-sand to-saffron-50 text-saffron-700 dark:from-coal dark:via-espresso dark:to-coal dark:text-saffron-300">
          <UtensilsCrossed size={26} strokeWidth={1.5} />
          <span className="line-clamp-2 max-w-[85%] px-2 text-center text-[11px] font-semibold tracking-wide">
            {fallbackLabel || alt || 'The Saffron Table'}
          </span>
        </div>
      ) : (
        <img
          src={assetUrl(src)}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn(
            'h-full w-full object-cover transition-all duration-700',
            loaded ? 'scale-100 opacity-100' : 'scale-105 opacity-0',
            imgClassName
          )}
        />
      )}
      {children}
    </div>
  );
}

export default LazyImage;
