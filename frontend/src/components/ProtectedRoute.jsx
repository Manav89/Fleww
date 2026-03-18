import { useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useContext(AuthContext);
  const location = useLocation();

  if (loading) {
    // Return a loading spinner or skeleton that matches your brand
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-gradient-to-br from-amber-50/60 via-white to-zinc-100/60 dark:from-black dark:via-zinc-950/60 dark:to-black/60">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin shadow-amber-glow-sm"></div>
      </div>
    );
  }

  // If not logged in, redirect to login but save the current location to redirect back after login
  return user ? children : <Navigate to="/login" state={{ from: location }} replace />;
}
