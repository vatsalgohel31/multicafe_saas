import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { StatusBadge } from '../common/StatusBadge.jsx';

export function StaffManager({ slug }) {
  const [staff, setStaff] = useState([]);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [role, setRole] = useState('CAFE_STAFF');
  const [error, setError] = useState('');

  const loadStaff = async () => {
    try {
      const data = await apiRequest(`/api/admin/${slug}/staff`);
      setStaff(data.staff || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadStaff();
  }, [slug]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest(`/api/admin/${slug}/staff`, {
        method: 'POST',
        body: JSON.stringify({ email, fullName, temporaryPassword, role }),
      });
      setEmail('');
      setFullName('');
      setTemporaryPassword('');
      await loadStaff();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleActive = async (member) => {
    setError('');
    try {
      await apiRequest(`/api/admin/${slug}/staff/${member.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !member.isActive }),
      });
      await loadStaff();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
      >
        <input
          type="text"
          required
          placeholder="Full name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
        />
        <input
          type="email"
          required
          placeholder="staff@cafe.se"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
        />
        <input
          type="password"
          required
          minLength={10}
          placeholder="Temp password (10+ chars)"
          value={temporaryPassword}
          onChange={(e) => setTemporaryPassword(e.target.value)}
          className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
        >
          <option value="CAFE_STAFF">CAFE_STAFF</option>
          <option value="CAFE_ADMIN">CAFE_ADMIN</option>
        </select>
        <button
          type="submit"
          className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <UserPlus className="h-4 w-4" />
          Add Staff
        </button>
      </form>

      <div className="space-y-2.5">
        {staff.map((m) => (
          <div
            key={m.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div>
              <p className="font-semibold text-slate-900">{m.fullName}</p>
              <p className="text-xs text-slate-500">
                {m.email} · {m.role}
                {m.mustChangePassword ? ' · Temp password pending' : ''}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={m.isActive ? 'ACTIVE' : 'SUSPENDED'} />
              <button
                type="button"
                onClick={() => handleToggleActive(m)}
                className="min-h-[36px] rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {m.isActive ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
