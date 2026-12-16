import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  Coffee,
  Droplets,
  Flame,
  MapPin,
  Phone,
  QrCode,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import { formatRupees } from '../lib/currency.js';
import { VegNonVegIndicator } from '../components/common/PlainBadges.jsx';

const COFFEE_JOURNEY_STEPS = [
  {
    id: 'roasting',
    step: '01',
    title: 'Roasting',
    subtitle: 'Single-Estate Craft',
    description:
      'High-elevation Indian Arabica cherries are drum-roasted in small batches to unlock caramel sweetness and nutty depth.',
    icon: Flame,
    badge: '205°C Artisan Drum',
  },
  {
    id: 'grinding',
    step: '02',
    title: 'Grinding',
    subtitle: 'Fresh Burr Precision',
    description:
      'Beans are ground seconds before extraction using precision flat burrs tailored for espresso, pour-over, or cold steep.',
    icon: Sparkles,
    badge: 'Dialed Per Cup',
  },
  {
    id: 'brewing',
    step: '03',
    title: 'Brewing',
    subtitle: 'Balanced Extraction',
    description:
      'Filtered soft water meets fresh grounds at steady pressure and temperature to preserve aroma without bitterness.',
    icon: Coffee,
    badge: '93°C Golden Extract',
  },
  {
    id: 'pouring',
    step: '04',
    title: 'Pouring',
    subtitle: 'Warm Table Service',
    description:
      'Finished with silky micro-foam or hand-poured over crystal ice and brought warm to your table.',
    icon: Droplets,
    badge: 'Served Fresh',
  },
];

