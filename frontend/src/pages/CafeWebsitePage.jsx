import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Coffee,
  Droplets,
  Flame,
  MapPin,
  Minus,
  Phone,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { MENU_CATEGORIES } from '../data/demoData.js';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import { formatRupees } from '../lib/currency.js';
import { validateTextField } from '../lib/validation.js';
import { OffCanvasDrawer } from '../components/common/OffCanvasDrawer.jsx';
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

function Tilt3DCard({ children, className = '' }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: Number((-y * 10).toFixed(2)), ry: Number((x * 12).toFixed(2)) });
  };

  return (
    <div
      onPointerMove={handleMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      className={`perspective-1200 ${className}`}
    >
      <div
        className="preserve-3d transition-transform duration-200 ease-out h-full"
        style={{ transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(6px)` }}
      >
        {children}
      </div>
    </div>
  );
}

export function CafeWebsitePage() {
  const { tenantId } = useParams();
  const { state, placeOrder } = useCafePlatform();

  const [heroTilt, setHeroTilt] = useState({ rx: 0, ry: 0 });
  const [activeStage, setActiveStage] = useState(0);
  const [selectedTable, setSelectedTable] = useState(1);

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  const cafe = state.cafes.find((c) => c.tenantId === tenantId);
  const menu = state.menuByCafe[tenantId] || [];
  const tables = state.tablesByCafe[tenantId] || [];
  const rawCategories = state.categoriesByCafe?.[tenantId];

  const activeCategories = useMemo(() => {
    if (Array.isArray(rawCategories) && rawCategories.length > 0) {
      return rawCategories.filter((c) => c.active !== false);
    }
    return MENU_CATEGORIES.map((name) => ({ id: name, name, tag: 'Standard', active: true }));
  }, [rawCategories]);

  const hiddenCategoryNames = useMemo(() => {
    if (!Array.isArray(rawCategories)) return new Set();
    return new Set(rawCategories.filter((c) => c.active === false).map((c) => c.name));
  }, [rawCategories]);

  useEffect(() => {
    if (
      categoryFilter !== 'All' &&
      !activeCategories.some((c) => c.name === categoryFilter)
    ) {
      setCategoryFilter('All');
    }
  }, [activeCategories, categoryFilter]);

  useEffect(() => {
    if (tables.length > 0 && !tables.some((t) => Number(t.number) === Number(selectedTable))) {
      setSelectedTable(tables[0].number);
    }
  }, [tables, selectedTable]);

  const showcaseHighlights = useMemo(() => {
    const featured = menu.filter((item) => item.featured && item.available);
    return (featured.length >= 2 ? featured : menu.filter((m) => m.available)).slice(0, 3);
  }, [menu]);

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter((item) => {
      if (!item.available) return false;
      if (hiddenCategoryNames.has(item.category)) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (vegOnly && !item.isVeg) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.itemCode || '').toLowerCase().includes(q)
      );
    });
  }, [menu, hiddenCategoryNames, categoryFilter, vegOnly, search]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveStage((prev) => (prev + 1) % COFFEE_JOURNEY_STEPS.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, []);

  if (!cafe) {
    return (
      <div className="min-h-screen bg-[#0E0E10] text-amber-50 flex flex-col items-center justify-center p-6 text-center space-y-3">
        <Coffee className="h-10 w-10 text-amber-500" />
        <h1 className="font-editorial text-4xl text-white">Cafe Website Unavailable</h1>
        <p className="text-sm text-zinc-400 max-w-md">
          The cafe page you opened could not be located.
        </p>
      </div>
    );
  }

  if (cafe.status === 'Suspended') {
    return (
      <div className="min-h-screen bg-[#0E0E10] text-amber-50 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <Coffee className="h-10 w-10 text-rose-400" />
        <p className="font-mono-label text-xs uppercase tracking-[0.2em] text-rose-400">
          Service Off
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl text-white">
          {cafe.name} Is Temporarily Unavailable
        </h1>
        <p className="text-sm text-zinc-400 max-w-md">
          This cafe&apos;s website, table ordering, and bookings are currently offline because service is turned off.
        </p>
      </div>
    );
  }

  const handleHeroPointer = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setHeroTilt({ rx: Number((-y * 8).toFixed(2)), ry: Number((x * 10).toFixed(2)) });
  };

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const adjustQuantity = (id, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + tax;

  const handlePlaceOrderFromWebsite = (e) => {
    e.preventDefault();
    setCheckoutError('');
    if (cart.length === 0) {
      setCheckoutError('Your cart is empty. Please add at least one menu item.');
      return;
    }

    if (!selectedTable || Number(selectedTable) < 1) {
      setCheckoutError('Please select your table number.');
      return;
    }

    const nameErr = validateTextField(customerName, 'Your Name', {
      min: 2,
      max: 60,
      required: false,
    });
    if (nameErr) {
      setCheckoutError(nameErr);
      return;
    }

    const notesErr = validateTextField(notes, 'Special Instructions', {
      min: 2,
      max: 240,
      required: false,
    });
    if (notesErr) {
      setCheckoutError(notesErr);
      return;
    }

    const { order } = placeOrder({
      tenantId,
      tableNumber: selectedTable,
      items: cart,
      customerName: customerName.trim() || `Table ${selectedTable} Guest`,
      notes: notes.trim(),
      source: 'Table QR Order',
      waiterName: 'Ordered from Cafe Website',
      payNow: false,
    });

    const storageKey = `cafehub_customer_orders_${tenantId}_table_${selectedTable}`;
    try {
      const existing = JSON.parse(window.sessionStorage.getItem(storageKey) || '[]');
      const next = [order.id, ...(Array.isArray(existing) ? existing : [])];
      window.sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore sessionStorage errors
    }

    setCart([]);
    setNotes('');
    setCartDrawerOpen(false);
    setPlacedOrder(order);
  };

  return (
    <div id="top" className="min-h-screen overflow-x-hidden bg-[#0E0E10] text-zinc-100 pb-24">
      {/* Architectural Minimalist Sticky Header (Zero portal / toggle clutter) */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0E0E10]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
          <a href="#top" className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-[#0E0E10] shadow-md">
              <Coffee className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <span className="font-editorial block truncate text-xl sm:text-2xl text-white leading-none">
                {cafe.name}
              </span>
              <span className="font-mono-label block truncate text-[10px] uppercase tracking-[0.18em] text-zinc-400">
                {cafe.city}
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 font-mono-label text-xs uppercase tracking-[0.15em] text-zinc-400">
            <a href="#journey" className="hover:text-amber-400 transition">
              Craft
            </a>
            <a href="#menu" className="hover:text-amber-400 transition">
              Menu
            </a>
            <a href="#visit" className="hover:text-amber-400 transition">
              Visit
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to={`/${tenantId}/book`}
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-zinc-100 hover:border-amber-500/60 hover:text-amber-400 transition whitespace-nowrap"
            >
              <CalendarDays className="h-3.5 w-3.5 text-amber-400" />
              Book a Table
            </Link>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-amber-500 px-3 sm:px-4 py-2 text-xs font-bold text-[#0E0E10] hover:bg-amber-400 transition shadow whitespace-nowrap"
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              <span>
                Cart ({itemCount}) · {formatRupees(total)}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Architectural Dark Hero + Always-Active Interactive 3D Showcase */}
      <section
        onPointerMove={handleHeroPointer}
        onPointerLeave={() => setHeroTilt({ rx: 0, ry: 0 })}
        className="relative overflow-hidden border-b border-white/10"
        style={{
          background:
            'radial-gradient(ellipse at 20% 22%, rgba(217, 119, 6, 0.16), transparent 48%), radial-gradient(circle at 82% 28%, rgba(245, 158, 11, 0.12), transparent 44%), linear-gradient(180deg, #0E0E10 0%, #141416 100%)',
        }}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="animate-float-orb absolute -top-16 right-[10%] h-72 w-72 rounded-full bg-amber-500/12 blur-3xl transition-transform duration-300"
            style={{ transform: `translate3d(${heroTilt.ry * 2}px, ${heroTilt.rx * 2}px, 0)` }}
          />
          <div
            className="animate-float-orb absolute bottom-0 left-[6%] h-64 w-64 rounded-full bg-amber-700/10 blur-3xl transition-transform duration-300"
            style={{ transform: `translate3d(${-heroTilt.ry * 1.5}px, ${-heroTilt.rx * 1.5}px, 0)` }}
          />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-400">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{cafe.city} · Specialty Roastery & Table Ordering</span>
              </div>

              <h1 className="font-editorial text-3xl sm:text-5xl lg:text-6xl font-normal leading-[1.06] tracking-tight text-white">
                {cafe.name}{' '}
                <span className="italic text-amber-400 block sm:inline">
                  Crafted slowly, poured warm.
                </span>
              </h1>

              <p className="max-w-xl text-sm sm:text-base text-zinc-300 leading-relaxed">
                {cafe.tagline}
              </p>

              {/* Direct Table Selector + Order / Book Actions */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md space-y-3 max-w-xl">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="hero-table-select"
                      className="font-mono-label text-xs uppercase tracking-wider text-zinc-300 whitespace-nowrap"
                    >
                      Seated at:
                    </label>
                    <select
                      id="hero-table-select"
                      value={selectedTable}
                      onChange={(e) => setSelectedTable(Number(e.target.value))}
                      className="min-h-[44px] flex-1 sm:flex-none rounded-xl border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs font-semibold text-white focus:border-amber-500 focus:outline-none"
                    >
                      {tables.map((t) => (
                        <option key={t.id} value={t.number}>
                          {t.label} ({t.seats} seats)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
                    <Link
                      to={`/${tenantId}/table/${selectedTable}`}
                      className="w-full sm:w-auto flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-[#0E0E10] hover:from-amber-400 hover:to-amber-500 transition shadow-lg whitespace-nowrap"
                    >
                      <QrCode className="h-4 w-4 shrink-0" />
                      Order from Table {selectedTable}
                    </Link>

                    <Link
                      to={`/${tenantId}/book`}
                      className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:border-amber-500/50 hover:text-amber-400 transition whitespace-nowrap"
                    >
                      <CalendarDays className="h-4 w-4 text-amber-400 shrink-0" />
                      Book a Table
                    </Link>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-zinc-400 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-amber-500 shrink-0" />
                  {cafe.address}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                  {cafe.openingHours}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-amber-500 shrink-0" />
                  {cafe.phone}
                </span>
              </div>
            </div>

            {/* Built-In Interactive 3D Floating Showcase Card (Always Active) */}
            <div className="lg:col-span-5 perspective-1200">
              <div
                className="preserve-3d mx-auto max-w-sm rounded-3xl border border-white/12 bg-white/[0.04] p-6 shadow-2xl backdrop-blur-xl transition-transform duration-200 ease-out"
                style={{
                  transform: `rotateX(${heroTilt.rx}deg) rotateY(${heroTilt.ry}deg)`,
                }}
              >
                <div className="animate-float-slow space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 text-[#0E0E10] shadow-inner">
                        <Coffee className="h-6 w-6" />
                        <span className="animate-steam-1 absolute -top-3 left-3 h-3 w-1 rounded-full bg-amber-300/70 blur-[1px]" />
                        <span className="animate-steam-2 absolute -top-4 right-3 h-3.5 w-1 rounded-full bg-amber-200/60 blur-[1px]" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-editorial text-xl text-white truncate">{cafe.name}</p>
                        <p className="text-xs text-zinc-400 truncate">{cafe.city} House</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                      Open Now
                    </span>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#0E0E10]/70 p-4 space-y-3">
                    <div className="flex items-center justify-between font-mono-label text-[11px] uppercase tracking-wider text-zinc-400">
                      <span>House Highlights</span>
                      <span className="text-amber-400">{menu.length} Items Live</span>
                    </div>

                    {showcaseHighlights.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5 border border-white/10"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">{item.name}</p>
                          <p className="text-[11px] text-zinc-400">{item.category}</p>
                        </div>
                        <span className="font-mono-label text-xs font-semibold text-amber-400 shrink-0">
                          {formatRupees(item.price)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <a
                    href="#menu"
                    className="w-full min-h-[44px] inline-flex items-center justify-between rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition"
                  >
                    <span>Explore Full Interactive Menu</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Order Confirmation Toast Banner when ordering directly on Website */}
      {placedOrder && (
        <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">
                  Order {placedOrder.orderNumber} sent for Table {selectedTable}!
                </p>
                <p className="text-xs text-zinc-300">
                  Sent directly to our kitchen screen. Track your live order on{' '}
                  <Link
                    to={`/${tenantId}/table/${selectedTable}`}
                    className="underline font-semibold text-amber-400"
                  >
                    Table {selectedTable} Status Page
                  </Link>
                  .
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPlacedOrder(null)}
              className="self-start text-xs font-semibold text-emerald-300 hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* 3D Motion Craftsmanship Journey */}
      <section id="journey" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-1">
          <p className="font-mono-label text-xs uppercase tracking-[0.2em] text-amber-400">
            Bean to Cup Craftsmanship
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl text-white">
            Coffee-Making Journey at {cafe.name}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {COFFEE_JOURNEY_STEPS.map((stage, idx) => {
            const Icon = stage.icon;
            const isHighlighted = activeStage === idx;
            return (
              <Tilt3DCard key={stage.id}>
                <button
                  type="button"
                  onClick={() => setActiveStage(idx)}
                  className={`w-full h-full text-left rounded-3xl border p-5 transition-all duration-300 flex flex-col justify-between gap-4 ${
                    isHighlighted
                      ? 'border-amber-500/60 bg-gradient-to-b from-amber-500/15 to-[#141416] shadow-xl shadow-amber-500/10'
                      : 'border-white/10 bg-white/[0.04] hover:border-amber-500/40'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                          isHighlighted
                            ? 'bg-amber-500 text-[#0E0E10]'
                            : 'bg-amber-500/15 text-amber-400'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono-label text-xs font-semibold text-zinc-400">
                        Step {stage.step}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-editorial text-2xl text-white">{stage.title}</h3>
                      <p className="text-xs font-semibold text-amber-400">{stage.subtitle}</p>
                    </div>

                    <p className="text-xs text-zinc-300 leading-relaxed">{stage.description}</p>
                  </div>

                  <span className="inline-block w-fit rounded-full border border-white/10 bg-[#0E0E10]/70 px-3 py-1 font-mono-label text-[11px] text-amber-300">
                    {stage.badge}
                  </span>
                </button>
              </Tilt3DCard>
            );
          })}
        </div>
      </section>

      {/* Full Interactive Cafe Menu Section with Search, Veg Filter, Category Pills & Instant Cart */}
      <section id="menu" className="border-t border-white/10 bg-[#141416] py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="font-mono-label text-xs uppercase tracking-[0.2em] text-amber-400">
                Full Cafe Menu
              </p>
              <h2 className="mt-1 font-editorial text-3xl sm:text-4xl text-white">
                Explore &amp; Order Freshly Made
              </h2>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                to={`/${tenantId}/table/${selectedTable}`}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition"
              >
                <QrCode className="h-4 w-4" />
                Open Table {selectedTable} Order Page
              </Link>
              <Link
                to={`/${tenantId}/book`}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white hover:border-amber-500/40 transition"
              >
                <CalendarDays className="h-4 w-4 text-amber-400" />
                Book a Table
              </Link>
            </div>
          </div>

          {/* Search, Veg Toggle & Horizontal Swipeable Category Bar */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search hot coffee, cold brews, chai, snacks, desserts..."
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0E0E10] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <label className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl border border-white/15 bg-[#0E0E10] px-4 py-2 text-xs font-semibold text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={vegOnly}
                  onChange={(e) => setVegOnly(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                Vegetarian Items Only
              </label>
            </div>

            <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {['All', ...activeCategories.map((c) => c.name)].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`shrink-0 whitespace-nowrap min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    categoryFilter === cat
                      ? 'bg-amber-500 text-[#0E0E10] shadow-sm font-bold'
                      : 'border border-white/10 bg-white/[0.04] text-zinc-300 hover:border-amber-500/40 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Menu Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMenu.map((item) => {
              const inCart = cart.find((c) => c.id === item.id);
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-amber-500/40 transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-full bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                        {item.category}
                      </span>
                      <VegNonVegIndicator isVeg={item.isVeg} showLabel />
                    </div>
                    <h3 className="font-editorial text-2xl text-white leading-snug">{item.name}</h3>
                    <p className="text-xs text-zinc-400 leading-relaxed">{item.description}</p>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                    <div>
                      <p className="font-mono-label text-base font-bold text-amber-400">
                        {formatRupees(item.price)}
                      </p>
                      <p className="text-[11px] text-zinc-500">Item Code: {item.itemCode}</p>
                    </div>

                    {inCart ? (
                      <div className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-[#0E0E10] p-1">
                        <button
                          type="button"
                          onClick={() => adjustQuantity(item.id, -1)}
                          aria-label={`Remove one ${item.name}`}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-white/10 text-white"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-7 text-center text-sm font-bold text-white">
                          {inCart.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustQuantity(item.id, 1)}
                          aria-label={`Add one ${item.name}`}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-amber-500 text-[#0E0E10]"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCart(item)}
                        className="min-h-[44px] shrink-0 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-[#0E0E10] hover:bg-amber-400 transition"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
            {filteredMenu.length === 0 && (
              <p className="col-span-full py-10 text-center text-sm text-zinc-400">
                No menu items match your search or dietary filter.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Cafe Story & Visit Footer */}
      <footer id="visit" className="border-t border-white/10 bg-[#0E0E10] py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="space-y-3">
            <p className="font-mono-label text-xs uppercase tracking-[0.2em] text-amber-400">
              Our Neighborhood Story
            </p>
            <h3 className="font-editorial text-3xl text-white">About {cafe.name}</h3>
            <p className="text-sm text-zinc-300 leading-relaxed">{cafe.story}</p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 space-y-4">
            <div className="space-y-1">
              <p className="font-editorial text-2xl text-white">Ready to Visit or Order?</p>
              <p className="text-xs text-zinc-400">
                {cafe.address} · {cafe.openingHours}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
              <Link
                to={`/${tenantId}/table/${selectedTable}`}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-[#0E0E10] hover:bg-amber-400"
              >
                <QrCode className="h-4 w-4" />
                Order from Table {selectedTable}
              </Link>
              <Link
                to={`/${tenantId}/book`}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-white hover:border-amber-500/50"
              >
                <CalendarDays className="h-4 w-4 text-amber-400" />
                Book a Table
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Cart Bar */}
      {itemCount > 0 && (
        <div className="fixed bottom-3 inset-x-3 z-30 mx-auto max-w-lg">
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="w-full min-h-[52px] flex items-center justify-between gap-2 rounded-2xl bg-amber-500 px-4 py-3 text-[#0E0E10] shadow-2xl border border-amber-300"
          >
            <div className="flex items-center gap-2.5 min-w-0 text-left">
              <ShoppingBag className="h-4 w-4 shrink-0" />
              <span className="truncate text-sm font-bold">
                View Cart • {itemCount} {itemCount === 1 ? 'Item' : 'Items'} • {formatRupees(total)}
              </span>
            </div>
            <span className="shrink-0 text-sm font-bold">→</span>
          </button>
        </div>
      )}

      {/* Off-Canvas Cart & Instant Table Order Drawer */}
      <OffCanvasDrawer
        open={cartDrawerOpen}
        onClose={() => setCartDrawerOpen(false)}
        title={`Order for Table ${selectedTable}`}
        subtitle={`${cafe.name} · Orders go straight to our kitchen screen`}
        headerTone="darkRoast"
        footer={
          cart.length > 0 && (
            <button
              type="submit"
              form="website-cart-checkout-form"
              className="w-full min-h-[48px] rounded-xl bg-[#3B2314] py-3 text-sm font-bold text-white hover:bg-[#52301B] transition"
            >
              Place Table {selectedTable} Order ({formatRupees(total)})
            </button>
          )
        }
      >
        <form
          id="website-cart-checkout-form"
          noValidate
          onSubmit={handlePlaceOrderFromWebsite}
          className="space-y-5"
        >
          {checkoutError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {checkoutError}
            </div>
          )}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Select Table</label>
            <select
              value={selectedTable}
              onChange={(e) => setSelectedTable(Number(e.target.value))}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900"
            >
              {tables.map((t) => (
                <option key={t.id} value={t.number}>
                  {t.label} ({t.seats} seats · {t.zone})
                </option>
              ))}
            </select>
          </div>

          {cart.length === 0 ? (
            <div className="py-12 text-center space-y-2 text-slate-500 text-sm">
              <ShoppingBag className="h-8 w-8 mx-auto text-slate-300" />
              <p>Your cart is empty. Tap &quot;+ Add&quot; on any menu item to order.</p>
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#FAF6F1] p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">{formatRupees(item.price)} each</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => adjustQuantity(item.id, -1)}
                        className="rounded-lg border border-slate-300 bg-white p-1.5"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-5 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => adjustQuantity(item.id, 1)}
                        className="rounded-lg border border-slate-300 bg-white p-1.5"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustQuantity(item.id, -item.quantity)}
                        className="ml-1 text-rose-600"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Your Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g., Priya"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Special Instructions for Kitchen
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., Less sugar, extra hot"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Items Subtotal</span>
                  <span>{formatRupees(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Taxes (5%)</span>
                  <span>{formatRupees(tax)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-[#3B2314]">
                  <span>Total Payable</span>
                  <span>{formatRupees(total)}</span>
                </div>
              </div>
            </>
          )}
        </form>
      </OffCanvasDrawer>
    </div>
  );
}
