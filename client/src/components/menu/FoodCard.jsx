import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Plus, Flame, Award, Check } from 'lucide-react';
import { LazyImage } from '../ui/LazyImage';
import { StarRating, VegBadge } from '../ui/StarRating';
import { inr, cn } from '../../utils/format';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AddToCartModal } from './AddToCartModal';

/**
 * The universal dish card. Shows image, badges, rating, price and an
 * Add button (opens the customisation modal when the dish supports it).
 */
export function FoodCard({ food, className = '', compact = false, onAdded }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  if (!food) return null;

  const hasOptions =
    (food.customizations?.length || 0) > 0 || (food.addOns?.length || 0) > 0;
  const price = food.discountedPrice || food.price;
  const off = food.discountedPrice ? Math.round(((food.price - food.discountedPrice) / food.price) * 100) : 0;

  const quickAdd = async () => {
    try {
      await addItem(food, { qty: 1 });
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1400);
      toast.success(`${food.name} added to cart`);
      onAdded?.(food);
    } catch (err) {
      toast.error(err.message || 'Could not add item.');
    }
  };

  const handleAdd = () => (hasOptions ? setModalOpen(true) : quickAdd());

  return (
    <>
      <article
        className={cn(
          'group card card-hover relative flex h-full flex-col overflow-hidden',
          !food.isAvailable && 'opacity-70',
          className
        )}
      >
        <Link to={`/menu/${food.slug || food._id}`} className="relative block">
          <LazyImage
            src={food.image}
            alt={food.name}
            fallbackLabel={food.name}
            className={cn('h-44 w-full sm:h-48', compact && 'h-36')}
          />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent" />

          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white/95 p-1 shadow-sm">
              <VegBadge isVeg={food.isVeg} size={13} className="border-[1.5px]" />
            </span>
            {food.isBestseller && (
              <span className="badge bg-saffron text-ink shadow-sm">
                <Award size={11} /> Bestseller
              </span>
            )}
            {off > 0 && <span className="badge bg-chili text-white shadow-sm">{off}% OFF</span>}
          </div>

          {food.isSpicy && (
            <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-chili shadow-sm" title="Spicy">
              <Flame size={14} />
            </span>
          )}

          {!food.isAvailable && (
            <div className="absolute inset-0 flex items-center justify-center bg-ink/55">
              <span className="badge bg-ink text-cream">Currently unavailable</span>
            </div>
          )}
        </Link>

        <div className="flex flex-1 flex-col p-4">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-saffron-500">
              {food.category?.name || food.cuisine}
            </span>
            <StarRating value={food.rating} count={food.numReviews} size={12} />
          </div>

          <Link to={`/menu/${food.slug || food._id}`} className="line-clamp-1 font-display text-[17px] font-bold text-fg transition group-hover:text-saffron-500">
            {food.name}
          </Link>

          {!compact && (
            <p className="mt-1.5 line-clamp-2 flex-1 text-[13px] leading-relaxed text-muted">{food.description}</p>
          )}

          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-lg font-bold text-fg">{inr(price)}</span>
                {off > 0 && <span className="text-xs text-muted line-through">{inr(food.price)}</span>}
              </div>
              {food.preparationTime ? (
                <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                  <Clock size={11} /> {food.preparationTime} min
                </span>
              ) : null}
            </div>

            <button
              onClick={handleAdd}
              disabled={!food.isAvailable}
              aria-label={`Add ${food.name} to cart`}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold transition-all duration-200',
                justAdded ? 'bg-leaf text-white' : 'btn-gold'
              )}
            >
              {justAdded ? (
                <>
                  <Check size={14} /> Added
                </>
              ) : (
                <>
                  <Plus size={14} /> Add
                </>
              )}
            </button>
          </div>
        </div>
      </article>

      <AddToCartModal open={modalOpen} onClose={() => setModalOpen(false)} food={food} onAdded={onAdded} />
    </>
  );
}

export default FoodCard;
