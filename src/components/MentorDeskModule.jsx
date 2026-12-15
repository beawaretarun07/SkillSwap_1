import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Coins,
  Clock,
  CheckCircle2,
  Lock,
  Plus,
  Star,
  PauseCircle,
  PlayCircle,
} from 'lucide-react';
import {
  formatRelativeTime,
  formatTimeRange,
  toLocalDateTimeInputValue,
} from '../utils/formatters';
import { getMentorSummary } from '../utils/skillSwapEngine';

export default function MentorDeskModule({
  state,
  now,
  onCompleteSession,
  onCreateOffer,
  onAddSlot,
  onToggleOfferActive,
}) {
  const activeMember = state.members.find((m) => m.id === state.activeMemberId);
  const summary = useMemo(
    () => getMentorSummary(state, state.activeMemberId),
    [state, state.activeMemberId]
  );

  const memberById = useMemo(() => {
    const map = {};
    state.members.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [state.members]);

  const [newOffer, setNewOffer] = useState(() => ({
    title: '',
    category: 'Programming',
    level: 'Beginner',
    creditCost: 2,
    durationMinutes: 60,
    description: '',
    tags: 'React, Peer Help',
    firstSlot: toLocalDateTimeInputValue(now + 4 * 60 * 60 * 1000),
  }));

  const [slotDrafts, setSlotDrafts] = useState({});
  const [deskNotice, setDeskNotice] = useState(null);

  const handleCreateOffer = (e) => {
    e.preventDefault();
    const firstSlotStart = new Date(newOffer.firstSlot).getTime();
    const res = onCreateOffer({
      ...newOffer,
      firstSlotStart,
    });
    if (res.ok) {
      setDeskNotice({
        type: 'success',
        text: `Published skill offer "${res.offer.title}" to the Skill Marketplace!`,
      });
      setNewOffer((prev) => ({
        ...prev,
        title: '',
        description: '',
        firstSlot: toLocalDateTimeInputValue(now + 5 * 60 * 60 * 1000),
      }));
    } else {
      setDeskNotice({ type: 'error', text: res.error });
    }
  };

  const handleAddSlot = (offerId) => {
    const rawVal =
      slotDrafts[offerId] || toLocalDateTimeInputValue(now + 6 * 60 * 60 * 1000);
    const startTime = new Date(rawVal).getTime();
    const res = onAddSlot({ offerId, startTime });
    if (res.ok) {
      setDeskNotice({ type: 'success', text: 'Added new time slot to your skill offer.' });
    } else {
      setDeskNotice({ type: 'error', text: res.error });
    }
  };

  const handleCompleteFromDesk = (bookingId) => {
    const res = onCompleteSession(bookingId);
    if (res.ok) {
      setDeskNotice({
        type: 'success',
        text: 'Session completed! Escrowed credits have been released to your Credit Wallet.',
      });
    } else {
      setDeskNotice({ type: 'error', text: res.error });
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Mentor Desk</h2>
        <p className="text-sm text-slate-600">
          Manage mentoring offers, time slots, incoming bookings, and escrow earnings for{' '}
          <strong>{activeMember?.name}</strong>.
        </p>
      </div>

      {/* Mentor KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
          <div className="flex items-center justify-between text-emerald-800">
            <span className="text-xs font-semibold uppercase">Released Earnings</span>
            <Coins className="h-4 w-4" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-950">
            {summary.releasedEarnings} cr
          </p>
          <p className="mt-1 text-xs text-emerald-700">
            Across {summary.completedCount} completed session(s)
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
          <div className="flex items-center justify-between text-amber-800">
            <span className="text-xs font-semibold uppercase">Pending Escrow</span>
            <Lock className="h-4 w-4" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-amber-950">
            {summary.pendingEscrowCredits} cr
          </p>
          <p className="mt-1 text-xs text-amber-800">
            Locked until session start &amp; completion
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-semibold uppercase">Upcoming to Teach</span>
            <Briefcase className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{summary.upcomingCount}</p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.myOffers.length} total skill offer(s)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-semibold uppercase">Mentor Rating</span>
            <Star className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {summary.avgRating !== null ? `${summary.avgRating} ★` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">From completed &amp; rated sessions</p>
        </div>
      </div>

      {deskNotice && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-sm font-medium ${
            deskNotice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <span>{deskNotice.text}</span>
          <button
            type="button"
            onClick={() => setDeskNotice(null)}
            className="text-xs font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Incoming Learner Bookings */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-base font-bold text-slate-900">Incoming Learner Bookings</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              No mentor earnings are credited before session completion and scheduled start time.
            </p>

            {summary.myMentorBookings.length === 0 ? (
              <p className="mt-4 rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                No learners have booked your skill offers yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {summary.myMentorBookings.map((booking) => {
                  const learner = memberById[booking.learnerId];
                  const hasStarted = now >= booking.startTime;

                  return (
                    <div
                      key={booking.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${
                                booking.status === 'booked'
                                  ? 'bg-indigo-100 text-indigo-800'
                                  : booking.status === 'completed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {booking.status}
                            </span>
                            <span className="text-xs font-semibold text-amber-700">
                              {booking.status === 'completed'
                                ? `+${booking.creditCost} cr earned`
                                : booking.status === 'booked'
                                ? `${booking.creditCost} cr in escrow`
                                : 'Cancelled'}
                            </span>
                          </div>
                          <h4 className="mt-1 text-sm font-bold text-slate-900">{booking.title}</h4>
                          <p className="text-xs text-slate-600">
                            Learner: <strong>{learner?.name}</strong> •{' '}
                            {formatTimeRange(booking.startTime, booking.endTime)}
                          </p>
                          {booking.status === 'booked' && (
                            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                              <Clock className="h-3 w-3" />
                              {formatRelativeTime(booking.startTime, now)}
                            </p>
                          )}
                        </div>

                        {booking.status === 'booked' && (
                          <button
                            type="button"
                            onClick={() => handleCompleteFromDesk(booking.id)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
                              hasStarted
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'cursor-not-allowed bg-slate-100 text-slate-500 ring-1 ring-slate-200'
                            }`}
                          >
                            {hasStarted ? (
                              <>
                                <CheckCircle2 className="h-4 w-4" />
                                <span>Mark Completed</span>
                              </>
                            ) : (
                              <>
                                <Lock className="h-3.5 w-3.5" />
                                <span>Before Start Time</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {booking.rating !== null && (
                        <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                          Learner rating: <strong>{booking.rating}/5 ★</strong>
                          {booking.review ? ` — "${booking.review}"` : ''}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* My Published Skill Offers & Slot Management */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-base font-bold text-slate-900">
              My Skill Offers ({summary.myOffers.length})
            </h3>
            <div className="mt-4 space-y-4">
              {summary.myOffers.map((offer) => {
                const slotVal =
                  slotDrafts[offer.id] ||
                  toLocalDateTimeInputValue(now + 6 * 60 * 60 * 1000);

                return (
                  <div key={offer.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900">{offer.title}</h4>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              offer.isActive
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {offer.isActive ? 'Active' : 'Paused'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {offer.category} • {offer.creditCost} cr • {offer.durationMinutes} min •{' '}
                          {offer.slots.filter((s) => !s.isBooked && s.startTime > now).length} open slots
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleOfferActive(offer.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {offer.isActive ? (
                          <>
                            <PauseCircle className="h-3.5 w-3.5" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <PlayCircle className="h-3.5 w-3.5" />
                            <span>Activate</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <input
                        type="datetime-local"
                        value={slotVal}
                        onChange={(e) =>
                          setSlotDrafts((prev) => ({ ...prev, [offer.id]: e.target.value }))
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSlot(offer.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Slot</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Create New Skill Offer Form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleCreateOffer}
            className="sticky top-28 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <h3 className="text-base font-bold text-slate-900">Publish New Skill Offer</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Add a new peer session to the Skill Marketplace.
            </p>

            <div className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Offer Title</label>
                <input
                  type="text"
                  required
                  value={newOffer.title}
                  onChange={(e) => setNewOffer({ ...newOffer, title: e.target.value })}
                  placeholder="e.g., Docker & Compose Crash Course"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Category</label>
                  <select
                    value={newOffer.category}
                    onChange={(e) => setNewOffer({ ...newOffer, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Programming">Programming</option>
                    <option value="Design">Design</option>
                    <option value="Data & AI">Data &amp; AI</option>
                    <option value="Career & Prep">Career &amp; Prep</option>
                    <option value="Music & Arts">Music &amp; Arts</option>
                    <option value="Languages & Writing">Languages &amp; Writing</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Level</label>
                  <select
                    value={newOffer.level}
                    onChange={(e) => setNewOffer({ ...newOffer, level: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Credit Cost</label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={newOffer.creditCost}
                    onChange={(e) => setNewOffer({ ...newOffer, creditCost: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Duration (mins)</label>
                  <input
                    type="number"
                    min={15}
                    max={180}
                    step={15}
                    value={newOffer.durationMinutes}
                    onChange={(e) =>
                      setNewOffer({ ...newOffer, durationMinutes: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  required
                  value={newOffer.description}
                  onChange={(e) => setNewOffer({ ...newOffer, description: e.target.value })}
                  placeholder="What will peers learn in this session?"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={newOffer.tags}
                  onChange={(e) => setNewOffer({ ...newOffer, tags: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Initial Time Slot
                </label>
                <input
                  type="datetime-local"
                  required
                  value={newOffer.firstSlot}
                  onChange={(e) => setNewOffer({ ...newOffer, firstSlot: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                <span>Publish Skill Offer</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
