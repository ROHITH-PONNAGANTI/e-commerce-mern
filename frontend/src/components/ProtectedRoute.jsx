import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Loader from './Loader.jsx';

// <ProtectedRoute>        -> any logged-in user
// <ProtectedRoute admin>  -> admins only
export default function ProtectedRoute({ admin = false, children }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) return <Loader text="Checking your session..." className="py-5 my-5" />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (admin && !isAdmin) return <Navigate to="/" replace />;
  return children;
}
