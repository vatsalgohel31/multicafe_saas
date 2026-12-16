import { useState } from 'react';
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
    recordOrderPayment,
    updateBookingStatus,
  } = useCafePlatform();

  const [tab, setTab] = useState('waiter'); // 'waiter' | 'queue' | 'schedule'
  const [settleOrderMethod, setSettleOrderMethod] = useState({});
  const [receiptPayment, setReceiptPayment] = useState(null);

  const cafe = state.cafes.find((c) => c.tenantId === tenantId);
  const tables = state.tablesByCafe[tenantId] || [];
  const menu = state.menuByCafe[tenantId] || [];
  const orders = state.ordersByCafe[tenantId] || [];
  const bookings = state.bookingsByCafe[tenantId] || [];
  const payments = state.paymentsByCafe[tenantId] || [];

  const isAuthorized =
    session &&
    (session.role === 'SUPER_ADMIN' ||
      ((session.role === 'CAFE_ADMIN' || session.role === 'CAFE_STAFF') &&
        session.tenantId === tenantId));

  if (!isAuthorized) {
    return <Navigate to="/" replace />;
  }

  if (!cafe) {
    return <Navigate to="/" replace />;
  }

  const assignedTables = session.assignedTables || [];

  const handleSettle = (order) => {
    const method = settleOrderMethod[order.id] || 'UPI';
    const payment = recordOrderPayment(tenantId, order.id, method, session.name, true);
    if (payment) setReceiptPayment(payment);
  };

  return (
    <div className="min-h-screen bg-[#FAF6F1] text-slate-900 flex flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-[#4D2E1B] bg-[#3B2314] text-amber-50 shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-[#2C1A10]">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-white">
                {cafe.name} · Staff & Waiter Workspace
              </h1>
              <p className="text-xs text-amber-200/85">
                Signed in as {session.name} ({session.staffRoleTitle || 'Staff'})
                {assignedTables.length > 0
                  ? ` · Assigned: ${assignedTables.map((n) => `Table ${n}`).join(', ')}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {(session.role === 'CAFE_ADMIN' || session.role === 'SUPER_ADMIN') && (
              <Link
                to={`/cafe/${tenantId}/dashboard`}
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
            Kitchen Screen & Billing Counter (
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
          <div className="space-y-4">
            {/* Assigned Table Status Pills */}
            <div className="rounded-2xl border border-amber-200/80 bg-white p-4 sm:p-5">
              <h2 className="text-sm font-bold text-[#3B2314] mb-3">Live Table Occupancy</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                {tables.map((t) => {
                  const isMine = assignedTables.includes(t.number);
                  return (
                    <div
                      key={t.id}
                      className={`rounded-xl border p-2.5 text-center space-y-1 ${
                        isMine
                          ? 'border-amber-400 bg-amber-50/70'
                          : 'border-slate-200 bg-slate-50/70'
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900">{t.label}</p>
                      <PlainStatusBadge label={t.status} />
                      {isMine && (
                        <p className="text-[10px] font-semibold text-amber-800">Assigned</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <QuickOrderPanel
              tables={tables}
              menu={menu}
              mode="waiter"
              defaultTableNumber={assignedTables[0] || 1}
              assignedTables={assignedTables}
              operatorName={session.name}
              onSubmitOrder={(payload) => placeOrder({ ...payload, tenantId })}
              onOrderPaidReceipt={(pay) => setReceiptPayment(pay)}
            />
          </div>
        )}

        {tab === 'queue' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {orders.map((order) => {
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
                          onClick={() => updateOrderStatus(tenantId, order.id, st)}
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
                          Bill & Record {chosenMethod} Payment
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
                      <strong>Date & Time:</strong> {b.date} at {b.timeSlot}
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
                        onClick={() => updateBookingStatus(tenantId, b.id, 'Confirmed')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm
                      </button>
                    )}
                    {(b.status === 'Confirmed' || b.status === 'Pending') && (
                      <button
                        type="button"
                        onClick={() => updateBookingStatus(tenantId, b.id, 'Seated')}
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
