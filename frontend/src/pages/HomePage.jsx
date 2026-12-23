import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Armchair,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Coffee,
  CreditCard,
  ExternalLink,
  Layers,
  MapPin,
  QrCode,
  Receipt,
  Sparkles,
  Store,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';

const PLATFORM_SERVICES = [
  {
    icon: Store,
    title: 'Custom Cafe Website & Menu',
    description:
      'Every cafe gets a responsive digital storefront showing brand story, opening hours, categories, vegetarian indicators, and featured pours.',
  },
  {
    icon: QrCode,
    title: 'Table QR Self-Ordering',
    description:
      'Guests scan their table QR code to browse the live menu and send orders directly to the kitchen without installing an app or signing in.',
  },
  {
    icon: ClipboardList,
    title: 'Live Kitchen & Order Queue',
    description:
      'Track incoming dine-in, counter, and QR orders in real time across New Order, Preparing, Ready to Serve, and Served stages.',
  },
  {
    icon: Receipt,
    title: 'Counter Billing & Receipts',
    description:
      'Settle tables using Cash, UPI, or Card, switch bills between Paid and Unpaid cleanly, and generate itemized customer receipts.',
  },
  {
    icon: CalendarDays,
    title: 'Online Table Reservations',
    description:
      'Customers choose date, time slot, party size, and preferred table online while reservations appear immediately on the floor schedule.',
  },
  {
    icon: Armchair,
    title: 'Tables, Guest Capacity & Staff',
    description:
      'Manage dining tables, configure seating by number of guests and chairs, and assign tables cleanly to waiters and cashiers.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Layers,
    title: 'Set Up Menu & Guest Seating',
    detail:
      'Organize dishes into custom menu categories, configure guest chair counts, and arrange your cafe tables.',
  },
  {
    step: '02',
    icon: UtensilsCrossed,
    title: 'Serve Tables & QR Guests',
    detail:
      'Waiters take table orders for assigned tables while walk-in or seated guests order directly from table QR links.',
  },
  {
    step: '03',
    icon: CreditCard,
    title: 'Prepare, Bill & Track Revenue',
    detail:
      'Kitchen staff update order progress live and counter cashiers collect Cash, UPI, or Card payments with instant receipts.',
  },
];

