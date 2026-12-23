import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, GuestRoute } from './ProtectedRoute';
import { AppShell } from '@/components/shell/AppShell';
import { PageLoader } from './PageLoader';

const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const HomeRoute = lazy(() => import('@/pages/landing/HomeRoute'));
const PrivacyPolicyPage = lazy(() => import('@/pages/legal/PrivacyPolicyPage'));
const TermsOfServicePage = lazy(() => import('@/pages/legal/TermsOfServicePage'));

const ManufacturerDashboard = lazy(() => import('@/pages/manufacturer/DashboardPage'));
const RetailersPage = lazy(() => import('@/pages/manufacturer/RetailersPage'));
const RetailerDetailsPage = lazy(() => import('@/pages/manufacturer/RetailerDetailsPage'));
const TemplateEditorPage = lazy(() => import('@/pages/manufacturer/TemplateEditorPage'));
const TemplatesGalleryPage = lazy(() => import('@/pages/manufacturer/TemplatesGalleryPage'));
const AnalyticsPage = lazy(() => import('@/pages/manufacturer/AnalyticsPage'));
const AnalyticsRetailersPage = lazy(() => import('@/pages/manufacturer/analytics/AnalyticsRetailersPage'));
const SettingsPage = lazy(() => import('@/pages/manufacturer/SettingsPage'));
const ScanPage = lazy(() => import('@/pages/scan/ScanPage'));

const RetailerDashboard = lazy(() => import('@/pages/retailer/DashboardPage'));
const BrandAssetsPage = lazy(() => import('@/pages/retailer/BrandAssetsPage'));
const RetailerProfilePage = lazy(() => import('@/pages/retailer/ProfilePage'));

const AdminDashboard = lazy(() => import('@/pages/admin/DashboardPage'));
const AdminManufacturersPage = lazy(() => import('@/pages/admin/ManufacturersPage'));
const AdminManufacturerDetailPage = lazy(() => import('@/pages/admin/ManufacturerDetailPage'));
const AdminRetailersPage = lazy(() => import('@/pages/admin/RetailersPage'));
const AdminAnalyticsPage = lazy(() => import('@/pages/admin/AnalyticsPage'));
const AdminAuditPage = lazy(() => import('@/pages/admin/AuditPage'));
const AdminSupportPage = lazy(() => import('@/pages/admin/SupportPage'));
const AdminLeadsPage = lazy(() => import('@/pages/admin/LeadsPage'));
const AdminDemoRequestsPage = lazy(() => import('@/pages/admin/DemoRequestsPage'));

function SuspensePage({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route
          path="/login"
          element={
            <SuspensePage>
              <LoginPage />
            </SuspensePage>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <SuspensePage>
              <ForgotPasswordPage />
            </SuspensePage>
          }
        />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['MANUFACTURER', 'ADMIN']} />}>
        <Route
          path="/manufacturer/editor"
          element={
            <SuspensePage>
              <TemplateEditorPage />
            </SuspensePage>
          }
        />
        <Route path="/manufacturer" element={<AppShell />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route
            path="dashboard"
            element={
              <SuspensePage>
                <ManufacturerDashboard />
              </SuspensePage>
            }
          />
          <Route
            path="templates"
            element={
              <SuspensePage>
                <TemplatesGalleryPage />
              </SuspensePage>
            }
          />
          <Route
            path="retailers"
            element={
              <SuspensePage>
                <RetailersPage />
              </SuspensePage>
            }
          />
          <Route
            path="retailers/:retailerId"
            element={
              <SuspensePage>
                <RetailerDetailsPage />
              </SuspensePage>
            }
          />
          <Route
            path="analytics/retailers"
            element={
              <SuspensePage>
                <AnalyticsRetailersPage />
              </SuspensePage>
            }
          />
          <Route
            path="analytics"
            element={
              <SuspensePage>
                <AnalyticsPage />
              </SuspensePage>
            }
          />
          <Route
            path="settings"
            element={
              <SuspensePage>
                <SettingsPage />
              </SuspensePage>
            }
          />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['RETAILER']} />}>
        <Route path="/retailer" element={<AppShell />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route
            path="dashboard"
            element={
              <SuspensePage>
                <RetailerDashboard />
              </SuspensePage>
            }
          />
          <Route path="assets" element={<Navigate to="/retailer/templates" replace />} />
          <Route
            path="templates"
            element={
              <SuspensePage>
                <BrandAssetsPage />
              </SuspensePage>
            }
          />
          <Route
            path="profile"
            element={
              <SuspensePage>
                <RetailerProfilePage />
              </SuspensePage>
            }
          />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'SUPPORT']} />}>
        <Route path="/admin" element={<AppShell />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route
            path="dashboard"
            element={
              <SuspensePage>
                <AdminDashboard />
              </SuspensePage>
            }
          />
          <Route
            path="manufacturers"
            element={
              <SuspensePage>
                <AdminManufacturersPage />
              </SuspensePage>
            }
          />
          <Route
            path="manufacturers/:manufacturerId"
            element={
              <SuspensePage>
                <AdminManufacturerDetailPage />
              </SuspensePage>
            }
          />
          <Route
            path="retailers"
            element={
              <SuspensePage>
                <AdminRetailersPage />
              </SuspensePage>
            }
          />
          <Route
            path="analytics"
            element={
              <SuspensePage>
                <AdminAnalyticsPage />
              </SuspensePage>
            }
          />
          <Route
            path="audit"
            element={
              <SuspensePage>
                <AdminAuditPage />
              </SuspensePage>
            }
          />
          <Route
            path="leads"
            element={
              <SuspensePage>
                <AdminLeadsPage />
              </SuspensePage>
            }
          />
          <Route
            path="demo-requests"
            element={
              <SuspensePage>
                <AdminDemoRequestsPage />
              </SuspensePage>
            }
          />
          <Route
            path="support"
            element={
              <SuspensePage>
                <AdminSupportPage />
              </SuspensePage>
            }
          />
          <Route
            path="settings"
            element={
              <SuspensePage>
                <SettingsPage />
              </SuspensePage>
            }
          />
        </Route>
      </Route>

      <Route
        path="/"
        element={
          <SuspensePage>
            <HomeRoute />
          </SuspensePage>
        }
      />
      <Route
        path="/scan"
        element={
          <SuspensePage>
            <ScanPage />
          </SuspensePage>
        }
      />
      <Route path="/linktree" element={<Navigate to="/" replace />} />
      <Route path="/linktree/*" element={<Navigate to="/" replace />} />
      <Route
        path="/privacy"
        element={
          <SuspensePage>
            <PrivacyPolicyPage />
          </SuspensePage>
        }
      />
      <Route
        path="/terms"
        element={
          <SuspensePage>
            <TermsOfServicePage />
          </SuspensePage>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
