import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { optimizeCloudinaryUrl } from '../../lib/cloudinary.js';
import { CloudinaryUploadButton } from './CloudinaryUploadButton.jsx';

const WEEKDAYS = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
];

function buildDefaultWeekly(existingWeekly = {}) {
  const out = {};
  for (const d of WEEKDAYS) {
    out[d.key] = {
      open: existingWeekly[d.key]?.open || '08:00',
      close: existingWeekly[d.key]?.close || '18:00',
      closed: Boolean(existingWeekly[d.key]?.closed),
    };
  }
  return out;
}

export function CafeSettingsManager({ cafe, onUpdated }) {
  const [form, setForm] = useState({
    name: cafe.name || '',
    primaryColor: cafe.primaryColor || '#1E293B',
    secondaryColor: cafe.secondaryColor || '#B45309',
    logoUrl: cafe.logoUrl || '',
    logoPublicId: cafe.logoPublicId || '',
    addressLine: cafe.addressLine || '',
    postalCode: cafe.postalCode || '',
    city: cafe.city || '',
    phone: cafe.phone || '',
    contactEmail: cafe.contactEmail || '',
    orgNumber: cafe.orgNumber || '',
    privacyPolicySv: cafe.privacyPolicySv || '',
    privacyPolicyEn: cafe.privacyPolicyEn || '',
    googleMapsUrl: cafe.googleMapsUrl || '',
    googleReviewsUrl: cafe.googleReviewsUrl || '',
    bookingRetentionDays: cafe.bookingRetentionDays || 90,
    headlineSv: cafe.websiteConfig?.hero?.headlineSv || '',
    headlineEn: cafe.websiteConfig?.hero?.headlineEn || '',
    subheadSv: cafe.websiteConfig?.hero?.subheadSv || '',
    subheadEn: cafe.websiteConfig?.hero?.subheadEn || '',
    storySv: cafe.websiteConfig?.story?.sv || '',
    storyEn: cafe.websiteConfig?.story?.en || '',
    weeklyHours: buildDefaultWeekly(cafe.openingHours?.weekly),
  });
  const [gallery, setGallery] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadBootstrapAndGallery = async () => {
    try {
      const [boot, gal, priv] = await Promise.all([
        apiRequest(`/api/public/${cafe.slug}/bootstrap`),
        apiRequest(`/api/admin/${cafe.slug}/gallery`),
        apiRequest(`/api/public/${cafe.slug}/privacy`).catch(() => null),
      ]);
      const c = boot.cafe;
      setForm({
        name: c.name || '',
        primaryColor: c.primaryColor || '#1E293B',
        secondaryColor: c.secondaryColor || '#B45309',
        logoUrl: c.logoUrl || '',
        logoPublicId: '',
        addressLine: c.addressLine || '',
        postalCode: c.postalCode || '',
        city: c.city || '',
        phone: c.phone || '',
        contactEmail: c.contactEmail || '',
        orgNumber: c.orgNumber || '',
        privacyPolicySv: priv?.privacyPolicySv || '',
        privacyPolicyEn: priv?.privacyPolicyEn || '',
        googleMapsUrl: c.googleMapsUrl || '',
        googleReviewsUrl: c.googleReviewsUrl || '',
        bookingRetentionDays: c.bookingRetentionDays || 90,
        headlineSv: c.websiteConfig?.hero?.headlineSv || '',
        headlineEn: c.websiteConfig?.hero?.headlineEn || '',
        subheadSv: c.websiteConfig?.hero?.subheadSv || '',
        subheadEn: c.websiteConfig?.hero?.subheadEn || '',
        storySv: c.websiteConfig?.story?.sv || '',
        storyEn: c.websiteConfig?.story?.en || '',
        weeklyHours: buildDefaultWeekly(c.openingHours?.weekly),
      });
      setGallery(gal.images || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadBootstrapAndGallery();
  }, [cafe.slug]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const payload = {
        name: form.name,
        primaryColor: form.primaryColor,
        secondaryColor: form.secondaryColor,
        logoUrl: form.logoUrl || null,
        ...(form.logoPublicId ? { logoPublicId: form.logoPublicId } : {}),
        addressLine: form.addressLine || null,
        postalCode: form.postalCode || null,
        city: form.city || null,
        phone: form.phone || null,
        contactEmail: form.contactEmail || null,
        orgNumber: form.orgNumber || null,
        privacyPolicySv: form.privacyPolicySv || null,
        privacyPolicyEn: form.privacyPolicyEn || null,
        googleMapsUrl: form.googleMapsUrl || null,
        googleReviewsUrl: form.googleReviewsUrl || null,
        bookingRetentionDays: Number(form.bookingRetentionDays),
        websiteConfig: {
          hero: {
            headlineSv: form.headlineSv,
            headlineEn: form.headlineEn,
            subheadSv: form.subheadSv,
            subheadEn: form.subheadEn,
          },
          story: {
            sv: form.storySv,
            en: form.storyEn,
          },
        },
        openingHours: {
          timezone: 'Europe/Stockholm',
          weekly: form.weeklyHours,
          holidays: cafe.openingHours?.holidays || [],
        },
      };
      const res = await apiRequest(`/api/admin/${cafe.slug}/settings`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setMessage('Cafe settings saved.');
      onUpdated?.(res.cafe);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddGalleryPhoto = async ({ secureUrl, publicId }) => {
    try {
      await apiRequest(`/api/admin/${cafe.slug}/gallery`, {
        method: 'POST',
        body: JSON.stringify({
          imageUrl: secureUrl,
          cloudinaryPublicId: publicId,
          sortOrder: gallery.length + 1,
        }),
      });
      await loadBootstrapAndGallery();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteGallery = async (id) => {
    try {
      await apiRequest(`/api/admin/${cafe.slug}/gallery/${id}`, { method: 'DELETE' });
      await loadBootstrapAndGallery();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-8">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-6"
      >
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Layer 1 Branding, Location & Retention
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Cafe Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Primary Color
            </label>
            <div className="flex gap-2">
              <input
                type="color"
                value={form.primaryColor}
                onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                className="h-[42px] w-14 rounded-lg border border-slate-300"
              />
              <input
                type="text"
                value={form.primaryColor}
                onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                className="flex-1 min-h-[42px] rounded-xl border border-slate-300 px-3 font-mono text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Secondary Accent
            </label>
            <div className="flex gap-2">
              <input
                type="color"
                value={form.secondaryColor}
                onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                className="h-[42px] w-14 rounded-lg border border-slate-300"
              />
              <input
                type="text"
                value={form.secondaryColor}
                onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                className="flex-1 min-h-[42px] rounded-xl border border-slate-300 px-3 font-mono text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <CloudinaryUploadButton
            slug={cafe.slug}
            target="logo"
            label="Upload Logo"
            onUploaded={({ secureUrl, publicId }) =>
              setForm((prev) => ({ ...prev, logoUrl: secureUrl, logoPublicId: publicId }))
            }
            onError={setError}
          />
          <input
            type="url"
            placeholder="Logo URL (https://...)"
            value={form.logoUrl}
            onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
            className="flex-1 min-w-[200px] min-h-[40px] rounded-xl border border-slate-300 px-3 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Hero Headline (SV)"
            value={form.headlineSv}
            onChange={(e) => setForm({ ...form, headlineSv: e.target.value })}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Hero Headline (EN)"
            value={form.headlineEn}
            onChange={(e) => setForm({ ...form, headlineEn: e.target.value })}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Subhead (SV)"
            value={form.subheadSv}
            onChange={(e) => setForm({ ...form, subheadSv: e.target.value })}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Subhead (EN)"
            value={form.subheadEn}
            onChange={(e) => setForm({ ...form, subheadEn: e.target.value })}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <textarea
            rows={2}
            placeholder="Story (SV)"
            value={form.storySv}
            onChange={(e) => setForm({ ...form, storySv: e.target.value })}
            className="rounded-xl border border-slate-300 p-2.5 text-sm"
          />
          <textarea
            rows={2}
            placeholder="Story (EN)"
            value={form.storyEn}
            onChange={(e) => setForm({ ...form, storyEn: e.target.value })}
            className="rounded-xl border border-slate-300 p-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="Address"
            value={form.addressLine}
            onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Postal Code"
            value={form.postalCode}
            onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="City"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="email"
            placeholder="GDPR Contact Email"
            value={form.contactEmail}
            onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="number"
            min={7}
            max={365}
            placeholder="GDPR Retention Days"
            value={form.bookingRetentionDays}
            onChange={(e) => setForm({ ...form, bookingRetentionDays: e.target.value })}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="text"
            pattern="^\d{6}-\d{4}$"
            placeholder="Org.nr (559100-1122)"
            value={form.orgNumber}
            onChange={(e) => setForm({ ...form, orgNumber: e.target.value })}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm font-mono"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <textarea
            rows={3}
            placeholder="Integritetspolicy (Svenska)"
            value={form.privacyPolicySv}
            onChange={(e) => setForm({ ...form, privacyPolicySv: e.target.value })}
            className="rounded-xl border border-slate-300 p-2.5 text-sm"
          />
          <textarea
            rows={3}
            placeholder="Privacy Policy (English)"
            value={form.privacyPolicyEn}
            onChange={(e) => setForm({ ...form, privacyPolicyEn: e.target.value })}
            className="rounded-xl border border-slate-300 p-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="url"
            placeholder="Google Maps URL"
            value={form.googleMapsUrl}
            onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <input
            type="url"
            placeholder="Google Reviews URL"
            value={form.googleReviewsUrl}
            onChange={(e) => setForm({ ...form, googleReviewsUrl: e.target.value })}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
          />
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Weekly Opening Hours (Europe/Stockholm)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {WEEKDAYS.map((day) => {
              const slot = form.weeklyHours[day.key];
              return (
                <div
                  key={day.key}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                >
                  <span className="w-20 font-semibold text-slate-700">{day.label}</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="time"
                      disabled={slot.closed}
                      value={slot.open}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          weeklyHours: {
                            ...prev.weeklyHours,
                            [day.key]: { ...slot, open: e.target.value },
                          },
                        }))
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs disabled:opacity-40"
                    />
                    <span>–</span>
                    <input
                      type="time"
                      disabled={slot.closed}
                      value={slot.close}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          weeklyHours: {
                            ...prev.weeklyHours,
                            [day.key]: { ...slot, close: e.target.value },
                          },
                        }))
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs disabled:opacity-40"
                    />
                  </div>
                  <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={slot.closed}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          weeklyHours: {
                            ...prev.weeklyHours,
                            [day.key]: { ...slot, closed: e.target.checked },
                          },
                        }))
                      }
                    />
                    Closed
                  </label>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] rounded-xl bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Storefront Settings'}
          </button>
        </div>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Layer 1 Gallery ({gallery.length})
          </h2>
          <CloudinaryUploadButton
            slug={cafe.slug}
            target="gallery"
            label="Add Gallery Photo"
            onUploaded={handleAddGalleryPhoto}
            onError={setError}
          />
        </div>

        {gallery.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {gallery.map((img) => (
              <div key={img.id} className="relative overflow-hidden rounded-xl border border-slate-200">
                <img
                  src={optimizeCloudinaryUrl(img.imageUrl, 400)}
                  alt={img.captionSv || 'Gallery'}
                  className="h-32 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleDeleteGallery(img.id)}
                  className="absolute top-2 right-2 rounded-lg bg-white/90 p-1.5 text-rose-600 shadow"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
