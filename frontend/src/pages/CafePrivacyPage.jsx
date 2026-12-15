import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useLocale } from '../context/LocaleContext.jsx';
import { LanguageToggle } from '../components/common/LanguageToggle.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';

export function CafePrivacyPage({ forcedSlug = null }) {
  const { slug: paramSlug } = useParams();
  const slug = forcedSlug || paramSlug;
  const { locale, t } = useLocale();
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest(`/api/public/${slug}/privacy`)
      .then((res) => {
        if (active) setPolicy(res);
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

  if (loading) return <LoadingSpinner label="Loading privacy policy..." />;
  if (error || !policy) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
        <p className="text-sm text-rose-700">{error || 'Privacy policy not found.'}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-3.5 sm:px-6 flex items-center justify-between">
          <Link
            to={`/${policy.slug}`}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            {policy.cafeName}
          </Link>
          <LanguageToggle />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <article className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
                {locale === 'sv' ? 'Integritetspolicy' : 'Privacy Policy'}
              </h1>
              <p className="text-xs text-slate-500">
                {policy.cafeName} · Version {policy.privacyPolicyVersion} · GDPR / IMY
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-1">
            <p>
              <strong>{locale === 'sv' ? 'Personuppgiftsansvarig' : 'Data Controller'}:</strong>{' '}
              {policy.cafeName}
            </p>
            {policy.orgNumber && (
              <p>
                <strong>Org.nr:</strong> {policy.orgNumber}
              </p>
            )}
            {policy.contactEmail && (
              <p>
                <strong>{locale === 'sv' ? 'Kontakt' : 'Contact'}:</strong> {policy.contactEmail}
              </p>
            )}
            <p>
              <strong>{locale === 'sv' ? 'Lagringstid bokningar' : 'Booking Retention'}:</strong>{' '}
              {policy.bookingRetentionDays} {locale === 'sv' ? 'dagar' : 'days'}
            </p>
          </div>

          <div className="prose prose-slate max-w-none text-sm leading-relaxed text-slate-700 whitespace-pre-line">
            {locale === 'sv' ? policy.privacyPolicySv : policy.privacyPolicyEn}
          </div>

          <div className="pt-2">
            <Link
              to={`/${policy.slug}`}
              className="inline-flex min-h-[42px] items-center rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white"
            >
              {t.backToStorefront}
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
