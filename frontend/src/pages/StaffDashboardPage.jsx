import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Coffee,
  CreditCard,
  LogOut,
  Receipt,
  Utensils,
} from 'lucide-react';
import { PAYMENT_METHODS } from '../data/demoData.js';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import { formatRupees, formatShortTime } from '../lib/currency.js';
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
    placeOrder,
    updateOrderStatus,
    updateTableStatus,
    recordOrderPayment,
    updateBookingStatus,
  } = useCafePlatform();

  const [tab, setTab] = useState('waiter'); // 'waiter' | 'queue' | 'schedule'
  const [tableScope, setTableScope] = useState('assigned'); // 'assigned' | 'all'
  const [queueScope, setQueueScope] = useState('all'); // 'assigned' | 'all'
  const [settleOrderMethod, setSettleOrderMethod] = useState({});
  const [receiptPayment, setReceiptPayment] = useState(null);

  const cafe = state.cafes.find((c) => c.tenantId === tenantId || c.id === tenantId);
  const resolvedKey = cafe?.tenantId || tenantId;
  const tables = state.tablesByCafe[resolvedKey] || [];
  const menu = state.menuByCafe[resolvedKey] || [];
  const staffList = state.staffByCafe[resolvedKey] || [];
  const orders = state.ordersByCafe[resolvedKey] || [];
  const bookings = state.bookingsByCafe[resolvedKey] || [];
  const payments = state.paymentsByCafe[resolvedKey] || [];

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
    if (session.role === 'CAFE_STAFF') {
      const assigned = liveStaffMember?.assignedTables || session.assignedTables || [];
      return assigned.length > 0 ? assigned : tables.map((t) => t.number);
    }
    return tables.map((t) => t.number);
  }, [session, liveStaffMember, tables]);

  const [selectedTableNumber, setSelectedTableNumber] = useState(
    () => liveAssignedTables[0] || tables[0]?.number || 1
  );

  useEffect(() => {
    if (
      tables.length > 0 &&
      !tables.some((t) => t.number === Number(selectedTableNumber))
    ) {
      setSelectedTableNumber(liveAssignedTables[0] || tables[0].number);
    }
  }, [tables, selectedTableNumber, liveAssignedTables]);

  const isAuthorized =
    session &&
    (session.role === 'SUPER_ADMIN' ||
      ((session.role === 'CAFE_ADMIN' || session.role === 'CAFE_STAFF') &&
        session.tenantId === resolvedKey));

  if (!isAuthorized) {
    return <Navigate to="/" replace />;
  }

  if (!cafe) {
    return <Navigate to="/" replace />;
  }

  const visibleTables =
    tableScope === 'assigned' && session.role === 'CAFE_STAFF' && liveAssignedTables.length > 0
      ? tables.filter((t) => liveAssignedTables.includes(t.number))
      : tables;

  const visibleOrders =
    queueScope === 'assigned' && liveAssignedTables.length > 0
      ? orders.filter((o) => liveAssignedTables.includes(Number(o.tableNumber)))
      : orders;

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
                {liveAssignedTables.length > 0
                  ? ` · Assigned: ${liveAssignedTables.map((n) => `Table ${n}`).join(', ')}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {session.role === 'CAFE_ADMIN' && (
              <Link
                to={`/cafe/${resolvedKey}/dashboard`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Admin Dashboard
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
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
            {orders.filter((o) => o.paymentStatus === 'Unpaid' || o.status !== 'Served').length})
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
            Table Bookings Schedule ({bookings.length})
          </button>
        </div>

        {tab === 'waiter' && (
          <div className="space-y-5">
            {/* Interactive Staff Assigned & Live Table Floor Cards */}
            <div className="rounded-2xl border border-amber-200/80 bg-white p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-[#3B2314]">
                    Select &amp; Manage Tables
                  </h2>
                  <p className="text-xs text-slate-500">
                    Click any table card to take its order below or update table status directly.
                  </p>
                </div>

                {session.role === 'CAFE_STAFF' && (
                  <div className="flex items-center gap-1.5 rounded-xl bg-[#FAF6F1] p-1 border border-amber-200">
                    <button
                      type="button"
                      onClick={() => setTableScope('assigned')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        tableScope === 'assigned'
                          ? 'bg-[#3B2314] text-white'
                          : 'text-[#3B2314] hover:bg-amber-100'
                      }`}
                    >
                      My Selected Tables ({liveAssignedTables.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTableScope('all')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        tableScope === 'all'
                          ? 'bg-[#3B2314] text-white'
                          : 'text-[#3B2314] hover:bg-amber-100'
                      }`}
                    >
                      All Tables ({tables.length})
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {visibleTables.map((t) => {
                  const isMine = liveAssignedTables.includes(t.number);
                  const isSelected = Number(selectedTableNumber) === t.number;
                  const activeBill = orders.find(
                    (o) => o.tableNumber === t.number && o.paymentStatus === 'Unpaid'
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

                      <div className="flex items-center justify-between gap-2 text-xs">
                        {activeBill ? (
                          <span className="font-semibold text-amber-900">
                            Open: {formatRupees(activeBill.total)}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            {isMine ? 'Assigned to you' : 'Ready'}
                          </span>
                        )}

                        <select
                          aria-label={`Change status for ${t.label}`}
                          value={t.status}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => updateTableStatus(resolvedKey, t.number, e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          <option value="Available">Available</option>
                          <option value="Occupied">Occupied</option>
                          <option value="Reserved">Reserved</option>
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <QuickOrderPanel
              tables={tables}
              menu={menu}
              mode="waiter"
              selectedTable={selectedTableNumber}
              onSelectTable={setSelectedTableNumber}
              assignedTables={liveAssignedTables}
              operatorName={session.name}
              onSubmitOrder={(payload) => placeOrder({ ...payload, tenantId: resolvedKey })}
              onOrderPaidReceipt={(pay) => setReceiptPayment(pay)}
            />
          </div>
        )}

        {tab === 'queue' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600">
                Showing {visibleOrders.length} orders for{' '}
                {queueScope === 'assigned' ? 'your selected tables' : 'all tables'}.
              </p>
              <div className="flex items-center gap-1.5 rounded-xl bg-white p-1 border border-amber-200">
                <button
                  type="button"
                  onClick={() => setQueueScope('assigned')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    queueScope === 'assigned'
                      ? 'bg-[#3B2314] text-white'
                      : 'text-[#3B2314] hover:bg-amber-50'
                  }`}
                >
                  My Selected Tables
                </button>
                <button
                  type="button"
                  onClick={() => setQueueScope('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    queueScope === 'all'
                      ? 'bg-[#3B2314] text-white'
                      : 'text-[#3B2314] hover:bg-amber-50'
                  }`}
                >
                  All Cafe Orders
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {visibleOrders.map((order) => {
                const chosenMethod = settleOrderMethod[order.id] || 'UPI';
                const matchingPayment = payments.find((p) => p.orderId === order.id);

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
                        matchingPayment && (
                          <button
                            type="button"
                            onClick={() => setReceiptPayment(matchingPayment)}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            View Paid Receipt ({matchingPayment.receiptNumber})
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}

              {visibleOrders.length === 0 && (
                <div className="col-span-full rounded-2xl border border-dashed border-amber-200 bg-white p-10 text-center text-sm text-slate-500">
                  No active orders on your selected tables yet.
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
              {bookings.map((b) => (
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
