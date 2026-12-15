import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { formatDateIso, formatTimeSlot } from '../../lib/format.js';
import { LoadingSpinner } from '../common/LoadingSpinner.jsx';
import { StatusBadge } from '../common/StatusBadge.jsx';

const BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];

export function BookingsManager({ slug }) {
  const [bookings, setBookings] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (dateFilter) qs.set('date', dateFilter);
      if (statusFilter) qs.set('status', statusFilter);
      const query = qs.toString() ? `?${qs.toString()}` : '';

      const [bookRes, tableRes] = await Promise.all([
        apiRequest(`/api/admin/${slug}/bookings${query}`),
        apiRequest(`/api/admin/${slug}/tables`).catch(() => ({ tables: [] })),
      ]);
      setBookings(bookRes.bookings || []);
      setTables(tableRes.tables || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [slug, dateFilter, statusFilter]);

  const updateBooking = async (id, patch) => {
    try {
      await apiRequest(`/api/admin/${slug}/bookings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await loadBookings();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Loading bookings..." />;

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm"
        >
          <option value="">All Statuses</option>
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {(dateFilter || statusFilter) && (
          <button
            type="button"
            onClick={() => {
              setDateFilter('');
              setStatusFilter('');
            }}
            className="text-xs font-semibold text-slate-600 underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No bookings match the selected filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                    {b.bookingReference}
                  </span>
                  <StatusBadge status={b.status} />
                  <span className="text-sm font-semibold text-slate-900">{b.customerName}</span>
                </div>
                <p className="text-xs text-slate-600">
                  {formatDateIso(b.bookingDate)} · {formatTimeSlot(b.timeSlot)} · {b.guestCount}{' '}
                  guests · {b.customerPhone}
                  {b.customerEmail ? ` · ${b.customerEmail}` : ''}
                </p>
                {b.specialRequests && (
                  <p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-2.5 py-1 inline-block">
                    Note: {b.specialRequests}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  aria-label="Assign table"
                  value={b.tableId || ''}
                  onChange={(e) =>
                    updateBooking(b.id, {
                      status: b.status,
                      tableId: e.target.value || null,
                    })
                  }
                  className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 text-xs"
                >
                  <option value="">Unassigned table</option>
                  {tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.tableNumber} ({t.capacity}p)
                    </option>
                  ))}
                </select>

                {BOOKING_STATUSES.map((nextStatus) => (
                  <button
                    key={nextStatus}
                    type="button"
                    disabled={b.status === nextStatus}
                    onClick={() => updateBooking(b.id, { status: nextStatus })}
                    className={`min-h-[36px] rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition ${
                      b.status === nextStatus
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {nextStatus}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
