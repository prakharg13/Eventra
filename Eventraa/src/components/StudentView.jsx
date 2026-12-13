import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import QRCodeSample from './QRCodeSample';
import { sanitizeImageUrl } from '../utils/validation';
import {
  Search,
  Calendar,
  Clock,
  MapPin,
  Users,
  Ticket,
  Filter,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Zap,
  TrendingUp,
  ShieldCheck
} from 'lucide-react';

export default function StudentView({ onSelectEvent }) {
  const {
    events,
    categories,
    registrations,
    currentUser,
    cancelRegistration
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'my-passes'

  // Filter approved events for student view
  const approvedEvents = useMemo(() => {
    return events.filter((e) => e.status === 'Approved');
  }, [events]);

  // O(1) lookup set of event IDs this student is confirmed for
  const confirmedEventIds = useMemo(() => {
    return new Set(
      registrations
        .filter((r) => r.userId === currentUser?.id && r.status === 'Confirmed')
        .map((r) => r.eventId)
    );
  }, [registrations, currentUser?.id]);

  // My registered events
  const myRegistrationsList = useMemo(() => {
    return registrations
      .filter((r) => r.userId === currentUser?.id && r.status === 'Confirmed')
      .map((r) => {
        const evt = events.find((e) => e.id === r.eventId);
        return {
          registration: r,
          event: evt
        };
      })
      .filter((item) => item.event !== undefined);
  }, [registrations, currentUser?.id, events]);

  // Filtered events
  const filteredEvents = useMemo(() => {
    return approvedEvents.filter((event) => {
      const matchesSearch =
        event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.venue.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (event.description && event.description.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory =
        selectedCategory === 'All' || event.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [approvedEvents, searchQuery, selectedCategory]);

  const getCategoryBadgeClass = (category) => {
    switch (category) {
      case 'Technical':
        return 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800';
      case 'Cultural':
        return 'bg-fuchsia-50 dark:bg-fuchsia-950/60 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-200 dark:border-fuchsia-800';
      case 'Workshop':
        return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'Sports':
        return 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      case 'Seminar':
        return 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* High-Energy Poppy Hero Banner */}
      <div className="relative rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-white via-violet-50/40 to-fuchsia-50/30 dark:from-slate-900 dark:via-violet-950/20 dark:to-fuchsia-950/20 p-6 sm:p-8 shadow-xs overflow-hidden transition-colors">
        {/* Abstract Glow Orbs */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-gradient-to-bl from-fuchsia-300/20 via-violet-300/20 to-transparent dark:from-fuchsia-500/10 dark:via-violet-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-1/3 -mb-12 w-48 h-48 bg-cyan-300/15 dark:bg-cyan-500/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 dark:bg-slate-800/80 border border-violet-200/70 dark:border-violet-700/50 text-violet-700 dark:text-violet-300 text-xs font-bold mb-3 shadow-xs backdrop-blur-md">
              <Zap className="w-3.5 h-3.5 text-fuchsia-500 fill-fuchsia-500" />
              <span>Campus Live Feed</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            </div>

            <h1 className="font-display font-black text-3xl sm:text-4xl text-slate-900 dark:text-white tracking-tight leading-[1.15]">
              Find What’s Happening{' '}
              <span className="bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-500 bg-clip-text text-transparent">
                On Campus
              </span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              Hey <strong className="text-slate-900 dark:text-white font-bold">{currentUser?.name}</strong>, discover hackathons, music fests, hands-on bootcamps, and tournaments. Instant registration with verified digital passes.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-violet-100 dark:border-slate-800 text-center min-w-[110px] shadow-sm">
              <p className="font-display font-black text-2xl bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-400 dark:to-indigo-400 bg-clip-text text-transparent">
                {approvedEvents.length}
              </p>
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-0.5 uppercase tracking-wider">Live Events</p>
            </div>

            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-fuchsia-100 dark:border-slate-800 text-center min-w-[110px] shadow-sm">
              <p className="font-display font-black text-2xl bg-gradient-to-r from-fuchsia-600 to-pink-600 dark:from-fuchsia-400 dark:to-pink-400 bg-clip-text text-transparent">
                {myRegistrationsList.length}
              </p>
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-0.5 uppercase tracking-wider">My Passes</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs (Explore vs My Registrations) */}
      <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeTab === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800'
            }`}
          >
            Explore Events ({approvedEvents.length})
          </button>
          <button
            onClick={() => setActiveTab('my-passes')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeTab === 'my-passes'
                ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-500/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800'
            }`}
          >
            <Ticket className="w-4 h-4" />
            <span>My Confirmed Passes</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 font-mono font-bold">
              {myRegistrationsList.length}
            </span>
          </button>
        </div>
      </div>

      {/* ALL EVENTS TAB */}
      {activeTab === 'all' && (
        <div className="space-y-5">
          {/* Search & Category Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3.5 transition-colors">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by event title, hall, or venue keywords..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:bg-white dark:focus:bg-slate-800 transition"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-xs font-semibold"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Poppy Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
              <span className="text-slate-400 dark:text-slate-500 font-semibold mr-1 flex items-center gap-1 flex-shrink-0">
                <Filter className="w-3.5 h-3.5 text-violet-500" /> Filter:
              </span>
              <button
                onClick={() => setSelectedCategory('All')}
                className={`px-3.5 py-1.5 rounded-full border transition font-bold whitespace-nowrap ${
                  selectedCategory === 'All'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.name;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`px-3.5 py-1.5 rounded-full border transition font-bold whitespace-nowrap ${
                      isSelected
                        ? 'bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-500 text-white border-transparent shadow-md shadow-violet-500/25'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Events Grid */}
          {filteredEvents.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center mx-auto mb-3">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-slate-800 dark:text-white text-base">No matching events found</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                Try searching for different terms or reset your category filter.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="mt-4 px-4 py-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white rounded-xl text-xs font-bold shadow-xs hover:opacity-90 transition"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredEvents.map((evt) => {
                const isRegistered = confirmedEventIds.has(evt.id);
                const seatsLeft = Math.max(0, evt.capacity - evt.registeredCount);
                const percentFull = Math.min(100, Math.round((evt.registeredCount / evt.capacity) * 100));
                const fee = evt.fee ?? 150;
                const lifecycle = evt.lifecycleStatus || 'Upcoming';
                const isClosedByLifecycle = lifecycle === 'Cancelled' || lifecycle === 'Completed';
                const safeImage = sanitizeImageUrl(evt.image);

                return (
                  <div
                    key={evt.id}
                    onClick={() => onSelectEvent(evt)}
                    className="group bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 hover:border-violet-300 dark:hover:border-violet-500/50 hover:shadow-xl hover:shadow-violet-500/10 transition-all duration-300 hover:-translate-y-1 cursor-pointer flex flex-col justify-between overflow-hidden"
                  >
                    <div>
                      {safeImage && (
                        <div className="h-36 w-full overflow-hidden border-b border-slate-100 dark:border-slate-800">
                          <img
                            src={safeImage}
                            alt={evt.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }}
                          />
                        </div>
                      )}
                      <div className="p-5 sm:p-6">
                        {/* Top Badges */}
                        <div className="flex items-center justify-between gap-2 mb-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${getCategoryBadgeClass(evt.category)}`}>
                              {evt.category}
                            </span>
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-900 dark:bg-slate-800 text-white border border-slate-700/50">
                              {fee === 0 ? 'FREE' : `₹${fee}`}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                lifecycle === 'Cancelled'
                                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                                  : lifecycle === 'Completed'
                                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                  : lifecycle === 'Ongoing'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                  : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                              }`}
                            >
                              {lifecycle}
                            </span>
                          </div>

                          {isRegistered && (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Pass Ready
                            </span>
                          )}
                        </div>

                      {/* Event Title */}
                      <h3 className="font-display font-bold text-slate-900 dark:text-white text-lg leading-snug group-hover:text-violet-600 dark:group-hover:text-violet-400 transition mb-2">
                        {evt.title}
                      </h3>

                      {/* Description Preview */}
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-4">
                        {evt.description}
                      </p>

                      {/* Schedule & Location */}
                      <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50/80 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-violet-500 flex-shrink-0" />
                          <span className="font-bold text-slate-800 dark:text-slate-200">{evt.date}</span>
                          <span className="text-slate-300 dark:text-slate-600">•</span>
                          <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span>{evt.startTime}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-fuchsia-500 flex-shrink-0" />
                          <span className="truncate font-medium">{evt.venue}</span>
                        </div>
                      </div>
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-850/40 flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          <span>{seatsLeft} seats left</span>
                        </div>
                        <div className="w-20 bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 mt-1 overflow-hidden">
                          <div
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                              percentFull >= 90
                                ? 'bg-rose-500'
                                : 'bg-gradient-to-r from-violet-500 to-fuchsia-500'
                            }`}
                            style={{ width: `${percentFull}%` }}
                          ></div>
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectEvent(evt);
                        }}
                        disabled={(seatsLeft === 0 || isClosedByLifecycle) && !isRegistered}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                          isRegistered
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
                            : isClosedByLifecycle
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                            : seatsLeft === 0
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                            : 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white hover:opacity-95 shadow-md shadow-violet-500/20 active:scale-95'
                        }`}
                      >
                        {isRegistered
                          ? 'View Pass'
                          : isClosedByLifecycle
                          ? lifecycle
                          : seatsLeft === 0
                          ? 'Sold Out'
                          : `Register (${fee === 0 ? 'Free' : `₹${fee}`})`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MY PASSES / REGISTRATIONS TAB */}
      {activeTab === 'my-passes' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-slate-900 dark:text-white text-lg">My Confirmed Event Passes</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Present your unique QR code at venue reception for automatic attendance marking.
              </p>
            </div>
          </div>

          {myRegistrationsList.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-500 to-fuchsia-500 text-white flex items-center justify-center mx-auto mb-3 shadow-md shadow-violet-500/20">
                <Ticket className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-slate-800 dark:text-white text-base">No active event registrations</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                Explore the upcoming campus events catalog and book your ticket in two simple clicks.
              </p>
              <button
                onClick={() => setActiveTab('all')}
                className="mt-4 px-5 py-2.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white rounded-xl text-xs font-bold shadow-md shadow-violet-500/20 hover:opacity-95 transition"
              >
                Browse Campus Events
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myRegistrationsList.map(({ registration, event }) => (
                <div
                  key={registration.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-violet-100 dark:border-violet-950 p-5 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-fuchsia-200/30 dark:from-fuchsia-500/10 to-transparent pointer-events-none rounded-bl-full"></div>

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getCategoryBadgeClass(event.category)}`}>
                          {event.category}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                          {event.lifecycleStatus || 'Upcoming'}
                        </span>
                      </div>
                      <span className="text-xs font-mono font-bold bg-violet-600 text-white px-2.5 py-0.5 rounded-md shadow-xs">
                        {registration.ticketCode}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <h4
                          className="font-display font-bold text-slate-900 dark:text-white text-base mb-1 hover:text-violet-600 dark:hover:text-violet-400 cursor-pointer transition leading-snug"
                          onClick={() => onSelectEvent(event)}
                        >
                          {event.title}
                        </h4>

                        <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300 mt-2 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                          <div>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase font-mono">Date & Venue</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">{event.date} • {event.venue}</span>
                          </div>
                          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            {registration.payment?.amount
                              ? `Paid ₹${registration.payment.amount} (${registration.payment.method})`
                              : 'Verified Free Entry'}
                          </div>
                        </div>
                      </div>

                      {/* Mini QR Code */}
                      <div
                        className="flex-shrink-0 cursor-pointer hover:scale-105 transition-transform"
                        onClick={() => onSelectEvent(event)}
                        title="Click to view full pass & QR code"
                      >
                        <QRCodeSample code={registration.ticketCode} size={64} />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4 mt-4">
                    <button
                      onClick={() => onSelectEvent(event)}
                      className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:text-violet-800 dark:hover:text-violet-300 flex items-center gap-1 transition"
                    >
                      <span>View Pass & Reviews</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => cancelRegistration(registration.id)}
                      className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-800 transition"
                    >
                      Cancel Pass
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
