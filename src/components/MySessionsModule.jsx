import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Clock,
  Lock,
  CheckCircle2,
  XCircle,
  Star,
  AlertTriangle,
} from 'lucide-react';
import { formatDateTime, formatRelativeTime, formatTimeRange } from '../utils/formatters';
import { getCancellationPreview } from '../utils/skillSwapEngine';

export default function MySessionsModule({
  state,
  now,
  onCancelBooking,
  onCompleteSession,
  onRateSession,
}) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [ratingDrafts, setRatingDrafts] = useState({});
  const [bannerMsg, setBannerMsg] = useState(null);

  const memberById = useMemo(() => {
    const map = {};
    state.members.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [state.members]);

  const myBookings = useMemo(
    () => state.bookings.filter((b) => b.learnerId === state.activeMemberId),
    [state.bookings, state.activeMemberId]
  );

  const activeCount = myBookings.filter((b) => b.status === 'booked').length;

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return myBookings;
    return myBookings.filter((b) => b.status === statusFilter);
  }, [myBookings, statusFilter]);

  const handleConfirmCancel = (bookingId) => {
    const res = onCancelBooking(bookingId);
    setConfirmCancelId(null);
    if (res.ok) {
      setBannerMsg({
        type: 'success',
        text: `Booking cancelled. Refunded ${res.refundAmount} credit(s) per the 2-hour rule.`,
      });
    } else {
      setBannerMsg({ type: 'error', text: res.error });
    }
  };

  const handleComplete = (bookingId) => {
    const res = onCompleteSession(bookingId);
    if (res.ok) {
      setBannerMsg({
        type: 'success',
        text: 'Session marked as completed! Mentor credits have been released.',
      });
    } else {
      setBannerMsg({ type: 'error', text: res.error });
    }
  };

  const handleSubmitRating = (bookingId) => {
    const draft = ratingDrafts[bookingId] || { stars: 5, review: '' };
    const res = onRateSession({
      bookingId,
      stars: draft.stars || 5,
      review: draft.review || '',
    });
    if (res.ok) {
      setBannerMsg({
        type: 'success',
        text: 'Thank you! Your one-time session rating has been saved.',
      });
    } else {
      setBannerMsg({ type: 'error', text: res.error });
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Sessions</h2>
          <p className="text-sm text-slate-600">
            Active Bookings: <strong>{activeCount} / 3</strong> • Cancel ≥2h before start for 100% refund, or &lt;2h for 50% rounded down.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: `All (${myBookings.length})` },
            { id: 'booked', label: `Active (${activeCount})` },
            {
              id: 'completed',
              label: `Completed (${myBookings.filter((b) => b.status === 'completed').length})`,
            },
            {
              id: 'cancelled',
              label: `Cancelled (${myBookings.filter((b) => b.status === 'cancelled').length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {bannerMsg && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-sm font-medium ${
            bannerMsg.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <span>{bannerMsg.text}</span>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-xs font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <CalendarCheck className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-700">No sessions in this category yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((booking) => {
            const mentor = memberById[booking.mentorId];
            const cancelPreview =
              booking.status === 'booked' ? getCancellationPreview(booking, now) : null;
            const hasStarted = now >= booking.startTime;
            const draft = ratingDrafts[booking.id] || { stars: 5, review: '' };

            return (
              <article
                key={booking.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${
                          booking.status === 'booked'
                            ? 'bg-indigo-100 text-indigo-800'
                            : booking.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {booking.status}
                      </span>
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                        {booking.creditCost} credits
                      </span>
                      {booking.status === 'booked' && (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            hasStarted ? 'text-emerald-700' : 'text-slate-600'
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          {formatRelativeTime(booking.startTime, now)}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900">{booking.title}</h3>
                    <p className="text-sm text-slate-600">
                      Mentor: <strong>{mentor?.name}</strong> •{' '}
                      {formatTimeRange(booking.startTime, booking.endTime)}
                    </p>

                    {booking.status === 'cancelled' && (
                      <p className="text-xs text-slate-500">
                        Cancelled on {formatDateTime(booking.cancelledAt)} • Refunded{' '}
                        <strong>{booking.refundAmount} cr</strong>
                      </p>
                    )}
                    {booking.status === 'completed' && (
                      <p className="text-xs text-emerald-700">
                        Completed on {formatDateTime(booking.completedAt)} • Credits released to mentor
                      </p>
                    )}
                  </div>

                  {/* Actions for Active Bookings */}
                  {booking.status === 'booked' && (
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Complete Session Button */}
                      <button
                        type="button"
                        onClick={() => handleComplete(booking.id)}
                        title={
                          hasStarted
                            ? 'Mark session completed and release credits to mentor'
                            : 'Cannot complete before session start time'
                        }
                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                          hasStarted
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'cursor-not-allowed bg-slate-100 text-slate-500 ring-1 ring-slate-200'
                        }`}
                      >
                        {hasStarted ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Complete Session</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            <span>Complete (Starts Later)</span>
                          </>
                        )}
                      </button>

                      {/* Cancel Booking Button */}
                      {cancelPreview?.canCancel && confirmCancelId !== booking.id && (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(booking.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>Cancel Booking</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Cancellation Rule Confirmation Box */}
                {booking.status === 'booked' && confirmCancelId === booking.id && cancelPreview && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <div className="flex-1">
                        <p className="font-bold">Confirm Cancellation &amp; Refund Policy</p>
                        <p className="mt-1">{cancelPreview.policyLabel}</p>
                        <p className="mt-1 font-semibold">
                          Refund to your wallet: +{cancelPreview.refundAmount} credit(s)
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleConfirmCancel(booking.id)}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-700"
                          >
                            Confirm Cancel (+{cancelPreview.refundAmount} cr)
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="rounded-lg bg-white px-3 py-1.5 font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
                          >
                            Keep Booking
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* One-Time Rating Panel for Completed Sessions */}
                {booking.status === 'completed' && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    {booking.rating !== null ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs">
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-4 w-4 ${
                                  star <= booking.rating
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-300'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="font-bold text-slate-800">
                            Rated {booking.rating}/5
                          </span>
                          {booking.review && (
                            <span className="text-slate-600">— &ldquo;{booking.review}&rdquo;</span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 font-semibold text-slate-700">
                          <Lock className="h-3 w-3" />
                          One-time rating locked
                        </span>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                        <p className="text-xs font-bold text-slate-900">
                          Rate this completed session (one-time only)
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-3">
                          <div className="flex items-center gap-1" role="group" aria-label="Star rating">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() =>
                                  setRatingDrafts((prev) => ({
                                    ...prev,
                                    [booking.id]: { ...draft, stars: star },
                                  }))
                                }
                                className="p-0.5"
                                aria-label={`Rate ${star} stars`}
                              >
                                <Star
                                  className={`h-5 w-5 transition ${
                                    star <= (draft.stars || 5)
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-300 hover:text-amber-300'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>

                          <input
                            type="text"
                            value={draft.review || ''}
                            onChange={(e) =>
                              setRatingDrafts((prev) => ({
                                ...prev,
                                [booking.id]: { ...draft, review: e.target.value },
                              }))
                            }
                            placeholder="Optional short feedback..."
                            className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                          />

                          <button
                            type="button"
                            onClick={() => handleSubmitRating(booking.id)}
                            className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                          >
                            Submit Rating
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
