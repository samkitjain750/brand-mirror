import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useAuthHydration } from '@/hooks/useAuthHydration';
import { SkeletonAuthShell } from '@/components/primitives/SkeletonLayouts';
import type { Role } from '@/types';
import { isPlatformRole } from '@/types';

interface ProtectedRouteProps {
  allowedRoles?: Role[];
}

function AuthLoading() {
  return (
    <div aria-busy="true" aria-label="Loading session">
      <SkeletonAuthShell />
    </div>
  );
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, user } = useAuthStore();
  const hasHydrated = useAuthHydration();
  const location = useLocation();

  if (!hasHydrated) {
    return <AuthLoading />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const redirect = isPlatformRole(user.role)
      ? '/admin/dashboard'
      : user.role === 'MANUFACTURER'
        ? '/manufacturer/dashboard'
        : user.role === 'RETAILER'
          ? '/retailer/dashboard'
          : '/admin/dashboard';
    return <Navigate to={redirect} replace />;
  }

  return <Outlet />;
}

export function GuestRoute() {
  const { isAuthenticated, user } = useAuthStore();
  const hasHydrated = useAuthHydration();

  if (!hasHydrated) {
    return <AuthLoading />;
  }

  if (isAuthenticated && user) {
    const redirect = isPlatformRole(user.role)
      ? '/admin/dashboard'
      : user.role === 'MANUFACTURER'
        ? '/manufacturer/dashboard'
        : user.role === 'RETAILER'
          ? '/retailer/dashboard'
          : '/admin/dashboard';
    return <Navigate to={redirect} replace />;
  }

  return <Outlet />;
}
