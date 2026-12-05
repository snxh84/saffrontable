import { Heart, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { FoodCard } from '../../components/menu/FoodCard';
import useFetch from '../../hooks/useFetch';

export default function Favorites() {
  const { data: list, loading, error, reload } = useFetch('/users/favorites');
  const items = Array.isArray(list) ? list : list || [];

  return (
    <div>
      <div className="mb-6"><h1 className="font-display text-2xl font-bold text-fg">Favourites</h1><p className="text-sm text-muted">Your saved dishes, ready to reorder.</p></div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <CardSkeleton count={4} /> : items.length === 0 ? (
        <EmptyState icon={Heart} title="No favourites yet" subtitle="Tap a dish to add it to your favourites." action={<Link to="/menu" className="btn-gold btn-sm"><ShoppingBag size={14} /> Browse menu</Link>} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((f) => <FoodCard key={f._id} food={f} />)}</div>
      )}
    </div>
  );
}
