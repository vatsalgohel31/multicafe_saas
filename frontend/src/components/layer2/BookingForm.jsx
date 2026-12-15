import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, CheckCircle2, Users } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { formatDateIso, formatTimeSlot } from '../../lib/format.js';
import { useLocale } from '../../context/LocaleContext.jsx';

const TIME_SLOTS = [
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
];

export function BookingForm({ cafe }) {
  const { locale, t } = useLocale();
  const todayStr = new Date().toISOString().slice(0, 10);

  const [bookingDate, setBookingDate] = useState(todayStr);
  const [timeSlot, setTimeSlot] = useState('18:00');
  const [guestCount, setGuestCount] = useState(2);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [privacyNoticeAccepted, setPrivacyNoticeAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(null);

  const primary = cafe.primaryColor || '#1E293B';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!privacyNoticeAccepted) {
      setError(
        locale === 'sv'
          ? 'Du måste godkänna integritetspolicyn innan du skickar bokningen.'
          : 'You must accept the privacy notice before submitting.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest(`/api/public/${cafe.slug}/bookings`, {
        method: 'POST',
        body: JSON.stringify({
          bookingDate,
          timeSlot,
          guestCount: Number(guestCount),
          customerName,
          customerPhone,
          customerEmail,
          specialRequests: specialRequests || undefined,
          privacyNoticeAccepted: true,
        }),
      });
      setConfirmed(data.booking);
    } catch (err) {
      setError(err.message || 'Could not complete reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-white p-6 sm:p-8 shadow-lg text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            {t.bookingSuccessTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{cafe.name}</p>
        </div>

        <div className="mx-auto max-w-xs rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs uppercase tracking-wider text-slate-500">
            {t.bookingReferenceLabel}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
            {confirmed.bookingReference}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-4 text-sm text-slate-700">
          <span>{formatDateIso(confirmed.bookingDate)}</span>
          <span>·</span>
          <span>{formatTimeSlot(confirmed.timeSlot)}</span>
          <span>·</span>
          <span>
            {confirmed.guestCount} {t.guests.toLowerCase()}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setConfirmed(null);
            setSpecialRequests('');
          }}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          {locale === 'sv' ? 'Gör en ny bokning' : 'Make Another Reservation'}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm space-y-6"
    >
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              {t.date}
            </span>
          </label>
          <input
            type="date"
            required
            min={todayStr}
            value={bookingDate}
            onChange={(e) => setBookingDate(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              {t.guests}
            </span>
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setGuestCount((g) => Math.max(1, g - 1))}
              className="min-h-[44px] w-12 rounded-xl border border-slate-300 text-lg font-semibold text-slate-700 hover:bg-slate-50"
            >
              −
            </button>
            <input
              type="number"
              min={1}
              max={20}
              required
              value={guestCount}
              onChange={(e) => setGuestCount(Number(e.target.value) || 1)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 text-center text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setGuestCount((g) => Math.min(20, g + 1))}
              className="min-h-[44px] w-12 rounded-xl border border-slate-300 text-lg font-semibold text-slate-700 hover:bg-slate-50"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
          {t.time}
        </label>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {TIME_SLOTS.map((slot) => {
            const selected = timeSlot === slot;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => setTimeSlot(slot)}
                className={`min-h-[42px] rounded-xl border text-sm font-semibold transition ${
                  selected
                    ? 'border-transparent text-white shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
                style={selected ? { backgroundColor: primary } : undefined}
              >
                {slot}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t.fullName} *
          </label>
          <input
            type="text"
            required
            minLength={2}
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Astrid Lindqvist"
            className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t.phone} *
          </label>
          <input
            type="tel"
            required
            minLength={6}
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="070 123 45 67"
            className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {t.emailOptional}
        </label>
        <input
          type="email"
          value={customerEmail}
          onChange={(e) => setCustomerEmail(e.target.value)}
          placeholder="astrid@example.se"
          className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {t.specialRequests}
        </label>
        <textarea
          rows={3}
          maxLength={500}
          value={specialRequests}
          onChange={(e) => setSpecialRequests(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
        />
      </div>

      <label className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 cursor-pointer">
        <input
          type="checkbox"
          required
          checked={privacyNoticeAccepted}
          onChange={(e) => setPrivacyNoticeAccepted(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded accent-slate-900 shrink-0"
        />
        <span className="text-xs leading-relaxed text-slate-700">
          {t.privacyAcceptPrefix}{' '}
          <Link
            to={`/${cafe.slug}/privacy`}
            target="_blank"
            className="font-semibold underline text-slate-900"
          >
            {cafe.name} — {t.privacyPolicy}
          </Link>{' '}
          (GDPR · {cafe.bookingRetentionDays || 90}{' '}
          {locale === 'sv' ? 'dagars lagring' : 'days retention'}).
        </span>
      </label>

      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[48px] rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
        style={{ backgroundColor: primary }}
      >
        {submitting
          ? locale === 'sv'
            ? 'Skickar bokning...'
            : 'Submitting...'
          : t.confirmBooking}
      </button>
    </form>
  );
}
