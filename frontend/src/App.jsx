import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { CafePlatformProvider } from './context/CafePlatformContext.jsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { LoginPortalPage } from './pages/LoginPortalPage.jsx';
import { SuperAdminLoginPage } from './pages/SuperAdminLoginPage.jsx';
import { SuperAdminDashboardPage } from './pages/SuperAdminDashboardPage.jsx';
import { CafeAdminDashboardPage } from './pages/CafeAdminDashboardPage.jsx';
import { StaffDashboardPage } from './pages/StaffDashboardPage.jsx';
import { CafeWebsitePage } from './pages/CafeWebsitePage.jsx';
import { TableQrOrderPage } from './pages/TableQrOrderPage.jsx';
import { TableBookingPage } from './pages/TableBookingPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

function CafeAdminAliasRedirect() {
  const { tenantId } = useParams();
  return <Navigate to={`/cafe/${tenantId}/dashboard`} replace />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <CafePlatformProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LoginPortalPage />} />
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/superadmin" element={<SuperAdminLoginPage />} />
            <Route path="/superadmin/dashboard" element={<SuperAdminDashboardPage />} />
            <Route path="/super-admin" element={<Navigate to="/superadmin" replace />} />
            <Route path="/cafe/:tenantId" element={<CafeWebsitePage />} />
            <Route path="/cafe/:tenantId/dashboard" element={<CafeAdminDashboardPage />} />
            <Route path="/cafe/:tenantId/admin" element={<CafeAdminAliasRedirect />} />
            <Route path="/cafe/:tenantId/staff" element={<StaffDashboardPage />} />
            <Route path="/cafe/:tenantId/table/:tableNumber" element={<TableQrOrderPage />} />
            <Route
              path="/cafe/:tenantId/menu"
              element={<TableQrOrderPage defaultTableNumber={1} />}
            />
            <Route path="/cafe/:tenantId/book" element={<TableBookingPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </CafePlatformProvider>
    </ErrorBoundary>
  );
}
