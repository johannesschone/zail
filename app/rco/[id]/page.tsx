'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Regatta,
  Registration,
  LeagueFlight,
  RaceResult,
  DiscardRule,
  RegattaDocument,
  FlagpoleState
} from '@/lib/types';
import {
  regattaService,
  subscribeToRegattaStore
} from '@/lib/supabase/service';
import DigitalFlagpole from '@/components/DigitalFlagpole';
import { useAuth } from '@/lib/auth/auth-context';
import {
  ShieldAlert,
  ArrowLeft,
  Radio,
  Flag,
  Trophy,
  Grid,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
  ExternalLink,
  Layers,
  Users,
  Scale,
  Calculator,
  Wind,
  Printer,
  Sliders,
  FileText,
  Settings,
  Trash2
} from 'lucide-react';
import StartSequenceTimer from '@/components/rco/StartSequenceTimer';
import CourseSettings from '@/components/rco/CourseSettings';
import LivePenaltyManager from '@/components/rco/LivePenaltyManager';
import FinishRecorder from '@/components/rco/FinishRecorder';
import YardstickFinishRecorder from '@/components/rco/YardstickFinishRecorder';
import CheckInDesk from '@/components/rco/CheckInDesk';
import ProtestHearingDesk from '@/components/rco/ProtestHearingDesk';
import FlightRotationMatrix from '@/components/rco/FlightRotationMatrix';
import DocumentDesk from '@/components/rco/DocumentDesk';
import LoginModal from '@/components/LoginModal';
import PrintableResultsModal from '@/components/PrintableResultsModal';
import RegattaSettingsModal from '@/components/rco/RegattaSettingsModal';

