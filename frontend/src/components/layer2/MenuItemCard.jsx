import { Plus, AlertTriangle } from 'lucide-react';
import { DIETARY_LABELS, EU_ALLERGEN_LABELS } from '../../i18n/translations.js';
import { useLocale } from '../../context/LocaleContext.jsx';
import { optimizeCloudinaryUrl } from '../../lib/cloudinary.js';
import { formatSek, formatVatLabel } from '../../lib/format.js';

export function MenuItemCard({ item, canOrder = false, onAddToOrder, secondaryColor = '#B45309' }) {
  const { locale, t } = useLocale();
  const name = locale === 'sv' ? item.nameSv : item.nameEn || item.nameSv;
  const description =
    locale === 'sv' ? item.descriptionSv : item.descriptionEn || item.descriptionSv;

  return (
    <article
      className={`group flex flex-col sm:flex-row gap-4 rounded-2xl border bg-white p-4 shadow-sm transition ${
        item.isAvailable
          ? 'border-slate-200/90 hover:border-slate-300 hover:shadow-md'
          : 'border-slate-200/60 opacity-65 bg-slate-50/70'
      }`}
    >
      {item.imageUrl && (
        <div className="h-44 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100">
          <img
            src={optimizeCloudinaryUrl(item.imageUrl, 800)}
            alt={name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        </div>
      )}

      <div className="flex flex-1 flex-col justify-between gap-2 min-w-0">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-900 leading-snug">{name}</h3>
            <div className="text-right shrink-0">
              <p className="text-base font-bold text-slate-900 tabular-nums">
                {formatSek(item.priceOre, locale)}
              </p>
              <p className="text-[11px] text-slate-400">
                {formatVatLabel(item.vatRateBps, locale)}
              </p>
            </div>
          </div>

          {description && (
            <p className="mt-1 text-sm text-slate-600 leading-relaxed line-clamp-3">
              {description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {(item.dietaryTags || []).map((tag) => {
              const label = DIETARY_LABELS[tag]?.[locale] || tag;
              return (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 text-[11px] font-medium text-emerald-800"
                >
                  {label}
                </span>
              );
            })}

            {(item.allergens || []).length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/80 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                <AlertTriangle className="h-3 w-3 shrink-0" />
                {t.allergens}:{' '}
                {item.allergens
                  .map((a) => EU_ALLERGEN_LABELS[a]?.[locale] || a)
                  .join(', ')}
              </span>
            )}
          </div>

          {!item.isAvailable ? (
            <span className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600">
              {t.unavailable}
            </span>
          ) : (
            canOrder && (
              <button
                type="button"
                onClick={() => onAddToOrder?.(item)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90"
                style={{ backgroundColor: secondaryColor }}
              >
                <Plus className="h-3.5 w-3.5" />
                {t.addToOrder}
              </button>
            )
          )}
        </div>
      </div>
    </article>
  );
}
