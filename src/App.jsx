import React, { useEffect, useMemo, useState } from 'react';
import Navbar from './components/Navbar';
import HeroBanner from './components/HeroBanner';
import MarketplaceModule from './components/MarketplaceModule';
import SessionBookingModule from './components/SessionBookingModule';
import MySessionsModule from './components/MySessionsModule';
import CreditWalletModule from './components/CreditWalletModule';
import MentorDeskModule from './components/MentorDeskModule';
import { createInitialState } from './data/seedData';
import { clearAppState, loadAppState, saveAppState } from './utils/storage';
import {
  addSlotToOffer,
  bookSession,
  cancelBooking,
  completeSession,
  createSkillOffer,
  getEffectiveNow,
  getMentorSummary,
  rateSession,
  toggleOfferActive,
} from './utils/skillSwapEngine';
import { STUDENT_CONFIG } from './config/studentConfig';

export default function App() {
  const [state, setState] = useState(() => loadAppState(() => createInitialState()));
  const [activeTab, setActiveTab] = useState('marketplace');
  const [selectedOfferId, setSelectedOfferId] = useState('o4');
  const [tickNow, setTickNow] = useState(() => Date.now());

  // Persist every state change to LocalStorage
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Refresh live countdowns every 30s
  useEffect(() => {
    const id = window.setInterval(() => setTickNow(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const now = tickNow + (state.timeOffsetMs || 0);

  const activeMember = useMemo(
    () => state.members.find((m) => m.id === state.activeMemberId) || state.members[0],
    [state.members, state.activeMemberId]
  );

  const activeBookingsCount = useMemo(
    () =>
      state.bookings.filter(
        (b) => b.learnerId === activeMember.id && b.status === 'booked'
      ).length,
    [state.bookings, activeMember.id]
  );

  const mentorSummary = useMemo(
    () => getMentorSummary(state, activeMember.id),
    [state, activeMember.id]
  );

  const completedSessionsCount = useMemo(
    () =>
      state.bookings.filter(
        (b) =>
          (b.learnerId === activeMember.id || b.mentorId === activeMember.id) &&
          b.status === 'completed'
      ).length,
    [state.bookings, activeMember.id]
  );

  const handleSwitchMember = (memberId) => {
    setState((prev) => ({ ...prev, activeMemberId: memberId }));
  };

  const handleAdvanceTime = (deltaMs) => {
    setState((prev) => ({
      ...prev,
      timeOffsetMs: deltaMs === null ? 0 : (prev.timeOffsetMs || 0) + deltaMs,
    }));
  };

  const handleResetDemo = () => {
    clearAppState();
    const fresh = createInitialState(Date.now());
    saveAppState(fresh);
    setState(fresh);
    setTickNow(Date.now());
    setSelectedOfferId('o4');
  };

  const handleSelectOfferToBook = (offerId) => {
    setSelectedOfferId(offerId);
    setActiveTab('booking');
  };

  const handleBookSession = ({ offerId, slotId }) => {
    const result = bookSession(state, {
      learnerId: state.activeMemberId,
      offerId,
      slotId,
      now: getEffectiveNow(state),
    });
    if (result.ok) {
      setState(result.state);
    }
    return result;
  };

  const handleCancelBooking = (bookingId) => {
    const result = cancelBooking(state, {
      bookingId,
      actorId: state.activeMemberId,
      now: getEffectiveNow(state),
    });
    if (result.ok) {
      setState(result.state);
    }
    return result;
  };

  const handleCompleteSession = (bookingId) => {
    const result = completeSession(state, {
      bookingId,
      actorId: state.activeMemberId,
      now: getEffectiveNow(state),
    });
    if (result.ok) {
      setState(result.state);
    }
    return result;
  };

  const handleRateSession = ({ bookingId, stars, review }) => {
    const result = rateSession(state, {
      bookingId,
      learnerId: state.activeMemberId,
      stars,
      review,
      now: getEffectiveNow(state),
    });
    if (result.ok) {
      setState(result.state);
    }
    return result;
  };

  const handleCreateOffer = (payload) => {
    const result = createSkillOffer(state, {
      ...payload,
      mentorId: state.activeMemberId,
    });
    if (result.ok) {
      setState(result.state);
    }
    return result;
  };

  const handleAddSlot = ({ offerId, startTime }) => {
    const result = addSlotToOffer(state, {
      offerId,
      mentorId: state.activeMemberId,
      startTime,
    });
    if (result.ok) {
      setState(result.state);
    }
    return result;
  };

  const handleToggleOfferActive = (offerId) => {
    setState((prev) => toggleOfferActive(prev, { offerId, mentorId: prev.activeMemberId }));
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        members={state.members}
        activeMember={activeMember}
        onSwitchMember={handleSwitchMember}
        activeBookingsCount={activeBookingsCount}
        mentorPendingCount={mentorSummary.upcomingCount}
        timeOffsetMs={state.timeOffsetMs || 0}
        onAdvanceTime={handleAdvanceTime}
        onResetDemo={handleResetDemo}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <HeroBanner
          activeMember={activeMember}
          activeBookingsCount={activeBookingsCount}
          pendingEscrowCredits={mentorSummary.pendingEscrowCredits}
          completedSessionsCount={completedSessionsCount}
          onNavigate={setActiveTab}
        />

        {activeTab === 'marketplace' && (
          <MarketplaceModule
            offers={state.offers}
            members={state.members}
            activeMemberId={activeMember.id}
            now={now}
            onSelectOfferToBook={handleSelectOfferToBook}
          />
        )}

        {activeTab === 'booking' && (
          <SessionBookingModule
            state={state}
            selectedOfferId={selectedOfferId}
            onSelectOfferId={setSelectedOfferId}
            now={now}
            onBookSession={handleBookSession}
            onGoToSessions={() => setActiveTab('sessions')}
          />
        )}

        {activeTab === 'sessions' && (
          <MySessionsModule
            state={state}
            now={now}
            onCancelBooking={handleCancelBooking}
            onCompleteSession={handleCompleteSession}
            onRateSession={handleRateSession}
          />
        )}

        {activeTab === 'wallet' && <CreditWalletModule state={state} />}

        {activeTab === 'mentor' && (
          <MentorDeskModule
            state={state}
            now={now}
            onCompleteSession={handleCompleteSession}
            onCreateOffer={handleCreateOffer}
            onAddSlot={handleAddSlot}
            onToggleOfferActive={handleToggleOfferActive}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        SkillSwap — {STUDENT_CONFIG.courseTitle} • Roll Number:{' '}
        <strong className="text-slate-800">{STUDENT_CONFIG.rollNumber}</strong> • Persisted in
        LocalStorage
      </footer>
    </div>
  );
}
