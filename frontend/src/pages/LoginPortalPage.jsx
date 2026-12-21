import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Coffee, Lock, UserCheck } from 'lucide-react';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import { isValidEmail, validatePasswordField } from '../lib/validation.js';

export function LoginPortalPage() {
  const navigate = useNavigate();
  const { state, session, loginCafePortal, logout } = useCafePlatform();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    const pwdErr = validatePasswordField(password, { required: true, min: 6 });
    if (pwdErr) {
      setError(pwdErr);
      return;
    }

    const result = loginCafePortal(email, password);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    navigate(result.redirectTo);
  };

  const sessionCafe = session?.tenantId
    ? state.cafes.find((c) => c.tenantId === session.tenantId)
    : null;
  const hasCafeSession =
    session &&
    (session.role === 'CAFE_ADMIN' || session.role === 'CAFE_STAFF') &&
    sessionCafe &&
    sessionCafe.status !== 'Suspended';
  const sessionDashboardLink =
    session?.role === 'CAFE_ADMIN'
      ? `/${session.tenantId}/admin`
      : session?.role === 'CAFE_STAFF'
        ? `/${session.tenantId}/staff`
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
            <p className="text-xs text-amber-200/80">Multi-Cafe Operations &amp; Ordering Platform</p>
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
            Enter your manager or staff email and password to open your cafe admin dashboard or
            assigned table workspace automatically.
          </p>
        </div>

        <div className="relative pt-6 border-t border-white/10 text-xs text-slate-300">
          CafeHub Workspace · Secure Role-Based Access
        </div>
      </div>

      {/* Right Clean Single Login Card Column */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-md space-y-5">
          {hasCafeSession && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                  Signed In Session Active
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  {session.name} ({session.role === 'CAFE_ADMIN' ? 'Cafe Admin' : 'Cafe Staff'})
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
                Enter your Cafe Manager or Cafe Staff email and password to continue.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
              >
                {error}
              </div>
            )}

            <form noValidate onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700">
                  Email Address
                </label>
                <div className="relative">
                  <UserCheck className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter manager or staff email"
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
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B2314] px-5 py-3 text-sm font-semibold text-white shadow-md hover:bg-[#52301B] transition"
              >
                Login
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
