import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { useLocale } from '../../context/LocaleContext.jsx';

function getOrCreateConsentToken() {
  try {
    const existing = localStorage.getItem('fika_consent_token');
    if (existing && existing.length >= 8) return existing;
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    const token = Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('fika_consent_token', token);
    return token;
  } catch {
    return `anon-${Date.now()}`;
  }
}

export function CookieConsentBanner({ slug, policyVersion = '1.0', primaryColor = '#1E293B' }) {
  const { t } = useLocale();
  const storageKey = `fika_cookie_prefs_${slug}`;
  const [visible, setVisible] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, [storageKey]);

  const submitPreferences = async (nextAnalytics, nextMarketing) => {
    setSaving(true);
    const consentToken = getOrCreateConsentToken();
    const prefs = {
      essential: true,
      analytics: Boolean(nextAnalytics),
      marketing: Boolean(nextMarketing),
      policyVersion,
    };

    try {
      await apiRequest(`/api/public/${slug}/cookie-consent`, {
        method: 'POST',
        body: JSON.stringify({ consentToken, ...prefs }),
      });
    } catch {
      // Do not trap user if offline/network error
    } finally {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ ...prefs, savedAt: new Date().toISOString() }));
      } catch {
        // Ignore storage error
      }
      setSaving(false);
      setVisible(false);
    }
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label={t.cookieBannerTitle}
      className="no-print fixed bottom-4 inset-x-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md z-50 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-md p-5 shadow-2xl"
    >
      <div className="flex items-start gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
          style={{ backgroundColor: primaryColor }}
        >
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-slate-900">{t.cookieBannerTitle}</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            {t.cookieBannerBody}{' '}
            <Link to={`/${slug}/privacy`} className="font-medium underline text-slate-900">
              {t.privacyPolicy}
            </Link>
          </p>
        </div>
      </div>

      {showCustomize && (
        <div className="mt-4 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
          <label className="flex items-center justify-between gap-2">
            <span className="font-medium text-slate-700">Essential (Session & Locale)</span>
            <input type="checkbox" checked disabled className="h-4 w-4 rounded accent-slate-800" />
          </label>
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="font-medium text-slate-700">{t.analyticsCookies}</span>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="h-4 w-4 rounded accent-amber-700"
            />
          </label>
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="font-medium text-slate-700">{t.marketingCookies}</span>
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
              className="h-4 w-4 rounded accent-amber-700"
            />
          </label>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => submitPreferences(false, false)}
          className="min-h-[40px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
        >
          {t.onlyEssential}
        </button>
        {showCustomize ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => submitPreferences(analytics, marketing)}
            className="min-h-[40px] flex-1 rounded-xl px-3 py-2 text-xs font-semibold text-white transition"
            style={{ backgroundColor: primaryColor }}
          >
            {t.savePreferences}
          </button>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={() => submitPreferences(true, true)}
            className="min-h-[40px] flex-1 rounded-xl px-3 py-2 text-xs font-semibold text-white transition"
            style={{ backgroundColor: primaryColor }}
          >
            {t.acceptAll}
          </button>
        )}
        <button
          type="button"
          onClick={() => setShowCustomize((s) => !s)}
          aria-label="Customize cookie preferences"
          className="min-h-[40px] rounded-xl border border-slate-200 px-2.5 py-2 text-slate-600 hover:bg-slate-100 transition"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
