import React, { useMemo, useState } from 'react';
import { Wallet, ArrowUpRight, ArrowDownLeft, ShieldCheck, RefreshCw } from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

const TX_BADGE_MAP = {
  SIGNUP_BONUS: { label: 'Signup Bonus', classes: 'bg-indigo-100 text-indigo-800' },
  BOOKING_DEBIT: { label: 'Booking Debit', classes: 'bg-rose-100 text-rose-800' },
  CANCELLATION_REFUND: { label: 'Cancel Refund', classes: 'bg-amber-100 text-amber-800' },
  MENTOR_EARNING: { label: 'Mentor Earning', classes: 'bg-emerald-100 text-emerald-800' },
};

export default function CreditWalletModule({ state }) {
  const [typeFilter, setTypeFilter] = useState('ALL');

  const activeMember = state.members.find((m) => m.id === state.activeMemberId);

  const memberById = useMemo(() => {
    const map = {};
    state.members.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [state.members]);

  const myTransactions = useMemo(
    () =>
      state.transactions
        .filter((tx) => tx.memberId === state.activeMemberId)
        .sort((a, b) => b.timestamp - a.timestamp),
    [state.transactions, state.activeMemberId]
  );

  const filteredTransactions = useMemo(() => {
    if (typeFilter === 'ALL') return myTransactions;
    return myTransactions.filter((tx) => tx.type === typeFilter);
  }, [myTransactions, typeFilter]);

  const stats = useMemo(() => {
    const totalEarned = myTransactions
      .filter((t) => t.type === 'MENTOR_EARNING')
      .reduce((s, t) => s + t.amount, 0);
    const totalSpent = myTransactions
      .filter((t) => t.type === 'BOOKING_DEBIT')
      .reduce((s, t) => s + Math.abs(t.amount), 0);
    const totalRefunded = myTransactions
      .filter((t) => t.type === 'CANCELLATION_REFUND')
      .reduce((s, t) => s + t.amount, 0);
    const learnerEscrow = state.bookings
      .filter((b) => b.learnerId === state.activeMemberId && b.status === 'booked')
      .reduce((s, b) => s + b.creditCost, 0);

    return { totalEarned, totalSpent, totalRefunded, learnerEscrow };
  }, [myTransactions, state.bookings, state.activeMemberId]);

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Credit Wallet</h2>
        <p className="text-sm text-slate-600">
          Time-credit ledger for <strong>{activeMember?.name}</strong>. Negative balances are strictly blocked.
        </p>
      </div>

      {/* Wallet KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5">
          <div className="flex items-center justify-between text-indigo-800">
            <span className="text-xs font-semibold uppercase tracking-wide">Spendable Balance</span>
            <Wallet className="h-4 w-4" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-indigo-950">{activeMember?.credits} cr</p>
          <p className="mt-1 text-xs text-indigo-700">100% synced with LocalStorage</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-semibold uppercase tracking-wide">Active Escrow Held</span>
            <ShieldCheck className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{stats.learnerEscrow} cr</p>
          <p className="mt-1 text-xs text-slate-500">From your active learner bookings</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-semibold uppercase tracking-wide">Mentor Earnings</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">+{stats.totalEarned} cr</p>
          <p className="mt-1 text-xs text-slate-500">Released only upon completion</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-semibold uppercase tracking-wide">Spent / Refunded</span>
            <RefreshCw className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            -{stats.totalSpent} / +{stats.totalRefunded} cr
          </p>
          <p className="mt-1 text-xs text-slate-500">2h rule: 100% or 50% floor refund</p>
        </div>
      </div>

      {/* Transaction Ledger */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Transaction History</h3>
            <p className="text-xs text-slate-500">
              Showing {filteredTransactions.length} ledger entries for {activeMember?.name}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'BOOKING_DEBIT', label: 'Debits' },
              { id: 'CANCELLATION_REFUND', label: 'Refunds' },
              { id: 'MENTOR_EARNING', label: 'Earnings' },
              { id: 'SIGNUP_BONUS', label: 'Bonus' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setTypeFilter(pill.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  typeFilter === pill.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No transactions match this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date &amp; Time</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Counterparty</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.map((tx) => {
                  const badge = TX_BADGE_MAP[tx.type] || {
                    label: tx.type,
                    classes: 'bg-slate-100 text-slate-700',
                  };
                  const counterparty = tx.counterpartyId ? memberById[tx.counterpartyId] : null;
                  const isPositive = tx.amount > 0;
                  const isNegative = tx.amount < 0;

                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                        {formatDateTime(tx.timestamp)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-slate-800">
                        {tx.description}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                        {counterparty ? counterparty.name : 'Platform'}
                      </td>
                      <td
                        className={`whitespace-nowrap px-5 py-3.5 text-right text-xs font-bold ${
                          isPositive
                            ? 'text-emerald-700'
                            : isNegative
                            ? 'text-rose-700'
                            : 'text-slate-600'
                        }`}
                      >
                        <span className="inline-flex items-center justify-end gap-1">
                          {isPositive && <ArrowUpRight className="h-3.5 w-3.5" />}
                          {isNegative && <ArrowDownLeft className="h-3.5 w-3.5" />}
                          {isPositive ? `+${tx.amount}` : tx.amount} cr
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs font-semibold text-slate-800">
                        {tx.balanceAfter} cr
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
