import { useLocale } from '../../context/LocaleContext.jsx';
import { optimizeCloudinaryUrl } from '../../lib/cloudinary.js';

export function GalleryShowcase({ images = [], cafeName }) {
  const { locale, t } = useLocale();

  if (!images || images.length === 0) return null;

  return (
    <section className="space-y-5">
      <h2 className="font-display text-2xl font-semibold text-slate-900">{t.galleryTitle}</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((img) => {
          const caption = locale === 'sv' ? img.captionSv || img.captionEn : img.captionEn || img.captionSv;
          return (
            <figure
              key={img.id}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                <img
                  src={optimizeCloudinaryUrl(img.imageUrl, 800)}
                  alt={caption || cafeName}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
              {caption && (
                <figcaption className="px-4 py-3 text-xs font-medium text-slate-600">
                  {caption}
                </figcaption>
              )}
            </figure>
          );
        })}
      </div>
    </section>
  );
}
