import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { AttemptProvider } from '../context/AttemptContext.jsx';

export default function RequireAuth() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <AttemptProvider><Outlet /></AttemptProvider>;
}
