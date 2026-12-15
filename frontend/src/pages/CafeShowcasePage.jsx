import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarDays, Coffee, QrCode, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useLocale } from '../context/LocaleContext.jsx';
import { LanguageToggle } from '../components/common/LanguageToggle.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { CookieConsentBanner } from '../components/common/CookieConsentBanner.jsx';
import { CafeHero3D } from '../components/layer1/CafeHero3D.jsx';
import { CafeStandardHero } from '../components/layer1/CafeStandardHero.jsx';
import { OpeningHoursCard } from '../components/layer1/OpeningHoursCard.jsx';
import { GalleryShowcase } from '../components/layer1/GalleryShowcase.jsx';

export function CafeShowcaseView({ initialCafe }) {
  const { locale, t } = useLocale();
  const cafe = initialCafe;
  const story =
    locale === 'sv'
      ? cafe.websiteConfig?.story?.sv
      : cafe.websiteConfig?.story?.en || cafe.websiteConfig?.story?.sv;

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link to={`/${cafe.slug}`} className="flex items-center gap-2.5 min-w-0">
            {cafe.logoUrl ? (
              <img
                src={cafe.logoUrl}
                alt={cafe.name}
                className="h-9 w-9 rounded-xl object-cover shrink-0"
              />
            ) : (
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: cafe.primaryColor || '#1E293B' }}
              >
                <Coffee className="h-4 w-4" />
              </div>
            )}
            <span className="truncate font-display text-lg font-semibold text-slate-900">
              {cafe.name}
            </span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            {cafe.enabledServices?.qrMenuView && (
              <Link
                to={`/${cafe.slug}/menu`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.viewMenu}</span>
                <span className="sm:hidden">{locale === 'sv' ? 'Meny' : 'Menu'}</span>
              </Link>
            )}
            {cafe.enabledServices?.tableBooking && (
              <Link
                to={`/${cafe.slug}/book`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                style={{ backgroundColor: cafe.primaryColor || '#1E293B' }}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.bookTable}</span>
                <span className="sm:hidden">{locale === 'sv' ? 'Boka' : 'Book'}</span>
              </Link>
            )}
            <LanguageToggle />
          </nav>
        </div>
      </header>

      {/* Layer 1 Hero */}
      {cafe.websiteStyle === 'CUSTOM_3D' ? (
        <CafeHero3D cafe={cafe} />
      ) : (
        <CafeStandardHero cafe={cafe} />
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-12 px-4 py-12 sm:px-6 lg:px-8">
        {story && (
          <section className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-10 shadow-sm">
            <h2 className="font-display text-2xl font-semibold text-slate-900">{t.ourStory}</h2>
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600">{story}</p>
          </section>
        )}

        <GalleryShowcase images={cafe.galleryImages} cafeName={cafe.name} />
        <OpeningHoursCard cafe={cafe} />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            <span>
              {cafe.name} {cafe.orgNumber ? `· Org.nr ${cafe.orgNumber}` : ''} · GDPR Compliant
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link to={`/${cafe.slug}/privacy`} className="hover:underline text-slate-700">
              {t.privacyPolicy}
            </Link>
            <Link to={`/${cafe.slug}/admin`} className="hover:underline text-slate-700">
              {t.cafeAdmin}
            </Link>
          </div>
        </div>
      </footer>

      <CookieConsentBanner
        slug={cafe.slug}
        policyVersion={cafe.privacyPolicyVersion}
        primaryColor={cafe.primaryColor}
      />
    </div>
  );
}

export function CafeShowcasePage({ forcedSlug = null }) {
  const { slug: paramSlug } = useParams();
  const slug = forcedSlug || paramSlug;
  const [cafe, setCafe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    apiRequest(`/api/public/${slug}/bootstrap`)
      .then((res) => {
        if (active) setCafe(res.cafe);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Cafe not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) return <LoadingSpinner label="Loading storefront..." />;
  if (error || !cafe) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm space-y-4">
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            Cafe Unavailable
          </h1>
          <p className="text-sm text-slate-600">{error}</p>
          <Link
            to="/"
            className="inline-flex min-h-[42px] items-center rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white"
          >
            Platform Home
          </Link>
        </div>
      </div>
    );
  }

  return <CafeShowcaseView initialCafe={cafe} />;
}
