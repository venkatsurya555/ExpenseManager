import { motion } from 'framer-motion';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';

export function AdminProtectedRoute() {
  const { isAuthenticated, admin, loading } = useAdminAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center mint-aura-bg gap-3">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.0, ease: 'linear' }}
          className="h-9 w-9 rounded-full border-3 border-[#DCE5DF] border-t-[#14452F] border-r-[#7ED957]"
        />
        <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
          Verifying administrator credentials...
        </p>
      </div>
    );
  }

  if (!isAuthenticated || admin?.role !== 'ADMIN') {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <Outlet />;
}
