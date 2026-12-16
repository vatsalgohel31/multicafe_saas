import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  IndianRupee,
  LogOut,
  Pencil,
  Plus,
  Power,
  Search,
  ShieldCheck,
  Store,
  UserCheck,
  Users,
} from 'lucide-react';
import { CAFE_STATUSES, SUBSCRIPTION_PLANS } from '../data/demoData.js';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import { formatRupees, slugifyTenantId } from '../lib/currency.js';
import { OffCanvasDrawer } from '../components/common/OffCanvasDrawer.jsx';
import { PlainStatusBadge } from '../components/common/PlainBadges.jsx';

const EMPTY_FORM = {
  name: '',
  tenantId: '',
  city: '',
  address: '',
  phone: '',
  adminName: '',
  adminEmail: '',
  adminPassword: 'cafe123',
  plan: 'Pro',
  status: 'Active',
  monthlyRevenueBase: 95000,
};

export function SuperAdminDashboardPage() {
  const navigate = useNavigate();
  const {
    state,
    session,
    logout,
    impersonateCafe,
    createCafe,
    updateCafe,
    toggleCafeStatus,
  } = useCafePlatform();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTenantId, setEditingTenantId] = useState(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [createdCafeNotice, setCreatedCafeNotice] = useState(null);

  const metrics = useMemo(() => {
    const activeCafes = state.cafes.filter((c) => c.status === 'Active').length;
    const totalStaff = state.cafes.reduce(
      (sum, cafe) => sum + (state.staffByCafe[cafe.tenantId]?.length || 0),
      0
    );
    const totalMonthlyRevenue = state.cafes.reduce((sum, cafe) => {
      const liveOrdersRevenue = (state.paymentsByCafe[cafe.tenantId] || []).reduce(
        (pSum, pay) => pSum + Number(pay.amount || 0),
        0
      );
      return sum + Number(cafe.monthlyRevenueBase || 0) + liveOrdersRevenue;
    }, 0);
    return { activeCafes, totalCafes: state.cafes.length, totalStaff, totalMonthlyRevenue };
  }, [state]);

  const filteredCafes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.cafes.filter((cafe) => {
      if (statusFilter !== 'All' && cafe.status !== statusFilter) return false;
      if (!q) return true;
      return (
        cafe.name.toLowerCase().includes(q) ||
        cafe.tenantId.toLowerCase().includes(q) ||
        cafe.city.toLowerCase().includes(q) ||
        cafe.adminName.toLowerCase().includes(q) ||
        cafe.adminEmail.toLowerCase().includes(q)
      );
    });
  }, [state.cafes, search, statusFilter]);

  if (!session || session.role !== 'SUPER_ADMIN') {
    return <Navigate to="/" replace />;
  }

  const openCreateDrawer = () => {
    setEditingTenantId(null);
    setSlugTouched(false);
    setForm(EMPTY_FORM);
    setFormError('');
    setDrawerOpen(true);
  };

  const openEditDrawer = (cafe) => {
    setEditingTenantId(cafe.tenantId);
    setSlugTouched(true);
    setForm({
      name: cafe.name,
      tenantId: cafe.tenantId,
      city: cafe.city,
      address: cafe.address || '',
      phone: cafe.phone || '',
      adminName: cafe.adminName,
      adminEmail: cafe.adminEmail,
      adminPassword: cafe.adminPassword,
      plan: cafe.plan,
      status: cafe.status,
      monthlyRevenueBase: cafe.monthlyRevenueBase || 95000,
    });
    setFormError('');
    setDrawerOpen(true);
  };

  const handleSaveCafe = (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.name.trim() || !form.city.trim() || !form.adminName.trim() || !form.adminEmail.trim()) {
      setFormError('Please fill in Cafe Name, City, Manager Name, and Manager Email.');
      return;
    }

    if (editingTenantId) {
      updateCafe(editingTenantId, {
        name: form.name.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
        phone: form.phone.trim(),
        adminName: form.adminName.trim(),
        adminEmail: form.adminEmail.trim(),
        adminPassword: form.adminPassword || 'cafe123',
        plan: form.plan,
        status: form.status,
        monthlyRevenueBase: Number(form.monthlyRevenueBase) || 95000,
      });
      setDrawerOpen(false);
      return;
    }

    const res = createCafe(form);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }

    setCreatedCafeNotice(res.cafe);
    setDrawerOpen(false);
  };

  const handleImpersonate = (tenantId) => {
    impersonateCafe(tenantId);
    navigate(`/cafe/${tenantId}/dashboard`);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Executive Navy/Slate Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950 text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight">
                CafeHub Super Admin Console
              </h1>
              <p className="text-xs text-slate-300">
                Signed in as {session.name} · {session.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={openCreateDrawer}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-500 transition shadow-sm"
            >
              <Plus className="h-4 w-4" />
              + Onboard New Cafe
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-slate-800 transition"
            >
              <LogOut className="h-4 w-4" />
              Log Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-6">
        {/* New Cafe Confirmation Banner with Instant Links */}
        {createdCafeNotice && (
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-indigo-700 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-900">
                  {createdCafeNotice.name} ({createdCafeNotice.tenantId}) is now live!
                </p>
                <p className="text-xs text-slate-600">
                  Admin login: <strong>{createdCafeNotice.adminEmail}</strong> / Password:{' '}
                  <strong>{createdCafeNotice.adminPassword}</strong> · Preloaded with 20 menu items and Tables 1–8.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to={`/cafe/${createdCafeNotice.tenantId}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
              >
                Open Cafe Website
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => handleImpersonate(createdCafeNotice.tenantId)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
              >
                Open Cafe Admin Portal
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCreatedCafeNotice(null)}
                className="rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Summary Metric Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Active Cafes
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                {metrics.activeCafes}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Out of {metrics.totalCafes} registered cafes
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
              <Store className="h-6 w-6" />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Monthly Revenue
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                {formatRupees(metrics.totalMonthlyRevenue)}
              </p>
              <p className="mt-1 text-xs text-slate-500">Combined revenue across active tenants</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <IndianRupee className="h-6 w-6" />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Active Staff Across Tenants
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                {metrics.totalStaff}
              </p>
              <p className="mt-1 text-xs text-slate-500">Waiters, baristas & counter cashiers</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-800">
              <Users className="h-6 w-6" />
            </div>
          </div>
        </section>

        {/* Active Tenant Cafes Table Card */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-slate-200 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Active Tenant Cafes
              </h2>
              <p className="text-xs text-slate-500">
                Manage cafes, open live customer sites, or sign in directly as any Cafe Admin.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search cafe, city, manager..."
                  className="w-full sm:w-64 rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by cafe status"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-600 focus:outline-none"
              >
                <option value="All">All Statuses</option>
                {CAFE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-900 text-xs font-semibold uppercase tracking-wide text-slate-200">
                <tr>
                  <th className="px-4 py-3.5">Cafe Name & Tenant ID</th>
                  <th className="px-4 py-3.5">Location / City</th>
                  <th className="px-4 py-3.5">Cafe Admin Name & Email</th>
                  <th className="px-4 py-3.5">Direct Live Links</th>
                  <th className="px-4 py-3.5">Subscription Plan</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {filteredCafes.map((cafe) => (
                  <tr key={cafe.tenantId} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 font-bold text-xs">
                          <Building2 className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{cafe.name}</p>
                          <p className="font-mono text-xs text-slate-500">{cafe.tenantId}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-slate-700 font-medium">{cafe.city}</td>

                    <td className="px-4 py-4">
                      <p className="font-medium text-slate-900">{cafe.adminName}</p>
                      <p className="text-xs text-slate-500">{cafe.adminEmail}</p>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-col gap-1.5">
                        <Link
                          to={`/cafe/${cafe.tenantId}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 hover:underline"
                        >
                          Open Cafe Website
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                        <Link
                          to={`/cafe/${cafe.tenantId}/dashboard`}
                          onClick={() => impersonateCafe(cafe.tenantId)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-950 hover:underline"
                        >
                          Open Cafe Admin Portal
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <PlainStatusBadge label={cafe.plan} />
                    </td>

                    <td className="px-4 py-4">
                      <PlainStatusBadge label={cafe.status} />
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleImpersonate(cafe.tenantId)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition whitespace-nowrap"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Login as Cafe Admin
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditDrawer(cafe)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCafeStatus(cafe.tenantId)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition whitespace-nowrap"
                        >
                          <Power className="h-3.5 w-3.5" />
                          Toggle Status
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredCafes.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                      No cafes match your search or status filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Off-Canvas Drawer: Onboard New Cafe / Edit Cafe */}
      <OffCanvasDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingTenantId ? `Edit ${form.name}` : 'Onboard New Cafe'}
        subtitle={
          editingTenantId
            ? 'Update cafe details, plan, status, or manager login credentials.'
            : 'Automatically provisions a live 3D website, Admin Portal, 20 menu items, and Tables 1–8.'
        }
        headerTone="navy"
        footer={
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="cafe-onboarding-form"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
            >
              {editingTenantId ? 'Save Changes' : 'Create Cafe & Generate Links'}
            </button>
          </div>
        }
      >
        <form id="cafe-onboarding-form" onSubmit={handleSaveCafe} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {formError}
            </div>
          )}

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Cafe Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  name: nextName,
                  tenantId: !editingTenantId && !slugTouched ? slugifyTenantId(nextName) : prev.tenantId,
                }));
              }}
              placeholder="e.g., Cinnamon Bean Cafe"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Tenant ID *</label>
              <input
                type="text"
                disabled={Boolean(editingTenantId)}
                value={form.tenantId}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm((prev) => ({ ...prev, tenantId: slugifyTenantId(e.target.value) }));
                }}
                placeholder="cinnamon-bean"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono disabled:bg-slate-100 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Location / City *</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                placeholder="e.g., Jaipur"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Street Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
              placeholder="e.g., C-Scheme, Ashok Marg, Jaipur"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Cafe Admin Login Credentials
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Manager Name *</label>
                <input
                  type="text"
                  value={form.adminName}
                  onChange={(e) => setForm((prev) => ({ ...prev, adminName: e.target.value }))}
                  placeholder="e.g., Kabir Rathore"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Manager Email *</label>
                <input
                  type="email"
                  value={form.adminEmail}
                  onChange={(e) => setForm((prev) => ({ ...prev, adminEmail: e.target.value }))}
                  placeholder="manager@cinnamonbean.com"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Manager Password</label>
                <input
                  type="text"
                  value={form.adminPassword}
                  onChange={(e) => setForm((prev) => ({ ...prev, adminPassword: e.target.value }))}
                  placeholder="cafe123"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Monthly Baseline Revenue (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.monthlyRevenueBase}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, monthlyRevenueBase: Number(e.target.value) }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Subscription Plan</label>
              <select
                value={form.plan}
                onChange={(e) => setForm((prev) => ({ ...prev, plan: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
              >
                {SUBSCRIPTION_PLANS.map((plan) => (
                  <option key={plan} value={plan}>
                    {plan}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
              >
                {CAFE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!editingTenantId && form.tenantId && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-xs text-slate-700 space-y-1">
              <p className="font-semibold text-indigo-950">Preview of Auto-Generated Live Links:</p>
              <p className="font-mono text-[11px]">Website: /cafe/{form.tenantId}</p>
              <p className="font-mono text-[11px]">Admin Portal: /cafe/{form.tenantId}/dashboard</p>
            </div>
          )}
        </form>
      </OffCanvasDrawer>
    </div>
  );
}
