import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  Plus,
  Printer,
  Receipt,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { formatSek, formatVatLabel } from '../lib/format.js';
import { DIETARY_LABELS } from '../i18n/translations.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLocale } from '../context/LocaleContext.jsx';
import { LanguageToggle } from '../components/common/LanguageToggle.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { MenuItemCard } from '../components/layer2/MenuItemCard.jsx';

function computeClientVatEstimate(cart) {
  let subtotalOre = 0;
  let vatTotalOre = 0;
  let totalOre = 0;
  for (const entry of cart) {
    const lineTotal = entry.menuItem.priceOre * entry.quantity;
    const rate = entry.menuItem.vatRateBps ?? 1200;
    const vat = rate === 0 ? 0 : Math.round((lineTotal * rate) / (10000 + rate));
    subtotalOre += lineTotal - vat;
    vatTotalOre += vat;
    totalOre += lineTotal;
  }
  return { subtotalOre, vatTotalOre, totalOre };
}

export function CafeMenuPage({ forcedSlug = null }) {
  const { slug: paramSlug } = useParams();
  const slug = forcedSlug || paramSlug;
  const [searchParams] = useSearchParams();
  const { user, login } = useAuth();
  const { locale, t } = useLocale();

  const tableParam = searchParams.get('table') || '';
  const qrTokenParam = searchParams.get('t') || '';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState('ALL');
  const [activeDietary, setActiveDietary] = useState('');

  // Persisted Cart State per Cafe Slug
  const cartStorageKey = `fika_cart_${slug}`;
  const [cart, setCart] = useState(() => {
    try {
      const saved = sessionStorage.getItem(cartStorageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(cartStorageKey, JSON.stringify(cart));
    } catch {
      // Ignore storage failures
    }
  }, [cartStorageKey, cart]);

  // Order & Billing Modal State
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState('auth'); // 'auth' | 'billing' | 'receipt'
  const [selectedTableId, setSelectedTableId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('SWISH');

  // Inline Sign-In State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderReceipt, setOrderReceipt] = useState(null);
  const [orderError, setOrderError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const qs = new URLSearchParams();
    if (tableParam) qs.set('table', tableParam);
    if (qrTokenParam) qs.set('t', qrTokenParam);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';

    apiRequest(`/api/public/${slug}/menu${suffix}`)
      .then((res) => {
        if (active) {
          setData(res);
          if (res.table?.id) setSelectedTableId(res.table.id);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Menu unavailable');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, tableParam, qrTokenParam]);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.fullName || '');
      setCustomerEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  const cafe = data?.cafe;
  const canOrderPos = Boolean(
    cafe?.enabledServices?.qrMenuOrder &&
      cafe?.enabledServices?.posPayment &&
      cafe?.posIntegrationStatus === 'ACTIVE' &&
      cafe?.posCertifiedSkvfs === true
  );

  const filteredCategories = useMemo(() => {
    if (!data?.categories) return [];
    const q = searchQuery.trim().toLowerCase();

    return data.categories
      .filter((cat) => activeCategoryId === 'ALL' || cat.id === activeCategoryId)
      .map((cat) => ({
        ...cat,
        items: (cat.items || []).filter((item) => {
          const matchesSearch =
            !q ||
            item.nameSv?.toLowerCase().includes(q) ||
            item.nameEn?.toLowerCase().includes(q) ||
            item.descriptionSv?.toLowerCase().includes(q) ||
            item.descriptionEn?.toLowerCase().includes(q);
          const matchesDiet =
            !activeDietary || (item.dietaryTags || []).includes(activeDietary);
          return matchesSearch && matchesDiet;
        }),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [data, activeCategoryId, searchQuery, activeDietary]);

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItem.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.menuItem.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { menuItem: item, quantity: 1 }];
    });
  };

  const updateCartQty = (menuItemId, delta) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.menuItem.id === menuItemId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const cartTotals = useMemo(() => computeClientVatEstimate(cart), [cart]);

  const openCheckoutModal = () => {
    setOrderError('');
    setLoginError('');
    setCheckoutStep(user ? 'billing' : 'auth');
    setCheckoutOpen(true);
  };

  const handleInlineSignIn = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginSubmitting(true);
    try {
      const loggedIn = await login(loginEmail, loginPassword);
      setCustomerName((prev) => prev || loggedIn.fullName || '');
      setCustomerEmail((prev) => prev || loggedIn.email || '');
      setCheckoutStep('billing');
    } catch (err) {
      setLoginError(err.message || 'Sign in failed.');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const submitOrder = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setOrderSubmitting(true);
    setOrderError('');
    try {
      const res = await apiRequest(`/api/public/${slug}/orders`, {
        method: 'POST',
        body: JSON.stringify({
          tableId: selectedTableId || data?.table?.id || undefined,
          qrToken: qrTokenParam || undefined,
          customerName: customerName || undefined,
          customerPhone: customerPhone || undefined,
          customerEmail: customerEmail || undefined,
          paymentMethod,
          items: cart.map((entry) => ({
            menuItemId: entry.menuItem.id,
            quantity: entry.quantity,
          })),
        }),
      });
      setOrderReceipt(res.order);
      setCart([]);
      setCheckoutStep('receipt');
    } catch (err) {
      setOrderError(err.message);
    } finally {
      setOrderSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading QR menu..." />;
  if (error || !cafe) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm space-y-4">
          <h1 className="font-display text-2xl font-semibold text-slate-900">Menu Unavailable</h1>
          <p className="text-sm text-slate-600">{error}</p>
          <Link
            to={forcedSlug ? '/' : `/${slug}`}
            className="inline-flex min-h-[42px] items-center rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white"
          >
            {t.backToStorefront}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-28">
      {/* Sticky Header */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-4xl px-4 py-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={forcedSlug ? '/' : `/${cafe.slug}`}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              aria-label={t.backToStorefront}
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-semibold text-slate-900">
                {cafe.name}
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>QR Menu</span>
                {(data.table?.tableNumber || tableParam) && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                    {t.tableDetected} {data.table?.tableNumber || tableParam}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <span className="hidden sm:inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 text-xs font-semibold text-emerald-900">
                <UserCheck className="h-3.5 w-3.5" />
                {user.fullName}
              </span>
            ) : (
              <Link
                to={`/login?redirect=${encodeURIComponent(
                  `${forcedSlug ? '' : `/${cafe.slug}`}/menu`
                )}`}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Lock className="h-3.5 w-3.5 text-amber-700" />
                {t.signIn}
              </Link>
            )}
            {cafe.enabledServices?.tableBooking && (
              <Link
                to={forcedSlug ? '/book' : `/${cafe.slug}/book`}
                className="hidden sm:inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                {t.bookTable}
              </Link>
            )}
            <LanguageToggle />
          </div>
        </div>
      </header>

      <main className="no-print mx-auto max-w-4xl px-4 py-6 sm:px-6 space-y-6">
        {/* Safe Sweden Compliance Banner */}
        {!canOrderPos && (
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>{t.viewOnlyNotice}</span>
            </div>
            {cafe.slug !== 'xyz-cafe' && (
              <Link
                to="/xyz-cafe/menu"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800 transition"
              >
                Try Ordering & Billing (XYZ Cafe)
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}

        {/* Latest POS Receipt Quick Re-open Banner */}
        {orderReceipt && !checkoutOpen && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-emerald-950 text-xs sm:text-sm">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
              <div>
                <p className="font-semibold">
                  Order Paid & Fiscalized ({orderReceipt.orderNumber})
                </p>
                <p className="text-xs text-emerald-800">
                  Total: {formatSek(orderReceipt.totalOre, locale)} · Receipt:{' '}
                  <span className="font-mono">{orderReceipt.posReceiptNumber}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setCheckoutStep('receipt');
                setCheckoutOpen(true);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Receipt className="h-3.5 w-3.5" />
              View Tax Bill / Receipt
            </button>
          </div>
        )}

        {/* Search & Dietary Filters */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchMenu}
              className="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-white pl-10 pr-4 text-sm shadow-xs focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveCategoryId('ALL')}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeCategoryId === 'ALL'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {t.allCategories}
            </button>
            {(data.categories || []).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryId(cat.id)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  activeCategoryId === cat.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                {locale === 'sv' ? cat.nameSv : cat.nameEn || cat.nameSv}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {Object.entries(DIETARY_LABELS).map(([key, labels]) => {
              const selected = activeDietary === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveDietary(selected ? '' : key)}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    selected
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {labels[locale]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Menu Categories & Items */}
        {filteredCategories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No matching menu items found.
          </div>
        ) : (
          <div className="space-y-8">
            {filteredCategories.map((cat) => {
              const catName = locale === 'sv' ? cat.nameSv : cat.nameEn || cat.nameSv;
              const catDesc =
                locale === 'sv' ? cat.descriptionSv : cat.descriptionEn || cat.descriptionSv;
              return (
                <section key={cat.id} className="space-y-3">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-slate-900">
                      {catName}
                    </h2>
                    {catDesc && <p className="text-sm text-slate-500">{catDesc}</p>}
                  </div>
                  <div className="grid grid-cols-1 gap-3.5">
                    {cat.items.map((item) => (
                      <MenuItemCard
                        key={item.id}
                        item={item}
                        canOrder={canOrderPos}
                        onAddToOrder={addToCart}
                        secondaryColor={cafe.secondaryColor}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>

      {/* Phase 2 Certified POS Sticky Order Tray */}
      {canOrderPos && cart.length > 0 && (
        <div className="no-print fixed bottom-4 inset-x-4 z-40 mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-slate-900 text-sm">
              <ShoppingBag className="h-4 w-4 text-emerald-700" />
              <span>
                {t.yourOrder} ({cart.reduce((s, c) => s + c.quantity, 0)})
              </span>
            </div>
            <span className="font-bold text-slate-900">
              {formatSek(cartTotals.totalOre, locale)}
            </span>
          </div>

          <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 text-xs">
            {cart.map((entry) => (
              <div
                key={entry.menuItem.id}
                className="py-2 flex items-center justify-between gap-2"
              >
                <span className="font-medium text-slate-800 truncate">
                  {locale === 'sv'
                    ? entry.menuItem.nameSv
                    : entry.menuItem.nameEn || entry.menuItem.nameSv}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateCartQty(entry.menuItem.id, -1)}
                    className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-5 text-center font-semibold">{entry.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(entry.menuItem.id, 1)}
                    className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                  <span className="w-20 text-right font-semibold">
                    {formatSek(entry.menuItem.priceOre * entry.quantity, locale)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCart((prev) => prev.filter((c) => c.menuItem.id !== entry.menuItem.id))
                    }
                    className="text-slate-400 hover:text-rose-600 p-1"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={openCheckoutModal}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white shadow-md transition hover:opacity-95"
            style={{ backgroundColor: cafe.secondaryColor || '#059669' }}
          >
            <CreditCard className="h-4 w-4" />
            {user ? 'Proceed to Order & Billing' : 'Sign In / Guest Billing & Checkout'}
          </button>
        </div>
      )}

      {/* Multi-Step Sign-In -> Order & Billing -> Printable Receipt Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-5 my-auto">
            <div className="no-print flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  {checkoutStep === 'auth'
                    ? 'Step 1 · Sign In or Guest Verification'
                    : checkoutStep === 'billing'
                      ? 'Step 2 · Order & Tax Billing'
                      : 'Step 3 · SKVFS 2021:17 Digital Receipt'}
                </p>
                <h2 className="font-display text-xl font-semibold text-slate-900">{cafe.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* STEP 1: SIGN IN OR CONTINUE AS GUEST */}
            {checkoutStep === 'auth' && (
              <div className="space-y-4">
                {loginError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                    {loginError}
                  </div>
                )}

                <form onSubmit={handleInlineSignIn} className="space-y-3">
                  <p className="text-xs text-slate-600">
                    Sign in with your cafe account to authorize staff billing or proceed directly
                    with guest table verification.
                  </p>
                  <input
                    type="email"
                    required
                    placeholder="Email (e.g. admin@xyzcafe.se)"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 text-sm"
                  />
                  <input
                    type="password"
                    required
                    placeholder="Password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={loginSubmitting}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    <Lock className="h-4 w-4 text-amber-400" />
                    {loginSubmitting ? 'Signing In...' : 'Sign In & Continue to Billing'}
                  </button>
                </form>

                {import.meta.env.DEV && (
                  <button
                    type="button"
                    onClick={() => {
                      setLoginEmail('admin@xyzcafe.se');
                      setLoginPassword('CafeAdmin!2026');
                    }}
                    className="w-full rounded-xl border border-amber-200 bg-amber-50 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    Quick-Fill XYZ Admin Demo Account
                  </button>
                )}

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="mx-3 text-[11px] uppercase text-slate-400">or</span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                <button
                  type="button"
                  onClick={() => setCheckoutStep('billing')}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Continue as Guest to Billing →
                </button>
              </div>
            )}

            {/* STEP 2: BILLING DETAILS & PAYMENT */}
            {checkoutStep === 'billing' && (
              <form onSubmit={submitOrder} className="space-y-4">
                {user && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs text-emerald-900 flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                    <span>
                      Authenticated as <strong>{user.fullName}</strong> ({user.role})
                    </span>
                  </div>
                )}

                {orderError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                    {orderError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Table / Service Point
                    </label>
                    <select
                      value={selectedTableId}
                      onChange={(e) => setSelectedTableId(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                    >
                      <option value="">Counter / Takeaway</option>
                      {(data.tables || []).map((tb) => (
                        <option key={tb.id} value={tb.id}>
                          Table {tb.tableNumber} {tb.label ? `(${tb.label})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t.paymentMethod}
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                    >
                      <option value="SWISH">Swish (Certified POS)</option>
                      <option value="CARD">Card (Certified POS)</option>
                      <option value="POS_TERMINAL">Pay at Table Terminal</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Billing Name (optional)
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Guest / Staff name"
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phone / Swish # (optional)
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="070 123 45 67"
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Receipt Email (optional)
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="guest@example.se"
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Net Subtotal</span>
                    <span>{formatSek(cartTotals.subtotalOre, locale)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Swedish VAT (Moms)</span>
                    <span>{formatSek(cartTotals.vatTotalOre, locale)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                    <span>Total Due (incl. VAT)</span>
                    <span>{formatSek(cartTotals.totalOre, locale)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={orderSubmitting}
                  className="w-full min-h-[46px] rounded-xl px-5 text-sm font-semibold text-white shadow-md transition disabled:opacity-60"
                  style={{ backgroundColor: cafe.secondaryColor || '#059669' }}
                >
                  {orderSubmitting ? 'Fiscalizing with Swedish POS...' : 'Pay & Issue Fiscal Bill'}
                </button>
              </form>
            )}

            {/* STEP 3: PRINTABLE DIGITAL KVITTO / TAX INVOICE */}
            {checkoutStep === 'receipt' && orderReceipt && (
              <div className="space-y-4">
                <div className="print-only-card rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-4 text-xs">
                  <div className="text-center border-b border-dashed border-slate-300 pb-3 space-y-0.5">
                    <p className="text-base font-bold text-slate-900">
                      {orderReceipt.cafeBilling?.name || cafe.name}
                    </p>
                    {orderReceipt.cafeBilling?.orgNumber && (
                      <p className="text-slate-600">
                        Org.nr: {orderReceipt.cafeBilling.orgNumber}
                      </p>
                    )}
                    {orderReceipt.cafeBilling?.addressLine && (
                      <p className="text-slate-500">
                        {[
                          orderReceipt.cafeBilling.addressLine,
                          orderReceipt.cafeBilling.postalCode,
                          orderReceipt.cafeBilling.city,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-between text-slate-600">
                    <div>
                      <p>
                        <strong>Order:</strong> {orderReceipt.orderNumber}
                      </p>
                      <p>
                        <strong>Table:</strong> {orderReceipt.tableNumber || 'Counter'}
                      </p>
                      {orderReceipt.customerName && (
                        <p>
                          <strong>Customer:</strong> {orderReceipt.customerName}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p>
                        <strong>Status:</strong> {orderReceipt.status}
                      </p>
                      <p>
                        <strong>Method:</strong> {orderReceipt.paymentMethod}
                      </p>
                      <p>{new Date(orderReceipt.createdAt).toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="border-y border-dashed border-slate-300 py-2.5 space-y-1.5">
                    {(orderReceipt.items || []).map((line, i) => (
                      <div key={i} className="flex justify-between gap-2">
                        <span>
                          {line.quantity}× {line.itemNameSnapshot} (
                          {formatVatLabel(line.vatRateBps, locale)})
                        </span>
                        <span className="font-mono font-semibold">
                          {formatSek(line.lineTotalOre, locale)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-slate-600">
                      <span>Net Subtotal</span>
                      <span className="font-mono">
                        {formatSek(orderReceipt.subtotalOre, locale)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>VAT Total (Moms)</span>
                      <span className="font-mono">
                        {formatSek(orderReceipt.vatTotalOre, locale)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-slate-900 pt-1">
                      <span>TOTAL PAID</span>
                      <span className="font-mono">{formatSek(orderReceipt.totalOre, locale)}</span>
                    </div>
                  </div>

                  <div className="border-t border-dashed border-slate-300 pt-3 text-[11px] text-slate-500 space-y-0.5 font-mono">
                    <p>POS Order: {orderReceipt.posOrderId}</p>
                    <p>Fiscal Receipt: {orderReceipt.posReceiptNumber}</p>
                    <p>SKVFS Control Unit: {orderReceipt.posControlUnitId}</p>
                  </div>
                </div>

                <div className="no-print flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Printer className="h-4 w-4" />
                    Print / Save Bill
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(false)}
                    className="flex-1 min-h-[42px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
