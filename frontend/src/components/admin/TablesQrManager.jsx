import { useEffect, useState } from 'react';
import { Pencil, Plus, Printer, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { TableQrCard } from './TableQrCard.jsx';
import { LoadingSpinner } from '../common/LoadingSpinner.jsx';

export function TablesQrManager({ cafe }) {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [label, setLabel] = useState('');
  const [capacity, setCapacity] = useState(2);

  const [editingTable, setEditingTable] = useState(null);
  const [editForm, setEditForm] = useState({ tableNumber: '', label: '', capacity: 2, isActive: true });

  const loadTables = async () => {
    setLoading(true);
    try {
      const data = await apiRequest(`/api/admin/${cafe.slug}/tables`);
      setTables(data.tables || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTables();
  }, [cafe.slug]);

  const handleAddTable = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest(`/api/admin/${cafe.slug}/tables`, {
        method: 'POST',
        body: JSON.stringify({
          tableNumber,
          label: label || null,
          capacity: Number(capacity),
        }),
      });
      setTableNumber('');
      setLabel('');
      setCapacity(2);
      await loadTables();
    } catch (err) {
      setError(err.message);
    }
  };

  const openEditTable = (table) => {
    setEditingTable(table);
    setEditForm({
      tableNumber: table.tableNumber,
      label: table.label || '',
      capacity: table.capacity,
      isActive: table.isActive !== false,
    });
  };

  const handleUpdateTable = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest(`/api/admin/${cafe.slug}/tables/${editingTable.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          tableNumber: editForm.tableNumber,
          label: editForm.label || null,
          capacity: Number(editForm.capacity),
          isActive: editForm.isActive,
        }),
      });
      setEditingTable(null);
      await loadTables();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTable = async (id) => {
    if (!window.confirm('Remove this table and invalidate its QR token?')) return;
    try {
      await apiRequest(`/api/admin/${cafe.slug}/tables/${id}`, { method: 'DELETE' });
      await loadTables();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Loading tables & QR codes..." />;

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <form onSubmit={handleAddTable} className="flex flex-1 flex-wrap gap-3">
          <input
            type="text"
            required
            placeholder="Table # (e.g. T5)"
            value={tableNumber}
            onChange={(e) => setTableNumber(e.target.value)}
            className="min-h-[42px] w-36 rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Location label (e.g. Window)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="min-h-[42px] flex-1 min-w-[160px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="number"
            min={1}
            max={100}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className="min-h-[42px] w-24 rounded-xl border border-slate-300 px-3 text-sm"
          />
          <button
            type="submit"
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Add Table
          </button>
        </form>

        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Printer className="h-4 w-4" />
          Print All QR Cards
        </button>
      </div>

      {editingTable && (
        <form
          onSubmit={handleUpdateTable}
          className="no-print rounded-2xl border border-amber-200 bg-white p-5 shadow-md grid grid-cols-1 sm:grid-cols-5 gap-3 items-center"
        >
          <input
            type="text"
            required
            value={editForm.tableNumber}
            onChange={(e) => setEditForm({ ...editForm, tableNumber: e.target.value })}
            className="min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Label"
            value={editForm.label}
            onChange={(e) => setEditForm({ ...editForm, label: e.target.value })}
            className="min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="number"
            min={1}
            max={100}
            value={editForm.capacity}
            onChange={(e) => setEditForm({ ...editForm, capacity: e.target.value })}
            className="min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={editForm.isActive}
              onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
            />
            Active
          </label>
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setEditingTable(null)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Save
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <TableQrCard cafe={cafe} table={null} />
        {tables.map((table) => (
          <div key={table.id} className="relative">
            <TableQrCard cafe={cafe} table={table} />
            <div className="no-print absolute top-3 right-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openEditTable(table)}
                title="Edit table"
                className="rounded-lg bg-white/90 p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteTable(table.id)}
                title="Delete table"
                className="rounded-lg bg-white/90 p-1.5 text-slate-400 hover:text-rose-600 border border-slate-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
