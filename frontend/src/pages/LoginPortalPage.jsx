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
  ShieldCheck,
  Store,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import { isValidEmail, validatePasswordField } from '../lib/validation.js';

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
    setShowPassword(false);
    setError('');
    setNotice('');
  };

  const handleFillDemoStaff = () => {
    const selectedCafe =
      state.cafes.find((c) => c.tenantId === selectedTenantId || c.id === selectedTenantId) ||
      state.cafes[0];
    if (!selectedCafe) return;
    const staffList =
      state.staffByCafe[selectedCafe.tenantId] || state.staffByCafe[selectedCafe.id] || [];
    const firstStaff = staffList.find((s) => s.active !== false) || staffList[0];
    if (!firstStaff) {
      setError(`No staff account found for ${selectedCafe.name}.`);
      return;
    }
    setSelectedTenantId(selectedCafe.tenantId);
    setEmail(firstStaff.email);
    setPassword(firstStaff.password);
    setError('');
    setNotice(`Filled demo staff login for ${firstStaff.name} (${selectedCafe.name}).`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (roleTab !== 'SUPER_ADMIN' && !selectedTenantId) {
      setError('Please select a registered cafe first.');
      return;
    }

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    const pwdErr = validatePasswordField(password, { required: true, min: 6 });
    if (pwdErr) {
      setError(pwdErr);
      return;
    }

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
      {/* Left Minimalist Brand Showcase Column */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#1B120C] via-[#2C1A10] to-[#0F172A] text-white lg:w-[46%] xl:w-[48%] p-8 sm:p-12 lg:p-14 flex flex-col justify-between">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />

        <div className="relative flex items-center gap-3">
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

        <div className="relative my-10 space-y-5 max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Hospitality Workspace
          </p>
          <h1 className="font-display text-3xl sm:text-4xl xl:text-5xl font-semibold leading-[1.15]">
            Run every cafe table, order, menu, and website from one place.
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Sign in with your assigned role credentials to manage multi-cafe tenants, oversee live
            tables and billing counters, or serve floor orders in real time.
          </p>
        </div>

        <div className="relative pt-6 border-t border-white/10 text-xs text-slate-300">
          CafeHub Workspace · Secure Role-Based Access
        </div>
      </div>

      {/* Right Clean Login Card Column */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-md space-y-5">
          {session && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                  Signed In Session Active
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  {session.name} (
                  {session.role === 'SUPER_ADMIN'
                    ? 'Super Admin'
                    : session.role === 'CAFE_ADMIN'
                      ? 'Cafe Admin'
                      : 'Cafe Staff'}
                  )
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
                Choose your role below and enter your credentials.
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

            {roleTab === 'CAFE_STAFF' && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3">
                <div className="min-w-0 text-xs text-amber-950">
                  <p className="font-semibold">Demo Staff Account</p>
                  <p className="truncate text-amber-800">
                    Fills active waiter credentials for the selected cafe
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleFillDemoStaff}
                  className="shrink-0 rounded-xl bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700 transition shadow-sm"
                >
                  Fill Demo Staff
                </button>
              </div>
            )}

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

            <form noValidate onSubmit={handleSubmit} className="space-y-4">
              {roleTab !== 'SUPER_ADMIN' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="cafe-selector"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Select Cafe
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
                    placeholder="Enter your email address"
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
                    type={roleTab !== 'CAFE_STAFF' && showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`w-full rounded-xl border border-slate-300 bg-white pl-10 ${
                      roleTab !== 'CAFE_STAFF' ? 'pr-11' : 'pr-4'
                    } py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20`}
                  />
                  {roleTab !== 'CAFE_STAFF' && (
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  )}
                </div>
              </div>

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
