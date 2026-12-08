'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { 
  Regatta, 
  Registration, 
  LeagueFlight, 
  RaceResult, 
  RegattaDocument,
  ProtestEntry,
  FlagpoleState
} from '@/lib/types';
import { 
  regattaService, 
  subscribeToRegattaStore 
} from '@/lib/supabase/service';
import { useAuth } from '@/lib/auth/auth-context';
import { 
  MapPin, 
  Calendar, 
  Users, 
  Radio, 
  Trophy, 
  FileText, 
  UserPlus, 
  ShieldCheck, 
  Flag,
  Layers,
  Waves,
  KeyRound,
  X,
  Scale,
  Wind,
  Compass,
  Printer,
  ChevronRight,
  Sparkles,
  Clock,
  Grid
} from 'lucide-react';
import { formatDateRange, getEffectiveRegattaStatus } from '@/lib/utils';
import NoticeBoard from '@/components/NoticeBoard';
import ResultsTable from '@/components/ResultsTable';
import RegistrationModal from '@/components/RegistrationModal';
import CompetitorProtestModal from '@/components/CompetitorProtestModal';
import PrintableResultsModal from '@/components/PrintableResultsModal';
import DigitalFlagpole from '@/components/DigitalFlagpole';
import FlightRotationMatrix from '@/components/rco/FlightRotationMatrix';

