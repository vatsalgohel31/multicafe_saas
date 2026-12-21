import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, CheckCircle2, Clock, Coffee, Users } from 'lucide-react';
import { useCafePlatform } from '../context/CafePlatformContext.jsx';
import {
  isValidEmail,
  isValidPhone,
  validateTextField,
  validateTodayOrFutureDate,
} from '../lib/validation.js';
import { PlainStatusBadge } from '../components/common/PlainBadges.jsx';

const TIME_SLOTS = ['09:30 AM', '11:00 AM', '01:00 PM', '04:30 PM', '07:00 PM', '08:30 PM'];

export function TableBookingPage() {
  const { tenantId } = useParams();
  const { state, createBooking } = useCafePlatform();

  const cafe = state.cafes.find((c) => c.tenantId === tenantId);
  const tables = state.tablesByCafe[tenantId] || [];
  const seatingZones = state.seatingZonesByCafe?.[tenantId] || [];
  const maxCapacity = Math.min(
    50,
    Math.max(
      12,
      ...tables.map((t) => Number(t.seats) || 0),
      ...seatingZones.map((z) => Number(z.chairsCount) || 0)
    )
  );
  const guestOptions = Array.from({ length: maxCapacity }, (_, idx) => idx + 1);

  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    email: '',
    date: new Date().toISOString().slice(0, 10),
    timeSlot: '07:00 PM',
    guests: 2,
    preferredTable: '',
    notes: '',
  });
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  if (!cafe) {
    return (
      <div className="min-h-screen bg-[#FAF6F1] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="font-display text-2xl font-bold text-[#3B2314]">Cafe Reservations Unavailable</p>
        <p className="text-sm text-slate-600">
          Please use a valid cafe booking link.
        </p>
      </div>
    );
  }

  if (cafe.status === 'Suspended') {
    return (
      <div className="min-h-screen bg-[#FAF6F1] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-rose-700">Service Off</p>
        <h1 className="font-display text-2xl font-bold text-[#3B2314]">
          {cafe.name} Reservations Unavailable
        </h1>
        <p className="text-sm text-slate-600 max-w-md">
          Table bookings for this cafe are currently unavailable because service is turned off.
        </p>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const dateErr = validateTodayOrFutureDate(form.date);
    if (dateErr) {
      setError(dateErr);
      return;
    }

    const guestsNum = Number(form.guests);
    if (Number.isNaN(guestsNum) || guestsNum < 1 || guestsNum > maxCapacity) {
      setError(`Number of guests must be between 1 and ${maxCapacity}.`);
      return;
    }

    if (!TIME_SLOTS.includes(form.timeSlot)) {
      setError('Please pick a valid time slot.');
      return;
    }

    const nameErr = validateTextField(form.customerName, 'Your Name', { min: 2, max: 60 });
    if (nameErr) {
      setError(nameErr);
      return;
    }

    if (!isValidPhone(form.phone)) {
      setError('Please enter a valid 10-digit phone number so we can confirm your table.');
      return;
    }

    if (form.email.trim() && !isValidEmail(form.email)) {
      setError('Please enter a valid email address or leave email blank.');
      return;
    }

    const notesErr = validateTextField(form.notes, 'Special Requests', {
      min: 2,
      max: 240,
      required: false,
    });
    if (notesErr) {
      setError(notesErr);
      return;
    }

    const booking = createBooking(tenantId, form);
    setConfirmedBooking(booking);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF6F1] text-slate-900">
      <header className="border-b border-amber-500/20 bg-[#1B110B] text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <Link
              to={`/${tenantId}`}
              aria-label="Back to cafe website"
              className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-amber-200 hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-lg font-bold text-white truncate">
                Reserve a Table · {cafe.name}
              </h1>
              <p className="hidden sm:block text-xs text-amber-200/80 truncate">{cafe.address}</p>
            </div>
          </div>

          <Link
            to={`/${tenantId}/table/${tables[0]?.number || 1}`}
            className="shrink-0 whitespace-nowrap min-h-[40px] inline-flex items-center rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-[#1B110B] hover:bg-amber-400"
          >
            View Menu
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {confirmedBooking ? (
          <div className="rounded-3xl border border-emerald-200 bg-white p-6 sm:p-8 shadow-lg space-y-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Table Reservation Confirmed
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2314]">
                See you soon at {cafe.name}!
              </h2>
              <p className="text-sm text-slate-600">
                Your booking is now live on the cafe&apos;s staff and floor schedule.
              </p>
            </div>

            <div className="mx-auto max-w-md rounded-2xl border border-amber-200 bg-[#FAF6F1] p-5 text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Booking Reference</span>
                <span className="font-mono font-bold text-[#3B2314]">
                  {confirmedBooking.bookingCode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Guest</span>
                <span className="font-semibold">{confirmedBooking.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date & Slot</span>
                <span className="font-semibold">
                  {confirmedBooking.date} · {confirmedBooking.timeSlot}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Guests & Table</span>
                <span className="font-semibold">
                  {confirmedBooking.guests} Guests ·{' '}
                  {confirmedBooking.preferredTable
                    ? `Table ${confirmedBooking.preferredTable}`
                    : 'Best Available Table'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null);
                  setForm((p) => ({ ...p, customerName: '', phone: '', notes: '' }));
                }}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Make Another Booking
              </button>
              <Link
                to={`/${tenantId}`}
                className="rounded-xl bg-[#3B2314] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#52301B]"
              >
                Back to {cafe.name} Website
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-amber-200/80 bg-white p-6 sm:p-8 shadow-lg space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#3B2314]">
                  Book Your Table Online
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Choose your date, time slot, party size, and preferred table below.
                </p>
              </div>
              <Coffee className="h-7 w-7 text-amber-700 shrink-0" />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}

            <form noValidate onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-amber-700" />
                      Select Date *
                    </span>
                  </label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-amber-700" />
                      Number of Guests *
                    </span>
                  </label>
                  <select
                    value={form.guests}
                    onChange={(e) => setForm((p) => ({ ...p, guests: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
                  >
                    {guestOptions.map((count) => (
                      <option key={count} value={count}>
                        {count} {count === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-amber-700" />
                    Choose Time Slot *
                  </span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, timeSlot: slot }))}
                      className={`min-h-[44px] rounded-xl border py-2.5 text-xs font-semibold transition ${
                        form.timeSlot === slot
                          ? 'border-[#3B2314] bg-[#3B2314] text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-amber-400'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Preferred Table (Optional)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {tables.map((t) => {
                    const selected = Number(form.preferredTable) === t.number;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            preferredTable: selected ? '' : t.number,
                          }))
                        }
                        className={`min-h-[44px] rounded-xl border p-3 text-left transition space-y-1 ${
                          selected
                            ? 'border-[#3B2314] bg-amber-50 ring-2 ring-amber-500/40'
                            : 'border-slate-200 bg-white hover:border-amber-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-[#3B2314]">{t.label}</span>
                          <PlainStatusBadge label={t.status} />
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {t.seats} Seats · {t.zone}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={form.customerName}
                    onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))}
                    placeholder="e.g., Meera Patel"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+91 98250 12345"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="meera@example.in"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Special Requests (Optional)
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="e.g., Window seating, baby chair, or birthday cake note"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#3B2314] py-3.5 text-sm font-bold text-white hover:bg-[#52301B] transition shadow-md"
              >
                Confirm Table Reservation
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
