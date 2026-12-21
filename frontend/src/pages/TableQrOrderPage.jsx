import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Coffee,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { MENU_CATEGORIES } from '../data/demoData.js';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import { formatRupees, formatShortTime } from '../lib/currency.js';
import { validateTextField } from '../lib/validation.js';
import { OffCanvasDrawer } from '../components/common/OffCanvasDrawer.jsx';
import { PlainStatusBadge, VegNonVegIndicator } from '../components/common/PlainBadges.jsx';

function readSessionOrderIds(storageKey) {
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function TableQrOrderPage({ defaultTableNumber = 1 }) {
  const { tenantId, tableNumber: rawTableNumber } = useParams();
  const { state, placeOrder } = useCafePlatform();

  const lockedTableNumber = Math.max(1, Number(rawTableNumber || defaultTableNumber) || 1);
  const sessionStorageKey = `cafehub_customer_orders_${tenantId}_table_${lockedTableNumber}`;

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [justPlacedOrder, setJustPlacedOrder] = useState(null);
  const [sessionOrderIds, setSessionOrderIds] = useState(() =>
    readSessionOrderIds(sessionStorageKey)
  );

  useEffect(() => {
    setSessionOrderIds(readSessionOrderIds(sessionStorageKey));
  }, [sessionStorageKey]);

  const cafe = state.cafes.find((c) => c.tenantId === tenantId);
  const menu = state.menuByCafe[tenantId] || [];
  const orders = state.ordersByCafe[tenantId] || [];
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

  const tableInfo = tables.find((t) => t.number === lockedTableNumber);

  // Privacy guard: only show orders created in THIS customer's browser sessionStorage
  const customerSessionOrders = useMemo(
    () => orders.filter((o) => sessionOrderIds.includes(o.id)),
    [orders, sessionOrderIds]
  );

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

  if (!cafe) {
    return (
      <div className="min-h-screen bg-[#FAF6F1] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="font-display text-2xl font-bold text-[#3B2314]">Cafe Menu Unavailable</p>
        <p className="text-sm text-slate-600">
          Please scan a valid table code from the cafe to browse the menu.
        </p>
      </div>
    );
  }

  if (cafe.status === 'Suspended') {
    return (
      <div className="min-h-screen bg-[#FAF6F1] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-rose-700">Service Off</p>
        <h1 className="font-display text-2xl font-bold text-[#3B2314]">
          {cafe.name} Ordering Unavailable
        </h1>
        <p className="text-sm text-slate-600 max-w-md">
          Table ordering for this cafe is temporarily unavailable because service is turned off.
        </p>
      </div>
    );
  }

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

  const handlePlaceTableOrder = (e) => {
    e.preventDefault();
    setCheckoutError('');
    if (cart.length === 0) {
      setCheckoutError('Your table cart is empty. Please add at least one item.');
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
      tableNumber: lockedTableNumber,
      items: cart,
      customerName: customerName.trim() || `Table ${lockedTableNumber} Guest`,
      notes: notes.trim(),
      source: 'Table QR Order',
      waiterName: 'Self-Ordered via Table QR',
      payNow: false,
    });

    setSessionOrderIds((prev) => {
      const updated = [order.id, ...prev];
      try {
        window.sessionStorage.setItem(sessionStorageKey, JSON.stringify(updated));
      } catch {
        // Ignore sessionStorage errors
      }
      return updated;
    });

    setCart([]);
    setNotes('');
    setCartDrawerOpen(false);
    setJustPlacedOrder(order);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF6F1] text-slate-900 pb-28">
      {/* Compact Single-Row Sticky Mobile Header Locked to Table N */}
      <header className="sticky top-0 z-30 border-b border-amber-500/20 bg-[#1B110B] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-[#1B110B]">
              <Coffee className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <h1 className="font-display text-sm sm:text-lg font-bold text-white truncate">
                  {cafe.name}
                </h1>
                <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-[#1B110B] whitespace-nowrap">
                  <QrCode className="h-3 w-3 hidden sm:inline" />
                  Table {lockedTableNumber}
                </span>
              </div>
              <p className="hidden sm:block text-xs text-amber-200/80 truncate">
                Order locked automatically to Table {lockedTableNumber}
                {tableInfo ? ` · ${tableInfo.zone} (${tableInfo.seats} seats)` : ''}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to={`/${tenantId}/book`}
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap"
            >
              <CalendarDays className="h-3.5 w-3.5 text-amber-300" />
              Book a Table
            </Link>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-amber-500 px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-[#1B110B] hover:bg-amber-400 transition shadow whitespace-nowrap"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" />
              <span>
                Cart ({itemCount}) · {formatRupees(total)}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Live Confirmation Banner */}
        {justPlacedOrder && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Order {justPlacedOrder.orderNumber} placed for Table {lockedTableNumber}!
                </p>
                <p className="text-xs text-slate-600">
                  Your order has been sent straight to our kitchen screen and counter. Watch live
                  updates below.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setJustPlacedOrder(null)}
              className="self-start text-xs font-semibold text-emerald-800 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Session-Scoped Live Order Tracker (Customer-Only Privacy) */}
        {customerSessionOrders.length > 0 && (
          <section className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#3B2314] flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-700" />
                Your Live Order
              </h2>
              <span className="text-xs text-slate-500">
                Updates automatically as kitchen prepares your items
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customerSessionOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-amber-200/80 bg-[#FFFDF9] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#3B2314]">
                        Order {ord.orderNumber}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatShortTime(ord.createdAt)} · Table {lockedTableNumber}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <PlainStatusBadge label={ord.status} />
                      <PlainStatusBadge label={ord.paymentStatus} />
                    </div>
                  </div>
                  <p className="text-xs text-slate-700">
                    {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                  </p>
                  <div className="flex items-center justify-between border-t border-amber-100 pt-2 text-xs font-bold text-[#3B2314]">
                    <span>Total (incl. 5% tax)</span>
                    <span>{formatRupees(ord.total)}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Menu Filter Controls */}
        <section className="rounded-2xl border border-amber-200/80 bg-white p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search coffees, chai, sandwiches, desserts..."
                className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>

            <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={vegOnly}
                onChange={(e) => setVegOnly(e.target.checked)}
                className="accent-emerald-600"
              />
              Vegetarian Items Only
            </label>
          </div>

          <div className="flex flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {['All', ...activeCategories.map((c) => c.name)].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`shrink-0 whitespace-nowrap min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  categoryFilter === cat
                    ? 'bg-[#3B2314] text-white shadow-sm'
                    : 'bg-[#FAF6F1] text-[#3B2314] border border-amber-200 hover:bg-amber-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* Menu Grid (1-col mobile, 2-col tablet, 3-col desktop) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {filteredMenu.map((item) => {
            const inCart = cart.find((c) => c.id === item.id);
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-amber-200/80 bg-white p-4 sm:p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                      {item.category}
                    </span>
                    <VegNonVegIndicator isVeg={item.isVeg} showLabel />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#3B2314]">{item.name}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <div>
                    <p className="text-base font-bold text-[#3B2314]">{formatRupees(item.price)}</p>
                    <p className="text-[11px] text-slate-400">Prep: ~{item.prepTimeMins} mins</p>
                  </div>

                  {inCart ? (
                    <div className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 p-1">
                      <button
                        type="button"
                        onClick={() => adjustQuantity(item.id, -1)}
                        aria-label={`Remove one ${item.name}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-white text-[#3B2314] shadow-xs"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-7 text-center text-sm font-bold text-[#3B2314]">
                        {inCart.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustQuantity(item.id, 1)}
                        aria-label={`Add one ${item.name}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-[#3B2314] text-white"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => addToCart(item)}
                      className="min-h-[44px] shrink-0 rounded-xl bg-[#3B2314] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#52301B] transition"
                    >
                      + Add
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      </main>

      {/* Mobile Floating Checkout Bar */}
      {itemCount > 0 && (
        <div className="fixed bottom-3 inset-x-3 z-30 mx-auto max-w-lg">
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="w-full min-h-[52px] flex items-center justify-between gap-2 rounded-2xl bg-[#3B2314] px-4 py-3 text-white shadow-2xl border border-amber-400/40"
          >
            <div className="flex items-center gap-2.5 min-w-0 text-left">
              <ShoppingBag className="h-4 w-4 text-amber-400 shrink-0" />
              <span className="truncate text-sm font-bold">
                View Cart • {itemCount} {itemCount === 1 ? 'Item' : 'Items'} • {formatRupees(total)}
              </span>
            </div>
            <span className="shrink-0 text-sm font-bold text-amber-300">→</span>
          </button>
        </div>
      )}

      {/* Off-Canvas Cart & Table Order Checkout Drawer */}
      <OffCanvasDrawer
        open={cartDrawerOpen}
        onClose={() => setCartDrawerOpen(false)}
        title={`Your Table ${lockedTableNumber} Order`}
        subtitle={`${cafe.name} · Orders go straight to our kitchen screen`}
        headerTone="darkRoast"
        footer={
          cart.length > 0 && (
            <button
              type="submit"
              form="table-qr-checkout-form"
              className="w-full rounded-xl bg-[#3B2314] py-3 text-sm font-bold text-white hover:bg-[#52301B] transition"
            >
              Place Table Order ({formatRupees(total)})
            </button>
          )
        }
      >
        <form
          id="table-qr-checkout-form"
          noValidate
          onSubmit={handlePlaceTableOrder}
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
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-950 flex items-center justify-between">
            <span>Table Locked: Table {lockedTableNumber}</span>
            <span>Pay at Counter or Table Later</span>
          </div>

          {cart.length === 0 ? (
            <div className="py-12 text-center space-y-2 text-slate-500 text-sm">
              <ShoppingBag className="h-8 w-8 mx-auto text-slate-300" />
              <p>Your table cart is empty. Add items from the menu to place an order.</p>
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
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => adjustQuantity(item.id, -1)}
                        className="rounded-lg border border-slate-300 bg-white p-1"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-5 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => adjustQuantity(item.id, 1)}
                        className="rounded-lg border border-slate-300 bg-white p-1"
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
                    placeholder="e.g., Less sugar, serve drinks with sandwich"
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