export function HomePage() {
  const { state } = useCafePlatform();
  const activeCafes = state.cafes.filter((cafe) => cafe.status !== 'Suspended');

  return (
    <div className="min-h-screen bg-[#FAF6F1] text-slate-900 flex flex-col">
      {/* Sticky Public Header — No Login Required */}
      <header className="sticky top-0 z-30 border-b border-amber-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#3B2314] text-amber-400 shadow-sm">
              <Coffee className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#3B2314] block truncate">
                CafeHub
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-slate-500">
                Multi-Cafe Operations &amp; Ordering Platform
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#services" className="hover:text-[#3B2314] transition">
              Our Services
            </a>
            <a href="#how-it-works" className="hover:text-[#3B2314] transition">
              How It Works
            </a>
            <a href="#cafes" className="hover:text-[#3B2314] transition">
              Featured Cafes
            </a>
          </nav>

          <a
            href="#services"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-[#3B2314] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#52301B] transition"
          >
            Explore Services
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Showcase */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#1B120C] via-[#2C1A10] to-[#0F172A] text-white">
          <div className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-amber-500/15 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-amber-700/15 blur-3xl" />

          <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Complete Hospitality &amp; Digital Ordering Suite</span>
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-[1.12] tracking-tight text-white">
                  Run Every Cafe Table, Menu, Booking &amp; Counter From One Platform.
                </h1>

                <p className="max-w-2xl text-sm sm:text-base text-slate-300 leading-relaxed">
                  CafeHub powers independent cafes and multi-location brands with branded cafe
                  websites, instant table QR ordering, kitchen ticket queues, table reservations,
                  and fast counter billing across desktop, tablet, and mobile screens.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <a
                    href="#services"
                    className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-[#1B120C] hover:bg-amber-400 transition shadow-lg"
                  >
                    View Platform Services
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <a
                    href="#cafes"
                    className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition"
                  >
                    Browse Partner Cafes
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-3xl border border-white/15 bg-white/5 p-6 backdrop-blur-md space-y-4">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-300">
                    What CafeHub Includes
                  </p>
                  <ul className="space-y-3 text-xs sm:text-sm text-slate-200">
                    {[
                      'Branded cafe storefront with live menu search & veg filter',
                      'Instant contactless table QR ordering — no sign-in needed for guests',
                      'Online table reservations connected to real floor seating',
                      'Dedicated waiter table workspace for assigned floor service',
                      'Point-of-sale counter billing with UPI, Cash & Card receipts',
                      'Custom menu categories & guest chair capacity controls',
                    ].map((highlight) => (
                      <li key={highlight} className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Services Section */}
        <section id="services" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800">
              Our Services
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#3B2314]">
              Built for Every Role in Your Cafe
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              From guest self-ordering at the table to billing counter settlement and multi-cafe
              coordination, every workflow works together smoothly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {PLATFORM_SERVICES.map((service) => {
              const Icon = service.icon;
              return (
                <article
                  key={service.title}
                  className="rounded-3xl border border-amber-200/80 bg-white p-6 shadow-sm hover:shadow-md transition space-y-3"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-[#3B2314]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#3B2314]">
                    {service.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {service.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-y border-amber-200/80 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800">
                How It Works
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#3B2314]">
                Simple Daily Flow from Setup to Billing
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-3xl border border-amber-200/80 bg-[#FAF6F1] p-6 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3B2314] text-amber-400">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-bold text-amber-800">
                        Step {item.step}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#3B2314]">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Featured Partner Cafes — Public Storefront & Guest Links Only */}
        <section id="cafes" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800">
                Featured Cafes
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#3B2314]">
                Explore Active Partner Storefronts
              </h2>
              <p className="text-sm text-slate-600">
                Visit any active cafe website, explore their menu, or reserve a table directly.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3B2314]">
              <Users className="h-3.5 w-3.5 text-amber-700" />
              {activeCafes.length} Active {activeCafes.length === 1 ? 'Cafe' : 'Cafes'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {activeCafes.map((cafe) => {
              const menuCount = (state.menuByCafe?.[cafe.tenantId] || []).length;
              const tableCount = (state.tablesByCafe?.[cafe.tenantId] || []).length;
              return (
                <article
                  key={cafe.tenantId}
                  className="rounded-3xl border border-amber-200/80 bg-white p-6 shadow-sm flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#3B2314] text-amber-400">
                          <Coffee className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display text-xl font-bold text-[#3B2314] truncate">
                            {cafe.name}
                          </h3>
                          <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                            <MapPin className="h-3.5 w-3.5 text-amber-700" />
                            {cafe.city} · {cafe.openingHours}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                        Open
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {cafe.tagline}
                    </p>

                    <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                      <span className="rounded-lg bg-[#FAF6F1] border border-amber-100 px-2.5 py-1 font-medium">
                        {menuCount} Menu Items
                      </span>
                      <span className="rounded-lg bg-[#FAF6F1] border border-amber-100 px-2.5 py-1 font-medium">
                        {tableCount} Dining Tables
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-2 border-t border-amber-100">
                    <Link
                      to={`/${cafe.tenantId}`}
                      className="flex-1 min-w-[140px] min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#3B2314] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52301B] transition"
                    >
                      Open Website
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      to={`/${cafe.tenantId}/menu`}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 transition"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      View Menu
                    </Link>
                    <Link
                      to={`/${cafe.tenantId}/book`}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                    >
                      <CalendarDays className="h-3.5 w-3.5 text-amber-700" />
                      Book Table
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-amber-200/80 bg-[#1B120C] text-amber-100/80">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5">
            <Coffee className="h-4 w-4 text-amber-400" />
            <span className="font-display text-sm font-bold text-white">CafeHub</span>
            <span>· Multi-Cafe Website, QR Ordering, Booking &amp; Billing Platform</span>
          </div>
          <div className="flex flex-wrap gap-5">
            <a href="#services" className="hover:text-amber-300 transition">
              Services
            </a>
            <a href="#how-it-works" className="hover:text-amber-300 transition">
              How It Works
            </a>
            <a href="#cafes" className="hover:text-amber-300 transition">
              Featured Cafes
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
