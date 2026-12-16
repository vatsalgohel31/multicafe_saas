import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, CalendarDays, Clock, MapPin, Phone, QrCode } from 'lucide-react';
import { MENU_CATEGORIES } from '../data/demoData.js';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import { formatRupees } from '../lib/currency.js';
import { VegNonVegIndicator } from '../components/common/PlainBadges.jsx';

const DAILY_MOMENTS = [
  {
    code: '01',
    hour: '08',
    label: 'Morning · 08:00 AM',
    title: 'First Espresso',
    detail:
      'Freshly calibrated grinder, warm croissants out of the oven, and quiet sunlight across the window tables.',
  },
  {
    code: '02',
    hour: '12',
    label: 'Midday · 12:30 PM',
    title: 'Chilled Pour & Pause',
    detail:
      'Slow-steeped cold brews, botanical espresso tonics, and toasted sourdough sandwiches between meetings.',
  },
  {
    code: '03',
    hour: '17',
    label: 'Golden Hour · 05:30 PM',
    title: 'Artisanal Chai Table',
    detail:
      'Fresh ginger and cardamom simmered in copper pots as friends gather around the garden patio.',
  },
  {
    code: '04',
    hour: '21',
    label: 'Evening · 09:30 PM',
    title: 'Warm Desserts & Unwind',
    detail:
      'Soft lighting, warm brownies, and unhurried conversations lasting comfortably until close.',
  },
];

