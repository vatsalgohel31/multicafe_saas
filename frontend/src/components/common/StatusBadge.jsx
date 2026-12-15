const VARIANT_CLASSES = {
  ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CONFIRMED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  PAID: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  COMPLETED: 'bg-sky-50 text-sky-800 border-sky-200',
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  CONFIGURING: 'bg-amber-50 text-amber-800 border-amber-200',
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  NONE: 'bg-slate-100 text-slate-600 border-slate-200',
  SUSPENDED: 'bg-rose-50 text-rose-800 border-rose-200',
  CANCELLED: 'bg-rose-50 text-rose-800 border-rose-200',
  REVOKED: 'bg-rose-50 text-rose-800 border-rose-200',
  NO_SHOW: 'bg-orange-50 text-orange-800 border-orange-200',
};

export function StatusBadge({ status }) {
  const cls = VARIANT_CLASSES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${cls}`}
    >
      {status}
    </span>
  );
}
