import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

/**
 * Wraps a dashboard's routes. If nobody's logged in, or the logged-in
 * account's role doesn't match this dashboard, bounce to that role's
 * login page instead of showing the page.
 */
export default function ProtectedRoute({ role, children }) {
  const { user } = useAuth();

  if (!user || user.role !== role) {
    return <Navigate to={`/login/${role.toLowerCase()}`} replace />;
  }

  return children;
}
