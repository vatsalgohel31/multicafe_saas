import { CheckCircle2, Printer, Receipt } from 'lucide-react';
import { OffCanvasDrawer } from './OffCanvasDrawer.jsx';
import { formatDateTime, formatRupees } from '../../lib/currency.js';

export function ReceiptDrawer({ open, onClose, payment, cafe }) {
  return (
    <OffCanvasDrawer
      open={open}
      onClose={onClose}
      title="Payment Receipt"
      subtitle={payment ? `Receipt ${payment.receiptNumber}` : 'Transaction summary'}
      headerTone="espresso"
      footer={
        payment && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#3B2314] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#52301B] transition"
            >
              <Printer className="h-4 w-4" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Done
            </button>
          </div>
        )
      }
    >
      {payment ? (
        <div className="print-only-card rounded-2xl border border-amber-200/80 bg-[#FFFDF9] p-5 space-y-5">
          <div className="flex items-start justify-between border-b border-dashed border-amber-300 pb-4">
            <div>
              <p className="font-display text-lg font-bold text-[#3B2314]">
                {cafe?.name || 'Cafe Receipt'}
              </p>
              <p className="text-xs text-slate-600">{cafe?.address || cafe?.city}</p>
              {cafe?.phone && <p className="text-xs text-slate-500 mt-0.5">{cafe.phone}</p>}
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Paid
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-500">Receipt Number</p>
              <p className="font-semibold text-slate-900">{payment.receiptNumber}</p>
            </div>
            <div>
              <p className="text-slate-500">Order Reference</p>
              <p className="font-semibold text-slate-900">{payment.orderNumber}</p>
            </div>
            <div>
              <p className="text-slate-500">Table / Counter</p>
              <p className="font-semibold text-slate-900">{payment.tableLabel}</p>
            </div>
            <div>
              <p className="text-slate-500">Payment Mode</p>
              <p className="font-semibold text-slate-900">{payment.method}</p>
            </div>
            <div>
              <p className="text-slate-500">Transaction ID</p>
              <p className="font-mono text-slate-900">{payment.transactionId}</p>
            </div>
            <div>
              <p className="text-slate-500">Date & Time</p>
              <p className="font-semibold text-slate-900">{formatDateTime(payment.paidAt)}</p>
            </div>
          </div>

          <div className="border-t border-b border-dashed border-amber-300 py-4 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
              <Receipt className="h-3.5 w-3.5 text-amber-700" />
              Items Ordered
            </p>
            {(payment.items || []).map((item, index) => (
              <div key={`${item.menuItemId || item.name}-${index}`} className="flex justify-between text-sm">
                <div>
                  <span className="font-medium text-slate-900">{item.name}</span>
                  <span className="ml-2 text-xs text-slate-500">x {item.quantity}</span>
                </div>
                <span className="font-semibold text-slate-900">
                  {formatRupees(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Items Subtotal</span>
              <span>{formatRupees(payment.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Taxes (5%)</span>
              <span>{formatRupees(payment.tax)}</span>
            </div>
            <div className="flex justify-between border-t border-amber-200 pt-2 text-base font-bold text-[#3B2314]">
              <span>Total Paid</span>
              <span>{formatRupees(payment.amount)}</span>
            </div>
          </div>

          <p className="text-center text-xs text-slate-500 pt-1">
            Collected by {payment.collectedBy || 'Counter Cashier'} · Thank you for visiting!
          </p>
        </div>
      ) : (
        <p className="text-sm text-slate-500">No receipt selected.</p>
      )}
    </OffCanvasDrawer>
  );
}
