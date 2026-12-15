const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const MIN_MS = 60 * 1000;

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getEffectiveNow(state) {
  return Date.now() + (state?.timeOffsetMs || 0);
}

export function intervalsOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

export function validateBooking(state, { learnerId, offerId, slotId, now = getEffectiveNow(state) }) {
  const learner = state.members.find((m) => m.id === learnerId);
  if (!learner) {
    return { ok: false, code: 'INVALID_LEARNER', error: 'Active learner profile not found.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, code: 'INVALID_OFFER', error: 'Skill offer not found.' };
  }
  if (!offer.isActive) {
    return { ok: false, code: 'OFFER_PAUSED', error: 'This skill offer is currently paused by the mentor.' };
  }

  // Rule 1: No self-booking
  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      code: 'SELF_BOOKING',
      error: 'No self-booking allowed: you cannot book your own skill offer.',
    };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, code: 'INVALID_SLOT', error: 'Selected time slot was not found.' };
  }

  // Rule 2: No double booking of slots
  const existingSlotBooking = state.bookings.find(
    (b) => b.slotId === slot.id && b.status === 'booked'
  );
  if (slot.isBooked || existingSlotBooking) {
    return {
      ok: false,
      code: 'DOUBLE_BOOKING',
      error: 'This time slot is already booked.',
    };
  }

  // Prevent booking slots in the past
  if (slot.startTime <= now) {
    return {
      ok: false,
      code: 'PAST_SLOT',
      error: 'Cannot book a slot whose start time has already passed.',
    };
  }

  // Prevent mentor double-booking across overlapping offers
  const mentorOverlap = state.bookings.find(
    (b) =>
      b.mentorId === offer.mentorId &&
      b.status === 'booked' &&
      intervalsOverlap(slot.startTime, slot.endTime, b.startTime, b.endTime)
  );
  if (mentorOverlap) {
    return {
      ok: false,
      code: 'MENTOR_BUSY',
      error: `Mentor already has an overlapping session ("${mentorOverlap.title}") during this time.`,
    };
  }

  // Rule 3: No more than 3 active bookings per learner
  const activeLearnerBookings = state.bookings.filter(
    (b) => b.learnerId === learnerId && b.status === 'booked'
  );
  if (activeLearnerBookings.length >= 3) {
    return {
      ok: false,
      code: 'MAX_ACTIVE_BOOKINGS',
      error: 'Booking limit reached: maximum 3 active bookings allowed per learner.',
    };
  }

  // Rule 4: No overlapping bookings for the learner
  const overlappingBooking = activeLearnerBookings.find((b) =>
    intervalsOverlap(slot.startTime, slot.endTime, b.startTime, b.endTime)
  );
  if (overlappingBooking) {
    return {
      ok: false,
      code: 'OVERLAPPING_BOOKING',
      error: `Time overlap detected with your active session "${overlappingBooking.title}".`,
    };
  }

  // Rule 5: No negative wallet balance
  if (learner.credits < offer.creditCost) {
    return {
      ok: false,
      code: 'INSUFFICIENT_CREDITS',
      error: `Insufficient credits: need ${offer.creditCost} credits, but you have ${learner.credits}.`,
    };
  }

  return { ok: true, learner, offer, slot };
}

export function bookSession(state, { learnerId, offerId, slotId, now = getEffectiveNow(state) }) {
  const check = validateBooking(state, { learnerId, offerId, slotId, now });
  if (!check.ok) {
    return { ok: false, error: check.error, code: check.code, state };
  }

  const { learner, offer, slot } = check;
  const newBalance = learner.credits - offer.creditCost;
  if (newBalance < 0) {
    return { ok: false, error: 'Wallet balance cannot be negative.', code: 'NEGATIVE_BALANCE', state };
  }

  const bookingId = uid('b');
  const newBooking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId,
    mentorId: offer.mentorId,
    title: offer.title,
    creditCost: offer.creditCost,
    startTime: slot.startTime,
    endTime: slot.endTime,
    status: 'booked',
    createdAt: now,
    cancelledAt: null,
    refundAmount: null,
    completedAt: null,
    rating: null,
    review: '',
    ratedAt: null,
  };

  const newTx = {
    id: uid('tx'),
    memberId: learnerId,
    type: 'BOOKING_DEBIT',
    amount: -offer.creditCost,
    balanceAfter: newBalance,
    description: `Booked: ${offer.title}`,
    bookingId,
    counterpartyId: offer.mentorId,
    timestamp: now,
  };

  // NOTE: Mentor credits are NOT increased here (no mentor earnings before session completion).
  const nextState = {
    ...state,
    members: state.members.map((m) => (m.id === learnerId ? { ...m, credits: newBalance } : m)),
    offers: state.offers.map((o) =>
      o.id === offerId
        ? {
            ...o,
            slots: o.slots.map((s) => (s.id === slotId ? { ...s, isBooked: true } : s)),
          }
        : o
    ),
    bookings: [newBooking, ...state.bookings],
    transactions: [newTx, ...state.transactions],
  };

  return { ok: true, booking: newBooking, state: nextState };
}

