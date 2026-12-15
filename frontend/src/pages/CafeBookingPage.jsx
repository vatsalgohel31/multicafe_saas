import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useLocale } from '../context/LocaleContext.jsx';
import { LanguageToggle } from '../components/common/LanguageToggle.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { BookingForm } from '../components/layer2/BookingForm.jsx';

export function CafeBookingPage({ forcedSlug = null }) {
  const { slug: paramSlug } = useParams();
  const slug = forcedSlug || paramSlug;
  const { t } = useLocale();
  const [cafe, setCafe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest(`/api/public/${slug}/bootstrap`)
      .then((res) => {
        if (active) setCafe(res.cafe);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) return <LoadingSpinner label="Loading reservation form..." />;
  if (error || !cafe) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-semibold text-slate-900">Unavailable</h1>
          <p className="text-sm text-slate-600">{error}</p>
          <Link to="/" className="inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white">
            Platform Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-3.5 sm:px-6 flex items-center justify-between">
          <Link
            to={`/${cafe.slug}`}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            {cafe.name}
          </Link>
          <LanguageToggle />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8 sm:py-12 sm:px-6 space-y-6">
        {!cafe.enabledServices?.tableBooking ? (
          <div className="rounded-3xl border border-amber-200 bg-white p-8 text-center space-y-3 shadow-sm">
            <h1 className="font-display text-2xl font-semibold text-slate-900">
              Table Booking Disabled
            </h1>
            <p className="text-sm text-slate-600">
              Online table reservations are currently not enabled for {cafe.name}.
            </p>
            <Link
              to={`/${cafe.slug}`}
              className="inline-flex min-h-[42px] items-center rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white"
            >
              {t.backToStorefront}
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <h1 className="font-display text-3xl font-semibold text-slate-900">
                {t.bookingTitle}
              </h1>
              <p className="text-sm text-slate-600">{t.bookingSubtitle}</p>
            </div>
            <BookingForm cafe={cafe} />
          </>
        )}
      </main>
    </div>
  );
}
