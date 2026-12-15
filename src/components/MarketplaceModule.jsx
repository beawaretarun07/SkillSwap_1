import React, { useMemo, useState } from 'react';
import { Search, Star, Clock, Coins, Calendar, ArrowRight, UserCheck } from 'lucide-react';
import { formatTimeRange } from '../utils/formatters';

export default function MarketplaceModule({
  offers,
  members,
  activeMemberId,
  now,
  onSelectOfferToBook,
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [sortBy, setSortBy] = useState('rating');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(offers.map((o) => o.category)));
    return ['All', ...unique];
  }, [offers]);

  const memberById = useMemo(() => {
    const map = {};
    members.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [members]);

  const filteredOffers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = offers.filter((offer) => {
      if (!offer.isActive) return false;
      if (category !== 'All' && offer.category !== category) return false;
      if (level !== 'All' && offer.level !== level) return false;
      if (!q) return true;
      const mentor = memberById[offer.mentorId];
      return (
        offer.title.toLowerCase().includes(q) ||
        offer.description.toLowerCase().includes(q) ||
        offer.tags.some((t) => t.toLowerCase().includes(q)) ||
        (mentor && mentor.name.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'credits-asc') return a.creditCost - b.creditCost;
      if (sortBy === 'credits-desc') return b.creditCost - a.creditCost;
      return b.ratingAvg - a.ratingAvg;
    });
  }, [offers, category, level, search, sortBy, memberById]);

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Skill Marketplace</h2>
          <p className="text-sm text-slate-600">
            Browse {offers.filter((o) => o.isActive).length} peer-led skill offers across the campus community.
          </p>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search skills, tags, mentors..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <select
            aria-label="Filter by level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            aria-label="Sort skill offers"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="rating">Top Rated</option>
            <option value="credits-asc">Credits: Low to High</option>
            <option value="credits-desc">Credits: High to Low</option>
          </select>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              category === cat
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Offer Cards Grid */}
      {filteredOffers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">No skill offers match your filters.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setLevel('All');
            }}
            className="mt-3 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredOffers.map((offer) => {
            const mentor = memberById[offer.mentorId];
            const isOwnOffer = offer.mentorId === activeMemberId;
            const openSlots = offer.slots.filter((s) => !s.isBooked && s.startTime > now);
            const nextSlot = openSlots[0];

            return (
              <article
                key={offer.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      {offer.category} • {offer.level}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                      <Coins className="h-3.5 w-3.5 text-amber-600" />
                      {offer.creditCost} cr
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900">{offer.title}</h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{offer.description}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {offer.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-indigo-50/70 px-2 py-0.5 text-xs font-medium text-indigo-700"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-4">
                  {/* Mentor Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white ${
                          mentor?.avatarColor || 'bg-slate-600'
                        }`}
                      >
                        {mentor?.avatarInitials || '??'}
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          {mentor?.name}
                          {isOwnOffer && (
                            <span className="ml-1.5 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                              YOU
                            </span>
                          )}
                        </p>
                        <p className="flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="h-3 w-3" />
                          {offer.durationMinutes} min
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-xs font-semibold text-slate-800">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span>{offer.ratingAvg.toFixed(1)}</span>
                      <span className="text-slate-400">({offer.ratingCount})</span>
                    </div>
                  </div>

                  {/* Next Slot Preview */}
                  <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    {nextSlot ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 truncate font-medium text-slate-700">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                          <span className="truncate">{formatTimeRange(nextSlot.startTime, nextSlot.endTime)}</span>
                        </span>
                        <span className="shrink-0 font-semibold text-emerald-700">
                          {openSlots.length} open
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-500">No upcoming open slots right now</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectOfferToBook(offer.id)}
                    className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      isOwnOffer
                        ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {isOwnOffer ? (
                      <>
                        <UserCheck className="h-4 w-4" />
                        <span>Inspect Offer (Self-Booking Guard)</span>
                      </>
                    ) : (
                      <>
                        <span>Book Session</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
