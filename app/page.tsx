'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { 
  Compass, 
  Search, 
  Filter, 
  Radio, 
  Award, 
  Plus, 
  Wind, 
  Users, 
  Waves, 
  ChevronRight,
  Flag,
  Layers,
  Trophy,
  Sailboat,
  Calendar,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { Regatta, Registration, LeagueFlight, RaceResult } from '@/lib/types';
import { regattaService, subscribeToRegattaStore } from '@/lib/supabase/service';
import { calculateStandings, formatDateRange, getEffectiveRegattaStatus } from '@/lib/utils';
import RegattaCard from '@/components/RegattaCard';
import CreateRegattaModal from '@/components/CreateRegattaModal';

function formatWindTimestamp(isoString?: string): string {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    const today = new Date();
    const isToday = d.toDateString() === today.toDateString();
    const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    if (isToday) {
      return `Today, ${time}`;
    }
    const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${dateStr}, ${time}`;
  } catch {
    return '';
  }
}

export default function HomePage() {
  const [regattas, setRegattas] = useState<Regatta[]>([]);
  const [registrationCounts, setRegistrationCounts] = useState<Record<string, number>>({});
  const [featuredRegistrations, setFeaturedRegistrations] = useState<Registration[]>([]);
  const [featuredFlights, setFeaturedFlights] = useState<LeagueFlight[]>([]);
  const [featuredResults, setFeaturedResults] = useState<RaceResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'current' | 'upcoming' | 'past' | 'league' | 'yardstick' | 'fleet'>('all');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const loadData = async () => {
    try {
      const [data, counts] = await Promise.all([
        regattaService.getRegattas(),
        regattaService.getAllRegistrationCounts(),
      ]);
      setRegattas(data);
      setRegistrationCounts(counts);
    } catch (err) {
      console.error('Error fetching regattas:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsubscribe = subscribeToRegattaStore(() => {
      loadData();
    });
    return () => unsubscribe();
  }, []);

  // Featured Regatta Selection Algorithm:
  // 1. Live event with the most registrations
  // 2. If no live event, next upcoming regatta (earliest startDate >= today; tie-broken by most registrations)
  // 3. If none upcoming, regatta with the most registrations
  const featuredEvent = useMemo(() => {
    if (regattas.length === 0) return null;

    // 1. Live events (always prioritize currently live regattas; tie-break by total registrations across all classes)
    const liveEvents = regattas.filter((r) => getEffectiveRegattaStatus(r) === 'live');
    if (liveEvents.length > 0) {
      return [...liveEvents].sort(
        (a, b) => (registrationCounts[b.id] || 0) - (registrationCounts[a.id] || 0)
      )[0];
    }

    // 2. Next upcoming regatta (coming fastest / earliest date >= today; tie-break by most registrations)
    const todayStr = new Date().toISOString().split('T')[0];
    const upcoming = regattas.filter((r) => {
      const eff = getEffectiveRegattaStatus(r);
      return eff === 'upcoming' || (r.startDate && r.startDate >= todayStr);
    });
    if (upcoming.length > 0) {
      return [...upcoming].sort((a, b) => {
        const dateCompare = (a.startDate || '').localeCompare(b.startDate || '');
        if (dateCompare !== 0) return dateCompare;
        return (registrationCounts[b.id] || 0) - (registrationCounts[a.id] || 0);
      })[0];
    }

    // 3. Fallback: regatta with the most registrations
    return [...regattas].sort(
      (a, b) => (registrationCounts[b.id] || 0) - (registrationCounts[a.id] || 0)
    )[0];
  }, [regattas, registrationCounts]);

  // Load featured event's registrations, flights, and results
  useEffect(() => {
    if (!featuredEvent) {
      setFeaturedRegistrations([]);
      setFeaturedFlights([]);
      setFeaturedResults([]);
      return;
    }

    let isCancelled = false;
    Promise.all([
      regattaService.getRegistrations(featuredEvent.id),
      regattaService.getLeagueFlights(featuredEvent.id),
      regattaService.getResults(featuredEvent.id),
    ]).then(([regs, fls, res]) => {
      if (!isCancelled) {
        setFeaturedRegistrations(regs);
        setFeaturedFlights(fls);
        setFeaturedResults(res);
      }
    }).catch(err => {
      console.error('Error loading featured event details:', err);
    });

    return () => {
      isCancelled = true;
    };
  }, [featuredEvent?.id]);

  const completedRaces = useMemo(() => {
    return featuredFlights.filter((f) => f.status === 'finished');
  }, [featuredFlights]);

  const hasCompletedRaces = completedRaces.length > 0;

  // Real top 3 standings if races completed
  const topStandings = useMemo(() => {
    if (!featuredEvent || !hasCompletedRaces) return [];
    return calculateStandings(
      featuredRegistrations,
      featuredResults,
      featuredFlights,
      featuredEvent.type,
      featuredEvent.discardRule
    ).slice(0, 3);
  }, [featuredEvent, hasCompletedRaces, featuredRegistrations, featuredResults, featuredFlights]);

  // Top 3 recent registrations if no races completed yet
  const recentRegistrations = useMemo(() => {
    if (!featuredRegistrations.length) return [];
    return [...featuredRegistrations]
      .sort((a, b) => ((b.createdAt || '') > (a.createdAt || '') ? 1 : -1))
      .slice(0, 3);
  }, [featuredRegistrations]);

  const featuredRegistrationCount = featuredEvent
    ? (registrationCounts[featuredEvent.id] !== undefined
        ? registrationCounts[featuredEvent.id]
        : featuredRegistrations.length)
    : 0;

  // Available classes dynamically extracted across all regattas for quick filter
  const availableClasses = useMemo(() => {
    const classSet = new Set<string>();
    regattas.forEach((r) => {
      if (r.classes && r.classes.length > 0) {
        r.classes.forEach((c) => {
          const trimmed = c.name?.trim();
          if (trimmed) classSet.add(trimmed);
        });
      }
      if (r.boatClass) {
        r.boatClass.split(',').forEach((part) => {
          const trimmed = part.trim();
          if (trimmed && (!r.classes || r.classes.length === 0)) {
            classSet.add(trimmed);
          }
        });
      }
    });
    return ['all', ...Array.from(classSet).sort((a, b) => a.localeCompare(b))];
  }, [regattas]);

  const todayDateStr = new Date().toISOString().split('T')[0];

  const filteredRegattas = regattas.filter((r) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      r.name.toLowerCase().includes(query) ||
      r.location.toLowerCase().includes(query) ||
      (r.boatClass && r.boatClass.toLowerCase().includes(query)) ||
      (r.classes && r.classes.some((c) => c.name.toLowerCase().includes(query))) ||
      (r.organizerClub && r.organizerClub.toLowerCase().includes(query));

    if (!matchesSearch) return false;

    if (selectedClass !== 'all') {
      const target = selectedClass.toLowerCase();
      const matchesClassList = r.classes?.some((c) => c.name.trim().toLowerCase() === target);
      const matchesBoatClass = r.boatClass
        ? r.boatClass.split(',').some((part) => part.trim().toLowerCase() === target)
        : false;
      if (!matchesClassList && !matchesBoatClass) {
        return false;
      }
    }

    // Date-based & status filtering
    const effStatus = getEffectiveRegattaStatus(r);
    if (filterType === 'current') return effStatus === 'live';
    if (filterType === 'upcoming') return effStatus === 'upcoming';
    if (filterType === 'past') return effStatus === 'completed';
    if (filterType === 'fleet') return r.type === 'fleet' || r.type === 'classic';
    if (filterType === 'yardstick') return r.type === 'yardstick';
    if (filterType === 'league') return r.type === 'league';
    return true;
  });

  const heroBackgroundImage = featuredEvent?.imageUrl || 'https://images.unsplash.com/photo-1500930287596-c1ecaa373bb2?auto=format&fit=crop&w=2000&q=80';
  const featuredStatus = featuredEvent ? getEffectiveRegattaStatus(featuredEvent) : 'upcoming';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      
      {/* HERO SECTION / FEATURED EVENT */}
      {featuredEvent && (
        <div 
          className="relative overflow-hidden rounded-3xl bg-slate-900 border border-slate-300 p-6 sm:p-10 shadow-2xl bg-cover bg-center transition-all"
          style={{
            backgroundImage: `linear-gradient(to right, rgba(15, 23, 42, 0.94) 0%, rgba(15, 23, 42, 0.86) 55%, rgba(15, 23, 42, 0.72) 100%), url(${heroBackgroundImage})`,
          }}
        >
          <div className="absolute top-0 right-0 -mt-8 -mr-8 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
            
            <div className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {featuredStatus === 'live' ? (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-black bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                    <span>LIVE EVENT</span>
                  </span>
                ) : featuredStatus === 'completed' ? (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>COMPLETED EVENT</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>UPCOMING EVENT</span>
                  </span>
                )}

                {featuredEvent.type === 'league' ? (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>German Sailing League Format</span>
                  </span>
                ) : featuredEvent.type === 'yardstick' ? (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Yardstick Regatta</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                    <Flag className="w-3.5 h-3.5" />
                    <span>One-Design Fleet Racing</span>
                  </span>
                )}

                <span className="text-xs text-slate-300 font-semibold px-2.5 py-0.5 rounded-full bg-slate-800/80 border border-slate-700">
                  {featuredEvent.boatClass}
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
                {featuredEvent.name}
              </h1>

              <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl line-clamp-3">
                {featuredEvent.description || 'Official regatta event with live results, entry lists, and modern race management.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2 text-xs sm:text-sm text-slate-200">
                
                {/* Location */}
                <div className="flex items-center space-x-2 bg-slate-800/80 px-3.5 py-2 rounded-xl border border-slate-700 backdrop-blur-sm">
                  <Waves className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>{featuredEvent.location}</span>
                </div>

                {/* Datum (Immer angezeigt) */}
                <div className="flex items-center space-x-2 bg-slate-800/80 px-3.5 py-2 rounded-xl border border-slate-700 backdrop-blur-sm">
                  <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="font-semibold">{formatDateRange(featuredEvent.startDate, featuredEvent.endDate)}</span>
                </div>
                
                {/* Real Registration Count */}
                <div className="flex items-center space-x-2 bg-slate-800/80 px-3.5 py-2 rounded-xl border border-slate-700 backdrop-blur-sm">
                  <Users className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>
                    {featuredEvent.type === 'league'
                      ? `${featuredRegistrationCount} registered clubs`
                      : `${featuredRegistrationCount} registered boats`}
                  </span>
                </div>

                {/* Real Wind with Timestamp */}
                {featuredEvent.currentRaceInfo?.windSpeedKnots && (
                  <div className="flex items-center space-x-2 bg-slate-800/80 px-3.5 py-2 rounded-xl border border-slate-700 backdrop-blur-sm">
                    <Wind className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span className="font-bold">
                      {featuredEvent.currentRaceInfo.windSpeedKnots} kn
                      {featuredEvent.currentRaceInfo.windDirectionDegrees !== undefined ? ` ${featuredEvent.currentRaceInfo.windDirectionDegrees}°` : ''}
                    </span>
                    {featuredEvent.currentRaceInfo.windUpdatedAt && (
                      <span className="text-[10px] text-slate-400 font-mono border-l border-slate-700 pl-2">
                        {formatWindTimestamp(featuredEvent.currentRaceInfo.windUpdatedAt)}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-4">
                <Link
                  href={`/regattas/${featuredEvent.id}`}
                  className="flex items-center space-x-2 px-6 py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-900 font-bold text-sm shadow-xl shadow-sky-500/30 hover:scale-[1.02] transition-all"
                >
                  <span>View Entries &amp; Results</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Quick Live Snapshot Card (Standings if races sailed, or Recent Registrations if 0 races) */}
            <div className="bg-slate-950/80 border border-slate-700/80 rounded-2xl p-5 shadow-2xl space-y-3 hidden sm:block backdrop-blur-md">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  {hasCompletedRaces ? 'Top 3 Standings' : 'Latest Entries'}
                </span>
                <span className="text-[10px] font-mono text-sky-400">
                  {hasCompletedRaces 
                    ? `${completedRaces.length} ${completedRaces.length === 1 ? 'Race' : 'Races'}`
                    : `${featuredRegistrationCount} Registered`}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                {hasCompletedRaces ? (
                  // Top 3 Standings from real completed races
                  topStandings.length > 0 ? (
                    topStandings.map((entry, idx) => (
                      <div 
                        key={entry.teamId}
                        className={`flex items-center justify-between p-2 rounded-xl border ${
                          idx === 0 
                            ? 'bg-amber-500/10 border-amber-500/40 text-amber-200' 
                            : idx === 1
                            ? 'bg-slate-800/80 border-slate-700 text-slate-200'
                            : 'bg-amber-900/10 border-amber-800/30 text-amber-300'
                        }`}
                      >
                        <div className="flex items-center space-x-2 truncate">
                          <span className={`w-5 h-5 rounded-full font-bold flex items-center justify-center text-[10px] ${
                            idx === 0
                              ? 'bg-amber-500/20 text-amber-300'
                              : idx === 1
                              ? 'bg-slate-700 text-slate-300'
                              : 'bg-amber-900/30 text-amber-400'
                          }`}>
                            {idx + 1}
                          </span>
                          <span className="font-bold truncate text-white">{entry.teamName}</span>
                          <span className="text-[10px] text-slate-400">({entry.clubShort})</span>
                        </div>
                        <span className="font-mono text-sky-400 font-bold shrink-0 ml-2">
                          {entry.netPoints.toFixed(1)} pts
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 text-slate-400 text-xs">
                      No results calculated yet.
                    </div>
                  )
                ) : (
                  // Top 3 Recent Registrations if 0 races sailed
                  recentRegistrations.length > 0 ? (
                    recentRegistrations.map((reg, idx) => (
                      <div
                        key={reg.id}
                        className="flex items-center justify-between p-2 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-200"
                      >
                        <div className="flex items-center space-x-2 truncate">
                          <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-400 font-bold flex items-center justify-center text-[10px] shrink-0">
                            {idx + 1}
                          </span>
                          <div className="truncate">
                            <p className="font-bold truncate text-white text-xs">
                              {reg.teamName || reg.skipperName}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {reg.clubShort || reg.club}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] text-slate-400 shrink-0 ml-2">
                          {reg.sailNumber || reg.boatClass}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 text-slate-400 text-xs">
                      No registrations yet.
                    </div>
                  )
                )}
              </div>

              <Link
                href={hasCompletedRaces ? `/regattas/${featuredEvent.id}?tab=results` : `/regattas/${featuredEvent.id}?tab=entries`}
                className="block text-center text-xs text-sky-400 hover:text-sky-300 font-semibold pt-1"
              >
                {hasCompletedRaces ? 'View Full Standings →' : 'View Entry List & Register →'}
              </Link>
            </div>

          </div>
        </div>
      )}

      {/* SEARCH, FILTER & EVENT LIST SECTION */}
      <div className="space-y-6">
        
        {/* Controls Row */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search regatta, class or venue..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all"
            />
          </div>

          {/* Date & Format Filter Pills */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 max-w-full">
            <Filter className="w-4 h-4 text-slate-500 shrink-0 mr-1" />
            {[
              { key: 'all', label: 'All' },
              { key: 'current', label: '🔴 Live / Current' },
              { key: 'upcoming', label: '📅 Upcoming' },
              { key: 'past', label: '🏁 Completed' },
              { key: 'league', label: 'League' },
              { key: 'yardstick', label: 'Yardstick' },
              { key: 'fleet', label: 'One-Design' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilterType(tab.key as any)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  filterType === tab.key
                    ? 'bg-sky-600 text-slate-900 shadow-md shadow-sky-600/30 font-bold'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Create Button */}
          <button
            onClick={() => setIsCreateOpen(true)}
            className="hidden lg:flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-sky-600 border border-sky-500/30 text-xs font-bold shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Regatta</span>
          </button>

        </div>

        {/* Boat Class Filter Row */}
        <div className="flex items-center space-x-2 overflow-x-auto text-xs text-slate-500 pb-1">
          <span className="font-semibold text-slate-500 shrink-0">Class:</span>
          {availableClasses.map((cls) => (
            <button
              key={cls}
              onClick={() => setSelectedClass(cls)}
              className={`px-3 py-1 rounded-lg whitespace-nowrap shrink-0 transition-all ${
                selectedClass === cls
                  ? 'bg-slate-100 text-slate-900 font-bold border border-slate-300'
                  : 'hover:text-slate-700'
              }`}
            >
              {cls === 'all' ? 'All Classes' : cls}
            </button>
          ))}
        </div>

        {/* Regattas Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-white border border-slate-300" />
            ))}
          </div>
        ) : filteredRegattas.length === 0 ? (
          <div className="bg-white border border-slate-300 rounded-3xl p-16 text-center text-slate-500 space-y-3">
            <Compass className="w-12 h-12 mx-auto text-slate-600 mb-2" />
            <h3 className="text-lg font-bold text-slate-900">No Regattas Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Try adjusting your filters or create a new regatta as a Race Officer.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRegattas.map((regatta) => (
              <RegattaCard 
                key={regatta.id} 
                regatta={regatta} 
                registrationCount={registrationCounts[regatta.id] !== undefined ? registrationCounts[regatta.id] : 0}
              />
            ))}
          </div>
        )}

      </div>

      <CreateRegattaModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
    </div>
  );
}
