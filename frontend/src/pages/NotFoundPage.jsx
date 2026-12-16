import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#FAF6F1] flex items-center justify-center px-4">
      <div className="max-w-md w-full rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm space-y-4">
        <p className="font-mono text-xs font-bold uppercase tracking-widest text-amber-700">404</p>
        <h1 className="font-display text-3xl font-semibold text-[#3B2314]">Page Not Found</h1>
        <p className="text-sm text-slate-600">
          The page or cafe link you opened does not exist.
        </p>
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center rounded-xl bg-[#3B2314] px-6 text-xs font-semibold text-white hover:bg-[#52301B] transition"
        >
          Return to Login Portal
        </Link>
      </div>
    </div>
  );
}