export function getCancellationPreview(booking, now) {
  const msUntilStart = booking.startTime - now;
  if (msUntilStart <= 0) {
    return {
      canCancel: false,
      hoursUntilStart: 0,
      refundAmount: 0,
      isLate: true,
      policyLabel: 'Session already started — cancellation disabled',
    };
  }

  const hoursUntilStart = msUntilStart / (60 * 60 * 1000);
  if (msUntilStart >= TWO_HOURS_MS) {
    return {
      canCancel: true,
      hoursUntilStart,
      refundAmount: booking.creditCost,
      isLate: false,
      policyLabel: 'Full refund (cancelled ≥ 2 hours before start)',
    };
  }

  // 2-hour cancellation rule with rounding down (floor of 50%)
  const refundAmount = Math.floor(booking.creditCost * 0.5);
  return {
    canCancel: true,
    hoursUntilStart,
    refundAmount,
    isLate: true,
    policyLabel: `Late cancellation (< 2 hours before start): 50% rounded down (${refundAmount}/${booking.creditCost} credits)`,
  };
}

export function cancelBooking(state, { bookingId, actorId, now = getEffectiveNow(state) }) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.', state };
  }
  if (booking.status !== 'booked') {
    return { ok: false, error: 'Only active bookings can be cancelled.', state };
  }
  if (booking.learnerId !== actorId) {
    return { ok: false, error: 'Only the learner can cancel this booking.', state };
  }

  const preview = getCancellationPreview(booking, now);
  if (!preview.canCancel) {
    return { ok: false, error: preview.policyLabel, state };
  }

  const learner = state.members.find((m) => m.id === booking.learnerId);
  const newBalance = learner.credits + preview.refundAmount;

  const refundTx = {
    id: uid('tx'),
    memberId: booking.learnerId,
    type: 'CANCELLATION_REFUND',
    amount: preview.refundAmount,
    balanceAfter: newBalance,
    description: preview.isLate
      ? `Late cancel refund (50% floor): ${booking.title}`
      : `Full cancel refund (≥2h): ${booking.title}`,
    bookingId: booking.id,
    counterpartyId: booking.mentorId,
    timestamp: now,
  };

  const nextState = {
    ...state,
    members: state.members.map((m) =>
      m.id === booking.learnerId ? { ...m, credits: newBalance } : m
    ),
    offers: state.offers.map((o) =>
      o.id === booking.offerId
        ? {
            ...o,
            slots: o.slots.map((s) =>
              s.id === booking.slotId ? { ...s, isBooked: false } : s
            ),
          }
        : o
    ),
    bookings: state.bookings.map((b) =>
      b.id === bookingId
        ? {
            ...b,
            status: 'cancelled',
            cancelledAt: now,
            refundAmount: preview.refundAmount,
          }
        : b
    ),
    transactions: [refundTx, ...state.transactions],
  };

  return { ok: true, refundAmount: preview.refundAmount, preview, state: nextState };
}

export function completeSession(state, { bookingId, actorId, now = getEffectiveNow(state) }) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.', state };
  }
  if (booking.status !== 'booked') {
    return { ok: false, error: 'Only active booked sessions can be marked completed.', state };
  }
  if (booking.learnerId !== actorId && booking.mentorId !== actorId) {
    return { ok: false, error: 'You are not a participant in this session.', state };
  }

  // Critical Rule: No completion before session start
  if (now < booking.startTime) {
    return {
      ok: false,
      error: 'Cannot complete a session before its scheduled start time.',
      state,
    };
  }

  const mentor = state.members.find((m) => m.id === booking.mentorId);
  const newMentorBalance = mentor.credits + booking.creditCost;

  const earningTx = {
    id: uid('tx'),
    memberId: booking.mentorId,
    type: 'MENTOR_EARNING',
    amount: booking.creditCost,
    balanceAfter: newMentorBalance,
    description: `Completed mentoring: ${booking.title}`,
    bookingId: booking.id,
    counterpartyId: booking.learnerId,
    timestamp: now,
  };

  const nextState = {
    ...state,
    members: state.members.map((m) =>
      m.id === booking.mentorId ? { ...m, credits: newMentorBalance } : m
    ),
    bookings: state.bookings.map((b) =>
      b.id === bookingId
        ? {
            ...b,
            status: 'completed',
            completedAt: now,
          }
        : b
    ),
    transactions: [earningTx, ...state.transactions],
  };

  return { ok: true, state: nextState };
}

