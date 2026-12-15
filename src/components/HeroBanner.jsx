import React from 'react';
import { GraduationCap, Coins, CalendarCheck, ShieldCheck, Briefcase } from 'lucide-react';
import { STUDENT_CONFIG } from '../config/studentConfig';

export default function HeroBanner({
  activeMember,
  activeBookingsCount,
  pendingEscrowCredits,
  completedSessionsCount,
  onNavigate,
}) {
  return (
    <section className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 text-white shadow-lg">
      <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          {/* Prominent College Roll Number Banner */}
          <div className="mb-4 inline-flex flex-wrap items-center gap-2.5 rounded-xl bg-white/15 px-4 py-2 backdrop-blur-sm ring-1 ring-white/30">
            <GraduationCap className="h-5 w-5 text-amber-300" />
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
              College Roll Number:
            </span>
            <span
              data-testid="roll-number-badge"
              className="rounded-md bg-amber-300 px-2.5 py-0.5 text-sm font-extrabold tracking-wide text-slate-950 shadow-xs"
            >
              {STUDENT_CONFIG.rollNumber}
            </span>
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Exchange Skills, Earn Time-Credits, Learn Together
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-indigo-100 sm:text-base">
            Signed in as <span className="font-semibold text-white">{activeMember.name}</span> ({activeMember.role}).
            Book peer mentoring slots using time-credits, host sessions from your Mentor Desk, and track every credit in LocalStorage.
          </p>

          <div className="mt-4 flex flex-wrap gap-2 text-xs text-indigo-100">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              Max 3 active bookings &amp; no overlaps
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              2h cancel rule (50% floor if &lt;2h)
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              Mentor paid only after completion
            </span>
          </div>
        </div>

        {/* Live Member KPI Cards */}
        <div className="grid grid-cols-2 gap-3 lg:col-span-5">
          <button
            type="button"
            onClick={() => onNavigate('wallet')}
            className="rounded-xl bg-white/12 p-4 text-left transition hover:bg-white/20 ring-1 ring-white/20"
          >
            <div className="flex items-center justify-between text-indigo-100">
              <span className="text-xs font-medium">Available Credits</span>
              <Coins className="h-4 w-4 text-amber-300" />
            </div>
            <p className="mt-1.5 text-2xl font-bold">{activeMember.credits} cr</p>
            <p className="mt-0.5 text-xs text-indigo-200">View Credit Wallet →</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('sessions')}
            className="rounded-xl bg-white/12 p-4 text-left transition hover:bg-white/20 ring-1 ring-white/20"
          >
            <div className="flex items-center justify-between text-indigo-100">
              <span className="text-xs font-medium">Active Bookings</span>
              <CalendarCheck className="h-4 w-4 text-emerald-300" />
            </div>
            <p className="mt-1.5 text-2xl font-bold">{activeBookingsCount} / 3</p>
            <p className="mt-0.5 text-xs text-indigo-200">Manage My Sessions →</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('mentor')}
            className="rounded-xl bg-white/12 p-4 text-left transition hover:bg-white/20 ring-1 ring-white/20"
          >
            <div className="flex items-center justify-between text-indigo-100">
              <span className="text-xs font-medium">Mentor Escrow</span>
              <Briefcase className="h-4 w-4 text-sky-300" />
            </div>
            <p className="mt-1.5 text-2xl font-bold">{pendingEscrowCredits} cr</p>
            <p className="mt-0.5 text-xs text-indigo-200">Pending completion</p>
          </button>

          <div className="rounded-xl bg-white/12 p-4 ring-1 ring-white/20">
            <div className="flex items-center justify-between text-indigo-100">
              <span className="text-xs font-medium">Completed</span>
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
            </div>
            <p className="mt-1.5 text-2xl font-bold">{completedSessionsCount}</p>
            <p className="mt-0.5 text-xs text-indigo-200">Sessions finished</p>
          </div>
        </div>
      </div>
    </section>
  );
}
