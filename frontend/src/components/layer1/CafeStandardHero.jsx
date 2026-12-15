import { Link } from 'react-router-dom';
import { CalendarDays, Coffee, MapPin, QrCode } from 'lucide-react';
import { useLocale } from '../../context/LocaleContext.jsx';

export function CafeStandardHero({ cafe }) {
  const { locale, t } = useLocale();
  const hero = cafe.websiteConfig?.hero || {};
  const headline =
    locale === 'sv'
      ? hero.headlineSv || `Välkommen till ${cafe.name}`
      : hero.headlineEn || `Welcome to ${cafe.name}`;
  const subhead =
    locale === 'sv'
      ? hero.subheadSv || 'Välkommen in på nybryggt kaffe och säsongens bakverk.'
      : hero.subheadEn || 'Drop in for freshly brewed specialty coffee and seasonal bakes.';

  const primary = cafe.primaryColor || '#0F172A';
  const secondary = cafe.secondaryColor || '#059669';

  return (
    <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
      <div
        className="absolute inset-x-0 top-0 h-1.5"
        style={{ background: `linear-gradient(90deg, ${primary}, ${secondary})` }}
      />
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700">
            <Coffee className="h-3.5 w-3.5" style={{ color: secondary }} />
            <span>
              {cafe.city ? `${cafe.city}, SE` : 'Sweden'} · {cafe.name}
            </span>
          </div>

          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-5xl leading-[1.12]">
            {headline}
          </h1>

          <p className="text-base text-slate-600 sm:text-lg leading-relaxed">{subhead}</p>

          <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
            {cafe.enabledServices?.qrMenuView && (
              <Link
                to={`/${cafe.slug}/menu`}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
                style={{ backgroundColor: primary }}
              >
                <QrCode className="h-4 w-4" />
                {t.viewMenu}
              </Link>
            )}
            {cafe.enabledServices?.tableBooking && (
              <Link
                to={`/${cafe.slug}/book`}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                <CalendarDays className="h-4 w-4" style={{ color: secondary }} />
                {t.bookTable}
              </Link>
            )}
          </div>

          {(cafe.addressLine || cafe.city) && (
            <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
              <span>
                {[cafe.addressLine, cafe.postalCode, cafe.city].filter(Boolean).join(', ')}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
