import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useAuthHydration } from '@/hooks/useAuthHydration';
import { SkeletonLandingPage } from '@/components/primitives/SkeletonLayouts';
import LandingPage from '@/pages/landing/LandingPage';

export default function HomeRoute() {
  const hasHydrated = useAuthHydration();
  const { isAuthenticated, user } = useAuthStore();

  if (!hasHydrated) {
    return (
      <div aria-busy="true" aria-label="Loading">
        <SkeletonLandingPage />
      </div>
    );
  }

  if (isAuthenticated && user) {
    const redirect =
      user.role === 'MANUFACTURER'
        ? '/manufacturer/dashboard'
        : user.role === 'RETAILER'
          ? '/retailer/dashboard'
          : '/admin/dashboard';
    return <Navigate to={redirect} replace />;
  }

  return <LandingPage />;
}
