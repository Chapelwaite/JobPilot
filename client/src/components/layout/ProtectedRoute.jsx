import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import Layout from './Layout.jsx';
import LoadingSpinner from '../ui/LoadingSpinner.jsx';

function ProtectedRoute() {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <LoadingSpinner size="lg" label="Loading…" />
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <Layout />;
}

export default ProtectedRoute;
