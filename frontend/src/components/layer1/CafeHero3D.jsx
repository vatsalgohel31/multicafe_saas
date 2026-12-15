import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Coffee, MapPin, QrCode, Sparkles } from 'lucide-react';
import { useLocale } from '../../context/LocaleContext.jsx';

export function CafeHero3D({ cafe }) {
  const { locale, t } = useLocale();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const hero = cafe.websiteConfig?.hero || {};
  const headline =
    locale === 'sv'
      ? hero.headlineSv || `Välkommen till ${cafe.name}`
      : hero.headlineEn || `Welcome to ${cafe.name}`;
  const subhead =
    locale === 'sv'
      ? hero.subheadSv || 'Hantverkskaffe, nybakat fika och nordisk gästfrihet.'
      : hero.subheadEn || 'Artisan coffee, freshly baked pastries, and Nordic hospitality.';

  const primary = cafe.primaryColor || '#1E293B';
  const secondary = cafe.secondaryColor || '#B45309';

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: Number((-y * 10).toFixed(2)), ry: Number((x * 12).toFixed(2)) });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <section
      className="relative overflow-hidden text-white"
      style={{
        background: `radial-gradient(circle at 20% 20%, ${secondary}38 0%, transparent 45%), linear-gradient(135deg, ${primary} 0%, #0F172A 100%)`,
      }}
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>
                {cafe.city ? `${cafe.city}, Sweden` : 'Sweden'} · 3D Signature Experience
              </span>
            </div>

            <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl lg:text-6xl leading-[1.1]">
              {headline}
            </h1>

            <p className="max-w-xl text-base text-slate-200 sm:text-lg leading-relaxed">
              {subhead}
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
              {cafe.enabledServices?.qrMenuView && (
                <Link
                  to={`/${cafe.slug}/menu`}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:opacity-95"
                  style={{ backgroundColor: secondary }}
                >
                  <QrCode className="h-4 w-4" />
                  {t.viewMenu}
                </Link>
              )}
              {cafe.enabledServices?.tableBooking && (
                <Link
                  to={`/${cafe.slug}/book`}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  <CalendarDays className="h-4 w-4" />
                  {t.bookTable}
                </Link>
              )}
            </div>

            {(cafe.addressLine || cafe.city) && (
              <div className="flex items-center gap-2 text-xs text-slate-300 pt-1">
                <MapPin className="h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  {[cafe.addressLine, cafe.postalCode, cafe.city].filter(Boolean).join(', ')}
                </span>
              </div>
            )}
          </div>

          <div
            className="lg:col-span-5 perspective-1200"
            onPointerMove={handlePointerMove}
            onPointerLeave={resetTilt}
          >
            <div
              className="preserve-3d relative mx-auto max-w-sm rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-md transition-transform duration-200 ease-out"
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              <div className="animate-float-slow flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {cafe.logoUrl ? (
                      <img
                        src={cafe.logoUrl}
                        alt={cafe.name}
                        className="h-12 w-12 rounded-2xl object-cover ring-2 ring-white/20"
                      />
                    ) : (
                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-inner"
                        style={{ backgroundColor: secondary }}
                      >
                        <Coffee className="h-6 w-6" />
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-bold text-white">{cafe.name}</p>
                      <p className="text-xs text-slate-300">Stockholm Specialty Roastery</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-400/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 border border-emerald-400/30">
                    {locale === 'sv' ? 'Öppet' : 'Open'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/10 bg-slate-950/35 p-4">
                    <p className="text-[11px] uppercase tracking-wider text-slate-300">
                      {locale === 'sv' ? 'Signatur' : 'Signature'}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white">Kanelbulle & V60</p>
                    <p className="mt-0.5 text-xs text-amber-300">97,00 kr</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-slate-950/35 p-4">
                    <p className="text-[11px] uppercase tracking-wider text-slate-300">
                      {locale === 'sv' ? 'Bordsbokning' : 'Reservations'}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {locale === 'sv' ? 'Direktbekräftelse' : 'Instant Request'}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-300">GDPR · IMY</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs text-slate-200 flex items-center justify-between">
                  <span>{locale === 'sv' ? 'Skanna bords-QR' : 'Scan table QR'}</span>
                  <span className="font-mono text-amber-300">/{cafe.slug}/menu</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
