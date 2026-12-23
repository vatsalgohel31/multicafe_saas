import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Coffee,
  CreditCard,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Receipt,
  Utensils,
} from 'lucide-react';
import { PAYMENT_METHODS } from '../data/demoData.js';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import { formatRupees, formatShortTime } from '../lib/currency.js';
import { isValidEmail, validatePasswordField } from '../lib/validation.js';
import { PlainStatusBadge } from '../components/common/PlainBadges.jsx';
import { ReceiptDrawer } from '../components/common/ReceiptDrawer.jsx';
import { QuickOrderPanel } from '../components/cafe/QuickOrderPanel.jsx';

export function StaffDashboardPage() {
  const { tenantId } = useParams();
  const navigate = useNavigate();
  const {
    state,
    session,
    logout,
    loginCafeStaff,
    placeOrder,
    updateOrderStatus,
    updateTableStatus,
    recordOrderPayment,
    markOrderUnpaid,
    updateBookingStatus,
  } = useCafePlatform();

  const [tab, setTab] = useState('waiter'); // 'waiter' | 'queue' | 'schedule'
  const [queuePaymentFilter, setQueuePaymentFilter] = useState('All'); // 'All' | 'Unpaid' | 'Paid'
  const [settleOrderMethod, setSettleOrderMethod] = useState({});
  const [receiptPayment, setReceiptPayment] = useState(null);
  const [staffLoginEmail, setStaffLoginEmail] = useState('');
  const [staffLoginPassword, setStaffLoginPassword] = useState('');
  const [staffLoginError, setStaffLoginError] = useState('');
  const [showStaffLoginPassword, setShowStaffLoginPassword] = useState(false);

  useEffect(() => {
    setStaffLoginEmail('');
    setStaffLoginPassword('');
    setStaffLoginError('');
    setShowStaffLoginPassword(false);
  }, [tenantId]);

  const cafe = state.cafes.find((c) => c.tenantId === tenantId || c.id === tenantId);
  const resolvedKey = cafe?.tenantId || tenantId;
  const tables = state.tablesByCafe[resolvedKey] || [];
  const menu = state.menuByCafe[resolvedKey] || [];
  const cafeCategories = state.categoriesByCafe?.[resolvedKey] || [];
  const staffList = state.staffByCafe[resolvedKey] || [];
  const orders = state.ordersByCafe[resolvedKey] || [];
  const bookings = state.bookingsByCafe[resolvedKey] || [];
  const payments = state.paymentsByCafe[resolvedKey] || [];

  const isStaffRestricted = session?.role === 'CAFE_STAFF';

  // Read assigned tables live from store so admin table updates across old & new cafes reflect immediately
  const liveStaffMember = useMemo(() => {
    if (!session) return null;
    return (
      staffList.find(
        (s) =>
          (session.staffId && s.id === session.staffId) ||
          String(s.email || '').trim().toLowerCase() ===
            String(session.email || '').trim().toLowerCase()
      ) || null
    );
  }, [staffList, session]);

  const liveAssignedTables = useMemo(() => {
    if (!session) return [];
    if (isStaffRestricted) {
      const rawAssigned = liveStaffMember
        ? liveStaffMember.assignedTables
        : session.assignedTables;
      return [
        ...new Set(
          (Array.isArray(rawAssigned) ? rawAssigned : [])
            .map((n) => Number(n))
            .filter((n) => Number.isFinite(n) && n > 0)
        ),
      ].sort((a, b) => a - b);
    }
    return tables.map((t) => Number(t.number)).sort((a, b) => a - b);
  }, [session, isStaffRestricted, liveStaffMember, tables]);

  const visibleTables = useMemo(() => {
    if (isStaffRestricted) {
      return tables.filter((t) => liveAssignedTables.includes(Number(t.number)));
    }
    return tables;
  }, [isStaffRestricted, tables, liveAssignedTables]);

  const visibleOrders = useMemo(() => {
    if (isStaffRestricted) {
      return orders.filter((o) => liveAssignedTables.includes(Number(o.tableNumber)));
    }
    return orders;
  }, [isStaffRestricted, orders, liveAssignedTables]);

  const filteredQueueOrders = useMemo(() => {
    if (queuePaymentFilter === 'Unpaid') {
      return visibleOrders.filter((o) => o.paymentStatus !== 'Paid');
    }
    if (queuePaymentFilter === 'Paid') {
      return visibleOrders.filter((o) => o.paymentStatus === 'Paid');
    }
    return visibleOrders;
  }, [visibleOrders, queuePaymentFilter]);

  const visibleBookings = useMemo(() => {
    if (isStaffRestricted) {
      return bookings.filter(
        (b) => !b.preferredTable || liveAssignedTables.includes(Number(b.preferredTable))
      );
    }
    return bookings;
  }, [isStaffRestricted, bookings, liveAssignedTables]);

  const [selectedTableNumber, setSelectedTableNumber] = useState(
    () => visibleTables[0]?.number || 0
  );

  useEffect(() => {
    if (visibleTables.length === 0) {
      if (selectedTableNumber !== 0) {
        setSelectedTableNumber(0);
      }
      return;
    }
    if (!visibleTables.some((t) => Number(t.number) === Number(selectedTableNumber))) {
      setSelectedTableNumber(visibleTables[0].number);
    }
  }, [visibleTables, selectedTableNumber]);

  const isAuthorized =
    session &&
    session.role === 'CAFE_STAFF' &&
    session.tenantId === resolvedKey;

  if (!cafe) {
    return (
      <div className="min-h-screen bg-[#FAF6F1] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="font-display text-2xl font-bold text-[#3B2314]">Cafe Not Found</p>
        <p className="text-sm text-slate-600">No cafe matched Tenant ID &quot;{tenantId}&quot;.</p>
        <Link
          to="/"
          className="rounded-xl bg-[#3B2314] px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Login
        </Link>
      </div>
    );
  }

  if (cafe.status === 'Suspended') {
    return (
      <div className="min-h-screen bg-[#FAF6F1] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-rose-700">Service Turned Off</p>
        <h1 className="font-display text-2xl font-bold text-[#3B2314]">
          {cafe.name} Is Currently Suspended
        </h1>
        <p className="text-sm text-slate-600 max-w-md">
          The staff workspace for this cafe is offline because service is turned off by the platform administrator.
        </p>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="rounded-xl bg-[#3B2314] px-4 py-2 text-sm font-semibold text-white hover:bg-[#52301B]"
        >
          Back to Login
        </button>
      </div>
    );
  }

  if (!isAuthorized) {
    const handleCafeStaffLoginSubmit = (e) => {
      e.preventDefault();
      setStaffLoginError('');
      if (!isValidEmail(staffLoginEmail)) {
        setStaffLoginError('Please enter a valid staff email address.');
        return;
      }
      const pwdErr = validatePasswordField(staffLoginPassword, { required: true, min: 6 });
      if (pwdErr) {
        setStaffLoginError(pwdErr);
        return;
      }
      const result = loginCafeStaff(cafe.tenantId, staffLoginEmail, staffLoginPassword);
      if (!result.ok) {
        setStaffLoginError(result.error);
        return;
      }
      setStaffLoginPassword('');
    };

    return (
      <div className="min-h-screen bg-[#FAF6F1] flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-3xl border border-amber-200 bg-white p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#3B2314] text-amber-400 shadow-md">
              <Coffee className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                {cafe.city} · Cafe Staff Login
              </p>
              <h1 className="font-display text-2xl font-bold text-[#3B2314] truncate">
                {cafe.name}
              </h1>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600">
            Sign in with your <strong>{cafe.name}</strong> staff or waiter credentials to open your assigned tables and take orders.
          </p>

          {staffLoginError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-medium text-rose-800"
            >
              {staffLoginError}
            </div>
          )}

          <form noValidate onSubmit={handleCafeStaffLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="cafe-staff-email"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Staff Email *
              </label>
              <input
                id="cafe-staff-email"
                type="email"
                required
                autoComplete="email"
                value={staffLoginEmail}
                onChange={(e) => setStaffLoginEmail(e.target.value)}
                placeholder={`staff@${cafe.tenantId.replace(/-/g, '')}.com`}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 focus:border-[#3B2314] focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cafe-staff-password"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Password *
              </label>
              <div className="relative">
                <input
                  id="cafe-staff-password"
                  type={showStaffLoginPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={staffLoginPassword}
                  onChange={(e) => setStaffLoginPassword(e.target.value)}
                  placeholder="Enter staff password"
                  className="w-full rounded-xl border border-slate-300 bg-white pl-4 pr-11 py-3 text-sm text-slate-900 focus:border-[#3B2314] focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
                <button
                  type="button"
                  onClick={() => setShowStaffLoginPassword((v) => !v)}
                  aria-label={showStaffLoginPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                >
                  {showStaffLoginPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B2314] px-5 py-3 text-sm font-semibold text-white hover:bg-[#52301B] transition shadow-md"
            >
              <Lock className="h-4 w-4" />
              Sign In to {cafe.name} Staff
            </button>
          </form>
        </div>
      </div>
    );
  }

  const handleSettle = (order) => {
    const method = settleOrderMethod[order.id] || 'UPI';
    const payment = recordOrderPayment(resolvedKey, order.id, method, session.name, true);
    if (payment) setReceiptPayment(payment);
  };

  return (
    <div className="min-h-screen bg-[#FAF6F1] text-slate-900 flex flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-[#4D2E1B] bg-[#3B2314] text-amber-50 shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-[#2C1A10]">
              <Coffee className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold text-white truncate">
                {cafe.name} · Staff &amp; Waiter Workspace
              </h1>
              <p className="text-xs text-amber-200/85 truncate">
                Signed in as {session.name} ({liveStaffMember?.role || session.staffRoleTitle || 'Staff'})
                {isStaffRestricted
                  ? liveAssignedTables.length > 0
                    ? ` · Assigned: ${liveAssignedTables.map((n) => `Table ${n}`).join(', ')}`
                    : ' · No assigned tables yet'
                  : ` · Viewing All ${tables.length} Cafe Tables`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                logout();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-[#2C1A10] hover:bg-amber-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Staff Workspace Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('waiter')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
              tab === 'waiter'
                ? 'bg-[#3B2314] text-white shadow-sm'
                : 'bg-white border border-amber-200 text-[#3B2314] hover:bg-amber-50'
            }`}
          >
            <Utensils className="h-4 w-4" />
            Take Table Order
          </button>

          <button
            type="button"
            onClick={() => setTab('queue')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
              tab === 'queue'
                ? 'bg-[#3B2314] text-white shadow-sm'
                : 'bg-white border border-amber-200 text-[#3B2314] hover:bg-amber-50'
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            Kitchen Screen &amp; Billing Counter (
            {visibleOrders.filter((o) => o.paymentStatus === 'Unpaid' || o.status !== 'Served').length})
          </button>

          <button
            type="button"
            onClick={() => setTab('schedule')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
              tab === 'schedule'
                ? 'bg-[#3B2314] text-white shadow-sm'
                : 'bg-white border border-amber-200 text-[#3B2314] hover:bg-amber-50'
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            Table Bookings Schedule ({visibleBookings.length})
          </button>
        </div>

        {tab === 'waiter' && (
          <div className="space-y-5">
            {/* Interactive Staff Assigned & Live Table Floor Cards */}
            <div className="rounded-2xl border border-amber-200/80 bg-white p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-[#3B2314]">
                    {isStaffRestricted
                      ? `Your Assigned Tables (${visibleTables.length})`
                      : `All Cafe Tables (${visibleTables.length})`}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {isStaffRestricted
                      ? 'Only tables assigned to you are visible here. Click any assigned table card to take its order or update its status.'
                      : 'Click any table card to take its order below or update table status directly.'}
                  </p>
                </div>
                {visibleTables.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">
                      {visibleTables.filter((t) => t.status === 'Available' || t.status === 'Open').length} Open
                    </span>
                    <span className="rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1 font-semibold text-amber-900">
                      {visibleTables.filter((t) => t.status === 'Occupied').length} Occupied
                    </span>
                    <span className="rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1 font-semibold text-sky-900">
                      {visibleTables.filter((t) => t.status === 'Reserved').length} Reserved
                    </span>
                    {isStaffRestricted && liveAssignedTables.length > 0 && (
                      <span className="rounded-xl border border-amber-200 bg-[#FAF6F1] px-3 py-1 font-semibold text-amber-950">
                        Assigned: {liveAssignedTables.map((n) => `Table ${n}`).join(', ')}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {visibleTables.length === 0 ? (
                <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/60 p-6 text-center text-xs font-medium text-amber-900">
                  No tables are assigned to your staff account yet. Ask your Cafe Admin to assign tables to you in Staff Management.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {visibleTables.map((t) => {
                    const isMine = liveAssignedTables.includes(Number(t.number));
                    const isSelected = Number(selectedTableNumber) === Number(t.number);
                    const activeBill = orders.find(
                      (o) => Number(o.tableNumber) === Number(t.number) && o.paymentStatus === 'Unpaid'
                    );
                    const linkedBooking = bookings.find(
                      (b) =>
                        Number(b.preferredTable) === Number(t.number) &&
                        (b.status === 'Confirmed' || b.status === 'Pending' || b.status === 'Seated')
                    );

                    return (
                      <div
                        key={t.id}
                        onClick={() => setSelectedTableNumber(t.number)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedTableNumber(t.number);
                          }
                        }}
                        className={`cursor-pointer rounded-xl border p-3.5 transition space-y-2.5 ${
                          isSelected
                            ? 'border-[#3B2314] bg-amber-50 ring-2 ring-amber-500/40'
                            : isMine
                              ? 'border-amber-300 bg-[#FFFDF9] hover:border-amber-500'
                              : 'border-slate-200 bg-slate-50/70 hover:border-amber-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-[#3B2314]">{t.label}</p>
                            <p className="text-[11px] text-slate-500">
                              {t.seats} Seats · {t.zone}
                            </p>
                          </div>
                          <PlainStatusBadge label={t.status} />
                        </div>

                        <div className="text-xs space-y-1">
                          {linkedBooking && (
                            <p className="rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-[11px] font-medium text-sky-900 truncate">
                              Reserved: {linkedBooking.customerName} ({linkedBooking.timeSlot})
                            </p>
                          )}
                          {activeBill ? (
                            <p className="font-semibold text-amber-900">
                              Bill: {formatRupees(activeBill.total)} ({activeBill.status})
                            </p>
                          ) : (
                            !linkedBooking && (
                              <p className="text-slate-400">
                                {isMine ? 'Assigned to you' : 'Ready for order'}
                              </p>
                            )
                          )}
                        </div>

                        <div
                          className="grid grid-cols-3 gap-1 pt-1 border-t border-amber-100"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {[
                            { value: 'Available', label: 'Open' },
                            { value: 'Occupied', label: 'Occupied' },
                            { value: 'Reserved', label: 'Reserved' },
                          ].map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => updateTableStatus(resolvedKey, t.number, opt.value)}
                              className={`rounded-lg border py-1 text-[11px] font-semibold transition ${
                                t.status === opt.value
                                  ? opt.value === 'Available'
                                    ? 'border-emerald-700 bg-emerald-700 text-white'
                                    : opt.value === 'Occupied'
                                      ? 'border-amber-700 bg-amber-700 text-white'
                                      : 'border-sky-700 bg-sky-700 text-white'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <QuickOrderPanel
              tables={visibleTables}
              menu={menu}
              categories={cafeCategories}
              mode="waiter"
              strictAssignedOnly={isStaffRestricted}
              selectedTable={selectedTableNumber}
              onSelectTable={(num) => {
                if (!isStaffRestricted || liveAssignedTables.includes(Number(num))) {
                  setSelectedTableNumber(Number(num));
                }
              }}
              assignedTables={liveAssignedTables}
              operatorName={session.name}
              onSubmitOrder={(payload) => {
                if (isStaffRestricted && !liveAssignedTables.includes(Number(payload.tableNumber))) {
                  return null;
                }
                return placeOrder({ ...payload, tenantId: resolvedKey });
              }}
              onOrderPaidReceipt={(pay) => setReceiptPayment(pay)}
            />
          </div>
        )}

        {tab === 'queue' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600">
                Showing {filteredQueueOrders.length} orders for{' '}
                {isStaffRestricted ? 'your assigned tables only' : 'all cafe tables'}.
              </p>
              <div className="flex items-center gap-1.5 rounded-xl bg-white p-1 border border-amber-200">
                {[
                  { key: 'All', label: `All (${visibleOrders.length})` },
                  {
                    key: 'Unpaid',
                    label: `Unpaid (${visibleOrders.filter((o) => o.paymentStatus !== 'Paid').length})`,
                  },
                  {
                    key: 'Paid',
                    label: `Paid (${visibleOrders.filter((o) => o.paymentStatus === 'Paid').length})`,
                  },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setQueuePaymentFilter(opt.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      queuePaymentFilter === opt.key
                        ? 'bg-[#3B2314] text-white'
                        : 'text-[#3B2314] hover:bg-amber-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {filteredQueueOrders.map((order) => {
                const chosenMethod = settleOrderMethod[order.id] || 'UPI';
                const matchingPayment = payments.find((p) => p.orderId === order.id);
                const fallbackReceipt = {
                  id: `rcpt-${order.id}`,
                  receiptNumber: `RCP-${resolvedKey.slice(0, 2).toUpperCase()}-${order.orderNumber}`,
                  transactionId: `${order.paymentMethod || 'UPI'}-${order.orderNumber}`,
                  cafeId: resolvedKey,
                  orderId: order.id,
                  orderNumber: order.orderNumber,
                  tableLabel: order.tableLabel,
                  customerName: order.customerName,
                  amount: order.total,
                  subtotal: order.subtotal,
                  tax: order.tax,
                  method: order.paymentMethod || 'UPI',
                  collectedBy: session.name,
                  items: order.items,
                  paidAt: order.createdAt,
                };

                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-sm flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                        <div>
                          <p className="font-display text-lg font-bold text-[#3B2314]">
                            {order.tableLabel} · {order.orderNumber}
                          </p>
                          <p className="text-xs text-slate-500">
                            {order.customerName} · {order.source} · {formatShortTime(order.createdAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <PlainStatusBadge label={order.status} />
                          <PlainStatusBadge label={order.paymentStatus} />
                        </div>
                      </div>

                      <div className="space-y-1.5 text-sm">
                        {order.items.map((item, idx) => (
                          <div key={`${item.menuItemId || idx}`} className="flex justify-between">
                            <span>
                              {item.quantity}x <strong>{item.name}</strong>
                            </span>
                            <span className="font-medium text-slate-800">
                              {formatRupees(item.price * item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {order.notes && (
                        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-950">
                          <strong>Note:</strong> {order.notes}
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between text-sm font-bold text-[#3B2314]">
                        <span>Order Total (incl. 5% tax)</span>
                        <span>{formatRupees(order.total)}</span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {['New Order', 'Preparing', 'Ready to Serve', 'Served'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateOrderStatus(resolvedKey, order.id, st)}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                              order.status === st
                                ? 'border-[#3B2314] bg-[#3B2314] text-white'
                                : 'border-slate-300 bg-white text-slate-700 hover:border-amber-400'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>

                      {order.paymentStatus === 'Unpaid' ? (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <select
                            aria-label={`Payment method for ${order.orderNumber}`}
                            value={chosenMethod}
                            onChange={(e) =>
                              setSettleOrderMethod((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                          >
                            {PAYMENT_METHODS.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleSettle(order)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            Bill &amp; Record {chosenMethod} Payment
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setReceiptPayment(matchingPayment || fallbackReceipt)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 py-2 px-3 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            View Paid Receipt ({(matchingPayment || fallbackReceipt).receiptNumber})
                          </button>
                          <button
                            type="button"
                            onClick={() => markOrderUnpaid(resolvedKey, order.id)}
                            className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            Mark Unpaid
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredQueueOrders.length === 0 && (
                <div className="col-span-full rounded-2xl border border-dashed border-amber-200 bg-white p-10 text-center text-sm text-slate-500">
                  No {queuePaymentFilter === 'All' ? '' : `${queuePaymentFilter.toLowerCase()} `}orders on your assigned tables yet.
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'schedule' && (
          <div className="rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
            <h2 className="font-display text-lg font-bold text-[#3B2314]">
              Customer Table Schedule
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleBookings.map((b) => (
                <div
                  key={b.id}
                  className="rounded-2xl border border-amber-200 bg-[#FFFDF9] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">{b.customerName}</p>
                      <p className="text-xs text-slate-500">{b.phone}</p>
                    </div>
                    <PlainStatusBadge label={b.status} />
                  </div>
                  <div className="text-xs text-slate-700 space-y-1">
                    <p>
                      <strong>Date &amp; Time:</strong> {b.date} at {b.timeSlot}
                    </p>
                    <p>
                      <strong>Guests:</strong> {b.guests} ·{' '}
                      {b.preferredTable ? `Table ${b.preferredTable}` : 'Any Available Table'}
                    </p>
                    {b.notes && <p className="text-amber-900">Note: {b.notes}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {b.status === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => updateBookingStatus(resolvedKey, b.id, 'Confirmed')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm
                      </button>
                    )}
                    {(b.status === 'Confirmed' || b.status === 'Pending') && (
                      <button
                        type="button"
                        onClick={() => updateBookingStatus(resolvedKey, b.id, 'Seated')}
                        className="rounded-lg bg-[#3B2314] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Seat Guests
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {visibleBookings.length === 0 && (
                <div className="col-span-full rounded-xl border border-dashed border-amber-200 py-8 text-center text-sm text-slate-500">
                  No bookings scheduled for your assigned tables yet.
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <ReceiptDrawer
        open={Boolean(receiptPayment)}
        onClose={() => setReceiptPayment(null)}
        payment={receiptPayment}
        cafe={cafe}
      />
    </div>
  );
}
