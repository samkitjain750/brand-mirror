import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { MobileNav } from './MobileNav';
import { RetailerEmailBanner } from '@/components/security/RetailerEmailBanner';
import { PageTransition } from '@/components/primitives/Motion';
import { useAuthStore } from '@/store/authStore';

export function AppShell() {
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const isEditor = location.pathname.includes('/editor');
  const isRetailerArea = location.pathname.startsWith('/retailer');
  if (isEditor) {
    return <Outlet />;
  }

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-background">
      <Sidebar />
      <MobileNav />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-x-hidden overflow-y-auto scrollbar-thin">
          <div className="mx-auto w-full max-w-[1400px] px-3 py-5 sm:px-4 sm:py-6 md:px-8 md:py-8">
            {isRetailerArea && user?.role === 'RETAILER' && <RetailerEmailBanner />}
            <PageTransition key={location.pathname}>
              <Outlet />
            </PageTransition>
          </div>
        </main>
      </div>
    </div>
  );
}
