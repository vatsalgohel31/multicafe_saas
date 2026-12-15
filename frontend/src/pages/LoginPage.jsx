import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Coffee, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect');
  const safeRedirect =
    redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
      ? redirectParam
      : null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      if (user.mustChangePassword) {
        navigate('/change-password', { replace: true });
        return;
      }
      if (safeRedirect) {
        navigate(safeRedirect, { replace: true });
        return;
      }
      if (user.role === 'SUPER_ADMIN') {
        navigate('/super-admin', { replace: true });
        return;
      }
      navigate(`/${user.cafe?.slug}/admin`, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <Link
            to="/"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-amber-400"
          >
            <Coffee className="h-6 w-6" />
          </Link>
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            Staff & Admin Sign In
          </h1>
          <p className="text-xs text-slate-500">
            Access tokens stay in memory; refresh sessions use HttpOnly Secure cookies.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@abccafe.se"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800 transition disabled:opacity-60"
          >
            <Lock className="h-4 w-4 text-amber-400" />
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="text-center">
          <Link to={safeRedirect || '/'} className="text-xs font-medium text-slate-500 hover:text-slate-900">
            ← {safeRedirect ? 'Return to Previous Page' : 'Back to Platform Directory'}
          </Link>
        </div>

        {import.meta.env.DEV && (
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 space-y-2.5 text-xs">
            <p className="font-semibold text-amber-950">Local Demo Quick-Fill (Dev Mode)</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Super Admin', email: 'superadmin@fikaos.se', pass: 'FikaSuperAdmin!2026' },
                { label: 'ABC Admin', email: 'admin@abccafe.se', pass: 'CafeAdmin!2026' },
                { label: 'ABC Staff', email: 'staff@abccafe.se', pass: 'CafeStaff!2026' },
                { label: 'XYZ Admin (POS)', email: 'admin@xyzcafe.se', pass: 'CafeAdmin!2026' },
              ].map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                  }}
                  className="rounded-xl border border-amber-300/80 bg-white px-2.5 py-2 text-left font-semibold text-amber-950 hover:bg-amber-100 transition"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