function formatWindTimestamp(isoString?: string): string {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    const today = new Date();
    const isToday = d.toDateString() === today.toDateString();
    const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    if (isToday) return `Today, ${time}`;
    const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${dateStr}, ${time}`;
  } catch {
    return '';
  }
}

function RegattaDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params?.id as string;
  const tabParam = searchParams?.get('tab');
  const { user, canManageRegatta, verifyRegattaPin } = useAuth();

  const [regatta, setRegatta] = useState<Regatta | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [flights, setFlights] = useState<LeagueFlight[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [documents, setDocuments] = useState<RegattaDocument[]>([]);
  const [protests, setProtests] = useState<ProtestEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'results' | 'matrix' | 'entries' | 'documents'>(() => {
    if (tabParam === 'results' || tabParam === 'matrix' || tabParam === 'entries' || tabParam === 'documents' || tabParam === 'overview') {
      return tabParam;
    }
    return 'overview';
  });

  useEffect(() => {
    if (tabParam === 'results' || tabParam === 'matrix' || tabParam === 'entries' || tabParam === 'documents' || tabParam === 'overview') {
      setActiveTab(tabParam);
    }
  }, [tabParam]);
  const [overviewClassFilter, setOverviewClassFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [resultsClassFilter, setResultsClassFilter] = useState<string>('');
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isProtestModalOpen, setIsProtestModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    if (!id) return;
    try {
      const r = await regattaService.getRegattaById(id);
      setRegatta(r);

      const [regList, fList, resList, docList, protestList] = await Promise.all([
        regattaService.getRegistrations(id),
        regattaService.getLeagueFlights(id),
        regattaService.getResults(id),
        regattaService.getDocuments(id),
        regattaService.getProtests(id),
      ]);

      setRegistrations(regList);
      setFlights(fList);
      setResults(resList);
      setDocuments(docList);
      setProtests(protestList);
    } catch (err) {
      console.error('Error loading regatta details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    const unsub = subscribeToRegattaStore(() => {
      loadAll();
    });
    const poll = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        loadAll();
      }
    }, 1500);
    return () => {
      unsub();
      clearInterval(poll);
    };
  }, [id]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regatta) return;
    const success = verifyRegattaPin(regatta.id, pinInput, regatta);
    if (success) {
      setIsPinModalOpen(false);
      setPinError(false);
      window.location.href = `/rco/${regatta.id}`;
    } else {
      setPinError(true);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500">
        <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p>Loading Regatta Information...</p>
      </div>
    );
  }

  if (!regatta) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500">
        <h2 className="text-xl font-bold text-slate-900 mb-2">Regatta Not Found</h2>
        <Link href="/" className="text-sky-400 hover:underline text-sm">
          Back to Overview
        </Link>
      </div>
    );
  }

  const isOwner = canManageRegatta(regatta);
  const effectiveStatus = getEffectiveRegattaStatus(regatta);
  const isLive = effectiveStatus === 'live';
  const isLeague = regatta.type === 'league';
  const isYardstick = regatta.type === 'yardstick';
  const runningRace = flights.find(f => f.status === 'running');
  const liveClassEntries = Object.entries(regatta.currentRaceInfo?.liveRacesByClass || {}).filter(
    ([, info]) => info && info.raceNumber > 0
  );
  const hasMultiClassesHeader = Boolean(regatta.classes && regatta.classes.length > 1);
  const finishedRacesCount = flights.filter(f => f.status === 'finished').length;
  const allRacesFinished = flights.length > 0 && finishedRacesCount === flights.length;
  // A race is truly "live" only when one is actively running
  const isActuallyLive = liveClassEntries.length > 0 || runningRace != null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Live Spectator Race Ticker Bar */}
      <div className={`border rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        isActuallyLive
          ? 'bg-red-50 border-red-200'
          : allRacesFinished
          ? 'bg-emerald-50 border-emerald-200'
          : 'bg-slate-50 border-slate-200'
      }`}>
        <div className="flex items-center space-x-3">
          {isActuallyLive ? (
            <div className="w-3 h-3 rounded-full bg-red-500 animate-ping shrink-0" />
          ) : (
            <div className={`w-3 h-3 rounded-full shrink-0 ${
              allRacesFinished ? 'bg-emerald-500' : 'bg-slate-400'
            }`} />
          )}
          <div>
            <div className="flex items-center space-x-2">
              <span className={`text-xs font-black uppercase tracking-wider ${
                isActuallyLive ? 'text-red-600' : allRacesFinished ? 'text-emerald-700' : 'text-slate-600'
              }`}>
                {isActuallyLive ? 'LIVE' : allRacesFinished ? 'Event Complete' : 'Regatta Status'}
              </span>
              <span className="text-slate-500">&bull;</span>
              <span className="text-xs text-slate-700 font-medium">
                {liveClassEntries.length > 0
                  ? hasMultiClassesHeader
                    ? `${liveClassEntries
                        .map(([cls, info]) => {
                          const flightNum =
                            info.flightNumber ||
                            (info.flightId ? flights.find((f) => f.id === info.flightId)?.flightNumber : undefined);
                          const raceLabel =
                            isLeague && flightNum
                              ? `Flight ${flightNum} • Race ${info.raceNumber}`
                              : `Race ${info.raceNumber}`;
                          return `${cls === 'ALL' ? 'All Classes' : cls}: ${raceLabel}`;
                        })
                        .join(' • ')} on the water`
                    : (() => {
                        const info = liveClassEntries[0][1];
                        const flightNum =
                          info.flightNumber ||
                          (info.flightId ? flights.find((f) => f.id === info.flightId)?.flightNumber : undefined) ||
                          regatta.currentRaceInfo?.activeFlightNumber;
                        return isLeague && flightNum
                          ? `Flight ${flightNum} • Race ${info.raceNumber} on the water`
                          : `Race ${info.raceNumber} on the water`;
                      })()
                  : runningRace
                  ? `${isLeague && runningRace.flightNumber ? `Flight ${runningRace.flightNumber} • ` : ''}Race ${runningRace.raceNumber} on the water`
                  : allRacesFinished
                  ? `All ${flights.length} races complete`
                  : `${finishedRacesCount} of ${flights.length} races done`}
              </span>
            </div>
            {regatta.currentRaceInfo?.statusNote && (
              <p className="text-xs text-slate-500 mt-0.5">{regatta.currentRaceInfo.statusNote}</p>
            )}
          </div>
        </div>

        {Boolean(regatta.currentRaceInfo?.windSpeedKnots && regatta.currentRaceInfo.windSpeedKnots > 0) && (
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-700">
            <div className="flex items-center space-x-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm">
              <Wind className="w-3.5 h-3.5 text-cyan-600" />
              <span className="font-bold">{regatta.currentRaceInfo?.windSpeedKnots} kn</span>
            </div>
            <div className="flex items-center space-x-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm">
              <Compass className="w-3.5 h-3.5 text-indigo-600" />
              <span className="font-bold">{regatta.currentRaceInfo?.windDirectionDegrees || 0}&deg;</span>
            </div>
            {regatta.currentRaceInfo?.windUpdatedAt && (
              <span className="text-[11px] font-sans text-slate-500 font-normal">
                ({formatWindTimestamp(regatta.currentRaceInfo.windUpdatedAt)})
              </span>
            )}
          </div>
        )}
      </div>

      {/* Regatta Header Banner with Hero Image */}
      <div 
        className="rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden text-white border border-slate-700/60"
        style={{
          backgroundImage: `linear-gradient(to right, rgba(15, 23, 42, 0.94) 0%, rgba(15, 23, 42, 0.88) 55%, rgba(15, 23, 42, 0.72) 100%), url(${regatta.imageUrl?.trim() || 'https://images.unsplash.com/photo-1500930287596-c1ecaa373bb2?auto=format&fit=crop&w=2000&q=80'})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {isLeague ? (
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-md text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>German Sailing League Format</span>
                </span>
              ) : isYardstick ? (
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-md text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Yardstick Handicap</span>
                </span>
              ) : (
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-md text-xs font-bold bg-sky-500/10 text-sky-400 border border-sky-500/30">
                  <Flag className="w-3.5 h-3.5" />
                  <span>One-Design Low-Point Scoring</span>
                </span>
              )}

              {regatta.boatClass && (
                <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white/10 text-white/90 border border-white/20 backdrop-blur-sm">
                  Class: {regatta.boatClass}
                </span>
              )}

              {isLive && (
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                  <span>LIVE EVENT</span>
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {regatta.name}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <div className="flex items-center space-x-1.5">
                <MapPin className="w-4 h-4 text-sky-400" />
                <span>{regatta.location}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <Calendar className="w-4 h-4 text-emerald-400" />
                <span>{formatDateRange(regatta.startDate, regatta.endDate)}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <Users className="w-4 h-4 text-purple-400" />
                <span>{registrations.length} Registered Teams</span>
              </div>
              {regatta.organizerClub && (
                <div className="text-slate-300">
                  Organizer: <strong className="text-white">{regatta.organizerClub}</strong>
                </div>
              )}
              <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-white/10 text-slate-200 border border-white/20">
                <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>
                  {regatta.registrationOpensAt || regatta.registrationDeadline
                    ? `Registration: ${regatta.registrationOpensAt ? formatDateRange(regatta.registrationOpensAt, regatta.registrationDeadline || regatta.startDate) : `until ${new Date(regatta.registrationDeadline!).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`}`
                    : 'Registration open until regatta start'}
                </span>
              </div>
            </div>
          </div>

          {/* Header Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Quick Online Protest Button for Sailors */}
            <button
              onClick={() => setIsProtestModalOpen(true)}
              className="flex items-center space-x-2 px-4 py-3 rounded-2xl bg-red-500/20 hover:bg-red-500/30 text-red-300 font-bold text-xs border border-red-500/40 transition-all shadow-sm backdrop-blur-sm"
            >
              <Scale className="w-4 h-4" />
              <span>File Protest</span>
            </button>

            {/* Print Official Results */}
            <button
              onClick={() => setIsPrintModalOpen(true)}
              className="flex items-center space-x-2 px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition-colors backdrop-blur-sm"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print View</span>
            </button>

            <button
              onClick={() => setIsRegisterOpen(true)}
              className="flex items-center space-x-2 px-4 py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs border border-sky-400 transition-colors shadow-lg shadow-sky-500/20"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register Team</span>
            </button>

            {/* RCO Button */}
            {isOwner ? (
              <Link
                href={`/rco/${regatta.id}`}
                className="flex items-center space-x-2 px-4 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs border border-amber-400 shadow-lg shadow-amber-500/20 transition-all"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Race Management (RCO)</span>
              </Link>
            ) : (
              <button
                onClick={() => setIsPinModalOpen(true)}
                title="Enter Race Officer PIN"
                className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-amber-300 border border-white/20 text-xs font-semibold transition-colors flex items-center space-x-1.5 backdrop-blur-sm"
              >
                <KeyRound className="w-4 h-4" />
                <span className="hidden sm:inline">Race Officer Login</span>
              </button>
            )}
          </div>

        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center space-x-2 border-b border-slate-300 pb-1 overflow-x-auto scrollbar-none">
        {[
          { key: 'overview', label: 'Overview', icon: Waves },
          { key: 'results', label: 'Results & Standings', icon: Trophy },
          ...(isLeague ? [{ key: 'matrix', label: 'Flight Matrix', icon: Grid }] : []),
          { key: 'entries', label: `Registrations (${registrations.length})`, icon: Users },
          { key: 'documents', label: `Notices (${documents.length})`, icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center space-x-2 px-5 py-3 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-sky-600 text-slate-900 shadow-lg shadow-sky-600/30'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (() => {
        const hasMultiClasses = Boolean(regatta.classes && regatta.classes.length > 1);
        const selectedOverviewClsObj = overviewClassFilter !== 'all'
          ? regatta.classes?.find((c) => c.name === overviewClassFilter)
          : undefined;
        const activeCourseCfg = selectedOverviewClsObj?.courseSettings || (overviewClassFilter === 'all' ? regatta : undefined);
        const formatCourseType = (ct?: string) => {
          if (!ct) return 'n/a';
          if (ct === 'windward_leeward') return 'Windward-Leeward';
          if (ct === 'triangle') return 'Triangle';
          if (ct === 'trapezoid') return 'Trapezoid';
          if (ct === 'coastal') return 'Coastal';
          return ct;
        };
        const formatGateType = (gt?: string) => {
          if (!gt) return 'n/a';
          return gt === 'gate' ? 'Finish Gate' : 'Single Mark';
        };

        const resolveTargetFlight = (clsKey?: string, fp?: FlagpoleState) => {
          const classLive = clsKey
            ? regatta.currentRaceInfo?.liveRacesByClass?.[clsKey]
            : regatta.currentRaceInfo?.liveRacesByClass?.ALL;
          if (isLeague) {
            return (
              (fp?.activeFlightId ? flights.find((f) => f.id === fp.activeFlightId) : undefined) ||
              (classLive?.flightId ? flights.find((f) => f.id === classLive.flightId) : undefined) ||
              (fp?.activeFlightNumber && fp?.activeRaceNumber
                ? flights.find(
                    (f) => f.flightNumber === fp.activeFlightNumber && f.raceNumber === fp.activeRaceNumber
                  )
                : undefined) ||
              (classLive?.flightNumber && classLive?.raceNumber
                ? flights.find(
                    (f) => f.flightNumber === classLive.flightNumber && f.raceNumber === classLive.raceNumber
                  )
                : undefined) ||
              (regatta.currentRaceInfo?.activeFlightId
                ? flights.find((f) => f.id === regatta.currentRaceInfo?.activeFlightId)
                : undefined) ||
              (regatta.currentRaceInfo?.activeFlightNumber && regatta.currentRaceInfo?.activeRaceNumber
                ? flights.find(
                    (f) =>
                      f.flightNumber === regatta.currentRaceInfo?.activeFlightNumber &&
                      f.raceNumber === regatta.currentRaceInfo?.activeRaceNumber
                  )
                : undefined) ||
              flights.find((f) => f.status === 'running')
            );
          }
          return (
            (fp?.activeFlightId ? flights.find((f) => f.id === fp.activeFlightId) : undefined) ||
            (classLive?.flightId ? flights.find((f) => f.id === classLive.flightId) : undefined) ||
            (fp?.activeRaceNumber ? flights.find((f) => f.raceNumber === fp.activeRaceNumber) : undefined) ||
            (classLive?.raceNumber ? flights.find((f) => f.raceNumber === classLive.raceNumber) : undefined) ||
            flights.find((f) => f.status === 'running') ||
            flights[0]
          );
        };

        const enrichFlagpoleForDisplay = (clsKey: string | undefined, fp: FlagpoleState): FlagpoleState => {
          const matchedFlight = resolveTargetFlight(clsKey, fp);
          const classLive = clsKey
            ? regatta.currentRaceInfo?.liveRacesByClass?.[clsKey]
            : regatta.currentRaceInfo?.liveRacesByClass?.ALL;
          return {
            ...fp,
            activeClassName: fp.activeClassName || (clsKey && clsKey !== 'ALL' ? clsKey : undefined),
            activeFlightId: isLeague ? fp.activeFlightId || matchedFlight?.id : fp.activeFlightId,
            activeFlightNumber: isLeague
              ? fp.activeFlightNumber || classLive?.flightNumber || matchedFlight?.flightNumber
              : fp.activeFlightNumber,
          };
        };

        const getProvisionalResults = (clsKey?: string, fp?: FlagpoleState) => {
          const targetFlight = resolveTargetFlight(clsKey, fp);
          if (!targetFlight) return [];
          const isClassFiltered = Boolean(clsKey && clsKey !== 'ALL');
          const classRegs = isClassFiltered
            ? registrations.filter((r) => r.boatClass === clsKey)
            : registrations;
          const allowedIds = new Set(classRegs.map((r) => r.id));
          const raceRes = results
            .filter(
              (r) =>
                r.raceId === targetFlight.id &&
                (!isClassFiltered || allowedIds.has(r.teamId)) &&
                (r.finishPosition !== null || (r.status && r.status !== 'OK'))
            )
            .sort((a, b) => (a.finishPosition ?? 999) - (b.finishPosition ?? 999));
          // Show the latest 3 recorded placements (most recent finish positions)
          const latest3 = raceRes.slice(-3).reverse();
          return latest3.map((res) => {
            const reg = registrations.find((t) => t.id === res.teamId);
            return {
              rankLabel: res.finishPosition !== null ? `${res.finishPosition}.` : res.status,
              sailOrBoat: regatta.type === 'league' ? (reg?.clubShort || 'TEAM') : (reg?.sailNumber || reg?.clubShort || '-'),
              teamName: reg?.teamName || reg?.skipperName || 'Boat',
            };
          });
        };

        const byClass = regatta.currentRaceInfo?.flagpolesByClass;
        const isActiveFp = (fp?: any) =>
          Boolean(
            fp &&
              (fp.topFlag ||
                fp.bottomFlag ||
                fp.rightTopFlag ||
                fp.rightBottomFlag ||
                fp.isStartSequence ||
                fp.raceStartedAt ||
                (fp.countdownSeconds && fp.countdownSeconds > 0))
          );
        const allActiveEntries = byClass
          ? Object.entries(byClass).filter(([, fp]) => isActiveFp(fp))
          : [];
        const visibleFlagpoleEntries = overviewClassFilter !== 'all'
          ? allActiveEntries.filter(([clsKey]) => clsKey === overviewClassFilter)
          : allActiveEntries;

        return (
        <div className="space-y-8">
          {/* Class Selector on Overview for multi-class regattas */}
          {hasMultiClasses && (
            <div className="flex items-center space-x-2 bg-white border border-slate-200 rounded-2xl p-3 shadow-sm overflow-x-auto">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider shrink-0">Class:</span>
              <button
                type="button"
                onClick={() => setOverviewClassFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  overviewClassFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                All Classes ({registrations.length})
              </button>
              {regatta.classes!.map((cls, i) => {
                const isSelected = overviewClassFilter === cls.name;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setOverviewClassFilter(cls.name)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                      isSelected
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    {cls.name} ({registrations.filter((r) => r.boatClass === cls.name).length})
                  </button>
                );
              })}
            </div>
          )}

          {/* Signalmast(e) (Digital Flagpoles) + Course Settings (when Alle Klassen) */}
          <div className="space-y-4">
            {visibleFlagpoleEntries.length > 0 ? (
              <div className={visibleFlagpoleEntries.length > 1 ? 'grid grid-cols-1 lg:grid-cols-2 gap-6' : 'space-y-4'}>
                {visibleFlagpoleEntries.map(([clsKey, fp]) => {
                  const fpClsObj =
                    clsKey !== 'ALL'
                      ? regatta.classes?.find((c) => c.name === clsKey)
                      : regatta.classes?.length === 1
                      ? regatta.classes[0]
                      : undefined;
                  const fpCourse =
                    fpClsObj?.courseSettings ||
                    (clsKey === 'ALL' || regatta.classes?.length === 1 ? regatta : {});
                  const enrichedFp = enrichFlagpoleForDisplay(clsKey, fp);
                  return (
                    <DigitalFlagpole
                      key={clsKey}
                      flagpole={enrichedFp}
                      mode="display"
                      provisionalResults={getProvisionalResults(clsKey, enrichedFp)}
                      courseSettings={fpCourse}
                      onViewAllResults={() => {
                        if (clsKey !== 'ALL') setResultsClassFilter(clsKey);
                        setActiveTab('results');
                      }}
                    />
                  );
                })}
              </div>
            ) : (overviewClassFilter === 'all' && isActiveFp(regatta.currentRaceInfo?.flagpole)) ? (() => {
              const enrichedFp = enrichFlagpoleForDisplay(undefined, regatta.currentRaceInfo!.flagpole!);
              return (
                <DigitalFlagpole
                  flagpole={enrichedFp}
                  mode="display"
                  provisionalResults={getProvisionalResults(undefined, enrichedFp)}
                  courseSettings={regatta}
                  onViewAllResults={() => setActiveTab('results')}
                />
              );
            })() : null}

            {/* Course Settings fallback bar when no flagpole is active yet */}
            {visibleFlagpoleEntries.length === 0 && !(overviewClassFilter === 'all' && isActiveFp(regatta.currentRaceInfo?.flagpole)) && overviewClassFilter === 'all' && (
              <div className="bg-white border border-slate-300 rounded-2xl p-5 shadow-md flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="font-bold text-slate-500 uppercase tracking-wider">Course Settings</div>
                <div className="flex flex-wrap items-center gap-6 text-slate-700">
                  <div>
                    <span className="text-slate-500 mr-1.5">Course:</span>
                    <span className="font-bold text-slate-900">{formatCourseType(regatta.courseType)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 mr-1.5">Course Length:</span>
                    <span className="font-bold text-slate-900">{regatta.courseLengthNm ? `${regatta.courseLengthNm} nm` : 'n/a'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 mr-1.5">Laps:</span>
                    <span className="font-bold text-slate-900">{regatta.laps ?? 'n/a'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 mr-1.5">Finish:</span>
                    <span className="font-bold text-slate-900">{formatGateType(regatta.gateType)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Info Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-xl space-y-3 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Venue &amp; Address</h3>
                <div className="space-y-2 text-sm text-slate-700">
                  <div className="flex items-start space-x-2">
                    <MapPin className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900">{regatta.organizerClub || regatta.location}</p>
                      <p className="text-xs text-slate-600 mt-1">
                        {regatta.address ? regatta.address : regatta.location}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="pt-2">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(regatta.address ? `${regatta.address}, ${regatta.location}` : regatta.location)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Open in Google Maps &rarr;</span>
                </a>
              </div>
            </div>

            <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-xl space-y-3">
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                {overviewClassFilter !== 'all' ? `Course & Conditions (${overviewClassFilter})` : 'Wind & Conditions'}
              </h3>
              <div className="space-y-2 text-sm text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-500">Location:</span>
                  <span className="font-semibold text-slate-900">{regatta.location}</span>
                </div>
                <div className="flex justify-between items-start">
                  <span className="text-slate-500">Wind:</span>
                  <div className="text-right">
                    <span className="font-semibold text-cyan-600 block">
                      {regatta.currentRaceInfo?.windSpeedKnots && regatta.currentRaceInfo.windSpeedKnots > 0
                        ? `${regatta.currentRaceInfo.windSpeedKnots} kn (${regatta.currentRaceInfo.windDirectionDegrees !== undefined ? `${regatta.currentRaceInfo.windDirectionDegrees}°` : 'n/a'})`
                        : 'n/a'}
                    </span>
                    {regatta.currentRaceInfo?.windUpdatedAt && (
                      <span className="text-[11px] text-slate-400 font-normal block mt-0.5">
                        Updated: {formatWindTimestamp(regatta.currentRaceInfo.windUpdatedAt)}
                      </span>
                    )}
                  </div>
                </div>
                {overviewClassFilter !== 'all' && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Course Type:</span>
                      <span className="font-semibold text-slate-900">{formatCourseType(activeCourseCfg?.courseType)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Course Length:</span>
                      <span className="font-semibold text-slate-900">
                        {activeCourseCfg?.courseLengthNm ? `${activeCourseCfg.courseLengthNm} nm` : 'n/a'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Laps:</span>
                      <span className="font-semibold text-slate-900">{activeCourseCfg?.laps ?? 'n/a'}</span>
                    </div>
                    {selectedOverviewClsObj && (
                      <div className="flex justify-between pt-1 border-t border-slate-100">
                        <span className="text-slate-500">Planned Races:</span>
                        <span className="font-semibold text-slate-900">{selectedOverviewClsObj.totalRacesPlanned ?? 'n/a'}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Jury &amp; Protests</h3>
                <p className="text-xs text-slate-600">
                  {regatta.allowProtests !== false
                    ? 'Participants can submit protests online. Hearing times will be posted on the notice board.'
                    : 'Online protest submission is currently disabled for this regatta.'}
                </p>
              </div>

              {regatta.allowProtests !== false ? (
                <button
                  onClick={() => setIsProtestModalOpen(true)}
                  className="mt-4 flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-700 border border-red-500/30 text-xs font-bold transition-all"
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>File Protest</span>
                </button>
              ) : (
                <div className="mt-4 py-2 px-3 rounded-xl bg-slate-100 text-slate-500 text-xs font-semibold text-center border border-slate-200">
                  Protests closed / disabled
                </div>
              )}
            </div>

          </div>

          {/* Notice Board Snapshot */}
          <NoticeBoard
            regattaId={regatta.id}
            documents={documents}
            onDocumentAdded={loadAll}
            canManage={false}
            protests={protests}
          />
        </div>
        );
      })()}

      {/* TAB 2: RESULTS */}
      {activeTab === 'results' && (() => {
        const hasMultipleClasses = Boolean(regatta.classes && regatta.classes.length > 1);
        const activeResultClass = hasMultipleClasses
          ? (resultsClassFilter && regatta.classes!.some((c) => c.name === resultsClassFilter)
              ? resultsClassFilter
              : regatta.classes![0].name)
          : (regatta.classes?.[0]?.name || regatta.boatClass);
        const classFilteredTeams = hasMultipleClasses
          ? registrations.filter((r) => r.boatClass === activeResultClass)
          : registrations;
        const classConfig = regatta.classes?.find((c) => c.name === activeResultClass);
        const classPlannedFlights = regatta.type !== 'league' && classConfig?.totalRacesPlanned
          ? flights.filter((f) => f.raceNumber <= classConfig.totalRacesPlanned!)
          : flights;
        const effectiveDiscardRule = classConfig?.discardRule || regatta.discardRule;

        return (
          <div className="space-y-4">
            {hasMultipleClasses && (
              <div className="flex items-center space-x-2 bg-white border border-slate-200 rounded-2xl p-3 shadow-sm overflow-x-auto">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider shrink-0">Class:</span>
                {regatta.classes!.map((cls, i) => {
                  const isSelected = activeResultClass === cls.name;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setResultsClassFilter(cls.name)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                        isSelected
                          ? 'bg-sky-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      {cls.name} ({registrations.filter((r) => r.boatClass === cls.name).length})
                    </button>
                  );
                })}
              </div>
            )}
            <ResultsTable
              teams={classFilteredTeams}
              flights={classPlannedFlights}
              results={results}
              regattaType={regatta.type}
              discardRule={effectiveDiscardRule}
              regatta={regatta}
              selectedClass={activeResultClass}
            />
          </div>
        );
      })()}

      {/* TAB 3: ENTRY LIST */}
      {activeTab === 'entries' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <h2 className="text-xl font-bold text-slate-900">Registered Teams &amp; Participants</h2>
              {regatta.classes && regatta.classes.length > 1 && (
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-sky-500"
                >
                  <option value="all">All Classes ({registrations.length})</option>
                  {regatta.classes.map((cls, i) => (
                    <option key={i} value={cls.name}>
                      {cls.name} ({registrations.filter((r) => r.boatClass === cls.name).length})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              onClick={() => setIsRegisterOpen(true)}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-slate-900 text-xs font-bold shadow-lg shadow-sky-600/30 transition-all self-start sm:self-auto"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register New Team</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(classFilter === 'all' ? registrations : registrations.filter((r) => r.boatClass === classFilter)).map((team, idx) => (
              <div
                key={team.id}
                className="bg-white border border-slate-300 rounded-2xl p-5 shadow-xl flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="w-7 h-7 rounded-xl bg-slate-100 text-slate-600 font-bold text-xs flex items-center justify-center font-mono">
                      #{idx + 1}
                    </span>
                    <span
                      className="w-4 h-4 rounded-full shadow-sm"
                      style={{ backgroundColor: team.colorHex }}
                      title="Team Color"
                    />
                  </div>

                  <h3 className="font-extrabold text-base text-slate-900">{team.teamName}</h3>
                  <div className="text-xs text-sky-400 font-medium mb-3">{team.club} ({team.clubShort})</div>

                  <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-300/80 pt-3">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Skipper:</span>
                      <span className="font-semibold text-slate-900">{team.skipperName}</span>
                    </div>
                    {!isLeague && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Sail Number:</span>
                        <span className="font-mono text-slate-600">{team.sailNumber || '-'}</span>
                      </div>
                    )}
                    {isYardstick && team.yardstick && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Yardstick Rating:</span>
                        <span className="font-mono font-bold text-indigo-400">{team.yardstick}</span>
                      </div>
                    )}
                  </div>

                  {team.crewMembers && team.crewMembers.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-300/80">
                      <span className="text-[11px] text-slate-500 block mb-1">Crew:</span>
                      <div className="flex flex-wrap gap-1">
                        {team.crewMembers.map((c, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md bg-slate-50 text-slate-600 text-[10px] border border-slate-300"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: FLIGHT MATRIX (League Only, Read-Only & Short Codes Only) */}
      {isLeague && activeTab === 'matrix' && (
        <div className="space-y-4">
          <FlightRotationMatrix
            flights={flights}
            teams={registrations}
            boatsPerRace={regatta.boatsPerRace || 6}
            totalFlightsPlanned={regatta.currentRaceInfo?.totalFlightsPlanned}
            currentFlightId={regatta.currentRaceInfo?.activeFlightId || null}
            readOnly
          />
        </div>
      )}

      {/* TAB 4: NOTICE BOARD */}
      {activeTab === 'documents' && (
        <NoticeBoard
          regattaId={regatta.id}
          documents={documents}
          onDocumentAdded={loadAll}
          canManage={false}
          protests={protests}
          flagpole={regatta?.currentRaceInfo?.flagpole}
          flagpolesByClass={regatta?.currentRaceInfo?.flagpolesByClass}
        />
      )}

      {/* Registration Modal */}
      <RegistrationModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        regattaId={regatta.id}
        regattaName={regatta.name}
        onSuccess={loadAll}
        registrationDeadline={regatta.registrationDeadline}
        entryFeeEur={regatta.entryFeeEur}
        paymentInfo={regatta.paymentInfo}
        boatClass={regatta.boatClass}
        classes={regatta.classes}
        regattaType={regatta.type}
        allowProtests={regatta.allowProtests}
      />

      {/* Competitor Protest Modal */}
      <CompetitorProtestModal
        isOpen={isProtestModalOpen}
        onClose={() => setIsProtestModalOpen(false)}
        regattaId={regatta.id}
        regattaName={regatta.name}
        registrations={registrations}
        flights={flights}
        isLeague={isLeague}
        onSuccess={loadAll}
      />

      {/* Printable Modal */}
      <PrintableResultsModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        regatta={regatta}
        registrations={registrations}
        flights={flights}
        results={results}
      />

      {/* PIN Verification Modal */}
      {isPinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white border border-slate-300 rounded-3xl w-full max-w-sm p-6 shadow-2xl text-slate-900 relative">
            <button
              onClick={() => setIsPinModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-500 hover:text-slate-900"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-2.5 mb-4">
              <KeyRound className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-slate-900">Enter Race Officer PIN</h3>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              Enter the Race Officer PIN for this regatta to access the RCO panel.
            </p>

            <form onSubmit={handlePinSubmit} className="space-y-4">
              <input
                type="password"
                required
                placeholder="Enter PIN"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError(false);
                }}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-center font-mono tracking-widest text-slate-900 focus:outline-none focus:border-amber-500"
              />

              {pinError && (
                <div className="text-xs text-red-400 font-semibold text-center">
                  Invalid PIN. Please try again.
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg transition-all"
              >
                Unlock RCO Panel
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default function RegattaDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500">
          <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p>Loading Regatta Information...</p>
        </div>
      }
    >
      <RegattaDetailContent />
    </Suspense>
  );
}