function Tilt3DCard({ enabled, children, className = '' }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (e) => {
    if (!enabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: Number((-y * 12).toFixed(2)), ry: Number((x * 14).toFixed(2)) });
  };

  return (
    <div
      onPointerMove={handleMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      className={`perspective-1200 ${className}`}
    >
      <div
        className="preserve-3d transition-transform duration-200 ease-out h-full"
        style={
          enabled
            ? { transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(8px)` }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
}

export function CafeWebsitePage() {
  const { tenantId } = useParams();
  const { state, session } = useCafePlatform();

  const [is3DMode, setIs3DMode] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const [heroTilt, setHeroTilt] = useState({ rx: 0, ry: 0 });
  const [selectedTableForOrder, setSelectedTableForOrder] = useState(1);

  const cafe = state.cafes.find((c) => c.tenantId === tenantId);
  const menu = state.menuByCafe[tenantId] || [];
  const tables = state.tablesByCafe[tenantId] || [];

  const showcaseItems = useMemo(() => {
    const featured = menu.filter((item) => item.featured && item.available);
    return (featured.length >= 4 ? featured : menu.filter((m) => m.available)).slice(0, 6);
  }, [menu]);

  useEffect(() => {
    if (!is3DMode) return undefined;
    const timer = window.setInterval(() => {
      setActiveStage((prev) => (prev + 1) % COFFEE_JOURNEY_STEPS.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [is3DMode]);

  if (!cafe) {
    return (
      <div className="min-h-screen bg-[#140D08] text-amber-50 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <Coffee className="h-10 w-10 text-amber-400" />
        <h1 className="font-display text-2xl font-bold">Cafe Website Not Found</h1>
        <p className="text-sm text-amber-200/75">
          We couldn&apos;t find a live cafe website matching "{tenantId}".
        </p>
        <Link
          to="/"
          className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-[#140D08]"
        >
          Go to Login Portal
        </Link>
      </div>
    );
  }

  const handleHeroPointer = (e) => {
    if (!is3DMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setHeroTilt({ rx: Number((-y * 9).toFixed(2)), ry: Number((x * 11).toFixed(2)) });
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-500 ${
        is3DMode
          ? 'bg-[#120B07] text-amber-50'
          : 'bg-[#1B110B] text-amber-50'
      }`}
    >
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-amber-500/20 bg-[#140D08]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-[#140D08] shadow-md">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-lg font-bold text-white">{cafe.name}</span>
              <p className="text-xs text-amber-200/75">{cafe.city}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Prominent 3D Motion Website Toggle */}
            <button
              type="button"
              onClick={() => setIs3DMode((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition shadow-lg ${
                is3DMode
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-[#140D08] ring-2 ring-amber-300/60'
                  : 'border border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              {is3DMode ? '3D Motion Website: ON' : '3D Motion Website'}
            </button>

            <Link
              to={`/cafe/${tenantId}/book`}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 transition"
            >
              <CalendarDays className="h-3.5 w-3.5 text-amber-300" />
              Book a Table
            </Link>

            {session ? (
              <Link
                to={
                  session.role === 'SUPER_ADMIN'
                    ? '/superadmin/dashboard'
                    : `/cafe/${tenantId}/dashboard`
                }
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-amber-100 hover:bg-white/10"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Portal
              </Link>
            ) : (
              <Link
                to="/"
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-amber-100 hover:bg-white/10"
              >
                Staff Login
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section with Interactive 3D Parallax & Depth */}
      <section
        onPointerMove={handleHeroPointer}
        onPointerLeave={() => setHeroTilt({ rx: 0, ry: 0 })}
        className="relative overflow-hidden border-b border-amber-500/15"
        style={{
          background: is3DMode
            ? 'radial-gradient(circle at 20% 25%, rgba(217, 119, 6, 0.28), transparent 45%), radial-gradient(circle at 85% 30%, rgba(245, 158, 11, 0.18), transparent 40%), linear-gradient(145deg, #160C07 0%, #2B180E 55%, #120905 100%)'
            : 'linear-gradient(145deg, #1F130C 0%, #321E12 60%, #190E08 100%)',
        }}
      >
        {/* Depth Parallax Orbs in 3D Mode */}
        {is3DMode && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="animate-float-orb absolute -top-12 right-[12%] h-64 w-64 rounded-full bg-amber-500/15 blur-3xl transition-transform duration-300"
              style={{ transform: `translate3d(${heroTilt.ry * 2}px, ${heroTilt.rx * 2}px, 0)` }}
            />
            <div
              className="animate-float-orb absolute bottom-0 left-[5%] h-56 w-56 rounded-full bg-orange-600/15 blur-3xl transition-transform duration-300"
              style={{ transform: `translate3d(${-heroTilt.ry * 1.5}px, ${-heroTilt.rx * 1.5}px, 0)` }}
            />
          </div>
        )}

        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                {is3DMode
                  ? `${cafe.city} · Interactive 3D Motion Experience Active`
                  : `${cafe.city} · Freshly Roasted Coffee & Artisanal Cafe`}
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] text-white">
                {cafe.name}
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-amber-100/85 leading-relaxed">
                {cafe.tagline}
              </p>

              {/* Direct Table Order & Booking Actions */}
              <div className="rounded-2xl border border-amber-500/25 bg-black/25 p-4 backdrop-blur-md space-y-3 max-w-xl">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="quick-table-select"
                      className="text-xs font-semibold text-amber-200 whitespace-nowrap"
                    >
                      Seated at:
                    </label>
                    <select
                      id="quick-table-select"
                      value={selectedTableForOrder}
                      onChange={(e) => setSelectedTableForOrder(Number(e.target.value))}
                      className="rounded-xl border border-amber-500/40 bg-[#1F130C] px-3 py-2 text-xs font-semibold text-amber-100 focus:outline-none"
                    >
                      {tables.map((t) => (
                        <option key={t.id} value={t.number}>
                          {t.label} ({t.seats} seats)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-2.5 flex-1">
                    <Link
                      to={`/cafe/${tenantId}/table/${selectedTableForOrder}`}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-sm font-bold text-[#140D08] hover:from-amber-400 hover:to-amber-500 transition shadow-lg whitespace-nowrap"
                    >
                      <QrCode className="h-4 w-4" />
                      Order from Table {selectedTableForOrder}
                    </Link>

                    <Link
                      to={`/cafe/${tenantId}/book`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300/35 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition whitespace-nowrap"
                    >
                      <CalendarDays className="h-4 w-4 text-amber-300" />
                      Book a Table
                    </Link>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-5 text-xs text-amber-200/80 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-amber-400" />
                  {cafe.address}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-amber-400" />
                  {cafe.openingHours}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-amber-400" />
                  {cafe.phone}
                </span>
              </div>
            </div>

            {/* Right Interactive 3D Floating Stage Card */}
            <div className="lg:col-span-5 perspective-1200">
              <div
                className="preserve-3d mx-auto max-w-sm rounded-3xl border border-amber-400/30 bg-gradient-to-b from-white/15 to-white/5 p-6 shadow-2xl backdrop-blur-xl transition-transform duration-200 ease-out"
                style={
                  is3DMode
                    ? {
                        transform: `rotateX(${heroTilt.rx}deg) rotateY(${heroTilt.ry}deg)`,
                      }
                    : undefined
                }
              >
                <div className={is3DMode ? 'animate-float-slow space-y-5' : 'space-y-5'}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-[#140D08] shadow-inner">
                        <Coffee className="h-6 w-6" />
                        {is3DMode && (
                          <>
                            <span className="animate-steam-1 absolute -top-3 left-3 h-3 w-1 rounded-full bg-amber-200/70 blur-[1px]" />
                            <span className="animate-steam-2 absolute -top-4 right-3 h-3.5 w-1 rounded-full bg-amber-100/60 blur-[1px]" />
                          </>
                        )}
                      </div>
                      <div>
                        <p className="font-display text-base font-bold text-white">{cafe.name}</p>
                        <p className="text-xs text-amber-200/80">{cafe.city} Flagship House</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                      Open Now
                    </span>
                  </div>

                  {/* Interactive Coffee Cup Depth Showcase */}
                  <div className="rounded-2xl border border-white/15 bg-black/35 p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs text-amber-200/90">
                      <span className="uppercase tracking-wider font-semibold">
                        {is3DMode ? 'Interactive 3D Roast View' : 'Signature Highlights'}
                      </span>
                      <span className="font-mono text-amber-300">{menu.length} Menu Items</span>
                    </div>

                    {showcaseItems.slice(0, 2).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2.5 border border-white/10"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">{item.name}</p>
                          <p className="text-[11px] text-amber-200/75">{item.category}</p>
                        </div>
                        <span className="text-sm font-bold text-amber-300 shrink-0 ml-2">
                          {formatRupees(item.price)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between rounded-2xl border border-amber-400/25 bg-amber-500/15 px-4 py-3 text-xs">
                    <span className="font-medium text-amber-100">
                      {is3DMode ? 'Move pointer to tilt cards in 3D' : 'Turn on 3D Motion above'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIs3DMode((v) => !v)}
                      className="font-bold text-amber-300 hover:text-white underline"
                    >
                      {is3DMode ? 'Standard View' : 'Launch 3D'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Coffee-Making Journey Section (Animated Floating 3D Experience) */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Bean to Cup Craftsmanship
            </span>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
              Coffee-Making Journey at {cafe.name}
            </h2>
          </div>
          {!is3DMode && (
            <button
              type="button"
              onClick={() => setIs3DMode(true)}
              className="self-start inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Animate Journey in 3D
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {COFFEE_JOURNEY_STEPS.map((stage, idx) => {
            const Icon = stage.icon;
            const isHighlighted = is3DMode && activeStage === idx;
            return (
              <Tilt3DCard key={stage.id} enabled={is3DMode}>
                <button
                  type="button"
                  onClick={() => setActiveStage(idx)}
                  className={`w-full h-full text-left rounded-3xl border p-5 transition-all duration-300 flex flex-col justify-between gap-4 ${
                    isHighlighted
                      ? 'border-amber-400 bg-gradient-to-b from-amber-500/25 to-[#25150C] shadow-xl shadow-amber-500/15 -translate-y-2'
                      : 'border-white/10 bg-white/5 hover:border-amber-400/40 hover:bg-white/10'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                          isHighlighted
                            ? 'bg-amber-400 text-[#140D08]'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-bold text-amber-300/80">
                        Step {stage.step}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-lg font-bold text-white">{stage.title}</h3>
                      <p className="text-xs font-semibold text-amber-300">{stage.subtitle}</p>
                    </div>

                    <p className="text-xs text-amber-100/80 leading-relaxed">
                      {stage.description}
                    </p>
                  </div>

                  <span className="inline-block w-fit rounded-full border border-amber-400/30 bg-black/30 px-3 py-1 text-[11px] font-semibold text-amber-200">
                    {stage.badge}
                  </span>
                </button>
              </Tilt3DCard>
            );
          })}
        </div>
      </section>

      {/* Interactive 3D Menu Showcase Cards */}
      <section className="border-t border-amber-500/15 bg-[#190F09] py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Curated Menu Preview
              </span>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
                Guest Favourites & House Signatures
              </h2>
            </div>

            <Link
              to={`/cafe/${tenantId}/table/${selectedTableForOrder}`}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs sm:text-sm font-bold text-[#140D08] hover:bg-amber-400 transition"
            >
              <Utensils className="h-4 w-4" />
              Browse Full {menu.length}-Item Menu
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {showcaseItems.map((item) => (
              <Tilt3DCard key={item.id} enabled={is3DMode}>
                <div className="h-full rounded-3xl border border-amber-400/20 bg-gradient-to-b from-[#2A1910] to-[#1C1009] p-5 flex flex-col justify-between gap-4 shadow-lg hover:border-amber-400/50 transition">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="rounded-full bg-amber-500/15 border border-amber-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                        {item.category}
                      </span>
                      <VegNonVegIndicator isVeg={item.isVeg} showLabel />
                    </div>
                    <h3 className="font-display text-lg font-bold text-white">{item.name}</h3>
                    <p className="text-xs text-amber-100/75 leading-relaxed">{item.description}</p>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 pt-3">
                    <div>
                      <p className="text-base font-bold text-amber-300">
                        {formatRupees(item.price)}
                      </p>
                      <p className="text-[11px] text-amber-200/60">Item Code: {item.itemCode}</p>
                    </div>
                    <Link
                      to={`/cafe/${tenantId}/table/${selectedTableForOrder}`}
                      className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-500 hover:text-[#140D08] hover:border-amber-500 transition"
                    >
                      Order for Table {selectedTableForOrder}
                    </Link>
                  </div>
                </div>
              </Tilt3DCard>
            ))}
          </div>
        </div>
      </section>

      {/* Cafe Story & Footer Callout */}
      <footer className="border-t border-amber-500/15 bg-[#120A06] py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="space-y-3">
            <h3 className="font-display text-xl font-bold text-white">About {cafe.name}</h3>
            <p className="text-sm text-amber-100/80 leading-relaxed">{cafe.story}</p>
          </div>
          <div className="rounded-3xl border border-amber-400/20 bg-white/5 p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-display text-lg font-bold text-white">Ready to Visit?</p>
              <p className="text-xs text-amber-200/80">
                Reserve your spot ahead or order directly from your table.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                to={`/cafe/${tenantId}/table/1`}
                className="rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-[#140D08] hover:bg-amber-400"
              >
                Order from Table 1
              </Link>
              <Link
                to={`/cafe/${tenantId}/book`}
                className="rounded-xl border border-white/20 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
              >
                Book a Table
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
