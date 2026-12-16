const STATUS_STYLES = {
  Active: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Trial: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Suspended: 'bg-rose-50 text-rose-800 border-rose-200',
  Available: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Occupied: 'bg-amber-100 text-amber-900 border-amber-300',
  Reserved: 'bg-sky-50 text-sky-800 border-sky-200',
  'New Order': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Preparing: 'bg-amber-50 text-amber-900 border-amber-200',
  'Ready to Serve': 'bg-teal-50 text-teal-800 border-teal-200',
  Served: 'bg-slate-100 text-slate-700 border-slate-200',
  Paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Unpaid: 'bg-rose-50 text-rose-800 border-rose-200',
  Confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Pending: 'bg-amber-50 text-amber-900 border-amber-200',
  Seated: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Completed: 'bg-slate-100 text-slate-700 border-slate-200',
  Cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
  Basic: 'bg-slate-100 text-slate-700 border-slate-200',
  Pro: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Enterprise: 'bg-purple-50 text-purple-800 border-purple-200',
};

export function PlainStatusBadge({ label }) {
  const classes = STATUS_STYLES[label] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${classes}`}
    >
      {label}
    </span>
  );
}

export function VegNonVegIndicator({ isVeg, showLabel = false }) {
  return (
    <span
      className="inline-flex items-center gap-1.5"
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
    >
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-[3px] border ${
          isVeg ? 'border-emerald-600' : 'border-rose-600'
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${isVeg ? 'bg-emerald-600' : 'bg-rose-600'}`}
        />
      </span>
      {showLabel && (
        <span className={`text-xs font-medium ${isVeg ? 'text-emerald-700' : 'text-rose-700'}`}>
          {isVeg ? 'Veg' : 'Non-Veg'}
        </span>
      )}
    </span>
  );
}