export function CafeWebsitePage() {
  const { tenantId } = useParams();
  const { state } = useCafePlatform();

  const [activeCategory, setActiveCategory] = useState(MENU_CATEGORIES[0]);
  const [selectedTable, setSelectedTable] = useState(1);

  const cafe = state.cafes.find((c) => c.tenantId === tenantId);
  const menu = state.menuByCafe[tenantId] || [];
  const tables = state.tablesByCafe[tenantId] || [];

  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const cat of MENU_CATEGORIES) {
      counts[cat] = menu.filter((item) => item.available && item.category === cat).length;
    }
    return counts;
  }, [menu]);

  const activeCategoryItems = useMemo(
    () => menu.filter((item) => item.available && item.category === activeCategory),
    [menu, activeCategory]
  );

  if (!cafe) {
    return (
      <div className="min-h-screen bg-[#0d0907] text-[#f3ece2] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="font-mono-label text-xs uppercase tracking-[0.2em] text-[#c88a4b]">404</p>
        <h1 className="font-editorial text-4xl">Cafe Storefront Unavailable</h1>
        <p className="text-sm text-[#a69888] max-w-md">
          The cafe page you opened could not be located.
        </p>
      </div>
    );
  }

  return (
    <div id="top" className="min-h-screen overflow-x-hidden bg-[#0d0907] text-[#f3ece2]">
      {/* Architectural Minimalist Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0d0907]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3.5 sm:px-8">
          <a href="#top" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <span className="font-mono-label flex h-8 w-8 shrink-0 items-center justify-center border border-[#c88a4b]/50 text-xs font-semibold tracking-wider text-[#d4a373]">
              {cafe.name
                .split(' ')
                .map((w) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <div className="min-w-0">
              <span className="font-editorial block truncate text-xl sm:text-2xl tracking-tight text-[#f3ece2] leading-none">
                {cafe.name}
              </span>
              <span className="font-mono-label block truncate text-[10px] uppercase tracking-[0.2em] text-[#9b8e80]">
                {cafe.city}
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 font-mono-label text-xs uppercase tracking-[0.16em] text-[#b4a798]">
            <a href="#story" className="hover:text-[#f3ece2] transition">
              Story
            </a>
            <a href="#rhythm" className="hover:text-[#f3ece2] transition">
              A Day Here
            </a>
            <a href="#menu" className="hover:text-[#f3ece2] transition">
              Menu
            </a>
            <a href="#visit" className="hover:text-[#f3ece2] transition">
              Visit
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to={`/cafe/${tenantId}/table/${selectedTable}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#d4a373] px-3 sm:px-4 py-2 text-xs font-semibold text-[#0d0907] hover:bg-[#e2b88d] transition whitespace-nowrap"
            >
              <QrCode className="h-3.5 w-3.5 shrink-0" />
              <span>Order from Table</span>
            </Link>
            <Link
              to={`/cafe/${tenantId}/book`}
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 border border-white/20 px-4 py-2 text-xs font-medium text-[#f3ece2] hover:border-[#d4a373] hover:text-[#d4a373] transition whitespace-nowrap"
            >
              Book a Table
            </Link>
          </div>
        </div>
      </header>

      {/* Full-Bleed Architectural Hero */}
      <section
        className="relative min-h-[80vh] flex flex-col justify-between border-b border-white/10 px-4 py-10 sm:px-8 sm:py-16"
        style={{
          background:
            'radial-gradient(ellipse at 78% 22%, rgba(212, 163, 115, 0.14), transparent 52%), radial-gradient(circle at 18% 78%, rgba(160, 102, 50, 0.12), transparent 48%), linear-gradient(180deg, #0d0907 0%, #150e0a 100%)',
        }}
      >
        <div className="mx-auto w-full max-w-6xl flex flex-wrap items-center justify-between gap-2 font-mono-label text-[11px] uppercase tracking-[0.2em] text-[#9b8e80]">
          <span>{cafe.city} — From Morning to Late Evening</span>
          <span>{cafe.openingHours}</span>
        </div>

        <div className="mx-auto w-full max-w-6xl my-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end">
          <div className="lg:col-span-8 space-y-5">
            <p className="font-mono-label text-xs uppercase tracking-[0.22em] text-[#d4a373]">
              (00) · Neighborhood Coffee House
            </p>
            <h1 className="font-editorial text-3xl sm:text-5xl lg:text-[5.5rem] leading-[1.03] tracking-tight text-[#f3ece2]">
              {cafe.name}.{' '}
              <span className="italic text-[#d4a373] block sm:inline">
                Crafted slowly, served warm.
              </span>
            </h1>
            <p className="max-w-xl text-sm sm:text-lg text-[#b7aa9b] leading-relaxed">
              {cafe.tagline}
            </p>
          </div>

          <div className="lg:col-span-4 border border-white/15 bg-white/[0.03] p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <p className="font-mono-label text-[11px] uppercase tracking-[0.18em] text-[#9b8e80]">
                Direct Guest Service
              </p>
              <p className="text-sm text-[#e8dfd2]">
                Choose your table to browse the live menu or book a table ahead.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="storefront-table-select"
                className="font-mono-label block text-[11px] uppercase tracking-wider text-[#9b8e80]"
              >
                Select Table Number
              </label>
              <select
                id="storefront-table-select"
                value={selectedTable}
                onChange={(e) => setSelectedTable(Number(e.target.value))}
                className="w-full min-h-[44px] border border-white/20 bg-[#0d0907] px-3.5 py-2.5 text-sm text-[#f3ece2] focus:border-[#d4a373] focus:outline-none"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.number}>
                    {t.label} — {t.zone} ({t.seats} seats)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 pt-1">
              <Link
                to={`/cafe/${tenantId}/table/${selectedTable}`}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#d4a373] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#0d0907] hover:bg-[#e4b88a] transition"
              >
                <QrCode className="h-4 w-4" />
                Order from Table {selectedTable}
              </Link>
              <Link
                to={`/cafe/${tenantId}/book`}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 border border-white/20 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#f3ece2] hover:border-[#d4a373] hover:text-[#d4a373] transition"
              >
                <CalendarDays className="h-4 w-4" />
                Book a Table
              </Link>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-6xl flex items-center justify-between font-mono-label text-[11px] uppercase tracking-[0.2em] text-[#9b8e80]">
          <a href="#story" className="inline-flex items-center gap-2 hover:text-[#f3ece2] transition">
            <span>Scroll</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </a>
          <span>{cafe.city}, India</span>
        </div>
      </section>

      {/* (01) Manifest / Story + Marquee Ribbon */}
      <section id="story" className="border-b border-white/10">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4">
            <p className="font-mono-label text-xs uppercase tracking-[0.2em] text-[#d4a373]">
              (01) Story
            </p>
            <h2 className="mt-3 font-editorial text-3xl sm:text-4xl text-[#f3ece2]">
              A calm corner built around unhurried coffee.
            </h2>
          </div>
          <div className="lg:col-span-8 space-y-6">
            <p className="font-editorial text-2xl sm:text-4xl leading-snug text-[#efe6d9]">
              &ldquo;{cafe.story}&rdquo;
            </p>
            <p className="font-mono-label text-xs uppercase tracking-[0.18em] text-[#9b8e80]">
              — {cafe.name} Team · {cafe.city}
            </p>
          </div>
        </div>

        <div className="overflow-hidden border-t border-white/10 bg-[#140e0b] py-4">
          <div className="animate-marquee font-mono-label text-xs uppercase tracking-[0.25em] text-[#c88a4b] whitespace-nowrap">
            <span className="mx-6">
              Single-Estate Espresso ✦ Pour Over ✦ Slow Cold Brew ✦ Masala Cutting Chai ✦ Warm
              Croissants ✦ House Desserts ✦
            </span>
            <span className="mx-6">
              Single-Estate Espresso ✦ Pour Over ✦ Slow Cold Brew ✦ Masala Cutting Chai ✦ Warm
              Croissants ✦ House Desserts ✦
            </span>
          </div>
        </div>
      </section>

      {/* (02) A Day Here */}
      <section id="rhythm" className="border-b border-white/10 bg-[#110c09]">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24 space-y-12">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
            <div>
              <p className="font-mono-label text-xs uppercase tracking-[0.2em] text-[#d4a373]">
                (02) — A Day at {cafe.name}
              </p>
              <h2 className="mt-2 font-editorial text-3xl sm:text-5xl text-[#f3ece2]">
                From first pour to late conversation
              </h2>
            </div>
            <span className="font-mono-label text-xs text-[#9b8e80]">08h · 12h · 17h · 21h</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/10 border border-white/10">
            {DAILY_MOMENTS.map((moment) => (
              <div
                key={moment.code}
                className="bg-[#0d0907] p-6 sm:p-7 flex flex-col justify-between gap-8 hover:bg-[#16100c] transition"
              >
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between">
                    <span className="font-editorial text-5xl text-[#d4a373] leading-none">
                      {moment.hour}
                    </span>
                    <span className="font-mono-label text-[11px] uppercase tracking-wider text-[#9b8e80]">
                      {moment.code}
                    </span>
                  </div>
                  <p className="font-mono-label text-[11px] uppercase tracking-[0.16em] text-[#9b8e80]">
                    {moment.label}
                  </p>
                  <h3 className="font-editorial text-2xl text-[#f3ece2]">{moment.title}</h3>
                  <p className="text-sm text-[#a69888] leading-relaxed">{moment.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* (03) Curated Editorial Menu */}
      <section id="menu" className="border-b border-white/10">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono-label text-xs uppercase tracking-[0.2em] text-[#d4a373]">
                (03) Menu
              </p>
              <h2 className="mt-2 font-editorial text-3xl sm:text-5xl text-[#f3ece2]">
                What are we pouring today?
              </h2>
            </div>
            <Link
              to={`/cafe/${tenantId}/table/${selectedTable}`}
              className="inline-flex items-center gap-1.5 border border-[#d4a373]/60 px-4 py-2.5 font-mono-label text-xs uppercase tracking-[0.14em] text-[#d4a373] hover:bg-[#d4a373] hover:text-[#0d0907] transition"
            >
              Order from Table {selectedTable}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Editorial Category Bar (Swipeable on mobile) */}
          <div className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto no-scrollbar border-b border-white/10 pb-5">
            {MENU_CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`shrink-0 whitespace-nowrap min-h-[44px] inline-flex items-center gap-2 border px-4 py-2 font-mono-label text-xs uppercase tracking-wider transition ${
                    active
                      ? 'border-[#d4a373] bg-[#d4a373] text-[#0d0907] font-semibold'
                      : 'border-white/15 bg-transparent text-[#b7aa9b] hover:border-white/40 hover:text-[#f3ece2]'
                  }`}
                >
                  <span>{category}</span>
                  <span className={active ? 'text-[#0d0907]/70' : 'text-[#7c7063]'}>
                    {String(categoryCounts[category] || 0).padStart(2, '0')}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Minimalist Two-Column Menu Rows */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 divide-y divide-white/10 border-b border-white/10">
            {activeCategoryItems.map((item) => (
              <div
                key={item.id}
                className="py-5 flex items-start justify-between gap-4 border-t border-white/10"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <VegNonVegIndicator isVeg={item.isVeg} />
                    <h3 className="font-editorial text-2xl text-[#f3ece2] leading-snug">
                      {item.name}
                    </h3>
                  </div>
                  <p className="text-sm text-[#9e9082] leading-relaxed">{item.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono-label text-base font-medium text-[#d4a373]">
                    {formatRupees(item.price)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* (04) Visit Us & Direct Actions */}
      <section id="visit" className="bg-[#120d0a]">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6 space-y-5">
            <p className="font-mono-label text-xs uppercase tracking-[0.2em] text-[#d4a373]">
              (04) Visit Us
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl text-[#f3ece2]">
              Stop by for coffee. Stay awhile.
            </h2>
            <p className="text-sm sm:text-base text-[#a69888] leading-relaxed max-w-md">
              Walk in anytime, scan your table QR code once seated, or book your preferred corner in
              advance.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
              <Link
                to={`/cafe/${tenantId}/table/1`}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#d4a373] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#0d0907] hover:bg-[#e5ba8d] transition"
              >
                <QrCode className="h-4 w-4" />
                Order from Table
              </Link>
              <Link
                to={`/cafe/${tenantId}/book`}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 border border-white/25 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#f3ece2] hover:border-[#d4a373] hover:text-[#d4a373] transition"
              >
                <CalendarDays className="h-4 w-4" />
                Book a Table
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6 border border-white/10 bg-[#0d0907] p-7">
            <div className="space-y-2">
              <p className="font-mono-label text-[11px] uppercase tracking-[0.18em] text-[#9b8e80] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#d4a373]" />
                Address
              </p>
              <p className="text-sm text-[#e8dfd2] leading-relaxed">{cafe.address}</p>
            </div>

            <div className="space-y-2">
              <p className="font-mono-label text-[11px] uppercase tracking-[0.18em] text-[#9b8e80] flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#d4a373]" />
                Opening Hours
              </p>
              <p className="text-sm text-[#e8dfd2] leading-relaxed">{cafe.openingHours}</p>
            </div>

            <div className="space-y-2 sm:col-span-2 border-t border-white/10 pt-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono-label text-[11px] uppercase tracking-[0.18em] text-[#9b8e80] flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-[#d4a373]" />
                  Reservations & Inquiries
                </p>
                <p className="mt-1 font-mono-label text-sm text-[#f3ece2]">{cafe.phone}</p>
              </div>
              <a
                href="#top"
                className="font-mono-label text-xs uppercase tracking-[0.16em] text-[#d4a373] hover:underline"
              >
                Back to Top ↑
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 px-5 py-6 text-center font-mono-label text-[11px] uppercase tracking-[0.18em] text-[#7c7063]">
          © {new Date().getFullYear()} {cafe.name} · {cafe.city}
        </div>
      </section>
    </div>
  );
}
