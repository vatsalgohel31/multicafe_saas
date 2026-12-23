import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  IndianRupee,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import { CAFE_STATUSES } from '../data/demoData.js';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import { formatRupees, slugifyTenantId } from '../lib/currency.js';
import {
  isValidEmail,
  validatePasswordField,
  validateTextField,
} from '../lib/validation.js';
import { OffCanvasDrawer } from '../components/common/OffCanvasDrawer.jsx';
import { PlainStatusBadge } from '../components/common/PlainBadges.jsx';

const EMPTY_FORM = {
  name: '',
  city: '',
  adminName: '',
  adminEmail: '',
  adminPassword: '',
  status: 'Active',
};

export function SuperAdminDashboardPage() {
  const navigate = useNavigate();
  const {
    state,
    session,
    logout,
    createCafe,
    updateCafe,
    toggleCafeStatus,
  } = useCafePlatform();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTenantId, setEditingTenantId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [createdCafeNotice, setCreatedCafeNotice] = useState(null);
  const [copiedLinkKey, setCopiedLinkKey] = useState('');

  const handleCopyCafeLink = async (key, path) => {
    const fullUrl = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
    setCopiedLinkKey(key);
    window.setTimeout(() => {
      setCopiedLinkKey((prev) => (prev === key ? '' : prev));
    }, 1800);
  };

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
    return <Navigate to="/superadmin" replace />;
  }

  const openCreateDrawer = () => {
    setEditingTenantId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setDrawerOpen(true);
  };

  const openEditDrawer = (cafe) => {
    setEditingTenantId(cafe.tenantId);
    setForm({
      name: cafe.name,
      city: cafe.city,
      adminName: cafe.adminName,
      adminEmail: cafe.adminEmail,
      adminPassword: '',
      status: cafe.status,
    });
    setFormError('');
    setDrawerOpen(true);
  };

  const handleSaveCafe = (e) => {
    e.preventDefault();
    setFormError('');

    const nameErr = validateTextField(form.name, 'Cafe Name', { min: 2, max: 80 });
    const cityErr = validateTextField(form.city, 'Location / City', { min: 2, max: 60 });
    const adminNameErr = validateTextField(form.adminName, 'Admin Name', { min: 2, max: 60 });
    if (nameErr || cityErr || adminNameErr) {
      setFormError(nameErr || cityErr || adminNameErr);
      return;
    }

    if (!isValidEmail(form.adminEmail)) {
      setFormError('Please enter a valid Admin Email address.');
      return;
    }

    const pwdErr = validatePasswordField(form.adminPassword, {
      required: !editingTenantId,
      min: 6,
    });
    if (pwdErr) {
      setFormError(pwdErr);
      return;
    }

    if (editingTenantId) {
      updateCafe(editingTenantId, {
        name: form.name.trim(),
        city: form.city.trim(),
        adminName: form.adminName.trim(),
        adminEmail: form.adminEmail.trim().toLowerCase(),
        adminPassword: form.adminPassword.trim(),
        status: form.status,
      });
      setDrawerOpen(false);
      return;
    }

    const res = createCafe({
      name: form.name.trim(),
      tenantId: slugifyTenantId(form.name),
      city: form.city.trim(),
      adminName: form.adminName.trim(),
      adminEmail: form.adminEmail.trim().toLowerCase(),
      adminPassword: form.adminPassword.trim(),
      status: form.status,
    });

    if (!res.ok) {
      setFormError(res.error);
      return;
    }

    setCreatedCafeNotice(res.cafe);
    setDrawerOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/superadmin');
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
              Onboard New Cafe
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
        {/* New Cafe Confirmation Banner */}
        {createdCafeNotice && (
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-indigo-700 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-900">
                  {createdCafeNotice.name} ({createdCafeNotice.tenantId}) is now created!
                </p>
                <p className="text-xs text-slate-600">
                  Admin login: <strong>{createdCafeNotice.adminEmail}</strong> · Preloaded with 20
                  menu items and Tables 1–8.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/${createdCafeNotice.tenantId}/admin`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
              >
                <Lock className="h-3.5 w-3.5" />
                Admin Link
                <ExternalLink className="h-3 w-3" />
              </Link>
              <Link
                to={`/${createdCafeNotice.tenantId}/staff`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 transition"
              >
                <Users className="h-3.5 w-3.5" />
                Staff Link
                <ExternalLink className="h-3 w-3" />
              </Link>
              <Link
                to={`/${createdCafeNotice.tenantId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
              >
                <Globe className="h-3.5 w-3.5" />
                Website Link
                <ExternalLink className="h-3 w-3" />
              </Link>
              <button
                type="button"
                onClick={() => setCreatedCafeNotice(null)}
                className="rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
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
                Manage cafes, edit details, or turn cafe service on and off.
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
                  <th className="px-4 py-3.5">Admin, Staff & Website Links</th>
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
                      <div className="flex flex-col gap-1.5 min-w-[215px]">
                        {[
                          {
                            key: `${cafe.tenantId}-admin`,
                            label: 'Admin Link',
                            path: `/${cafe.tenantId}/admin`,
                            icon: Lock,
                            tone: 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100',
                          },
                          {
                            key: `${cafe.tenantId}-staff`,
                            label: 'Staff Link',
                            path: `/${cafe.tenantId}/staff`,
                            icon: Users,
                            tone: 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100',
                          },
                          {
                            key: `${cafe.tenantId}-website`,
                            label: 'Website Link',
                            path: `/${cafe.tenantId}`,
                            icon: Globe,
                            tone: 'border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200',
                          },
                        ].map((linkItem) => {
                          const Icon = linkItem.icon;
                          const copied = copiedLinkKey === linkItem.key;
                          return (
                            <div key={linkItem.key} className="flex items-center gap-1.5">
                              <Link
                                to={linkItem.path}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`Open ${window.location.origin}${linkItem.path}`}
                                className={`flex-1 inline-flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${linkItem.tone}`}
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  <Icon className="h-3 w-3 shrink-0" />
                                  <span>{linkItem.label}</span>
                                </span>
                                <span className="inline-flex items-center gap-1 font-mono text-[10px] opacity-80">
                                  {linkItem.path}
                                  <ExternalLink className="h-3 w-3 shrink-0" />
                                </span>
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleCopyCafeLink(linkItem.key, linkItem.path)}
                                title={`Copy ${window.location.origin}${linkItem.path}`}
                                aria-label={`Copy ${linkItem.label} for ${cafe.name}`}
                                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 transition"
                              >
                                {copied ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <PlainStatusBadge label={cafe.status} />
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-2.5">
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
                          role="switch"
                          aria-checked={cafe.status !== 'Suspended'}
                          aria-label={`Toggle service for ${cafe.name}`}
                          onClick={() => toggleCafeStatus(cafe.tenantId)}
                          className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                            cafe.status === 'Suspended'
                              ? 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          }`}
                        >
                          <span
                            className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                              cafe.status === 'Suspended' ? 'bg-rose-400' : 'bg-emerald-600'
                            }`}
                          >
                            <span
                              className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                                cafe.status === 'Suspended' ? 'translate-x-0.5' : 'translate-x-3.5'
                              }`}
                            />
                          </span>
                          <span>{cafe.status === 'Suspended' ? 'Service Off' : 'Service On'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredCafes.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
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
            ? 'Update cafe details, manager login credentials, or operational status.'
            : 'Automatically provisions a Cafe Admin Portal, 20 menu items, and Tables 1–8.'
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
              {editingTenantId ? 'Save Changes' : 'Create Cafe'}
            </button>
          </div>
        }
      >
        <form id="cafe-onboarding-form" noValidate onSubmit={handleSaveCafe} className="space-y-4">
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
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g., Cinnamon Bean Cafe"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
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

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Cafe Admin Credentials
            </p>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Admin Name *</label>
              <input
                type="text"
                value={form.adminName}
                onChange={(e) => setForm((prev) => ({ ...prev, adminName: e.target.value }))}
                placeholder="e.g., Kabir Rathore"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Admin Email *</label>
              <input
                type="email"
                value={form.adminEmail}
                onChange={(e) => setForm((prev) => ({ ...prev, adminEmail: e.target.value }))}
                placeholder="manager@cinnamonbean.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  {editingTenantId ? 'New Password (Optional)' : 'Password *'}
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={form.adminPassword}
                  onChange={(e) => setForm((prev) => ({ ...prev, adminPassword: e.target.value }))}
                  placeholder={editingTenantId ? 'Leave blank to keep existing' : 'Min 6 characters'}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
                />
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
          </div>
        </form>
      </OffCanvasDrawer>
    </div>
  );
}