export default function RcoRaceControlPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const { user, canManageRegatta, verifyRegattaPin } = useAuth();

  const [regatta, setRegatta] = useState<Regatta | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [flights, setFlights] = useState<LeagueFlight[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [documents, setDocuments] = useState<RegattaDocument[]>([]);
  const [currentFlightId, setCurrentFlightId] = useState<string | null>(null);
  const currentFlightIdRef = React.useRef<string | null>(null);
  const hasSetInitialFlightRef = React.useRef(false);

  // Keep ref in sync with state so loadData always sees the latest value
  React.useEffect(() => { currentFlightIdRef.current = currentFlightId; }, [currentFlightId]);
  const [activeTab, setActiveTab] = useState<'checkin' | 'control' | 'finish' | 'jury' | 'documents' | 'rotations'>('checkin');
  const [loading, setLoading] = useState(true);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeletingRegatta, setIsDeletingRegatta] = useState(false);

  // Live broadcast status inputs
  const [windKnots, setWindKnots] = useState<string>('');
  const [windDir, setWindDir] = useState<string>('');
  const [statusNote, setStatusNote] = useState<string>('');

  // Discard settings state
  const [discardFirstAt, setDiscardFirstAt] = useState<string>('');
  const [discardSecondAt, setDiscardSecondAt] = useState<string>('');
  const [discardSaving, setDiscardSaving] = useState(false);
  const [discardSavedToast, setDiscardSavedToast] = useState(false);
  const [broadcastToast, setBroadcastToast] = useState<string | null>(null);

  // Active boat class filter
  const [selectedClass, setSelectedClass] = useState<string>('all');

  const regattaClasses = useMemo(() => {
    if (regatta?.classes && regatta.classes.length > 0) return regatta.classes;
    if (regatta?.boatClass) return [{ name: regatta.boatClass }];
    return [];
  }, [regatta]);

  const hasMultipleClasses = regattaClasses.length > 1;

  const filteredRegistrations = useMemo(() => {
    if (selectedClass === 'all') return registrations;
    return registrations.filter((r) => r.boatClass === selectedClass);
  }, [registrations, selectedClass]);

  const selectedClassPlannedRaces = useMemo(() => {
    if (selectedClass === 'all') return undefined;
    const clsCfg = regattaClasses.find((c) => c.name === selectedClass) as { name: string; totalRacesPlanned?: number } | undefined;
    return clsCfg?.totalRacesPlanned;
  }, [selectedClass, regattaClasses]);

  const visibleFlights = useMemo(() => {
    if (regatta?.type === 'league' || !selectedClassPlannedRaces) return flights;
    return flights.filter((f) => f.raceNumber <= selectedClassPlannedRaces);
  }, [flights, regatta?.type, selectedClassPlannedRaces]);

  // PIN Access state
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  const loadData = async () => {
    if (!id) return;
    try {
      const r = await regattaService.getRegattaById(id);
      setRegatta(r);
      if (r?.currentRaceInfo) {
        setWindKnots(
          r.currentRaceInfo.windSpeedKnots !== undefined && r.currentRaceInfo.windSpeedKnots > 0
            ? String(r.currentRaceInfo.windSpeedKnots)
            : ''
        );
        setWindDir(
          r.currentRaceInfo.windDirectionDegrees !== undefined
            ? String(r.currentRaceInfo.windDirectionDegrees)
            : ''
        );
        setStatusNote(r.currentRaceInfo.statusNote || '');
      }

      if (r?.discardRule?.enabled) {
        setDiscardFirstAt(r.discardRule.racesForFirstDiscard < 9999 ? String(r.discardRule.racesForFirstDiscard) : '');
        setDiscardSecondAt(r.discardRule.racesForSecondDiscard < 9999 ? String(r.discardRule.racesForSecondDiscard) : '');
      } else if (r) {
        setDiscardFirstAt('');
        setDiscardSecondAt('');
      }

      const [regs, fList, resList, docList] = await Promise.all([
        regattaService.getRegistrations(id),
        regattaService.getLeagueFlights(id),
        regattaService.getResults(id),
        regattaService.getDocuments(id),
      ]);
      setRegistrations(regs);
      setFlights(fList);
      // Ensure current flight ID is still valid after flight list changes
      const currentValidId = currentFlightIdRef.current;
      if (!hasSetInitialFlightRef.current && fList.length > 0) {
        hasSetInitialFlightRef.current = true;
        const running = fList.find((f) => f.status === 'running') || fList[0];
        setCurrentFlightId(running.id);
        currentFlightIdRef.current = running.id;
      } else if (!currentValidId || !fList.some((f) => f.id === currentValidId)) {
        const newCurrent = fList[0]?.id || null;
        setCurrentFlightId(newCurrent);
        currentFlightIdRef.current = newCurrent;
      }
      setResults(resList);
      setDocuments(docList);

      // Auto-end live display if all boats have finished in the active race
      if (r?.currentRaceInfo?.activeRaceNumber || r?.currentRaceInfo?.activeFlightId) {
        const isLeagueRegatta = r.type === 'league';
        const activeFlight = r.currentRaceInfo.activeFlightId
          ? fList.find((f) => f.id === r.currentRaceInfo!.activeFlightId)
          : isLeagueRegatta && r.currentRaceInfo.activeFlightNumber
          ? fList.find(
              (f) =>
                f.flightNumber === r.currentRaceInfo!.activeFlightNumber &&
                f.raceNumber === r.currentRaceInfo!.activeRaceNumber
            )
          : !isLeagueRegatta
          ? fList.find((f) => f.raceNumber === r.currentRaceInfo!.activeRaceNumber)
          : undefined;
        if (activeFlight && activeFlight.mappings && activeFlight.mappings.length > 0) {
          const flightResults = resList.filter((res) => res.raceId === activeFlight.id);
          const allBoatsFinished = activeFlight.mappings.every((m) =>
            flightResults.some(
              (res) => res.teamId === m.teamId && (res.finishPosition !== null || (res.status && res.status !== 'OK'))
            )
          );
          if (allBoatsFinished) {
            const nextLiveByClass = { ...(r.currentRaceInfo.liveRacesByClass || {}) };
            for (const [clsKey, info] of Object.entries(nextLiveByClass)) {
              if (info?.flightId === activeFlight.id) {
                delete nextLiveByClass[clsKey];
              }
            }
            await regattaService.updateRegatta(id, {
              currentRaceInfo: {
                ...r.currentRaceInfo,
                liveRacesByClass: nextLiveByClass,
                activeRaceNumber: 0,
                activeFlightNumber: undefined,
                activeFlightId: undefined,
              },
            });
          }
        }
      }
    } catch (err) {
      console.error('Error loading RCO data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = subscribeToRegattaStore(() => {
      loadData();
    });
    const poll = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        loadData();
      }
    }, 3000);
    return () => {
      unsub();
      clearInterval(poll);
    };
  }, [id]);

  const isAuthorized = canManageRegatta(regatta);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regatta) return;
    const success = verifyRegattaPin(regatta.id, pinInput, regatta);
    if (!success) {
      setPinError(true);
    } else {
      setPinError(false);
    }
  };

  const currentFlight = flights.find((f) => f.id === currentFlightId) || flights[0] || null;
  const activeClassKey = selectedClass !== 'all' ? selectedClass : (regattaClasses.length === 1 ? regattaClasses[0].name : 'ALL');

  const handleSetLiveRace = async () => {
    if (!regatta || !currentFlight) return;
    // Set current flight to 'running' (if not already finished)
    if (currentFlight.status !== 'finished') {
      await regattaService.updateFlightStatus(currentFlight.id, 'running');
    }
    const existingLiveByClass = { ...(regatta.currentRaceInfo?.liveRacesByClass || {}) };
    existingLiveByClass[activeClassKey] = {
      raceNumber: currentFlight.raceNumber,
      flightNumber: currentFlight.flightNumber,
      flightId: currentFlight.id,
    };

    await regattaService.updateRegatta(regatta.id, {
      status: 'live',
      currentRaceInfo: {
        activeRaceNumber: currentFlight.raceNumber,
        activeFlightNumber: currentFlight.flightNumber,
        activeFlightId: currentFlight.id,
        activeClassName: selectedClass !== 'all' ? selectedClass : (regattaClasses.length === 1 ? regattaClasses[0].name : undefined),
        liveRacesByClass: existingLiveByClass,
        totalRacesPlanned: flights.length,
        windSpeedKnots: windKnots.trim() ? Number(windKnots) : undefined,
        windDirectionDegrees: windDir.trim() ? Number(windDir) : undefined,
        statusNote: statusNote || (isLeague ? `Flight ${currentFlight.flightNumber} Race ${currentFlight.raceNumber} active` : `Race ${currentFlight.raceNumber} active`),
      },
    });
    await loadData();
  };

  const handleStopLiveRace = async () => {
    if (!regatta) return;
    const nextLiveByClass = { ...(regatta.currentRaceInfo?.liveRacesByClass || {}) };
    const stoppedInfo = nextLiveByClass[activeClassKey];
    delete nextLiveByClass[activeClassKey];

    // Revert any running flight for this class back to pending (keep finished flights as finished)
    for (const fl of flights) {
      if (fl.status === 'running' && (!stoppedInfo || stoppedInfo.flightId === fl.id || stoppedInfo.raceNumber === fl.raceNumber || Object.keys(nextLiveByClass).length === 0)) {
        await regattaService.updateFlightStatus(fl.id, 'pending');
      }
    }

    const remainingLive = Object.values(nextLiveByClass);
    const hasRemainingLive = remainingLive.length > 0;

    await regattaService.updateRegatta(regatta.id, {
      status: regatta.status === 'completed' ? 'completed' : (hasRemainingLive ? 'live' : 'upcoming'),
      currentRaceInfo: {
        ...regatta.currentRaceInfo,
        totalRacesPlanned: regatta.currentRaceInfo?.totalRacesPlanned || flights.length,
        liveRacesByClass: nextLiveByClass,
        activeRaceNumber: hasRemainingLive ? remainingLive[0].raceNumber : 0,
        activeFlightNumber: undefined,
        activeFlightId: hasRemainingLive ? remainingLive[0].flightId : undefined,
        statusNote: hasRemainingLive ? regatta.currentRaceInfo?.statusNote : 'No active race',
      },
    });
    await loadData();
  };

  const handleStartRace = async () => {
    if (!currentFlight) return;
    await handleSetLiveRace();
  };

  const handleAdvanceToNext = async (nextId: string, prevId?: string) => {
    setCurrentFlightId(nextId);
    currentFlightIdRef.current = nextId;

    if (!regatta || !prevId) return;
    const prevFlight = flights.find((f) => f.id === prevId);
    const liveByClass = regatta.currentRaceInfo?.liveRacesByClass || {};
    const classLive = liveByClass[activeClassKey];
    const wasPrevLive =
      prevFlight?.status === 'running' ||
      classLive?.flightId === prevId ||
      (!isLeague && Boolean(prevFlight && classLive?.raceNumber === prevFlight.raceNumber)) ||
      (isLeague &&
        Boolean(
          prevFlight &&
            classLive?.flightNumber === prevFlight.flightNumber &&
            classLive?.raceNumber === prevFlight.raceNumber
        )) ||
      regatta.currentRaceInfo?.activeFlightId === prevId ||
      (!isLeague &&
        Boolean(
          prevFlight &&
            regatta.currentRaceInfo?.activeRaceNumber === prevFlight.raceNumber &&
            regatta.currentRaceInfo.activeRaceNumber > 0
        ));

    if (wasPrevLive) {
      const nextLiveByClass = { ...liveByClass };
      delete nextLiveByClass[activeClassKey];
      const remaining = Object.values(nextLiveByClass);
      const hasRemaining = remaining.length > 0;

      if (prevFlight && prevFlight.status === 'running') {
        await regattaService.updateFlightStatus(prevFlight.id, 'pending');
      }

      await regattaService.updateRegatta(regatta.id, {
        status: regatta.status === 'completed' ? 'completed' : (hasRemaining ? 'live' : 'upcoming'),
        currentRaceInfo: {
          ...regatta.currentRaceInfo,
          totalRacesPlanned: regatta.currentRaceInfo?.totalRacesPlanned || flights.length,
          liveRacesByClass: nextLiveByClass,
          activeRaceNumber: hasRemaining ? remaining[0].raceNumber : 0,
          activeFlightNumber: hasRemaining ? remaining[0].flightNumber : undefined,
          activeFlightId: hasRemaining ? remaining[0].flightId : undefined,
        },
      });
      await loadData();
    }
  };

  // Sync discard inputs whenever selectedClass or regatta changes
  useEffect(() => {
    if (!regatta) return;
    const clsRule =
      selectedClass !== 'all'
        ? regatta.classes?.find((c) => c.name === selectedClass)?.discardRule
        : regatta.discardRule;
    const activeRule = clsRule || regatta.discardRule;
    if (activeRule?.enabled) {
      setDiscardFirstAt(activeRule.racesForFirstDiscard < 9999 ? String(activeRule.racesForFirstDiscard) : '');
      setDiscardSecondAt(activeRule.racesForSecondDiscard < 9999 ? String(activeRule.racesForSecondDiscard) : '');
    } else {
      setDiscardFirstAt('');
      setDiscardSecondAt('');
    }
  }, [selectedClass, regatta?.id]);

  const handleSaveDiscards = async () => {
    if (!regatta) return;
    setDiscardSaving(true);
    try {
      const firstAt = parseInt(discardFirstAt, 10);
      const secondAt = parseInt(discardSecondAt, 10);
      const enabled = !isNaN(firstAt) && firstAt > 0;
      const updatedRule: DiscardRule = {
        racesForFirstDiscard: enabled ? firstAt : 99999,
        racesForSecondDiscard: enabled && !isNaN(secondAt) && secondAt > firstAt ? secondAt : 99999,
        enabled,
      };
      if (selectedClass !== 'all' && regatta.classes && regatta.classes.length > 0) {
        const updatedClasses = regatta.classes.map((c) =>
          c.name === selectedClass ? { ...c, discardRule: updatedRule } : c
        );
        const isSingleClass = updatedClasses.length === 1;
        await regattaService.updateRegatta(regatta.id, {
          classes: updatedClasses,
          ...(isSingleClass ? { discardRule: updatedRule } : {}),
          currentRaceInfo: {
            ...(regatta.currentRaceInfo || { activeRaceNumber: 1, totalRacesPlanned: flights.length }),
            classes: updatedClasses,
          },
        });
      } else {
        await regattaService.updateRegatta(regatta.id, {
          discardRule: updatedRule,
        });
      }
      setDiscardSavedToast(true);
      setTimeout(() => setDiscardSavedToast(false), 3000);
      await loadData();
    } catch (err) {
      console.error('Failed to update discard rules:', err);
    } finally {
      setDiscardSaving(false);
    }
  };

  const handleUpdateBroadcastStatus = async () => {
    if (!regatta) return;
    const nowIso = new Date().toISOString();
    await regattaService.updateRegatta(regatta.id, {
      currentRaceInfo: {
        ...(regatta.currentRaceInfo || {}),
        activeRaceNumber: currentFlight?.raceNumber || 1,
        totalRacesPlanned: flights.length,
        windSpeedKnots: windKnots.trim() ? Number(windKnots) : undefined,
        windDirectionDegrees: windDir.trim() ? Number(windDir) : undefined,
        windUpdatedAt: nowIso,
        statusNote: statusNote || `Race ${currentFlight?.raceNumber} active`,
      },
    });
    setBroadcastToast('Live status & wind conditions updated!');
    setTimeout(() => {
      setBroadcastToast(null);
    }, 3500);
  };

  const handleUpdateFlagpole = async (newFlagpole: FlagpoleState, silent: boolean = false) => {
    if (!regatta) return;
    const enrichedFlagpole: FlagpoleState = {
      ...newFlagpole,
      activeClassName: newFlagpole.activeClassName || (selectedClass !== 'all' ? selectedClass : (regattaClasses.length === 1 ? regattaClasses[0].name : undefined)),
    };
    await regattaService.updateRegatta(regatta.id, {
      currentRaceInfo: {
        activeRaceNumber: regatta.currentRaceInfo?.activeRaceNumber || 1,
        totalRacesPlanned: regatta.currentRaceInfo?.totalRacesPlanned || flights.length,
        activeClassName: enrichedFlagpole.activeClassName || regatta.currentRaceInfo?.activeClassName,
        flagpole: enrichedFlagpole,
        flagpolesByClass: {
          [activeClassKey]: enrichedFlagpole,
        },
      },
    });
    if (!silent && !newFlagpole.isStartSequence) {
      setBroadcastToast(newFlagpole.topFlag ? `Signal flag ${newFlagpole.topFlag} hoisted!` : 'Flagpole cleared (flags lowered)');
      setTimeout(() => setBroadcastToast(null), 3000);
    }
    await loadData();
  };

  const handleDeleteRegatta = async () => {
    if (!regatta) return;
    setIsDeletingRegatta(true);
    try {
      await regattaService.deleteRegatta(regatta.id);
      router.push('/');
    } catch (err) {
      console.error('Failed to delete regatta:', err);
      setIsDeletingRegatta(false);
    }
  };

  const handleUpdateLeagueConfig = async (newK: number, newFlights: number) => {
    if (!regatta) return;
    await regattaService.updateLeagueFlightsConfig(regatta.id, newK, newFlights);
    await loadData();
  };

  const handleUpdateBoatsPerRace = async (newK: number) => {
    if (!regatta) return;
    await regattaService.updateLeagueBoatsPerRace(regatta.id, newK);
    await loadData();
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p>Loading Race Control Panel...</p>
      </div>
    );
  }

  if (!regatta) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500">
        <h2 className="text-xl font-bold text-slate-800 mb-2">Regatta not found</h2>
        <Link href="/" className="text-sky-600 hover:underline text-sm">
          Back to Homepage
        </Link>
      </div>
    );
  }

  // Permission Gate: If not authorized (not owner and PIN not entered)
  if (!isAuthorized) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-600 mx-auto">
          <KeyRound className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-black text-slate-900">Race Control (RCO): {regatta.name}</h1>
          <p className="text-sm text-slate-500">
            Access to the Race Control Panel is reserved for the organizer <strong>({regatta.organizerClub || regatta.organizerName})</strong> and the Jury.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-left space-y-4 shadow-sm">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Option 1: Enter PIN for this regatta
          </h3>

          <form onSubmit={handlePinSubmit} className="space-y-3">
            <input
              type="password"
              placeholder="Enter Race Officer PIN"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(false);
              }}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 font-mono focus:outline-none focus:border-amber-500"
            />

            {pinError && (
              <div className="text-xs text-red-600 font-semibold">
                Incorrect PIN. Please try again.
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold text-xs shadow-lg transition-all"
            >
              Unlock RCO Panel
            </button>
          </form>
        </div>

        <div className="flex items-center justify-center space-x-4 pt-2 text-xs text-slate-500">
          <button
            onClick={() => setIsLoginModalOpen(true)}
            className="text-sky-600 hover:underline font-semibold"
          >
            Sign in as Organizer
          </button>
          <span>&bull;</span>
          <Link href={`/regattas/${regatta.id}`} className="hover:text-slate-700">
            Back to Public View
          </Link>
        </div>

        <LoginModal
          isOpen={isLoginModalOpen}
          onClose={() => setIsLoginModalOpen(false)}
        />
      </div>
    );
  }

  const isLeague = regatta.type === 'league';
  const isYardstick = regatta.type === 'yardstick';

  const isFlightFinishedForClass = (f: LeagueFlight | null | undefined) => {
    if (!f) return false;
    if (isLeague) return f.status === 'finished';
    const targetRegs = selectedClass !== 'all' ? filteredRegistrations : registrations;
    if (targetRegs.length > 0) {
      return targetRegs.every((reg) =>
        results.some(
          (r) =>
            r.raceId === f.id &&
            r.teamId === reg.id &&
            (r.finishPosition !== null || (r.status && r.status !== 'OK'))
        )
      );
    }
    return selectedClass === 'all' && f.status === 'finished';
  };

  const isFlightLiveForClass = (f: LeagueFlight | null | undefined) => {
    if (!f || isFlightFinishedForClass(f)) return false;
    const hasClassTracking =
      selectedClass !== 'all' ||
      hasMultipleClasses ||
      Boolean(regatta?.currentRaceInfo?.liveRacesByClass);
    if (hasClassTracking) {
      const classLiveInfo = regatta?.currentRaceInfo?.liveRacesByClass?.[activeClassKey];
      if (!classLiveInfo) return false;
      if (classLiveInfo.flightId) {
        return classLiveInfo.flightId === f.id;
      }
      if (isLeague) {
        return Boolean(
          classLiveInfo.flightNumber &&
            classLiveInfo.flightNumber === f.flightNumber &&
            classLiveInfo.raceNumber === f.raceNumber
        );
      }
      return classLiveInfo.raceNumber === f.raceNumber;
    }
    return isLeague
      ? f.status === 'running' || regatta?.currentRaceInfo?.activeFlightId === f.id
      : f.status === 'running' ||
          (regatta?.currentRaceInfo?.activeRaceNumber === f.raceNumber &&
            regatta.currentRaceInfo.activeRaceNumber > 0);
  };

  const isCurrentFlightFinished = isFlightFinishedForClass(currentFlight);
  const isCurrentFlightLive = isFlightLiveForClass(currentFlight);

  const hasAnyLiveRace = (selectedClass !== 'all' || hasMultipleClasses || Boolean(regatta?.currentRaceInfo?.liveRacesByClass))
    ? Boolean(regatta?.currentRaceInfo?.liveRacesByClass?.[activeClassKey])
    : isLeague
    ? !!(regatta?.currentRaceInfo?.activeFlightId || flights.some((f) => f.status === 'running'))
    : !!(regatta?.currentRaceInfo?.activeRaceNumber && regatta.currentRaceInfo.activeRaceNumber > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">

      {/* Header Bar */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">

        <div className="flex items-center space-x-3">
          <Link
            href={`/regattas/${regatta.id}`}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors"
            title="Back to Regatta Page"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-700 border border-amber-200">
                Race Control (RCO)
              </span>
              <span className="text-xs text-slate-500">&bull;</span>
              <span className="text-xs text-slate-500">{regatta.location}</span>
              <span className="text-xs text-slate-500">&bull;</span>
              <span className="text-xs text-sky-600 font-semibold">{regatta.boatClass}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">{regatta.name}</h1>
          </div>
        </div>

        {/* Action Links */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={() => setIsSettingsModalOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 text-xs font-semibold border border-slate-200 transition-colors"
            title="Regatta Settings"
          >
            <Settings className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden sm:inline">Settings</span>
          </button>

          <button
            onClick={() => setIsPrintModalOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-xs font-semibold border border-slate-200 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Print / PDF</span>
          </button>

          <Link
            href={`/regattas/${regatta.id}?tab=results`}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-xs font-semibold border border-slate-300 transition-colors"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Results</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsDeleteModalOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-bold border border-red-200 transition-colors"
            title="Delete Regatta"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>

      </div>

      {/* Live Broadcast & Wind Status Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col gap-3">

        {/* Class Selector if multiple classes */}
        {hasMultipleClasses && (
          <div className="flex items-center space-x-2 pb-2.5 border-b border-slate-100 overflow-x-auto">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0 mr-1 flex items-center space-x-1">
              <Flag className="w-3.5 h-3.5 text-sky-600" />
              <span>Class:</span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedClass('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedClass === 'all'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              All Classes ({registrations.length})
            </button>
            {regattaClasses.map((cls) => {
              const count = registrations.filter((r) => r.boatClass === cls.name).length;
              const isSelected = selectedClass === cls.name;
              return (
                <button
                  key={cls.name}
                  type="button"
                  onClick={() => setSelectedClass(cls.name)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                    isSelected
                      ? 'bg-sky-600 text-white font-black shadow-md shadow-sky-600/20'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  <span>{cls.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    isSelected ? 'bg-sky-700 text-white' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Race Selector */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 max-w-full">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0 mr-1">
            {isLeague ? 'Flight:' : 'Race:'}
          </span>
          {selectedClass !== 'all' && selectedClassPlannedRaces && (
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-sky-100 text-sky-700 border border-sky-200 shrink-0">
              {selectedClassPlannedRaces} planned
            </span>
          )}
          {visibleFlights.map((f) => {
            const isSelected = f.id === currentFlight?.id;
            const isFinished = isFlightFinishedForClass(f);
            const isLive = isFlightLiveForClass(f);

            return (
              <button
                key={f.id}
                onClick={() => {
                  setCurrentFlightId(f.id);
                  currentFlightIdRef.current = f.id;
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 shrink-0 ${isSelected
                    ? 'bg-amber-500 text-slate-900 font-black shadow-md shadow-amber-500/20'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                  }`}
              >
                <span>{isLeague ? `F${f.flightNumber} R${f.raceNumber}` : `R${f.raceNumber}`}</span>
                {isLive && <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />}
                {isFinished && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
              </button>
            );
          })}
        </div>

        {/* Live Weather & Status Broadcaster */}
        <div className="flex items-center space-x-3 shrink-0">
          <div className="flex items-center space-x-2 text-xs">
            <Wind className="w-4 h-4 text-cyan-600" />
            <input
              type="number"
              placeholder="n/a"
              value={windKnots}
              onChange={(e) => setWindKnots(e.target.value)}
              className="w-12 bg-slate-50 border border-slate-300 rounded px-1.5 py-1 text-xs text-slate-900 text-center font-mono"
            />
            <span className="text-slate-500">kn</span>
            <input
              type="number"
              placeholder="n/a"
              value={windDir}
              onChange={(e) => setWindDir(e.target.value)}
              className="w-14 bg-slate-50 border border-slate-300 rounded px-1.5 py-1 text-xs text-slate-900 text-center font-mono"
            />
            <span className="text-slate-500">&deg;</span>
          </div>

          <button
            onClick={handleUpdateBroadcastStatus}
            className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold transition-colors"
          >
            Broadcast Status
          </button>

          {hasAnyLiveRace && (
            <button
              onClick={handleStopLiveRace}
              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors flex items-center space-x-1.5 shadow-sm"
              title="Stop live broadcast for all races"
            >
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>Stop Live</span>
            </button>
          )}
        </div>

      </div>
      </div>

      {/* Main Operational Tabs Navigation – Check-In FIRST */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-1 overflow-x-auto scrollbar-none">
        {[
          { key: 'checkin', label: `1. Entries & Check-In (${filteredRegistrations.length})`, icon: Users },
          { key: 'control', label: '2. Start Sequence & Course Settings', icon: ShieldAlert },
          { key: 'finish', label: '3. Finishes & Scoring', icon: Flag },
          { key: 'jury', label: '4. Jury & Penalty Desk', icon: Scale },
          { key: 'documents', label: `5. Official Notices & Documents (${documents.length})`, icon: FileText },
          ...(isLeague ? [{ key: 'rotations', label: 'Flight Rotations', icon: Grid }] : []),
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${isActive
                  ? 'bg-amber-500 text-slate-900 font-black shadow-md shadow-amber-500/20'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: CHECK-IN DESK & ENTRIES (now first) */}
      <div className={activeTab === 'checkin' ? 'block' : 'hidden'}>
        <CheckInDesk
          regattaId={regatta.id}
          regattaName={regatta.name}
          registrations={filteredRegistrations}
          regattaType={regatta.type}
          classes={regattaClasses}
          defaultBoatClass={selectedClass !== 'all' ? selectedClass : (regattaClasses[0]?.name || regatta.boatClass)}
          onDataUpdated={loadData}
          onOpenPrintModal={() => setIsPrintModalOpen(true)}
        />
      </div>

      {/* TAB: START TIMER & SIGNAL */}
      <div className={activeTab === 'control' ? 'block space-y-6' : 'hidden'}>
        <StartSequenceTimer
          onRaceStart={handleStartRace}
          currentRaceNumber={currentFlight?.raceNumber}
          activeClassName={selectedClass !== 'all' ? selectedClass : (regattaClasses.length === 1 ? regattaClasses[0].name : undefined)}
          activeClassKey={activeClassKey}
          activeFlagpole={regatta?.currentRaceInfo?.flagpolesByClass?.[activeClassKey] || (selectedClass === 'all' ? regatta?.currentRaceInfo?.flagpole : undefined)}
          onSetLiveRace={handleSetLiveRace}
          isLiveRace={isCurrentFlightLive}
          hasAnyLiveRace={hasAnyLiveRace}
          onStopLiveRace={handleStopLiveRace}
          onFlagpoleUpdate={(update) => {
            if (!regatta) return;
            const currentFp = regatta.currentRaceInfo?.flagpolesByClass?.[activeClassKey] || regatta.currentRaceInfo?.flagpole || {};
            handleUpdateFlagpole({
              ...currentFp,
              topFlag: update.flagId,
              bottomFlag: update.bottomFlag,
              rightTopFlag: update.rightTopFlag,
              rightBottomFlag: update.rightBottomFlag,
              raisedAt: new Date().toISOString(),
              description: update.description,
              soundSignal: update.soundSignal || (update.flagId === '1' ? '1 long horn signal' : '1 horn signal'),
              activeRaceNumber: currentFlight?.raceNumber || regatta.currentRaceInfo?.activeRaceNumber || 1,
              activeFlightNumber: currentFlight?.flightNumber || regatta.currentRaceInfo?.activeFlightNumber,
              activeFlightId: currentFlight?.id || regatta.currentRaceInfo?.activeFlightId,
              activeClassName: update.activeClassName || (selectedClass !== 'all' ? selectedClass : undefined),
              countdownSeconds: update.countdownSeconds,
              countdownTargetTime: update.countdownTargetTime || (update.countdownSeconds && update.countdownSeconds > 0
                ? new Date(Date.now() + update.countdownSeconds * 1000).toISOString()
                : undefined),
              isStartSequence: update.isRunning,
              sequencePreset: update.sequencePreset,
              raceStartedAt: update.raceStartedAt,
            }, update.isRunning);
          }}
        />

        {/* Digital Flagpole */}
        <DigitalFlagpole
          flagpole={regatta?.currentRaceInfo?.flagpolesByClass?.[activeClassKey] || regatta?.currentRaceInfo?.flagpole}
          onUpdateFlagpole={handleUpdateFlagpole}
          mode="interactive"
        />

        <CourseSettings regatta={regatta} selectedClass={selectedClass} onUpdate={loadData} />

        {/* Discard Settings Card (Fleet / Yardstick only) */}
        {!isLeague && (
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                    <span>Discard Rules</span>
                    {selectedClass !== 'all' && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-100 text-amber-800 border border-amber-200">
                        {selectedClass}
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Configure discard thresholds flexibly. Leave empty for no discard.
                  </p>
                </div>
              </div>
              {discardSavedToast && (
                <span className="flex items-center space-x-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Saved!</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  1st Discard After Race #
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  placeholder="e.g. 4 (empty = no discard)"
                  value={discardFirstAt}
                  onChange={(e) => setDiscardFirstAt(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 font-mono focus:outline-none focus:border-amber-500"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Standard RRS: 1st discard from 4 sailed races
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  2nd Discard After Race #
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  placeholder="e.g. 8 (empty = 1 discard only)"
                  value={discardSecondAt}
                  onChange={(e) => setDiscardSecondAt(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-900 font-mono focus:outline-none focus:border-amber-500"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Standard RRS: 2nd discard from 8 sailed races
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSaveDiscards}
                disabled={discardSaving}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold text-xs shadow-md transition-all flex items-center space-x-2 disabled:opacity-50"
              >
                <Sliders className="w-4 h-4" />
                <span>{discardSaving ? 'Saving...' : 'Update Discard Rules'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Quick overview of finish status */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Race Status</h3>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                isCurrentFlightLive
                  ? 'bg-red-100 text-red-700 animate-pulse'
                  : isCurrentFlightFinished
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {isCurrentFlightLive
                ? 'Race in Progress'
                : isCurrentFlightFinished
                ? 'Finished & Scored'
                : 'Ready to Start'}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Use the &quot;3. Finishes &amp; Scoring&quot; tab to enter finish positions quickly by sail number or touchpad.
          </p>
          <button
            onClick={() => setActiveTab('finish')}
            className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold text-xs shadow-md transition-all flex items-center justify-center space-x-2"
          >
            <Flag className="w-4 h-4" />
            <span>Go to Finish Recording &rarr;</span>
          </button>
        </div>
      </div>

      {/* TAB: FINISH RECORDING & SCORING */}
      <div className={activeTab === 'finish' ? 'block space-y-6' : 'hidden'}>
        {isYardstick ? (
          <YardstickFinishRecorder
            regattaId={regatta.id}
            currentRace={currentFlight}
            allRaces={flights}
            registrations={filteredRegistrations}
            results={results}
            onFinishSaved={loadData}
            onAdvanceToNextRace={handleAdvanceToNext}
          />
        ) : (
          <FinishRecorder
            regattaId={regatta.id}
            currentFlight={currentFlight}
            allFlights={flights}
            results={results}
            registrations={filteredRegistrations}
            onFinishSaved={loadData}
            onAdvanceToNextRace={handleAdvanceToNext}
            isLeague={isLeague}
          />
        )}
      </div>

      {/* TAB: JURY & PENALTY DESK */}
      <div className={activeTab === 'jury' ? 'block space-y-6' : 'hidden'}>
        <LivePenaltyManager
          regattaId={regatta.id}
          allFlights={visibleFlights}
          currentFlightId={currentFlightId}
          results={results}
          registrations={filteredRegistrations}
          isLeague={isLeague}
          onPenaltyUpdated={loadData}
        />

        <ProtestHearingDesk
          regattaId={regatta.id}
          flights={visibleFlights}
          registrations={filteredRegistrations}
          isLeague={isLeague}
          onDataUpdated={loadData}
        />
      </div>

      {/* TAB: DOCUMENTS & OFFICIAL NOTICES */}
      <div className={activeTab === 'documents' ? 'block space-y-6' : 'hidden'}>
        <DocumentDesk
          regattaId={regatta.id}
          documents={documents}
          onDocumentsUpdated={loadData}
        />
      </div>

      {/* TAB: ROTATIONS (LEAGUE ONLY) */}
      {isLeague && (
        <div className={activeTab === 'rotations' ? 'block' : 'hidden'}>
          <FlightRotationMatrix
            regattaId={regatta.id}
            flights={flights}
            teams={registrations}
            boatsPerRace={regatta.boatsPerRace || 6}
            totalFlightsPlanned={regatta.currentRaceInfo?.totalFlightsPlanned}
            currentFlightId={currentFlightId}
            onSelectFlight={setCurrentFlightId}
            onUpdateBoatsPerRace={handleUpdateBoatsPerRace}
            onUpdateLeagueConfig={handleUpdateLeagueConfig}
            onMatrixRegenerated={loadData}
          />
        </div>
      )}

      {/* Printable Modal */}
      {regatta && (
        <PrintableResultsModal
          isOpen={isPrintModalOpen}
          onClose={() => setIsPrintModalOpen(false)}
          regatta={regatta}
          registrations={filteredRegistrations}
          flights={visibleFlights}
          results={results}
          selectedClass={selectedClass}
        />
      )}

      {/* Regatta Settings Modal */}
      {regatta && (
        <RegattaSettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          regatta={regatta}
          onUpdate={loadData}
          onDelete={handleDeleteRegatta}
        />
      )}

      {/* Delete Regatta Confirmation Modal */}
      {isDeleteModalOpen && regatta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white border border-slate-300 rounded-3xl w-full max-w-md p-6 shadow-2xl text-slate-900 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Delete Regatta?</h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed bg-red-50/70 border border-red-200 rounded-xl p-3">
              Are you sure you want to permanently delete <strong>{regatta.name}</strong> along with all registrations, races, results, notices, and protests?
            </p>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                disabled={isDeletingRegatta}
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingRegatta}
                onClick={handleDeleteRegatta}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black shadow-md flex items-center space-x-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingRegatta ? 'Deleting...' : 'Delete Regatta'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-blocking Broadcast Toast Banner */}
      {broadcastToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center space-x-2 text-xs font-bold animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{broadcastToast}</span>
        </div>
      )}

    </div>
  );
}

