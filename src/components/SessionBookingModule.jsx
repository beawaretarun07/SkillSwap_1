import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Calendar,
  Clock,
  Coins,
  ShieldAlert,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { formatRelativeTime, formatTimeRange } from '../utils/formatters';
import { intervalsOverlap, validateBooking } from '../utils/skillSwapEngine';

export default function SessionBookingModule({
  state,
  selectedOfferId,
  onSelectOfferId,
  now,
  onBookSession,
  onGoToSessions,
}) {
  const activeOffers = useMemo(() => state.offers.filter((o) => o.isActive), [state.offers]);

  const currentOffer = useMemo(
    () => activeOffers.find((o) => o.id === selectedOfferId) || activeOffers[0] || null,
    [activeOffers, selectedOfferId]
  );

  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!currentOffer) return;
    const open = currentOffer.slots.find((s) => !s.isBooked && s.startTime > now);
    setSelectedSlotId(open ? open.id : currentOffer.slots[0]?.id || null);
    setFeedback(null);
  }, [currentOffer?.id]);

  const activeMember = state.members.find((m) => m.id === state.activeMemberId);
  const mentor = currentOffer
    ? state.members.find((m) => m.id === currentOffer.mentorId)
    : null;

  const activeLearnerBookings = useMemo(
    () =>
      state.bookings.filter(
        (b) => b.learnerId === state.activeMemberId && b.status === 'booked'
      ),
    [state.bookings, state.activeMemberId]
  );

  const selectedSlot = currentOffer?.slots.find((s) => s.id === selectedSlotId) || null;

  const validation = useMemo(() => {
    if (!currentOffer || !selectedSlot) {
      return { ok: false, error: 'Please select an offer and a time slot.' };
    }
    return validateBooking(state, {
      learnerId: state.activeMemberId,
      offerId: currentOffer.id,
      slotId: selectedSlot.id,
      now,
    });
  }, [state, currentOffer, selectedSlot, now]);

  // Individual rule checks for live transparent feedback
  const ruleChecks = useMemo(() => {
    if (!currentOffer || !activeMember) return [];
    const notSelf = currentOffer.mentorId !== activeMember.id;
    const underLimit = activeLearnerBookings.length < 3;
    const enoughCredits = activeMember.credits >= currentOffer.creditCost;
    const slotOpen = selectedSlot
      ? !selectedSlot.isBooked && selectedSlot.startTime > now
      : false;
    const noOverlap = selectedSlot
      ? !activeLearnerBookings.some((b) =>
          intervalsOverlap(selectedSlot.startTime, selectedSlot.endTime, b.startTime, b.endTime)
        )
      : true;

    return [
      {
        label: 'No self-booking',
        detail: notSelf ? 'Mentor is a different peer' : 'You own this offer',
        pass: notSelf,
      },
      {
        label: 'Active booking cap (max 3)',
        detail: `${activeLearnerBookings.length} / 3 active bookings used`,
        pass: underLimit,
      },
      {
        label: 'Slot availability',
        detail: selectedSlot
          ? selectedSlot.isBooked
            ? 'Already booked'
            : selectedSlot.startTime <= now
            ? 'Start time already passed'
            : 'Open & unbooked'
          : 'No slot selected',
        pass: slotOpen,
      },
      {
        label: 'No overlapping learner sessions',
        detail: noOverlap ? 'No schedule conflict' : 'Overlaps with an active booking',
        pass: noOverlap,
      },
      {
        label: 'Sufficient wallet balance',
        detail: `${activeMember.credits} cr available (needs ${currentOffer.creditCost} cr)`,
        pass: enoughCredits,
      },
    ];
  }, [currentOffer, activeMember, activeLearnerBookings, selectedSlot, now]);

  const handleConfirmBooking = () => {
    if (!currentOffer || !selectedSlot) return;
    const res = onBookSession({
      offerId: currentOffer.id,
      slotId: selectedSlot.id,
    });
    if (res.ok) {
      setFeedback({
        type: 'success',
        text: `Confirmed! "${currentOffer.title}" booked for ${currentOffer.creditCost} credits (held in escrow until completion).`,
      });
    } else {
      setFeedback({
        type: 'error',
        text: res.error,
      });
    }
  };

  if (!currentOffer) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-600">No active skill offers available for booking.</p>
      </div>
    );
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Session Booking</h2>
          <p className="text-sm text-slate-600">
            Select a skill offer and time slot. All 5 booking validation rules are verified before deduction.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="offer-picker" className="text-xs font-semibold text-slate-600">
            Skill Offer:
          </label>
          <select
            id="offer-picker"
            value={currentOffer.id}
            onChange={(e) => onSelectOfferId(e.target.value)}
            className="max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            {activeOffers.map((o) => {
              const m = state.members.find((mem) => mem.id === o.mentorId);
              return (
                <option key={o.id} value={o.id}>
                  {o.title} — {m?.name} ({o.creditCost} cr)
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            ) : (
              <XCircle className="h-5 w-5 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          {feedback.type === 'success' && (
            <button
              type="button"
              onClick={onGoToSessions}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <span>View in My Sessions</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Offer Details & Slot Selection */}
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                  {currentOffer.category} • {currentOffer.level}
                </span>
                <h3 className="mt-2 text-lg font-bold text-slate-900">{currentOffer.title}</h3>
              </div>
              <div className="rounded-xl bg-amber-50 px-3.5 py-2 text-right ring-1 ring-amber-200">
                <p className="text-xs font-medium text-amber-800">Session Cost</p>
                <p className="text-lg font-extrabold text-amber-900">{currentOffer.creditCost} credits</p>
              </div>
            </div>

            <p className="mt-3 text-sm text-slate-600">{currentOffer.description}</p>

            <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${
                    mentor?.avatarColor || 'bg-slate-600'
                  }`}
                >
                  {mentor?.avatarInitials}
                </span>
                <span>
                  Mentor: <strong className="text-slate-900">{mentor?.name}</strong>
                </span>
              </div>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {currentOffer.durationMinutes} minutes
              </span>
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                {currentOffer.ratingAvg.toFixed(1)} ★ ({currentOffer.ratingCount} ratings)
              </span>
            </div>
          </div>

          {/* Time Slots */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h4 className="text-sm font-bold text-slate-900">Select a Time Slot</h4>
            <p className="mt-0.5 text-xs text-slate-500">
              Booked slots are locked to prevent double booking. Slots under 2 hours show late-cancellation notice.
            </p>

            <div className="mt-4 space-y-2.5">
              {currentOffer.slots.map((slot) => {
                const isSelected = selectedSlot?.id === slot.id;
                const isPast = slot.startTime <= now;
                const isUnderTwoHours = slot.startTime - now > 0 && slot.startTime - now < 2 * 60 * 60 * 1000;

                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => {
                      setSelectedSlotId(slot.id);
                      setFeedback(null);
                    }}
                    className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-100'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Calendar
                        className={`h-4 w-4 ${
                          slot.isBooked || isPast ? 'text-slate-400' : 'text-indigo-600'
                        }`}
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {formatTimeRange(slot.startTime, slot.endTime)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatRelativeTime(slot.startTime, now)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isUnderTwoHours && !slot.isBooked && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          &lt;2h window (50% floor cancel)
                        </span>
                      )}
                      {slot.isBooked ? (
                        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                          Booked
                        </span>
                      ) : isPast ? (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                          Past
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          Available
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Validation Rules & Confirmation */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h4 className="text-sm font-bold text-slate-900">Booking Validation &amp; Summary</h4>
            <p className="mt-0.5 text-xs text-slate-500">
              Booking as <strong>{activeMember?.name}</strong> (Balance: {activeMember?.credits} cr)
            </p>

            <ul className="mt-4 space-y-2.5">
              {ruleChecks.map((rule) => (
                <li
                  key={rule.label}
                  className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs ${
                    rule.pass
                      ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                      : 'border-rose-200 bg-rose-50/70 text-rose-900'
                  }`}
                >
                  {rule.pass ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  )}
                  <div>
                    <p className="font-semibold">{rule.label}</p>
                    <p className="opacity-85">{rule.detail}</p>
                  </div>
                </li>
              ))}
            </ul>

            {!validation.ok && validation.error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-800 ring-1 ring-rose-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{validation.error}</span>
              </div>
            )}

            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Credit Deduction Now</span>
                <span className="font-bold text-slate-900">-{currentOffer.creditCost} cr</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                <span>Balance After Booking</span>
                <span>{Math.max(0, (activeMember?.credits || 0) - currentOffer.creditCost)} cr</span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Credits stay in escrow until session completion; mentor earns 0 credits before completion.
              </p>

              <button
                type="button"
                onClick={handleConfirmBooking}
                className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold shadow-xs transition ${
                  validation.ok
                    ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                }`}
              >
                <Coins className="h-4 w-4" />
                <span>
                  {validation.ok ? `Confirm Booking (${currentOffer.creditCost} cr)` : 'Attempt Booking (Check Guard)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