export function rateSession(state, { bookingId, learnerId, stars, review = '', now = getEffectiveNow(state) }) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.', state };
  }
  if (booking.learnerId !== learnerId) {
    return { ok: false, error: 'Only the learner who attended can rate this session.', state };
  }
  if (booking.status !== 'completed') {
    return { ok: false, error: 'You can only rate a completed session.', state };
  }

  // Critical Rule: No duplicate ratings
  if (booking.rating !== null) {
    return { ok: false, error: 'Duplicate rating blocked: this session has already been rated.', state };
  }

  const numericStars = Number(stars);
  if (!Number.isInteger(numericStars) || numericStars < 1 || numericStars > 5) {
    return { ok: false, error: 'Rating must be between 1 and 5 stars.', state };
  }

  const nextState = {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id === bookingId
        ? {
            ...b,
            rating: numericStars,
            review: String(review || '').trim(),
            ratedAt: now,
          }
        : b
    ),
    offers: state.offers.map((o) => {
      if (o.id !== booking.offerId) return o;
      const totalScore = o.ratingAvg * o.ratingCount + numericStars;
      const nextCount = o.ratingCount + 1;
      return {
        ...o,
        ratingCount: nextCount,
        ratingAvg: Number((totalScore / nextCount).toFixed(2)),
      };
    }),
  };

  return { ok: true, state: nextState };
}

export function createSkillOffer(
  state,
  { mentorId, title, category, level, creditCost, durationMinutes, description, tags, firstSlotStart }
) {
  const cost = Number(creditCost);
  const duration = Number(durationMinutes);
  if (!title.trim() || !description.trim()) {
    return { ok: false, error: 'Title and description are required.', state };
  }
  if (!Number.isInteger(cost) || cost < 1 || cost > 15) {
    return { ok: false, error: 'Credit cost must be a whole number between 1 and 15.', state };
  }
  if (!Number.isInteger(duration) || duration < 15 || duration > 180) {
    return { ok: false, error: 'Duration must be between 15 and 180 minutes.', state };
  }
  if (!firstSlotStart || Number.isNaN(firstSlotStart)) {
    return { ok: false, error: 'Please provide a valid initial time slot.', state };
  }

  const newOffer = {
    id: uid('o'),
    mentorId,
    title: title.trim(),
    category,
    level,
    creditCost: cost,
    durationMinutes: duration,
    description: description.trim(),
    tags: tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 4),
    ratingAvg: 5.0,
    ratingCount: 0,
    isActive: true,
    slots: [
      {
        id: uid('s'),
        startTime: firstSlotStart,
        endTime: firstSlotStart + duration * MIN_MS,
        isBooked: false,
      },
    ],
  };

  return {
    ok: true,
    offer: newOffer,
    state: {
      ...state,
      offers: [newOffer, ...state.offers],
    },
  };
}

export function addSlotToOffer(state, { offerId, mentorId, startTime }) {
  const offer = state.offers.find((o) => o.id === offerId && o.mentorId === mentorId);
  if (!offer) {
    return { ok: false, error: 'Offer not found or unauthorized.', state };
  }
  if (!startTime || Number.isNaN(startTime)) {
    return { ok: false, error: 'Please select a valid date and time.', state };
  }

  const endTime = startTime + offer.durationMinutes * MIN_MS;
  const duplicate = offer.slots.find((s) =>
    intervalsOverlap(startTime, endTime, s.startTime, s.endTime)
  );
  if (duplicate) {
    return { ok: false, error: 'This slot overlaps with an existing slot on this offer.', state };
  }

  const newSlot = {
    id: uid('s'),
    startTime,
    endTime,
    isBooked: false,
  };

  return {
    ok: true,
    state: {
      ...state,
      offers: state.offers.map((o) =>
        o.id === offerId
          ? { ...o, slots: [...o.slots, newSlot].sort((a, b) => a.startTime - b.startTime) }
          : o
      ),
    },
  };
}

export function toggleOfferActive(state, { offerId, mentorId }) {
  return {
    ...state,
    offers: state.offers.map((o) =>
      o.id === offerId && o.mentorId === mentorId ? { ...o, isActive: !o.isActive } : o
    ),
  };
}

export function getMentorSummary(state, mentorId) {
  const myOffers = state.offers.filter((o) => o.mentorId === mentorId);
  const myMentorBookings = state.bookings.filter((b) => b.mentorId === mentorId);

  const pendingEscrowCredits = myMentorBookings
    .filter((b) => b.status === 'booked')
    .reduce((sum, b) => sum + b.creditCost, 0);

  const releasedEarnings = myMentorBookings
    .filter((b) => b.status === 'completed')
    .reduce((sum, b) => sum + b.creditCost, 0);

  const rated = myMentorBookings.filter((b) => b.rating !== null);
  const avgRating =
    rated.length > 0
      ? Number((rated.reduce((s, b) => s + b.rating, 0) / rated.length).toFixed(2))
      : null;

  return {
    myOffers,
    myMentorBookings,
    pendingEscrowCredits,
    releasedEarnings,
    avgRating,
    completedCount: myMentorBookings.filter((b) => b.status === 'completed').length,
    upcomingCount: myMentorBookings.filter((b) => b.status === 'booked').length,
  };
}
