import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Coffee,
  Lock,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
} from 'lucide-react';
import { apiRequest, getApiBaseUrl } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLocale } from '../context/LocaleContext.jsx';
import { LanguageToggle } from '../components/common/LanguageToggle.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { CafeShowcaseView } from './CafeShowcasePage.jsx';

export function PlatformHomePage() {
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const [cafes, setCafes] = useState([]);
  const [customDomainCafe, setCustomDomainCafe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const platformDomain = (import.meta.env.VITE_PLATFORM_DOMAIN || 'localhost').toLowerCase();
    const currentHost = window.location.hostname.toLowerCase();
    const isCustomHost =
      currentHost &&
      currentHost !== 'localhost' &&
      currentHost !== '127.0.0.1' &&
      currentHost !== platformDomain &&
      !currentHost.endsWith('.vercel.app');

    (async () => {
      try {
        if (isCustomHost) {
          const byHost = await apiRequest('/api/public/by-host/bootstrap').catch(() => null);
          if (active && byHost?.cafe) {
            setCustomDomainCafe(byHost.cafe);
            setLoading(false);
            return;
          }
        }
        const res = await apiRequest('/api/public/cafes');
        if (active) setCafes(res.cafes || []);
      } catch (err) {
        if (active) setError(err.message || 'Unable to connect to API server.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [reloadNonce]);

  if (customDomainCafe) {
    return <CafeShowcaseView initialCafe={customDomainCafe} />;
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-amber-400">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                FikaOS
              </span>
              <span className="ml-2 hidden sm:inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-900">
                Sweden · EU
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <LanguageToggle />
            {user ? (
              <Link
                to={
                  user.role === 'SUPER_ADMIN'
                    ? '/super-admin'
                    : `/${user.cafe?.slug || 'abc-cafe'}/admin`
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
              >
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                {user.role === 'SUPER_ADMIN' ? t.superAdmin : t.cafeAdmin}
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
              >
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                {t.signIn}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-slate-200/80 bg-gradient-to-b from-white to-[#FAF8F5]">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-xs font-semibold text-amber-900">
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-700" />
                  <span>
                    SKVFS 2021:17 & GDPR / IMY Compliant · EU PostgreSQL RLS
                  </span>
                </div>

                <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-5xl leading-[1.1]">
                  {locale === 'sv'
                    ? '2-Lagers SaaS-plattform för Svenska Caféer'
                    : '2-Layer SaaS Platform for Swedish Cafes'}
                </h1>

                <p className="text-base text-slate-600 sm:text-lg leading-relaxed max-w-2xl">
                  {locale === 'sv'
                    ? 'Lager 1 skapar skräddarsydda varumärkeshemsidor med Google Business-profil och kak-samtycke. Lager 2 driver enhetlig QR-meny, bordsbokning och GDPR-efterlevnad isolerat med PostgreSQL RLS.'
                    : 'Layer 1 delivers custom brand websites with Google Business integration and opt-in cookies. Layer 2 powers standardized QR menus, table reservations, and GDPR DSAR tools isolated by PostgreSQL RLS.'}
                </p>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                    {locale === 'sv' ? 'Säkerhetsgrind (4-Gate Pipeline)' : '4-Gate Security Guardrail'}
                  </h2>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center">
                        1
                      </span>
                      <span>Tenant Resolution via slug or custom domain</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-amber-700 text-white text-[11px] font-bold flex items-center justify-center">
                        2
                      </span>
                      <span>JSONB Service Flags (`403 SERVICE_REVOKED` if disabled)</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center">
                        3
                      </span>
                      <span>JWT + Role Binding + PostgreSQL `SET LOCAL` RLS</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-sky-700 text-white text-[11px] font-bold flex items-center justify-center">
                        4
                      </span>
                      <span>Sweden Compliance (GDPR Consent & SKVFS 2021:17 POS Guard)</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Active Cafes Directory */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                {locale === 'sv' ? 'Anslutna Caféer' : 'Active Tenant Cafes'}
              </h2>
              <p className="text-sm text-slate-600">
                {locale === 'sv'
                  ? 'Utforska Layer 1-hemsidor, QR-menyer och bordsbokning.'
                  : 'Explore live Layer 1 showcases, QR menus, and table reservations.'}
              </p>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading active cafes..." />
          ) : error ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950 space-y-3">
              <p className="font-semibold">Backend API is currently waking up or unreachable</p>
              <p className="text-xs text-amber-900">
                {error} — Target API: <code>{getApiBaseUrl()}</code>. If running on free-tier cloud
                hosting, the backend may need a few seconds to wake up, or check that your backend
                server is running.
              </p>
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="inline-flex items-center rounded-lg bg-amber-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 transition"
              >
                Retry Connection
              </button>
            </div>
          ) : cafes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No active cafes seeded yet. Sign in as Super Admin to onboard a cafe.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {cafes.map((cafe) => {
                const services = cafe.enabledServices || {};
                return (
                  <article
                    key={cafe.id}
                    className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-12 w-12 items-center justify-center rounded-2xl text-white font-bold"
                            style={{ backgroundColor: cafe.primaryColor || '#1E293B' }}
                          >
                            <Store className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="font-display text-xl font-semibold text-slate-900">
                              {cafe.name}
                            </h3>
                            <p className="text-xs text-slate-500">
                              /{cafe.slug} {cafe.city ? `· ${cafe.city}, SE` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          {cafe.websiteStyle === 'CUSTOM_3D' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                              <Sparkles className="h-3 w-3" />
                              3D Site
                            </span>
                          )}
                          <StatusBadge
                            status={
                              cafe.posCertifiedSkvfs && services.posPayment
                                ? 'SKVFS POS ACTIVE'
                                : 'SAFE MVP'
                            }
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        {services.qrMenuView && (
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                            QR Menu
                          </span>
                        )}
                        {services.tableBooking && (
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                            Table Booking
                          </span>
                        )}
                        {services.posPayment && cafe.posCertifiedSkvfs && (
                          <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 font-medium text-emerald-800">
                            Certified POS Ordering
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5 pt-2 border-t border-slate-100">
                      <Link
                        to={`/${cafe.slug}`}
                        className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                        style={{ backgroundColor: cafe.primaryColor || '#1E293B' }}
                      >
                        Showcase
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      {services.qrMenuView && (
                        <Link
                          to={`/${cafe.slug}/menu`}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          Menu
                        </Link>
                      )}
                      {services.tableBooking && (
                        <Link
                          to={`/${cafe.slug}/book`}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <CalendarDays className="h-3.5 w-3.5" />
                          Book
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        FikaOS Sweden · EU-Hosted PostgreSQL RLS · GDPR / IMY & Skatteverket SKVFS 2021:17 Guarded
      </footer>
    </div>
  );
}
