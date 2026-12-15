import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { LocaleProvider } from './context/LocaleContext.jsx';
import { apiRequest } from './lib/api.js';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { LoadingSpinner } from './components/common/LoadingSpinner.jsx';
import { PlatformHomePage } from './pages/PlatformHomePage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { ChangePasswordPage } from './pages/ChangePasswordPage.jsx';
import { SuperAdminPage } from './pages/SuperAdminPage.jsx';
import { CafeShowcasePage, CafeShowcaseView } from './pages/CafeShowcasePage.jsx';
import { CafeMenuPage } from './pages/CafeMenuPage.jsx';
import { CafeBookingPage } from './pages/CafeBookingPage.jsx';
import { CafePrivacyPage } from './pages/CafePrivacyPage.jsx';
import { CafeAdminPage } from './pages/CafeAdminPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

function isCustomTenantDomain() {
  const platformDomain = (import.meta.env.VITE_PLATFORM_DOMAIN || 'localhost').toLowerCase();
  const host = window.location.hostname.toLowerCase();
  return Boolean(
    host &&
      host !== 'localhost' &&
      host !== '127.0.0.1' &&
      host !== platformDomain &&
      !host.endsWith('.vercel.app')
  );
}

function AppRoutes() {
  const [hostResolution, setHostResolution] = useState(() => ({
    checking: isCustomTenantDomain(),
    cafe: null,
  }));

  useEffect(() => {
    if (!hostResolution.checking) return;
    let active = true;
    apiRequest('/api/public/by-host/bootstrap')
      .then((res) => {
        if (active) setHostResolution({ checking: false, cafe: res?.cafe || null });
      })
      .catch(() => {
        if (active) setHostResolution({ checking: false, cafe: null });
      });
    return () => {
      active = false;
    };
  }, [hostResolution.checking]);

  if (hostResolution.checking) {
    return <LoadingSpinner label="Resolving cafe storefront..." />;
  }

  // Custom domain route topology (e.g., https://abccafe.se/, /menu, /book, /privacy, /admin)
  if (hostResolution.cafe) {
    const customSlug = hostResolution.cafe.slug;
    return (
      <Routes>
        <Route path="/" element={<CafeShowcaseView initialCafe={hostResolution.cafe} />} />
        <Route path="/menu" element={<CafeMenuPage forcedSlug={customSlug} />} />
        <Route path="/book" element={<CafeBookingPage forcedSlug={customSlug} />} />
        <Route path="/privacy" element={<CafePrivacyPage forcedSlug={customSlug} />} />
        <Route path="/admin" element={<CafeAdminPage forcedSlug={customSlug} />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/change-password" element={<ChangePasswordPage />} />
        <Route path="/:slug" element={<CafeShowcasePage />} />
        <Route path="/:slug/menu" element={<CafeMenuPage />} />
        <Route path="/:slug/book" element={<CafeBookingPage />} />
        <Route path="/:slug/privacy" element={<CafePrivacyPage />} />
        <Route path="/:slug/admin" element={<CafeAdminPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    );
  }

  // Platform domain route topology
  return (
    <Routes>
      <Route path="/" element={<PlatformHomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/change-password" element={<ChangePasswordPage />} />
      <Route path="/super-admin" element={<SuperAdminPage />} />
      <Route path="/:slug" element={<CafeShowcasePage />} />
      <Route path="/:slug/menu" element={<CafeMenuPage />} />
      <Route path="/:slug/book" element={<CafeBookingPage />} />
      <Route path="/:slug/privacy" element={<CafePrivacyPage />} />
      <Route path="/:slug/admin" element={<CafeAdminPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LocaleProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </LocaleProvider>
    </ErrorBoundary>
  );
}
