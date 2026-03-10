import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ADMIN_ONLY_PATHS = ['/', '/users'];
const ADMIN_OR_EDITOR_PATHS = ['/sub-catalogue'];

export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading, isEditorRole, isAdmin } = useAuth();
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

  if (!isAdmin && ADMIN_OR_EDITOR_PATHS.some((p) => path === p || path.startsWith(p + '/'))) {
    return <Navigate to="/products" replace />;
  }

  return children;
};
