import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Building2, FileText, Pencil, Plus, ShieldCheck, UserPlus } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { AdminLayout } from '../components/admin/AdminLayout.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';

const SERVICE_FLAG_KEYS = [
  'customWebsite',
  'qrMenuView',
  'qrMenuOrder',
  'tableBooking',
  'posPayment',
];

export function SuperAdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [cafes, setCafes] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [complianceReport, setComplianceReport] = useState(null);
  const [activeTab, setActiveTab] = useState('cafes');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Onboard Cafe Form
  const [showOnboard, setShowOnboard] = useState(false);
  const [newCafe, setNewCafe] = useState({
    name: '',
    slug: '',
    customDomain: '',
    city: 'Stockholm',
    orgNumber: '',
    contactEmail: '',
    googlePlaceId: '',
    dpaDocumentUrl: '',
    websiteStyle: 'STANDARD_TEMPLATE',
    primaryColor: '#1E293B',
    secondaryColor: '#B45309',
    dpaSigned: false,
    status: 'DRAFT',
  });

  // Edit Cafe modal state
  const [editTargetCafe, setEditTargetCafe] = useState(null);
  const [editCafeForm, setEditCafeForm] = useState({});

  // Create Cafe Admin modal state
  const [adminTargetCafe, setAdminTargetCafe] = useState(null);
  const [adminForm, setAdminForm] = useState({
    fullName: '',
    email: '',
    temporaryPassword: '',
  });

  // POS Configuration modal state
  const [posTargetCafe, setPosTargetCafe] = useState(null);
  const [posForm, setPosForm] = useState({
    posProvider: 'TRIVEK_SE',
    posIntegrationStatus: 'NONE',
    posCertifiedSkvfs: false,
    posMerchantRef: '',
  });

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [cafesRes, logsRes, compRes] = await Promise.all([
        apiRequest('/api/super-admin/cafes'),
        apiRequest('/api/super-admin/audit-logs'),
        apiRequest('/api/super-admin/compliance-status'),
      ]);
      setCafes(cafesRes.cafes || []);
      setAuditLogs(logsRes.logs || []);
      setComplianceReport(compRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user?.role === 'SUPER_ADMIN' && !user.mustChangePassword) {
      loadAll();
    }
  }, [authLoading, user]);

  const navItems = useMemo(
    () => [
      { id: 'cafes', label: 'Tenant Cafes', icon: Building2, badge: cafes.length },
      { id: 'compliance', label: 'Sweden Compliance', icon: ShieldCheck },
      { id: 'audit', label: 'Platform Audit Logs', icon: FileText },
    ],
    [cafes.length]
  );

  if (authLoading) return <LoadingSpinner label="Checking session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  if (user.role !== 'SUPER_ADMIN') return <Navigate to="/" replace />;

  const handleOnboardCafe = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/super-admin/cafes', {
        method: 'POST',
        body: JSON.stringify(newCafe),
      });
      setShowOnboard(false);
      setNewCafe({
        name: '',
        slug: '',
        city: 'Stockholm',
        orgNumber: '',
        contactEmail: '',
        websiteStyle: 'STANDARD_TEMPLATE',
        primaryColor: '#1E293B',
        secondaryColor: '#B45309',
        dpaSigned: false,
        status: 'DRAFT',
      });
      setNotice('New tenant cafe onboarded with Safe Sweden MVP defaults.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleService = async (cafe, flagKey) => {
    setError('');
    const current = cafe.enabledServices || {};
    const nextServices = {
      customWebsite: Boolean(current.customWebsite),
      qrMenuView: Boolean(current.qrMenuView),
      qrMenuOrder: Boolean(current.qrMenuOrder),
      tableBooking: Boolean(current.tableBooking),
      posPayment: Boolean(current.posPayment),
      [flagKey]: !current[flagKey],
    };
    try {
      await apiRequest(`/api/super-admin/cafes/${cafe.id}/services`, {
        method: 'PATCH',
        body: JSON.stringify(nextServices),
      });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (cafe, nextStatus, extra = {}) => {
    setError('');
    try {
      await apiRequest(`/api/super-admin/cafes/${cafe.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, ...extra }),
      });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const openEditCafe = (cafe) => {
    setEditTargetCafe(cafe);
    setEditCafeForm({
      name: cafe.name || '',
      customDomain: cafe.customDomain || '',
      city: cafe.city || '',
      orgNumber: cafe.orgNumber || '',
      contactEmail: cafe.contactEmail || '',
      websiteStyle: cafe.websiteStyle || 'STANDARD_TEMPLATE',
      googlePlaceId: cafe.googlePlaceId || '',
      googleMapsUrl: cafe.googleMapsUrl || '',
      googleReviewsUrl: cafe.googleReviewsUrl || '',
      dpaSigned: Boolean(cafe.dpaSigned),
      dpaDocumentUrl: cafe.dpaDocumentUrl || '',
      bookingRetentionDays: cafe.bookingRetentionDays || 90,
      status: cafe.status || 'DRAFT',
    });
  };

  const handleSaveEditCafe = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/super-admin/cafes/${editTargetCafe.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editCafeForm.name,
          customDomain: editCafeForm.customDomain || null,
          city: editCafeForm.city || null,
          orgNumber: editCafeForm.orgNumber || null,
          contactEmail: editCafeForm.contactEmail || null,
          websiteStyle: editCafeForm.websiteStyle,
          googlePlaceId: editCafeForm.googlePlaceId || null,
          googleMapsUrl: editCafeForm.googleMapsUrl || null,
          googleReviewsUrl: editCafeForm.googleReviewsUrl || null,
          dpaSigned: Boolean(editCafeForm.dpaSigned),
          dpaDocumentUrl: editCafeForm.dpaDocumentUrl || null,
          bookingRetentionDays: Number(editCafeForm.bookingRetentionDays),
          status: editCafeForm.status,
        }),
      });
      setNotice(`Updated settings for ${editCafeForm.name}.`);
      setEditTargetCafe(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateCafeAdmin = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/super-admin/cafes/${adminTargetCafe.id}/admins`, {
        method: 'POST',
        body: JSON.stringify(adminForm),
      });
      setNotice(`Created Cafe Admin for ${adminTargetCafe.name} (must change password on login).`);
      setAdminTargetCafe(null);
      setAdminForm({ fullName: '', email: '', temporaryPassword: '' });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSavePos = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/super-admin/cafes/${posTargetCafe.id}/pos`, {
        method: 'PATCH',
        body: JSON.stringify({
          posProvider: posForm.posProvider || null,
          posIntegrationStatus: posForm.posIntegrationStatus,
          posCertifiedSkvfs: posForm.posCertifiedSkvfs,
          posMerchantRef: posForm.posMerchantRef || null,
        }),
      });
      setNotice(`Updated SKVFS POS settings for ${posTargetCafe.name}.`);
      setPosTargetCafe(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AdminLayout
      title="FikaOS Super Admin"
      subtitle="Sweden Multi-Tenant Control"
      cafe={null}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading platform data..." />
      ) : activeTab === 'cafes' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              Manage tenant status, GDPR DPA gate, Gate 2 service flags, and SKVFS 2021:17 POS
              certification.
            </p>
            <button
              type="button"
              onClick={() => setShowOnboard((s) => !s)}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Onboard New Cafe
            </button>
          </div>

          {showOnboard && (
            <form
              onSubmit={handleOnboardCafe}
              className="rounded-2xl border border-amber-200 bg-white p-5 sm:p-6 shadow-md space-y-4"
            >
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Onboard Swedish Tenant Cafe
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Cafe Name (e.g. Kaffe Kvarnen)"
                  value={newCafe.name}
                  onChange={(e) => setNewCafe({ ...newCafe, name: e.target.value })}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  required
                  pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                  placeholder="slug (e.g. kaffe-kvarnen)"
                  value={newCafe.slug}
                  onChange={(e) => setNewCafe({ ...newCafe, slug: e.target.value.toLowerCase() })}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm font-mono"
                />
                <input
                  type="text"
                  placeholder="City (Stockholm)"
                  value={newCafe.city}
                  onChange={(e) => setNewCafe({ ...newCafe, city: e.target.value })}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Org.nr (559100-1122)"
                  value={newCafe.orgNumber}
                  onChange={(e) => setNewCafe({ ...newCafe, orgNumber: e.target.value })}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Custom domain (e.g. abccafe.se)"
                  value={newCafe.customDomain}
                  onChange={(e) => setNewCafe({ ...newCafe, customDomain: e.target.value.toLowerCase() })}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="email"
                  placeholder="GDPR contact email"
                  value={newCafe.contactEmail}
                  onChange={(e) => setNewCafe({ ...newCafe, contactEmail: e.target.value })}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Google Place ID (optional)"
                  value={newCafe.googlePlaceId}
                  onChange={(e) => setNewCafe({ ...newCafe, googlePlaceId: e.target.value })}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="url"
                  placeholder="DPA Document URL (https://...)"
                  value={newCafe.dpaDocumentUrl}
                  onChange={(e) => setNewCafe({ ...newCafe, dpaDocumentUrl: e.target.value })}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                />
                <select
                  value={newCafe.websiteStyle}
                  onChange={(e) => setNewCafe({ ...newCafe, websiteStyle: e.target.value })}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
                >
                  <option value="STANDARD_TEMPLATE">STANDARD_TEMPLATE</option>
                  <option value="CUSTOM_3D">CUSTOM_3D</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={newCafe.dpaSigned}
                    onChange={(e) => setNewCafe({ ...newCafe, dpaSigned: e.target.checked })}
                  />
                  GDPR DPA Signed (Required for ACTIVE)
                </label>
                <select
                  value={newCafe.status}
                  onChange={(e) => setNewCafe({ ...newCafe, status: e.target.value })}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs font-semibold"
                >
                  <option value="DRAFT">DRAFT</option>
                  <option value="ACTIVE">ACTIVE</option>
                </select>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowOnboard(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white"
                >
                  Create Tenant
                </button>
              </div>
            </form>
          )}

          {/* Cafes List */}
          <div className="space-y-4">
            {cafes.map((cafe) => {
              const services = cafe.enabledServices || {};
              return (
                <div
                  key={cafe.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-xl font-semibold text-slate-900">
                          {cafe.name}
                        </h3>
                        <StatusBadge status={cafe.status} />
                        <StatusBadge status={cafe.dpaSigned ? 'DPA SIGNED' : 'NO DPA'} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        /{cafe.slug} · {cafe.city || 'Sweden'} · Org.nr: {cafe.orgNumber || '—'} ·{' '}
                        {cafe._count?.menuItems ?? 0} menu items · {cafe._count?.tableBookings ?? 0}{' '}
                        bookings
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {!cafe.dpaSigned && (
                        <button
                          type="button"
                          onClick={() =>
                            handleStatusChange(cafe, 'ACTIVE', { dpaSigned: true })
                          }
                          className="min-h-[36px] rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          Confirm DPA & Activate
                        </button>
                      )}
                      {cafe.status !== 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(cafe, 'ACTIVE')}
                          className="min-h-[36px] rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white"
                        >
                          Activate
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(cafe, 'SUSPENDED')}
                          className="min-h-[36px] rounded-xl border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Suspend
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditCafe(cafe)}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setAdminTargetCafe(cafe)}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Add Admin
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPosTargetCafe(cafe);
                          setPosForm({
                            posProvider: cafe.posProvider || 'TRIVEK_SE',
                            posIntegrationStatus: cafe.posIntegrationStatus || 'NONE',
                            posCertifiedSkvfs: Boolean(cafe.posCertifiedSkvfs),
                            posMerchantRef: cafe.posMerchantRef || '',
                          });
                        }}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        SKVFS POS
                      </button>
                    </div>
                  </div>

                  {/* Gate 2 Service Flag Matrix */}
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                    {SERVICE_FLAG_KEYS.map((key) => {
                      const active = Boolean(services[key]);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleToggleService(cafe, key)}
                          className={`min-h-[34px] rounded-xl border px-3 py-1 font-mono text-[11px] font-semibold transition ${
                            active
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                              : 'border-slate-200 bg-slate-50 text-slate-500'
                          }`}
                        >
                          {key}: {active ? 'ON' : 'OFF'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : activeTab === 'compliance' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                API Hosting Region
              </p>
              <p className="mt-2 font-mono text-lg font-bold text-slate-900">
                {complianceReport?.region || 'eu-central-1'}
              </p>
              <div className="mt-2">
                <StatusBadge
                  status={complianceReport?.euDataResidency ? 'ACTIVE' : 'SUSPENDED'}
                />
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Compliant Cafes
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                {complianceReport?.compliantCafes ?? 0} / {complianceReport?.totalCafes ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Regulatory Frameworks
              </p>
              <p className="mt-2 text-xs font-medium text-slate-700">
                Skatteverket SKVFS 2021:17 · GDPR / IMY · Bokföringslagen (7 yrs)
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {(complianceReport?.reports || []).map((rep) => (
              <div
                key={rep.cafeId}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{rep.name}</h3>
                    <StatusBadge
                      status={rep.overallStatus === 'COMPLIANT' ? 'ACTIVE' : 'PENDING'}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    /{rep.slug} · Mode: {rep.checks.skvfsMode}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      rep.checks.euDataResidency
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-rose-50 text-rose-800'
                    }`}
                  >
                    EU Residency: {rep.checks.euDataResidency ? 'OK' : 'FAIL'}
                  </span>
                  <span
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      rep.checks.dpaExecuted
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    DPA: {rep.checks.dpaExecuted ? 'SIGNED' : 'PENDING'}
                  </span>
                  <span
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      rep.checks.retentionPolicyValid
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-rose-50 text-rose-800'
                    }`}
                  >
                    Retention: {rep.checks.retentionPolicyValid ? 'OK' : 'INVALID'}
                  </span>
                  <span
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      rep.checks.skvfsCompliant
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-rose-50 text-rose-800'
                    }`}
                  >
                    SKVFS 2021:17: {rep.checks.skvfsCompliant ? 'OK' : 'BLOCKED'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Audit Logs Tab */
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Cafe</th>
                <th className="py-2 pr-3">Actor</th>
                <th className="py-2">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                    {log.action}
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600">{log.cafe?.name || 'Platform'}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{log.actor?.email || 'System'}</td>
                  <td className="py-2.5 text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Cafe Modal */}
      {editTargetCafe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleSaveEditCafe}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-display text-lg font-semibold">
              Edit Cafe — {editTargetCafe.name}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Cafe Name"
                value={editCafeForm.name}
                onChange={(e) => setEditCafeForm({ ...editCafeForm, name: e.target.value })}
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Custom Domain (abccafe.se)"
                value={editCafeForm.customDomain}
                onChange={(e) =>
                  setEditCafeForm({ ...editCafeForm, customDomain: e.target.value.toLowerCase() })
                }
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
              <input
                type="text"
                placeholder="City"
                value={editCafeForm.city}
                onChange={(e) => setEditCafeForm({ ...editCafeForm, city: e.target.value })}
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Org.nr (559100-1122)"
                value={editCafeForm.orgNumber}
                onChange={(e) => setEditCafeForm({ ...editCafeForm, orgNumber: e.target.value })}
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
              <input
                type="email"
                placeholder="GDPR Contact Email"
                value={editCafeForm.contactEmail}
                onChange={(e) => setEditCafeForm({ ...editCafeForm, contactEmail: e.target.value })}
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
              <select
                value={editCafeForm.websiteStyle}
                onChange={(e) => setEditCafeForm({ ...editCafeForm, websiteStyle: e.target.value })}
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              >
                <option value="STANDARD_TEMPLATE">STANDARD_TEMPLATE</option>
                <option value="CUSTOM_3D">CUSTOM_3D</option>
              </select>
              <input
                type="text"
                placeholder="Google Place ID"
                value={editCafeForm.googlePlaceId}
                onChange={(e) => setEditCafeForm({ ...editCafeForm, googlePlaceId: e.target.value })}
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
              <input
                type="number"
                min={7}
                max={365}
                placeholder="Retention Days"
                value={editCafeForm.bookingRetentionDays}
                onChange={(e) =>
                  setEditCafeForm({ ...editCafeForm, bookingRetentionDays: e.target.value })
                }
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
              <input
                type="url"
                placeholder="Google Maps URL"
                value={editCafeForm.googleMapsUrl}
                onChange={(e) => setEditCafeForm({ ...editCafeForm, googleMapsUrl: e.target.value })}
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
              <input
                type="url"
                placeholder="Google Reviews URL"
                value={editCafeForm.googleReviewsUrl}
                onChange={(e) =>
                  setEditCafeForm({ ...editCafeForm, googleReviewsUrl: e.target.value })
                }
                className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>

            <input
              type="url"
              placeholder="Signed DPA Document URL"
              value={editCafeForm.dpaDocumentUrl}
              onChange={(e) => setEditCafeForm({ ...editCafeForm, dpaDocumentUrl: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
            />

            <div className="flex flex-wrap items-center justify-between gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(editCafeForm.dpaSigned)}
                  onChange={(e) => setEditCafeForm({ ...editCafeForm, dpaSigned: e.target.checked })}
                />
                GDPR DPA Signed
              </label>
              <select
                value={editCafeForm.status}
                onChange={(e) => setEditCafeForm({ ...editCafeForm, status: e.target.value })}
                className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs font-semibold"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditTargetCafe(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white"
              >
                Save Cafe
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Cafe Admin Modal */}
      {adminTargetCafe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleCreateCafeAdmin}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-display text-lg font-semibold">
              Create Cafe Admin — {adminTargetCafe.name}
            </h3>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={adminForm.fullName}
              onChange={(e) => setAdminForm({ ...adminForm, fullName: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
            />
            <input
              type="email"
              required
              placeholder="admin@cafe.se"
              value={adminForm.email}
              onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
            />
            <input
              type="password"
              required
              minLength={10}
              placeholder="Temporary Password (10+ chars)"
              value={adminForm.temporaryPassword}
              onChange={(e) => setAdminForm({ ...adminForm, temporaryPassword: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdminTargetCafe(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
              >
                Create Admin
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SKVFS POS Modal */}
      {posTargetCafe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleSavePos}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-display text-lg font-semibold">
              SKVFS 2021:17 POS — {posTargetCafe.name}
            </h3>
            <input
              type="text"
              placeholder="POS Provider (e.g. TRIVEK_SE)"
              value={posForm.posProvider}
              onChange={(e) => setPosForm({ ...posForm, posProvider: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
            />
            <select
              value={posForm.posIntegrationStatus}
              onChange={(e) => setPosForm({ ...posForm, posIntegrationStatus: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
            >
              <option value="NONE">NONE</option>
              <option value="CONFIGURING">CONFIGURING</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="REVOKED">REVOKED</option>
            </select>
            <input
              type="text"
              placeholder="Merchant Ref (e.g. TRV-9042)"
              value={posForm.posMerchantRef}
              onChange={(e) => setPosForm({ ...posForm, posMerchantRef: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
            />
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={posForm.posCertifiedSkvfs}
                onChange={(e) => setPosForm({ ...posForm, posCertifiedSkvfs: e.target.checked })}
              />
              Certified Swedish SKVFS 2021:17 Control Unit Verified
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPosTargetCafe(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
              >
                Save POS Config
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
