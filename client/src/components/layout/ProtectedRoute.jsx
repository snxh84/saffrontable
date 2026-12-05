import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PageLoader } from '../ui/feedback';

/** Route guard: requires login (and optionally a role). */
export function ProtectedRoute({ role }) {
  const { isAuthenticated, isAdmin, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <PageLoader label="Preparing your table…" />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (role === 'admin' && !isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}

export default ProtectedRoute;
