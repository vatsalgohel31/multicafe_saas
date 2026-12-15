import { Clock, ExternalLink, MapPin, Phone, Star } from 'lucide-react';
import { useLocale } from '../../context/LocaleContext.jsx';
import { safeExternalUrl } from '../../lib/format.js';

const DAY_ORDER = [
  { key: 'mon', sv: 'Måndag', en: 'Monday' },
  { key: 'tue', sv: 'Tisdag', en: 'Tuesday' },
  { key: 'wed', sv: 'Onsdag', en: 'Wednesday' },
  { key: 'thu', sv: 'Torsdag', en: 'Thursday' },
  { key: 'fri', sv: 'Fredag', en: 'Friday' },
  { key: 'sat', sv: 'Lördag', en: 'Saturday' },
  { key: 'sun', sv: 'Söndag', en: 'Sunday' },
];

export function OpeningHoursCard({ cafe }) {
  const { locale, t } = useLocale();
  const weekly = cafe.openingHours?.weekly || {};
  const holidays = cafe.openingHours?.holidays || [];
  const mapsUrl = safeExternalUrl(cafe.googleMapsUrl);
  const reviewsUrl = safeExternalUrl(cafe.googleReviewsUrl);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-4">
          <Clock className="h-5 w-5 text-amber-700" />
          <h2 className="font-display text-xl font-semibold text-slate-900">{t.openingHours}</h2>
        </div>
        <dl className="divide-y divide-slate-100 text-sm">
          {DAY_ORDER.map((day) => {
            const slot = weekly[day.key];
            return (
              <div key={day.key} className="flex items-center justify-between py-2.5">
                <dt className="font-medium text-slate-700">{locale === 'sv' ? day.sv : day.en}</dt>
                <dd className="font-mono text-xs sm:text-sm text-slate-600">
                  {!slot || slot.closed ? (
                    <span className="text-rose-600 font-medium">{t.closed}</span>
                  ) : (
                    `${slot.open} – ${slot.close}`
                  )}
                </dd>
              </div>
            );
          })}
        </dl>

        {holidays.length > 0 && (
          <div className="mt-4 rounded-xl bg-amber-50/70 border border-amber-200/70 p-3 text-xs text-amber-900">
            <p className="font-semibold mb-1">
              {locale === 'sv' ? 'Avvikande öppettider' : 'Holiday Hours'}
            </p>
            {holidays.map((h, idx) => (
              <p key={idx}>
                {h.date}: {locale === 'sv' ? h.noteSv : h.noteEn} —{' '}
                {h.closed ? t.closed : `${h.open}–${h.close}`}
              </p>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm flex flex-col justify-between gap-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-5 w-5 text-amber-700" />
            <h2 className="font-display text-xl font-semibold text-slate-900">{t.findUs}</h2>
          </div>

          <div className="space-y-2 text-sm text-slate-600">
            <p className="font-semibold text-slate-900">{cafe.name}</p>
            <p>{[cafe.addressLine, cafe.postalCode, cafe.city].filter(Boolean).join(', ')}</p>
            {cafe.phone && (
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-slate-400" />
                <a href={`tel:${cafe.phone}`} className="hover:underline">
                  {cafe.phone}
                </a>
              </p>
            )}
            {cafe.contactEmail && (
              <p>
                <a href={`mailto:${cafe.contactEmail}`} className="text-slate-700 hover:underline">
                  {cafe.contactEmail}
                </a>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
            >
              <ExternalLink className="h-4 w-4" />
              {t.openInMaps}
            </a>
          )}
          {reviewsUrl && (
            <a
              href={reviewsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition"
            >
              <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
              {t.leaveReview}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
