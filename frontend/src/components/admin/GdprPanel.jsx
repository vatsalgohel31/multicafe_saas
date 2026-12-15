import { useEffect, useState } from 'react';
import { Download, Search, ShieldAlert, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { formatDateIso } from '../../lib/format.js';

export function GdprPanel({ slug }) {
  const [identifier, setIdentifier] = useState('');
  const [results, setResults] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const loadHistory = async () => {
    try {
      const data = await apiRequest(`/api/admin/${slug}/gdpr/requests`);
      setHistory(data.requests || []);
    } catch {
      // Ignore initial load failure
    }
  };

  useEffect(() => {
    loadHistory();
  }, [slug]);

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setStatusMessage('');
    try {
      const data = await apiRequest(`/api/admin/${slug}/gdpr/search`, {
        method: 'POST',
        body: JSON.stringify({ identifier }),
      });
      setResults(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    setError('');
    setStatusMessage('');
    try {
      const bundle = await apiRequest(`/api/admin/${slug}/gdpr/export`, {
        method: 'POST',
        body: JSON.stringify({ identifier }),
      });
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gdpr-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMessage(`Exported ${bundle.recordsCount} record(s) and logged hashed DSAR audit.`);
      await loadHistory();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        'GDPR Erasure: This will permanently delete matching booking PII and anonymize order PII while preserving fiscal totals. Continue?'
      )
    ) {
      return;
    }
    setError('');
    setStatusMessage('');
    try {
      const res = await apiRequest(`/api/admin/${slug}/gdpr/delete`, {
        method: 'POST',
        body: JSON.stringify({ identifier }),
      });
      setStatusMessage(
        `Completed: ${res.bookingsDeleted} booking(s) deleted, ${res.ordersAnonymized} order(s) anonymized.`
      );
      setResults({ bookings: [], orders: [] });
      await loadHistory();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
        <div>
          <p className="font-semibold">IMY / GDPR Data Subject Access & Erasure (DSAR)</p>
          <p className="mt-0.5 text-amber-900">
            Search by customer email or Swedish phone number. Erasure hard-deletes booking PII
            and anonymizes order PII while retaining Skatteverket fiscal totals (Bokföringslagen 7
            years). Audit logs store only a salted SHA-256 hash—zero raw PII remains.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {statusMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {statusMessage}
        </div>
      )}

      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          required
          placeholder="Customer email (guest@example.se) or phone (070-123 45 67)"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          className="flex-1 min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Search className="h-4 w-4" />
          {loading ? 'Searching...' : 'Search Guest Data'}
        </button>
      </form>

      {results && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-900">
                Matched Records: {results.bookings.length} Booking(s), {results.orders.length}{' '}
                Order(s)
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Export DSAR JSON
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <Trash2 className="h-4 w-4" />
                Erase / Anonymize PII
              </button>
            </div>
          </div>

          {results.bookings.length > 0 && (
            <div className="space-y-2 text-xs">
              <p className="font-semibold text-slate-700">Table Bookings</p>
              {results.bookings.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 flex flex-wrap justify-between gap-2"
                >
                  <span>
                    <strong>{b.bookingReference}</strong> · {b.customerName} · {b.customerPhone}
                  </span>
                  <span>
                    {formatDateIso(b.bookingDate)} · {b.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
        <h3 className="font-display text-lg font-semibold text-slate-900">
          DSAR Compliance Audit Log
        </h3>
        {history.length === 0 ? (
          <p className="text-xs text-slate-500">No GDPR DSAR actions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Records</th>
                  <th className="py-2 pr-3">Subject Hash (SHA-256)</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2.5 pr-3 font-semibold">{h.requestType}</td>
                    <td className="py-2.5 pr-3">{h.recordsAffected}</td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-500">
                      {h.subjectIdentifierHash.slice(0, 16)}…
                    </td>
                    <td className="py-2.5 text-slate-600">{formatDateIso(h.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
