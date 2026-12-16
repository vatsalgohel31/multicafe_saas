import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Coffee,
  Eye,
  EyeOff,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Store,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import { PlainStatusBadge } from '../components/common/PlainBadges.jsx';

const ROLE_TABS = [
  { id: 'SUPER_ADMIN', label: 'Super Admin', icon: ShieldCheck },
  { id: 'CAFE_ADMIN', label: 'Cafe Admin', icon: Store },
  { id: 'CAFE_STAFF', label: 'Cafe Staff', icon: Users },
];

export function LoginPortalPage() {
  const navigate = useNavigate();
  const {
    state,
    session,
    loginSuperAdmin,
    loginCafeAdmin,
    loginCafeStaff,
    logout,
    resetDemoData,
  } = useCafePlatform();

  const [roleTab, setRoleTab] = useState('SUPER_ADMIN');
  const [selectedTenantId, setSelectedTenantId] = useState(state.cafes[0]?.tenantId || 'brew-haven');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!state.cafes.some((c) => c.tenantId === selectedTenantId) && state.cafes[0]) {
      setSelectedTenantId(state.cafes[0].tenantId);
    }
  }, [state.cafes, selectedTenantId]);

  const switchTab = (nextRole) => {
    setRoleTab(nextRole);
    setError('');
    setNotice('');
  };

  const handleQuickFill = () => {
    setError('');
    if (roleTab === 'SUPER_ADMIN') {
      setEmail('superadmin@platform.com');
      setPassword('admin123');
      setNotice('Demo Super Admin details filled. Click "Sign In" to continue.');
    } else if (roleTab === 'CAFE_ADMIN') {
      const targetCafe =
        state.cafes.find((c) => c.tenantId === 'brew-haven') || state.cafes[0];
      setSelectedTenantId(targetCafe.tenantId);
      setEmail(targetCafe.adminEmail);
      setPassword(targetCafe.adminPassword);
      setNotice(`Demo Cafe Admin details filled for ${targetCafe.name}. Click "Sign In" to open dashboard.`);
    } else {
      const targetCafe =
        state.cafes.find((c) => c.tenantId === 'brew-haven') || state.cafes[0];
      const staff = (state.staffByCafe[targetCafe.id] || [])[0];
      setSelectedTenantId(targetCafe.tenantId);
      setEmail(staff?.email || 'arjun@brewhaven.com');
      setPassword(staff?.password || 'staff123');
      setNotice(
        `Demo Staff details filled (${staff?.name || 'Waiter'} at ${targetCafe.name}). Click "Sign In" to open staff portal.`
      );
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    let result;
    if (roleTab === 'SUPER_ADMIN') {
      result = loginSuperAdmin(email, password);
    } else if (roleTab === 'CAFE_ADMIN') {
      result = loginCafeAdmin(selectedTenantId, email, password);
    } else {
      result = loginCafeStaff(selectedTenantId, email, password);
    }

    if (!result.ok) {
      setError(result.error);
      return;
    }

    navigate(result.redirectTo);
  };

  const selectedCafeStaff = state.staffByCafe[selectedTenantId] || [];

  const sessionDashboardLink =
    session?.role === 'SUPER_ADMIN'
      ? '/superadmin/dashboard'
      : session?.role === 'CAFE_ADMIN'
        ? `/cafe/${session.tenantId}/dashboard`
        : session?.role === 'CAFE_STAFF'
          ? `/cafe/${session.tenantId}/staff`
          : '/';

  return (
    <div className="min-h-screen bg-[#FAF6F1] flex flex-col lg:flex-row">
      {/* Left Brand Showcase Column */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#1B120C] via-[#2C1A10] to-[#0F172A] text-white lg:w-[48%] xl:w-[50%] p-6 sm:p-10 lg:p-12 flex flex-col justify-between">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />

        <div className="relative space-y-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500 text-[#1B120C] shadow-lg">
                <Coffee className="h-6 w-6" />
              </div>
              <div>
                <span className="font-display text-2xl font-bold tracking-tight text-white">
                  CafeHub
                </span>
                <p className="text-xs text-amber-200/80">Multi-Cafe Operations & Ordering Platform</p>
              </div>
            </div>
          </div>

          <div className="space-y-4 max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              4 Live Demo Cafes · Ready to Explore
            </span>
            <h1 className="font-display text-3xl sm:text-4xl xl:text-5xl font-semibold leading-[1.15]">
              Run every cafe table, order, menu, and 3D website from one place.
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Sign in as Platform Super Admin, Cafe Manager, or Waiter/Cashier—or jump straight
              into any live cafe storefront, interactive 3D motion site, or Table QR self-ordering page.
            </p>
          </div>

          {/* Live Quick Customer Links */}
          <div className="space-y-3 pt-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-200/80">
              Live Customer Storefronts & Table QR Demos
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {state.cafes.slice(0, 4).map((cafe) => (
                <div
                  key={cafe.tenantId}
                  className="rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm hover:bg-white/10 transition space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-white">{cafe.name}</p>
                      <p className="text-xs text-slate-300">{cafe.city}</p>
                    </div>
                    <PlainStatusBadge label={cafe.status} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/cafe/${cafe.tenantId}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 border border-amber-400/30 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/30 transition"
                    >
                      Open 3D Site
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                    <Link
                      to={`/cafe/${cafe.tenantId}/table/1`}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/20 transition"
                    >
                      Table 1 Order
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="relative mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
          <span>All prices in Indian Rupees (₹) · Real-time table sync enabled</span>
          <button
            type="button"
            onClick={() => {
              resetDemoData();
              setEmail('');
              setPassword('');
              setNotice('Demo data reset to fresh default cafes, menus, tables, and orders.');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
        </div>
      </div>

      {/* Right Login Card Column */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-md space-y-5">
          {session && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                  Signed In Session Active
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  {session.name} ({session.role === 'SUPER_ADMIN' ? 'Super Admin' : session.role === 'CAFE_ADMIN' ? 'Cafe Admin' : 'Cafe Staff'})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to={sessionDashboardLink}
                  className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
                >
                  Open Dashboard
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition"
                >
                  Log Out
                </button>
              </div>
            </div>
          )}

          <div className="rounded-3xl border border-amber-200/80 bg-white p-6 sm:p-8 shadow-xl shadow-amber-950/5 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">Sign In to Portal</h2>
              <p className="mt-1 text-sm text-slate-600">
                Choose your role below to access your workspace.
              </p>
            </div>

            {/* Role Selector Tabs */}
            <div
              role="tablist"
              aria-label="Login role selector"
              className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1.5"
            >
              {ROLE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = roleTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchTab(tab.id)}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-semibold transition ${
                      active
                        ? tab.id === 'SUPER_ADMIN'
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'bg-[#3B2314] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Quick-Fill Demo Button */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3">
              <div className="text-xs text-amber-950">
                <p className="font-semibold">Quick Testing Helper</p>
                <p className="text-amber-800">
                  {roleTab === 'SUPER_ADMIN'
                    ? 'superadmin@platform.com / admin123'
                    : roleTab === 'CAFE_ADMIN'
                      ? 'brew-haven · manager@brewhaven.com / cafe123'
                      : 'brew-haven · arjun@brewhaven.com / staff123'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleQuickFill}
                className="shrink-0 rounded-xl bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700 transition shadow-sm"
              >
                {roleTab === 'SUPER_ADMIN'
                  ? 'Demo Super Admin Login'
                  : roleTab === 'CAFE_ADMIN'
                    ? 'Demo Cafe Admin Login'
                    : 'Demo Staff Login'}
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
              >
                {error}
              </div>
            )}

            {notice && !error && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {roleTab !== 'SUPER_ADMIN' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="cafe-selector"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Select Cafe (Tenant ID)
                  </label>
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <select
                      id="cafe-selector"
                      value={selectedTenantId}
                      onChange={(e) => {
                        setSelectedTenantId(e.target.value);
                        setError('');
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                    >
                      {state.cafes.map((cafe) => (
                        <option key={cafe.tenantId} value={cafe.tenantId}>
                          {cafe.name} ({cafe.tenantId}) — {cafe.city}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700">
                  {roleTab === 'CAFE_STAFF' ? 'Staff Email Address' : 'Email Address'}
                </label>
                <div className="relative">
                  <UserCheck className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      roleTab === 'SUPER_ADMIN'
                        ? 'superadmin@platform.com'
                        : roleTab === 'CAFE_ADMIN'
                          ? 'manager@brewhaven.com'
                          : 'arjun@brewhaven.com'
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {roleTab === 'CAFE_STAFF' && selectedCafeStaff.length > 0 && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Available Staff at Selected Cafe
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCafeStaff.map((member) => (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => {
                          setEmail(member.email);
                          setPassword(member.password);
                          setNotice(`Selected ${member.name} (${member.role}).`);
                          setError('');
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-amber-400 hover:text-amber-900 transition"
                      >
                        {member.name} · {member.role}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-md transition ${
                  roleTab === 'SUPER_ADMIN'
                    ? 'bg-slate-900 hover:bg-indigo-700'
                    : 'bg-[#3B2314] hover:bg-[#52301B]'
                }`}
              >
                Sign In as{' '}
                {roleTab === 'SUPER_ADMIN'
                  ? 'Super Admin'
                  : roleTab === 'CAFE_ADMIN'
                    ? 'Cafe Admin'
                    : 'Cafe Staff'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
