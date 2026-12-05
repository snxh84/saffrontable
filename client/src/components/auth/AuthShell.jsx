import { Link } from 'react-router-dom';
import { Logo } from '../layout/Navbar';
import { LazyImage } from '../ui/LazyImage';

const SIDE_IMAGE = 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=80';
const SIDE_QUOTE = 'Every guest is a guest for life.';

/** Premium split layout for auth screens. */
export function AuthShell({ children, image = SIDE_IMAGE, quote = SIDE_QUOTE, wide = false }) {
  return (
    <div className="flex min-h-screen bg-bg pt-[76px]">
      {/* Image side */}
      <div className="relative hidden flex-1 lg:block">
        <LazyImage src={image} alt="" className="absolute inset-0 h-full w-full" imgClassName="opacity-70" priority />
        <div className="absolute inset-0 bg-gradient-to-tr from-ink via-ink/70 to-ink/40" />
        <div className="texture-dots absolute inset-0 opacity-25" />
        <div className="relative flex h-full flex-col justify-between p-14 text-cream">
          <Logo light />
          <div className="max-w-md">
            <span className="text-xs font-bold uppercase tracking-[0.3em] text-saffron">The Saffron Table</span>
            <blockquote className="mt-4 font-accent text-3xl italic leading-snug">“{quote}”</blockquote>
            <div className="mt-8 flex items-center gap-1 text-saffron">
              {Array.from({ length: 5 }).map((_, i) => (
                <svg key={i} width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z" /></svg>
              ))}
              <span className="ml-2 text-xs font-semibold text-cream/60">4.8 · 2,400+ guest reviews</span>
            </div>
          </div>
          <p className="text-xs text-cream/45">© {new Date().getFullYear()} The Saffron Table · Banjara Hills, Hyderabad</p>
        </div>
      </div>

      {/* Form side */}
      <div className="flex flex-1 items-center justify-center px-5 py-12">
        <div className={wide ? 'w-full max-w-lg' : 'w-full max-w-md'}>
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

/** Reusable labelled field. */
export function Field({ label, error, hint, children, htmlFor }) {
  return (
    <label htmlFor={htmlFor} className="block">
      <span className="field-label">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

export default AuthShell;
