import React from 'react';
import {
  Store,
  CalendarPlus,
  CalendarCheck,
  Wallet,
  Briefcase,
  RotateCcw,
  Clock,
  Sparkles,
} from 'lucide-react';
import { STUDENT_CONFIG } from '../config/studentConfig';

const NAV_ITEMS = [
  { id: 'marketplace', label: 'Skill Marketplace', icon: Store },
  { id: 'booking', label: 'Session Booking', icon: CalendarPlus },
  { id: 'sessions', label: 'My Sessions', icon: CalendarCheck },
  { id: 'wallet', label: 'Credit Wallet', icon: Wallet },
  { id: 'mentor', label: 'Mentor Desk', icon: Briefcase },
];

export default function Navbar({
  activeTab,
  onSelectTab,
  members,
  activeMember,
  onSwitchMember,
  activeBookingsCount,
  mentorPendingCount,
  timeOffsetMs,
  onAdvanceTime,
  onResetDemo,
}) {
  const offsetHours = Math.round((timeOffsetMs / (60 * 60 * 1000)) * 10) / 10;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-slate-900">SkillSwap</span>
                <span className="hidden rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200 sm:inline-block">
                  Roll: {STUDENT_CONFIG.rollNumber}
                </span>
              </div>
              <p className="text-xs text-slate-500">Peer Skill Exchange &amp; Time-Credit Platform</p>
            </div>
          </div>

          {/* Right Controls: Time Sim + Member Switcher + Reset */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Demo Clock Control */}
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              <span className="font-medium text-slate-700">
                {offsetHours === 0 ? 'Live Clock' : `+${offsetHours}h Sim`}
              </span>
              <button
                type="button"
                onClick={() => onAdvanceTime(60 * 60 * 1000)}
                title="Advance simulated clock by +1 hour for testing session start/completion"
                className="rounded bg-white px-1.5 py-0.5 font-semibold text-indigo-600 shadow-xs ring-1 ring-slate-200 hover:bg-indigo-50"
              >
                +1h
              </button>
              {offsetHours !== 0 && (
                <button
                  type="button"
                  onClick={() => onAdvanceTime(null)}
                  className="rounded bg-white px-1.5 py-0.5 font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Member Switcher */}
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 shadow-xs">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${activeMember.avatarColor}`}
              >
                {activeMember.avatarInitials}
              </span>
              <select
                aria-label="Switch active demo member"
                value={activeMember.id}
                onChange={(e) => onSwitchMember(e.target.value)}
                className="bg-transparent pr-1 text-sm font-semibold text-slate-800 focus:outline-none"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.credits} cr)
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              title="Reset LocalStorage to initial demo state"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
          </div>
        </div>

        {/* Module Navigation Tabs */}
        <nav className="-mb-px flex gap-1 overflow-x-auto pb-0.5" aria-label="SkillSwap Modules">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badge =
              item.id === 'sessions'
                ? activeBookingsCount
                : item.id === 'mentor'
                ? mentorPendingCount
                : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                {badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      isActive ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
