import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Flame, Award, Clock, Star, ShoppingBag, ChevronRight, Share2, Check, Users } from 'lucide-react';
import { PageLoader, CardSkeleton, ErrorState, EmptyState, Spinner } from '../components/ui/feedback';
import { LazyImage } from '../components/ui/LazyImage';
import { VegBadge, StarRating } from '../components/ui/StarRating';
import { QuantityStepper } from '../components/ui/controls';
import { AddToCartModal } from '../components/menu/AddToCartModal';
import { FoodCard } from '../components/menu/FoodCard';
import { Modal } from '../components/ui/Modal';
import useFetch from '../hooks/useFetch';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { post } from '../api/client';
import { inr, cn, timeAgo } from '../utils/format';

export default function FoodDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { addItem, count, reload } = useCart();
  const { isAuthenticated, user } = useAuth();

  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [added, setAdded] = useState(false);

  const { data: food, loading, error, reload: refetch } = useFetch(`/foods/${slug}`);
  const { data: related } = useFetch(food?._id ? `/foods/related/${food._id}` : null, { enabled: Boolean(food?._id) });
  const { data: reviewSummary } = useFetch(food?._id ? `/reviews/food/${food._id}` : null, { enabled: Boolean(food?._id) });
  const { data: reviewsData } = useFetch(
    food?._id ? `/reviews?type=food&foodId=${food._id}&sort=newest&limit=8` : null,
    { enabled: Boolean(food?._id) }
  );

  if (loading) return <div className="pt-28"><PageLoader label="Plating your dish…" /></div>;
  if (error) return <div className="container-x pt-32"><ErrorState message={error.message} onRetry={refetch} /></div>;
  if (!food) return <div className="container-x pt-32"><ErrorState title="Dish not found" message="This dish may have been removed." onRetry={() => navigate('/menu')} /></div>;

  const price = food.discountedPrice || food.price;
  const off = food.discountedPrice ? Math.round(((food.price - food.discountedPrice) / food.price) * 100) : 0;
  const images = [food.image, ...(food.images || [])].filter(Boolean);
  const hasOptions = (food.customizations?.length || 0) > 0 || (food.addOns?.length || 0) > 0;
  const reviews = Array.isArray(reviewsData) ? reviewsData : reviewsData || [];

  const quickAdd = async () => {
    if (!food.isAvailable) return;
    try {
      await addItem(food, { qty });
      setAdded(true);
      setTimeout(() => setAdded(false), 1400);
      toast.success(`${qty}× ${food.name} added to cart`);
      reload?.();
    } catch (err) {
      toast.error(err.message || 'Could not add item.');
    }
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: food.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied!');
      }
    } catch {
      /* user cancelled */
    }
  };

  return (
    <article className="bg-bg">
      {/* Hero strip */}
      <section className="border-b border-line bg-card2 pt-28">
        <div className="container-x pb-8">
          <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted">
            <Link to="/" className="hover:text-saffron">Home</Link>
            <ChevronRight size={12} />
            <Link to="/menu" className="hover:text-saffron">Menu</Link>
            <ChevronRight size={12} />
            {food.category && (
              <>
                <Link to={`/menu?category=${food.category.slug}`} className="hover:text-saffron">{food.category.name}</Link>
                <ChevronRight size={12} />
              </>
            )}
            <span className="text-saffron">{food.name}</span>
          </nav>
        </div>
      </section>

      <div className="container-x section-pad pt-10">
        <div className="grid gap-10 lg:grid-cols-2">
          {/* Gallery */}
          <div>
            <div className="relative overflow-hidden rounded-3xl ring-1 ring-line shadow-card">
              <LazyImage src={images[activeImage]} alt={food.name} fallbackLabel={food.name} className="h-[420px] w-full" imgClassName="transition duration-500" priority />
              {!food.isAvailable && (
                <div className="absolute inset-0 flex items-center justify-center bg-ink/55">
                  <span className="badge bg-ink text-cream">Currently unavailable</span>
                </div>
              )}
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/95 p-1.5 shadow"><VegBadge isVeg={food.isVeg} size={14} /></span>
                {food.isBestseller && <span className="badge bg-saffron text-ink shadow"><Award size={11} /> Bestseller</span>}
                {off > 0 && <span className="badge bg-chili text-white shadow">{off}% OFF</span>}
                {food.isSpicy && <span className="badge bg-wine text-cream shadow"><Flame size={11} /> Spicy</span>}
              </div>
              <button onClick={share} aria-label="Share this dish" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-ink shadow transition hover:bg-saffron">
                <Share2 size={15} />
              </button>
            </div>
            {images.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                {images.map((img, i) => (
                  <button key={i} onClick={() => setActiveImage(i)} className={cn('h-20 w-20 shrink-0 overflow-hidden rounded-xl ring-2 transition', activeImage === i ? 'ring-saffron' : 'ring-line hover:ring-saffron/50')}>
                    <LazyImage src={img} alt={`${food.name} ${i + 1}`} className="h-full w-full" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-saffron-500">{food.category?.name || food.cuisine}</span>
            <h1 className="mt-2 font-display text-4xl font-bold leading-tight text-fg md:text-5xl">{food.name}</h1>

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <StarRating value={food.rating} count={food.numReviews} size={17} />
              <span className="flex items-center gap-1.5 text-sm text-muted"><Users size={14} /> {food.popularity} ordered</span>
              <span className="flex items-center gap-1.5 text-sm text-muted"><Clock size={14} /> {food.preparationTime} min</span>
              {food.calories ? <span className="text-sm text-muted">{food.calories} kcal</span> : null}
              <span className="badge border border-line bg-card text-muted">{food.cuisine}</span>
            </div>

            <p className="mt-5 text-[15px] leading-relaxed text-muted">{food.description}</p>

            {/* Price */}
            <div className="mt-6 flex items-baseline gap-3 rounded-2xl border border-line bg-card p-4">
              <span className="font-display text-3xl font-bold text-fg">{inr(price)}</span>
              {off > 0 && <span className="text-base text-muted line-through">{inr(food.price)}</span>}
              {off > 0 && <span className="badge bg-leaf/15 text-leaf">Save {inr(food.price - price)}</span>}
              <span className="ml-auto text-xs text-muted">per serving · GST incl. at checkout</span>
            </div>

            {/* Customization summary */}
            {hasOptions && (
              <div className="mt-4 rounded-2xl border border-line bg-card p-4 text-sm">
                <p className="mb-2 font-semibold text-fg">Customise it</p>
                <ul className="space-y-1.5 text-muted">
                  {(food.customizations || []).map((g) => (
                    <li key={g.name}>
                      <strong className="text-fg">{g.name}</strong>: {g.options?.map((o) => `${o.label}${o.price ? ` +${inr(o.price)}` : ''}`).join(' · ')}
                    </li>
                  ))}
                  {(food.addOns || []).length > 0 && (
                    <li><strong className="text-fg">Add-ons</strong>: {food.addOns.map((a) => `${a.name} +${inr(a.price)}`).join(' · ')}</li>
                  )}
                </ul>
              </div>
            )}

            {/* Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <QuantityStepper value={qty} onChange={setQty} />
              {hasOptions ? (
                <button onClick={() => setCustomizeOpen(true)} disabled={!food.isAvailable} className="btn-gold btn-lg">
                  <ShoppingBag size={17} /> Customise & add
                </button>
              ) : (
                <button onClick={quickAdd} disabled={!food.isAvailable} className={cn('btn-lg', added ? 'btn bg-leaf text-white' : 'btn-gold')}>
                  {added ? <><Check size={17} /> Added</> : <><ShoppingBag size={17} /> Add to cart · {inr(price * qty)}</>}
                </button>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
              {count > 0 && (
                <Link to="/cart" className="flex items-center gap-1.5 font-semibold text-saffron hover:underline">
                  <ShoppingBag size={13} /> View cart ({count})
                </Link>
              )}
              <span>Free cancellation until the kitchen starts preparing · GST & service charge applied at checkout</span>
            </div>

            {/* Tags */}
            {(food.tags?.length || 0) > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {food.tags.map((t) => (
                  <span key={t} className="chip border border-line bg-card2 text-muted">#{t}</span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Reviews */}
        <section className="mt-16">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-bold text-fg">Guest Reviews</h2>
              <p className="mt-1 text-sm text-muted">
                {reviewSummary?.count
                  ? `${reviewSummary.average} ★ average from ${reviewSummary.count} review${reviewSummary.count > 1 ? 's' : ''}`
                  : 'No reviews yet — be the first!'}
              </p>
            </div>
            <button onClick={() => setReviewOpen(true)} className="btn-outline btn-sm">Write a review</button>
          </div>

          {reviews.length === 0 ? (
            <EmptyState title="No reviews yet" subtitle="Order this dish and share what you thought." />
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {reviews.map((r) => (
                <div key={r._id} className="card p-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-gradient text-sm font-bold text-ink">
                      {(r.user?.name || '?').charAt(0)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-fg">{r.user?.name || 'Guest'}</p>
                      <p className="text-xs text-muted">{timeAgo(r.createdAt)}</p>
                    </div>
                    <StarRating value={r.rating} size={14} />
                  </div>
                  {r.title && <p className="mt-3 text-sm font-semibold text-fg">{r.title}</p>}
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{r.comment}</p>
                  {(r.images?.length || 0) > 0 && (
                    <div className="mt-3 flex gap-2">
                      {r.images.slice(0, 4).map((img, i) => (
                        <LazyImage key={i} src={img} alt="Review photo" className="h-16 w-16 rounded-lg" />
                      ))}
                    </div>
                  )}
                  {r.reply && (
                    <div className="mt-3 rounded-xl border-l-2 border-saffron bg-card2 px-3.5 py-2.5 text-xs text-muted">
                      <strong className="text-fg">The Saffron Table:</strong> {r.reply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Related */}
        {(related?.length || 0) > 0 && (
          <section className="mt-16">
            <h2 className="mb-8 font-display text-3xl font-bold text-fg">You May Also Like</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.slice(0, 4).map((f) => <FoodCard key={f._id} food={f} />)}
            </div>
          </section>
        )}
      </div>

      <AddToCartModal open={customizeOpen} onClose={() => setCustomizeOpen(false)} food={food} />

      <WriteReviewModal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        food={food}
        isAuthenticated={isAuthenticated}
        user={user}
        onSubmitted={refetch}
      />
    </article>
  );
}

/* ---------------------------- Review modal ---------------------------- */
function WriteReviewModal({ open, onClose, food, isAuthenticated, onSubmitted }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please login to leave a review.');
      navigate('/login', { state: { from: `/menu/${food.slug}` } });
      return;
    }
    if (!comment.trim()) return toast.error('Please write a short comment.');
    setBusy(true);
    try {
      await post('/reviews', { type: 'food', foodId: food._id, rating, title: title.trim(), comment: comment.trim(), allowWithoutOrder: true });
      toast.success('Thanks! Your review was submitted.');
      setComment('');
      setTitle('');
      setRating(5);
      onClose();
      onSubmitted?.();
    } catch (err) {
      toast.error(err.message || 'Could not submit your review.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Rate ${food.name}`} size="sm">
      <form onSubmit={submit} className="space-y-4">
        <div className="flex justify-center"><StarRating value={rating} onChange={setRating} size={20} /></div>
        <div>
          <label className="field-label" htmlFor="review-title">Title (optional)</label>
          <input id="review-title" className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Best biryani in town" maxLength={120} />
        </div>
        <div>
          <label className="field-label" htmlFor="review-comment">Your review</label>
          <textarea id="review-comment" rows={3} required className="field resize-none" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What did you love? How was it served?" maxLength={1200} />
        </div>
        <button type="submit" disabled={busy} className="btn-gold w-full">
          {busy ? <Spinner size={15} /> : 'Submit review'}
        </button>
      </form>
    </Modal>
  );
}
