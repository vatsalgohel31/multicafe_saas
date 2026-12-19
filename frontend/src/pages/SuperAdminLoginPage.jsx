import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import { isValidEmail, validatePasswordField } from '../lib/validation.js';

export function SuperAdminLoginPage() {
  const navigate = useNavigate();
  const { session, loginSuperAdmin } = useCafePlatform();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  if (session?.role === 'SUPER_ADMIN') {
    return <Navigate to="/superadmin/dashboard" replace />;
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!isValidEmail(email)) {
      setError('Please enter a valid Super Admin email address.');
      return;
    }

    const pwdErr = validatePasswordField(password, { required: true, min: 6 });
    if (pwdErr) {
      setError(pwdErr);
      return;
    }

    const result = loginSuperAdmin(email, password);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    navigate(result.redirectTo);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-5 sm:p-8 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-28 -right-28 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -left-28 h-80 w-80 rounded-full bg-slate-700/25 blur-3xl" />

      <div className="relative w-full max-w-md space-y-6">
        <div className="flex items-center justify-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-2xl font-bold tracking-tight text-white">
              CafeHub Super Admin
            </p>
            <p className="text-xs text-slate-400">Platform Tenant Management Access</p>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-white text-slate-900 p-6 sm:p-8 shadow-2xl space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Super Admin Sign In
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Enter your Super Admin email and password to manage registered cafes.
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
              <label htmlFor="superadmin-email" className="block text-xs font-semibold text-slate-700">
                Super Admin Email
              </label>
              <div className="relative">
                <UserCheck className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="superadmin-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter Super Admin email"
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="superadmin-password"
                className="block text-xs font-semibold text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="superadmin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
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

            <button
              type="submit"
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-md hover:bg-indigo-700 transition"
            >
              Sign In to Super Admin
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
