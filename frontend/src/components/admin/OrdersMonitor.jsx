import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Printer, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { formatDateIso, formatSek, formatVatLabel } from '../../lib/format.js';
import { StatusBadge } from '../common/StatusBadge.jsx';

const ORDER_STATUSES = ['PAID', 'PREPARING', 'SERVED', 'CANCELLED', 'REFUNDED'];

export function OrdersMonitor({ slug }) {
  const [orders, setOrders] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [error, setError] = useState('');

  const loadOrders = () => {
    apiRequest(`/api/admin/${slug}/orders`)
      .then((res) => setOrders(res.orders || []))
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    loadOrders();
  }, [slug]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setError('');
    try {
      const res = await apiRequest(`/api/admin/${slug}/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="no-print rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs sm:text-sm text-emerald-950 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700" />
          <span>
            Certified Swedish POS (SKVFS 2021:17) order &amp; billing stream with control unit and
            itemized fiscal snapshots.
          </span>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="shrink-0 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No POS-synced orders yet.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => {
            const isExpanded = expandedId === o.id;
            return (
              <div
                key={o.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {o.orderNumber}
                      </span>
                      <StatusBadge status={o.status} />
                      {o.table?.tableNumber && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                          Table {o.table.tableNumber}
                        </span>
                      )}
                      {o.customerName && (
                        <span className="text-xs font-medium text-slate-700">
                          · {o.customerName}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Receipt: {o.posReceiptNumber || '—'} · Control Unit:{' '}
                      {o.posControlUnitId || '—'} · {formatDateIso(o.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900">
                        {formatSek(o.totalOre, 'en')}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Net: {formatSek(o.subtotalOre, 'en')} · VAT: {formatSek(o.vatTotalOre, 'en')}{' '}
                        · {o.paymentMethod || 'POS'}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Swedish Accounting Act (7 yrs) ·{' '}
                        {o.gdprAnonymizedAt ? 'GDPR Anonymized' : 'Active'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : o.id)}
                      className="no-print rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                      aria-label="Toggle order details"
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-100 pt-3 space-y-3">
                    <div className="rounded-xl bg-slate-50 p-3 space-y-1.5 text-xs">
                      <p className="font-semibold text-slate-700">Itemized Fiscal Lines</p>
                      {(o.items || []).map((line) => (
                        <div key={line.id} className="flex justify-between text-slate-700">
                          <span>
                            {line.quantity}× {line.itemNameSnapshot} (
                            {formatVatLabel(line.vatRateBps, 'en')})
                          </span>
                          <span className="font-mono font-semibold">
                            {formatSek(line.lineTotalOre, 'en')}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="no-print flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {ORDER_STATUSES.map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={o.status === st}
                            onClick={() => handleStatusChange(o.id, st)}
                            className={`min-h-[34px] rounded-xl border px-2.5 text-[11px] font-semibold transition ${
                              o.status === st
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Print Bill
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
