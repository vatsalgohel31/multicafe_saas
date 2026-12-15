import { useEffect, useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import {
  CalendarCheck,
  LayoutDashboard,
  Palette,
  QrCode,
  Receipt,
  ShieldCheck,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { AdminLayout } from '../components/admin/AdminLayout.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { MenuManager } from '../components/admin/MenuManager.jsx';
import { TablesQrManager } from '../components/admin/TablesQrManager.jsx';
import { BookingsManager } from '../components/admin/BookingsManager.jsx';
import { CafeSettingsManager } from '../components/admin/CafeSettingsManager.jsx';
import { GdprPanel } from '../components/admin/GdprPanel.jsx';
import { StaffManager } from '../components/admin/StaffManager.jsx';
import { OrdersMonitor } from '../components/admin/OrdersMonitor.jsx';

export function CafeAdminPage({ forcedSlug = null }) {
  const { slug: paramSlug } = useParams();
  const slug = forcedSlug || paramSlug;
  const { user, loading: authLoading } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/api/admin/${slug}/dashboard`);
      setDashboard(data);
    } catch (err) {
      setError(err.message || 'Unable to load Cafe Admin dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user && !user.mustChangePassword) {
      loadDashboard();
    }
  }, [slug, authLoading, user]);

  const cafe = dashboard?.cafe;
  const services = cafe?.enabledServices || {};
  const isCafeAdmin = user?.role === 'CAFE_ADMIN' || user?.role === 'SUPER_ADMIN';

  const navItems = useMemo(() => {
    const items = [{ id: 'overview', label: 'Overview', icon: LayoutDashboard }];
    if (services.qrMenuView) {
      items.push({ id: 'menu', label: 'Menu & Photos', icon: UtensilsCrossed });
    }
    if (services.qrMenuView || services.tableBooking) {
      items.push({ id: 'tables', label: 'Tables & QR Codes', icon: QrCode });
    }
    if (services.tableBooking) {
      items.push({
        id: 'bookings',
        label: 'Bookings',
        icon: CalendarCheck,
        badge: dashboard?.summary?.pendingBookingsCount || null,
      });
    }
    if (services.posPayment) {
      items.push({ id: 'orders', label: 'POS Orders', icon: Receipt });
    }
    if (isCafeAdmin) {
      items.push({ id: 'settings', label: 'Brand & Gallery', icon: Palette });
      items.push({ id: 'gdpr', label: 'GDPR / IMY DSAR', icon: ShieldCheck });
      items.push({ id: 'staff', label: 'Staff Accounts', icon: Users });
    }
    return items;
  }, [services, isCafeAdmin, dashboard]);

  if (authLoading) return <LoadingSpinner label="Checking session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;

  if (loading) return <LoadingSpinner label="Loading Cafe Admin..." />;

  if (error || !cafe) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center space-y-3 shadow-sm">
          <h1 className="font-display text-xl font-semibold text-slate-900">Access Denied</h1>
          <p className="text-sm text-rose-700">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <AdminLayout
      title={cafe.name}
      subtitle={`/${cafe.slug}`}
      cafe={cafe}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Today&apos;s Bookings
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                {dashboard.summary.todayBookingsCount}
              </p>
              <p className="mt-1 text-xs text-amber-700">
                {dashboard.summary.pendingBookingsCount} pending approval
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Available Menu Items
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                {dashboard.summary.activeMenuItemsCount}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Active QR Tables
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                {dashboard.summary.totalTablesCount}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                DSAR Logs
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                {dashboard.summary.recentGdprCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Retention: {cafe.bookingRetentionDays} days
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Granted Service Modules (Gate 2)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {Object.entries(services).map(([key, enabled]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
                  >
                    <span className="font-mono font-medium text-slate-700">{key}</span>
                    <StatusBadge status={enabled ? 'ACTIVE' : 'REVOKED'} />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Sweden Compliance Status (Gate 4)
              </h2>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">GDPR Data Processing Agreement</span>
                  <StatusBadge status={cafe.dpaSigned ? 'ACTIVE' : 'DRAFT'} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Skatteverket SKVFS 2021:17 POS</span>
                  <StatusBadge
                    status={
                      cafe.posCertifiedSkvfs && cafe.posIntegrationStatus === 'ACTIVE'
                        ? 'ACTIVE'
                        : 'NONE'
                    }
                  />
                </div>
                <p className="text-xs text-slate-500 pt-1">
                  {cafe.posCertifiedSkvfs
                    ? `Connected partner: ${cafe.posProvider}`
                    : 'Safe Sweden MVP active: View-Only QR Menu & Table Booking. In-app checkout stays blocked at Gate 4 until a certified Swedish POS is connected.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'menu' && <MenuManager slug={cafe.slug} />}
      {activeTab === 'tables' && <TablesQrManager cafe={cafe} />}
      {activeTab === 'bookings' && <BookingsManager slug={cafe.slug} />}
      {activeTab === 'orders' && <OrdersMonitor slug={cafe.slug} />}
      {activeTab === 'settings' && (
        <CafeSettingsManager cafe={cafe} onUpdated={() => loadDashboard()} />
      )}
      {activeTab === 'gdpr' && <GdprPanel slug={cafe.slug} />}
      {activeTab === 'staff' && <StaffManager slug={cafe.slug} />}
    </AdminLayout>
  );
}
