import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ADMIN_ONLY_PATHS = ['/', '/branding', '/users'];

export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading, isEditorRole } = useAuth();
  const location = useLocation();
  const path = location.pathname;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (isEditorRole && ADMIN_ONLY_PATHS.includes(path)) {
    return <Navigate to="/products" replace />;
  }

  return children;
};
