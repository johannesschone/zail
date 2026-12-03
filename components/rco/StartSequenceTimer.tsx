'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Flag,
  Radio,
  Clock,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Calendar,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  GripVertical
} from 'lucide-react';
import { playHornSound } from '@/lib/sound/horns';
import { formatSecondsToTime } from '@/lib/utils';
import { SIGNAL_FLAGS } from '@/components/DigitalFlagpole';
import { FlagpoleState } from '@/lib/types';

export interface SignalStep {
  id: string;
  minutes: number;
  seconds: number;
  honk: boolean;
  flagName: string;
  flagAction: 'up' | 'down' | 'none';
}

const PRESET_5MIN: SignalStep[] = [
  { id: 'step-5-1', minutes: 5, seconds: 0, honk: true, flagName: 'Class Flag', flagAction: 'up' },
  { id: 'step-5-2', minutes: 4, seconds: 0, honk: true, flagName: 'P / Prep Flag', flagAction: 'up' },
  { id: 'step-5-3', minutes: 1, seconds: 0, honk: true, flagName: 'Prep Flag', flagAction: 'down' },
  { id: 'step-5-4', minutes: 0, seconds: 0, honk: true, flagName: 'Class Flag', flagAction: 'down' },
];

const PRESET_3MIN: SignalStep[] = [
  { id: 'step-3-1', minutes: 3, seconds: 0, honk: true, flagName: 'Flagge 3', flagAction: 'up' },
  { id: 'step-3-2', minutes: 2, seconds: 0, honk: true, flagName: 'Flagge 2', flagAction: 'up' },
  { id: 'step-3-3', minutes: 1, seconds: 0, honk: true, flagName: 'Flagge 1', flagAction: 'up' },
  { id: 'step-3-4', minutes: 0, seconds: 0, honk: true, flagName: 'Flagge 1', flagAction: 'down' },
];

const PRESET_1MIN: SignalStep[] = [
  { id: 'step-1-1', minutes: 1, seconds: 0, honk: true, flagName: 'Flagge 1', flagAction: 'up' },
  { id: 'step-1-2', minutes: 0, seconds: 0, honk: true, flagName: 'Flagge 1', flagAction: 'down' },
];

interface StartSequenceTimerProps {
  onRaceStart?: () => void;
  onSequenceStatusChange?: (isCounting: boolean) => void;
  onFlagpoleUpdate?: (update: {
    flagId?: string;
    bottomFlag?: string;
    rightTopFlag?: string;
    rightBottomFlag?: string;
    countdownSeconds?: number;
    countdownTargetTime?: string;
    isRunning: boolean;
    description?: string;
    soundSignal?: string;
    activeClassName?: string;
    sequencePreset?: '5min' | '3min' | '1min' | 'custom';
    raceStartedAt?: string;
  }) => void;
  currentRaceNumber?: number;
  activeClassName?: string;
  activeClassKey?: string;
  activeFlagpole?: FlagpoleState;
  onSetLiveRace?: () => void;
  isLiveRace?: boolean;
  hasAnyLiveRace?: boolean;
  onStopLiveRace?: () => void;
}

export default function StartSequenceTimer({
  onRaceStart,
  onSequenceStatusChange,
  onFlagpoleUpdate,
  currentRaceNumber,
  activeClassName,
  activeClassKey,
  activeFlagpole,
  onSetLiveRace,
  isLiveRace = false,
  hasAnyLiveRace = false,
  onStopLiveRace,
}: StartSequenceTimerProps) {
  // Sequence preset selection: '5min' | '3min' | '1min' | 'custom'
  const [selectedPreset, setSelectedPreset] = useState<'5min' | '3min' | '1min' | 'custom'>('5min');
  const [steps, setSteps] = useState<SignalStep[]>(PRESET_5MIN);
  const [showCustomTable, setShowCustomTable] = useState<boolean>(false);
  const [customTotalMinutes, setCustomTotalMinutes] = useState<number>(5);
  const [customTotalSeconds, setCustomTotalSeconds] = useState<number>(0);
  const [draggedStepIdx, setDraggedStepIdx] = useState<number | null>(null);
  const [dragOverStepIdx, setDragOverStepIdx] = useState<number | null>(null);

  // Scheduled Start Inputs (HH:MM:SS)
  const [scheduledHour, setScheduledHour] = useState<string>(() => {
    const d = new Date(Date.now() + 5 * 60000);
    return d.getHours().toString().padStart(2, '0');
  });
  const [scheduledMinute, setScheduledMinute] = useState<string>(() => {
    const d = new Date(Date.now() + 5 * 60000);
    return d.getMinutes().toString().padStart(2, '0');
  });
  const [scheduledSecond, setScheduledSecond] = useState<string>('00');

  // Armed state for scheduled start
  const [isArmed, setIsArmed] = useState<boolean>(false);
  const [secondsUntilArmedStart, setSecondsUntilArmedStart] = useState<number | null>(null);

  // Countdown timer state (initialized from activeFlagpole if already running for this class)
  const initialRemaining = (() => {
    if (activeFlagpole?.isStartSequence && activeFlagpole?.countdownTargetTime) {
      const rem = Math.max(0, Math.round((new Date(activeFlagpole.countdownTargetTime).getTime() - Date.now()) / 1000));
      if (rem > 0) return rem;
    }
    return null;
  })();

  const [timeLeft, setTimeLeft] = useState<number>(initialRemaining ?? 300);
  const [isRunning, setIsRunning] = useState<boolean>(initialRemaining !== null && initialRemaining > 0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [hasFiredZero, setHasFiredZero] = useState<boolean>(false);
  const [localRaceStartedAt, setLocalRaceStartedAt] = useState<string | null>(
    !initialRemaining && activeFlagpole?.raceStartedAt && !activeFlagpole.isStartSequence
      ? activeFlagpole.raceStartedAt
      : null
  );
  const [elapsedSeconds, setElapsedSeconds] = useState<number | null>(null);

  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const armedIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const firedStepIdsRef = useRef<Set<string>>(new Set());

  // Calculate maximum duration from steps
  const getMaxStepSeconds = (stepList: SignalStep[]) => {
    if (stepList.length === 0) return 300;
    const maxSec = Math.max(...stepList.map((s) => s.minutes * 60 + s.seconds));
    return Math.max(maxSec, 10);
  };

  // Get current sequence duration based on preset or custom total time
  const getSequenceDurationSec = () => {
    if (selectedPreset === '5min') return 300;
    if (selectedPreset === '3min') return 180;
    if (selectedPreset === '1min') return 60;
    const totalSec = customTotalMinutes * 60 + customTotalSeconds;
    return totalSec > 0 ? totalSec : getMaxStepSeconds(steps);
  };

  // Switch preset
  const handleSelectPreset = (preset: '5min' | '3min' | '1min' | 'custom') => {
    setSelectedPreset(preset);
    if (preset === '5min') {
      setSteps(PRESET_5MIN);
      setTimeLeft(300);
      setShowCustomTable(false);
    } else if (preset === '3min') {
      setSteps(PRESET_3MIN);
      setTimeLeft(180);
      setShowCustomTable(false);
    } else if (preset === '1min') {
      setSteps(PRESET_1MIN);
      setTimeLeft(60);
      setShowCustomTable(false);
    } else {
      setShowCustomTable(true);
      const totalSec = customTotalMinutes * 60 + customTotalSeconds;
      setTimeLeft(totalSec > 0 ? totalSec : getMaxStepSeconds(steps));
    }
  };

  const handleCustomDurationChange = (newMin: number, newSec: number) => {
    setCustomTotalMinutes(newMin);
    setCustomTotalSeconds(newSec);
    if (!isRunning && !isArmed && selectedPreset === 'custom') {
      const total = newMin * 60 + newSec;
      setTimeLeft(total);
    }
  };

  // Update a single step
  const handleUpdateStep = (id: string, updates: Partial<SignalStep>) => {
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
  };

  // Add step to custom sequence
  const handleAddStep = () => {
    const newId = 'step-' + Date.now();
    const newStep: SignalStep = {
      id: newId,
      minutes: 2,
      seconds: 0,
      honk: true,
      flagName: 'Custom Flag',
      flagAction: 'up',
    };
    const updated = [...steps, newStep].sort(
      (a, b) => b.minutes * 60 + b.seconds - (a.minutes * 60 + a.seconds)
    );
    setSteps(updated);
    setSelectedPreset('custom');
    setShowCustomTable(true);
  };

  // Remove step
  const handleRemoveStep = (id: string) => {
    if (steps.length <= 1) return;
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  // Play horn sound if not muted
  const triggerHonk = (duration = 1.0) => {
    if (!isMuted) {
      try {
        playHornSound(duration);
      } catch (e) {
        console.error('Audio play failed:', e);
      }
    }
  };

  // Check and fire signal for current timeLeft
  const checkSignalTriggers = (currentTime: number) => {
    steps.forEach((step) => {
      const stepSec = step.minutes * 60 + step.seconds;
      if (currentTime === stepSec && !firedStepIdsRef.current.has(`${step.id}-${currentTime}`)) {
        firedStepIdsRef.current.add(`${step.id}-${currentTime}`);
        if (step.honk) {
          triggerHonk(currentTime === 0 ? 1.5 : 0.9);
        }
      }
    });
  };

  // Start sequence directly
  const handleStartNow = () => {
    lastLocalActionAtRef.current = Date.now();
    // Cancel any armed schedule
    setIsArmed(false);
    setSecondsUntilArmedStart(null);

    const initialDuration = getSequenceDurationSec();
    setLocalRaceStartedAt(null);
    setElapsedSeconds(null);
    setTimeLeft(initialDuration);
    setIsRunning(true);
    setHasFiredZero(false);
    setLocalRaceStartedAt(null);
    setElapsedSeconds(null);
    firedStepIdsRef.current.clear();

    // Trigger signals for initial start time
    checkSignalTriggers(initialDuration);

    if (onSequenceStatusChange) {
      onSequenceStatusChange(true);
    }
  };

  // Arm scheduled start
  const handleArmScheduledStart = () => {
    const now = new Date();
    const target = new Date();
    const h = parseInt(scheduledHour, 10) || 0;
    const m = parseInt(scheduledMinute, 10) || 0;
    const s = parseInt(scheduledSecond, 10) || 0;

    target.setHours(h, m, s, 0);

    // If target is in the past today, assume tomorrow
    if (target.getTime() <= now.getTime()) {
      target.setDate(target.getDate() + 1);
    }

    const diffSec = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
    setSecondsUntilArmedStart(diffSec);
    setIsArmed(true);
    setIsRunning(false);
  };

  const handleCancelArmed = () => {
    setIsArmed(false);
    setSecondsUntilArmedStart(null);
  };

  // Pause / Resume
  const handleTogglePause = () => {
    lastLocalActionAtRef.current = Date.now();
    setIsRunning((prev) => !prev);
  };

  const lastFlagRef = useRef<string | undefined>(
    initialRemaining !== null && activeFlagpole
      ? `${activeFlagpole.topFlag || ''}|${activeFlagpole.bottomFlag || ''}|${activeFlagpole.rightTopFlag || ''}|${activeFlagpole.rightBottomFlag || ''}`
      : undefined
  );
  const wasRunningRef = useRef<boolean>(initialRemaining !== null && initialRemaining > 0);
  const lastLocalActionAtRef = useRef<number>(0);
  const prevClassKeyRef = useRef<string | undefined>(activeClassKey);
  const isClassSwitching = prevClassKeyRef.current !== activeClassKey;
  const onFlagpoleUpdateRef = useRef(onFlagpoleUpdate);
  const onRaceStartRef = useRef(onRaceStart);
  const onSequenceStatusChangeRef = useRef(onSequenceStatusChange);
  const activeClassNameRef = useRef(activeClassName);
  onFlagpoleUpdateRef.current = onFlagpoleUpdate;
  onRaceStartRef.current = onRaceStart;
  onSequenceStatusChangeRef.current = onSequenceStatusChange;
  activeClassNameRef.current = activeClassName;

  // Sync countdown across devices online & reset/load when switching active class
  useEffect(() => {
    const classChanged = prevClassKeyRef.current !== activeClassKey;
    prevClassKeyRef.current = activeClassKey;

    if (classChanged) {
      firedStepIdsRef.current.clear();
      setHasFiredZero(false);
      setIsArmed(false);
      setSecondsUntilArmedStart(null);
      if (activeFlagpole?.isStartSequence && activeFlagpole.countdownTargetTime) {
        const rem = Math.max(0, Math.round((new Date(activeFlagpole.countdownTargetTime).getTime() - Date.now()) / 1000));
        lastFlagRef.current = `${activeFlagpole.topFlag || ''}|${activeFlagpole.bottomFlag || ''}|${activeFlagpole.rightTopFlag || ''}|${activeFlagpole.rightBottomFlag || ''}`;
        if (activeFlagpole.sequencePreset && activeFlagpole.sequencePreset !== selectedPreset) {
          setSelectedPreset(activeFlagpole.sequencePreset);
          if (activeFlagpole.sequencePreset === '5min') setSteps(PRESET_5MIN);
          else if (activeFlagpole.sequencePreset === '3min') setSteps(PRESET_3MIN);
          else if (activeFlagpole.sequencePreset === '1min') setSteps(PRESET_1MIN);
        }
        setTimeLeft(rem);
        setIsRunning(rem > 0);
        wasRunningRef.current = rem > 0;
        setLocalRaceStartedAt(null);
        setElapsedSeconds(null);
      } else if (activeFlagpole?.raceStartedAt && !activeFlagpole.isStartSequence) {
        lastFlagRef.current = undefined;
        setIsRunning(false);
        wasRunningRef.current = false;
        setTimeLeft(0);
        setLocalRaceStartedAt(activeFlagpole.raceStartedAt);
      } else {
        lastFlagRef.current = undefined;
        setIsRunning(false);
        wasRunningRef.current = false;
        setLocalRaceStartedAt(null);
        setElapsedSeconds(null);
        setTimeLeft(getSequenceDurationSec());
      }
      return;
    }

    // Avoid overwriting immediate local button presses within 2s
    if (Date.now() - lastLocalActionAtRef.current < 2000) return;

    if (activeFlagpole?.isStartSequence && activeFlagpole.countdownTargetTime) {
      const rem = Math.max(0, Math.round((new Date(activeFlagpole.countdownTargetTime).getTime() - Date.now()) / 1000));
      if (rem > 0) {
        if (!isRunning) setIsRunning(true);
        if (Math.abs(rem - timeLeft) > 2) {
          setTimeLeft(rem);
        }
      }
    } else if (!activeFlagpole?.isStartSequence && isRunning) {
      setIsRunning(false);
      wasRunningRef.current = false;
    }
  }, [activeClassKey, activeFlagpole?.isStartSequence, activeFlagpole?.countdownTargetTime]);

  // Reset Countdown
  const handleReset = () => {
    lastLocalActionAtRef.current = Date.now();
    setIsRunning(false);
    setIsArmed(false);
    setSecondsUntilArmedStart(null);
    setHasFiredZero(false);
    setLocalRaceStartedAt(null);
    setElapsedSeconds(null);
    firedStepIdsRef.current.clear();
    lastFlagRef.current = undefined;
    wasRunningRef.current = false;
    setTimeLeft(getSequenceDurationSec());
    if (onSequenceStatusChange) {
      onSequenceStatusChange(false);
    }
    if (onFlagpoleUpdate) {
      onFlagpoleUpdate({
        flagId: undefined,
        countdownSeconds: undefined,
        countdownTargetTime: undefined,
        isRunning: false,
        description: 'Mast frei / Flaggen niedergeholt.',
      });
    }
  };

  // AP Postponement: resets countdown, 2 honks, hoists AP flag at digital flagpole
  const handleAPPostponement = () => {
    lastLocalActionAtRef.current = Date.now();
    setIsRunning(false);
    setIsArmed(false);
    setSecondsUntilArmedStart(null);
    setHasFiredZero(false);
    setLocalRaceStartedAt(null);
    setElapsedSeconds(null);
    firedStepIdsRef.current.clear();
    lastFlagRef.current = 'AP';
    wasRunningRef.current = false;
    setTimeLeft(getSequenceDurationSec());

    // 2 acoustic horn signals
    triggerHonk(0.8);
    setTimeout(() => {
      triggerHonk(0.8);
    }, 350);

    if (onSequenceStatusChange) {
      onSequenceStatusChange(false);
    }
    if (onFlagpoleUpdate) {
      onFlagpoleUpdate({
        flagId: 'AP',
        countdownSeconds: undefined,
        countdownTargetTime: undefined,
        isRunning: false,
        description: 'Start verschoben (AP gesetzt). Warten auf weiteres Signal.',
        soundSignal: '2 Hupsignale beim Setzen',
      });
    }
  };

  const getActiveFlagsForTime = (timeSec: number): {
    topFlag?: string;
    bottomFlag?: string;
    rightTopFlag?: string;
    rightBottomFlag?: string;
  } => {
    if (timeSec <= 0) return {};
    if (selectedPreset === '3min') {
      if (timeSec > 120) return { topFlag: '3' };
      if (timeSec > 60) return { topFlag: '2' };
      return { topFlag: '1' };
    }
    if (selectedPreset === '5min') {
      const classFlagId = activeClassName ? `CUSTOM:${activeClassName}` : 'CUSTOM:CLASS';
      if (timeSec > 240) return { topFlag: classFlagId };
      if (timeSec > 60) return { topFlag: classFlagId, rightTopFlag: 'P' };
      return { topFlag: classFlagId };
    }
    if (selectedPreset === '1min') {
      return { topFlag: '1' };
    }
    if (selectedPreset === 'custom' && steps.length > 0) {
      // Replay steps from highest timestamp down to timeSec to know which flags are currently hoisted
      const sorted = [...steps].sort((a, b) => (b.minutes * 60 + b.seconds) - (a.minutes * 60 + a.seconds));
      const resolveStepFlag = (flagName: string) => {
        const raw = (flagName || '').trim();
        if (!raw) return 'CUSTOM:FLAG';
        if (raw.startsWith('CUSTOM:')) return raw;
        if (SIGNAL_FLAGS[raw]) return raw;
        if (SIGNAL_FLAGS[raw.toUpperCase()]) return raw.toUpperCase();
        return `CUSTOM:${raw}`;
      };
      const activeList: string[] = [];
      for (const st of sorted) {
        const stepSec = st.minutes * 60 + st.seconds;
        if (stepSec >= timeSec) {
          const fId = resolveStepFlag(st.flagName);
          if (st.flagAction === 'up') {
            if (!activeList.includes(fId)) activeList.push(fId);
          } else {
            const idx = activeList.indexOf(fId);
            if (idx !== -1) {
              activeList.splice(idx, 1);
            } else {
              // Also try matching base name (e.g. "Flagge P (Niederholen)" vs "Flagge P (Vorbereitung)")
              const base = st.flagName.split('(')[0].trim().toLowerCase();
              const fuzzyIdx = activeList.findIndex((a) => a.toLowerCase().includes(base));
              if (fuzzyIdx !== -1) activeList.splice(fuzzyIdx, 1);
            }
          }
        }
      }
      return {
        topFlag: activeList[0],
        rightTopFlag: activeList[1],
        bottomFlag: activeList[2],
        rightBottomFlag: activeList[3],
      };
    }
    return { topFlag: '1' };
  };

  useEffect(() => {
    if (!onFlagpoleUpdate || isClassSwitching) return;
    if (isRunning && timeLeft > 0) {
      const flags = getActiveFlagsForTime(timeLeft);
      const flagKey = `${flags.topFlag || ''}|${flags.bottomFlag || ''}|${flags.rightTopFlag || ''}|${flags.rightBottomFlag || ''}`;
      const isStartTransition = !wasRunningRef.current && isRunning;
      if (flagKey !== lastFlagRef.current || isStartTransition) {
        lastFlagRef.current = flagKey;
        wasRunningRef.current = true;
        const targetIso = new Date(Date.now() + timeLeft * 1000).toISOString();
        const activeNames = [flags.topFlag, flags.rightTopFlag, flags.bottomFlag, flags.rightBottomFlag]
          .filter(Boolean)
          .map((f) => (f!.startsWith('CUSTOM:') ? f!.slice(7) : f!));
        const displayFlagName = activeNames.join(' + ');
        onFlagpoleUpdate({
          flagId: flags.topFlag,
          bottomFlag: flags.bottomFlag,
          rightTopFlag: flags.rightTopFlag,
          rightBottomFlag: flags.rightBottomFlag,
          countdownSeconds: timeLeft,
          countdownTargetTime: targetIso,
          isRunning: true,
          sequencePreset: selectedPreset,
          raceStartedAt: undefined,
          description: `Start sequence running: Flag ${displayFlagName || '-'} (Start in ${formatSecondsToTime(timeLeft)})`,
          soundSignal: timeLeft === 0 ? '1 langes Hupsignal' : '1 Hupsignal',
          activeClassName,
        });
      }
    } else if (!isRunning && wasRunningRef.current) {
      wasRunningRef.current = false;
      lastFlagRef.current = undefined;
    }
  }, [isRunning, timeLeft, selectedPreset, steps, activeClassName]);

  // Armed scheduled timer ticker
  useEffect(() => {
    if (!isArmed) {
      if (armedIntervalRef.current) clearInterval(armedIntervalRef.current);
      return;
    }

    armedIntervalRef.current = setInterval(() => {
      const now = new Date();
      const target = new Date();
      const h = parseInt(scheduledHour, 10) || 0;
      const m = parseInt(scheduledMinute, 10) || 0;
      const s = parseInt(scheduledSecond, 10) || 0;
      target.setHours(h, m, s, 0);
      if (target.getTime() <= now.getTime() - 2000) {
        target.setDate(target.getDate() + 1);
      }

      const diffSec = Math.floor((target.getTime() - now.getTime()) / 1000);
      if (diffSec <= 0) {
        // Scheduled time reached! Start sequence!
        setIsArmed(false);
        setSecondsUntilArmedStart(null);
        handleStartNow();
      } else {
        setSecondsUntilArmedStart(diffSec);
      }
    }, 500);

    return () => {
      if (armedIntervalRef.current) clearInterval(armedIntervalRef.current);
    };
  }, [isArmed, scheduledHour, scheduledMinute, scheduledSecond, steps]);

  // Active countdown ticker
  useEffect(() => {
    if (isRunning) {
      countdownIntervalRef.current = setInterval(() => {
        setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
      }, 1000);
    } else {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    }

    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [isRunning]);

  // Trigger horn signals and 0:00 start gun cleanly outside state updater
  useEffect(() => {
    if (!isRunning || isClassSwitching) return;
    if (timeLeft > 0) {
      checkSignalTriggers(timeLeft);
      return;
    }
    if (timeLeft === 0 && !hasFiredZero) {
      const startedIso = new Date().toISOString();
      setHasFiredZero(true);
      setLocalRaceStartedAt(startedIso);
      checkSignalTriggers(0);
      lastFlagRef.current = undefined;
      wasRunningRef.current = false;
      setIsRunning(false);
      if (onRaceStartRef.current) onRaceStartRef.current();
      if (onFlagpoleUpdateRef.current) {
        onFlagpoleUpdateRef.current({
          flagId: undefined,
          bottomFlag: undefined,
          rightTopFlag: undefined,
          rightBottomFlag: undefined,
          countdownSeconds: 0,
          countdownTargetTime: undefined,
          isRunning: false,
          raceStartedAt: startedIso,
          sequencePreset: undefined,
          description: 'Start signal given! All starting flags lowered. Race clock running.',
          soundSignal: '1 langes Hupsignal',
          activeClassName: activeClassNameRef.current,
        });
      }
      if (onSequenceStatusChangeRef.current) onSequenceStatusChangeRef.current(false);
    }
  }, [isRunning, timeLeft, hasFiredZero, isClassSwitching, steps]);

  // Post-start elapsed stopwatch ticker in StartSequenceTimer
  const effectiveStartedAt =
    !isRunning && !isArmed && timeLeft === 0
      ? (localRaceStartedAt || (!activeFlagpole?.isStartSequence ? activeFlagpole?.raceStartedAt : null) || null)
      : null;

  useEffect(() => {
    if (!effectiveStartedAt) {
      setElapsedSeconds(null);
      return;
    }
    const update = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - new Date(effectiveStartedAt).getTime()) / 1000)));
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [effectiveStartedAt]);

  // Find active and next signal step
  const activeStep = steps.find(
    (s) => s.minutes * 60 + s.seconds === timeLeft
  );
  const nextStep = [...steps]
    .filter((s) => s.minutes * 60 + s.seconds < timeLeft)
    .sort((a, b) => b.minutes * 60 + b.seconds - (a.minutes * 60 + a.seconds))[0];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-white shadow-2xl relative overflow-hidden">
      {/* Background glow effect */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800 relative z-10">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg font-black tracking-tight text-white flex items-center space-x-2">
              <span>Start Sequence &amp; Acoustic Signals</span>
              {currentRaceNumber && (
                <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold">
                  Race {currentRaceNumber}
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-400 font-medium">
              Offizielle Countdown-Sequenz mit automatischen Hupsignalen und Flaggen-Kommandos.
            </p>
          </div>
        </div>

        {/* Live Race Broadcast Action & Sound Toggle */}
        <div className="flex items-center space-x-2.5">
          {isLiveRace ? (
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-red-500/20 text-red-300 border border-red-500/40 text-xs font-black animate-pulse">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                <span>Rennen ist LIVE</span>
              </span>
              {onStopLiveRace && (
                <button
                  type="button"
                  onClick={onStopLiveRace}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-300 hover:text-white border border-rose-500/40 text-xs font-bold transition-all shadow-sm flex items-center space-x-1"
                  title="Stop live broadcast"
                >
                  <span>Stop Live</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              {onSetLiveRace && (
                <button
                  type="button"
                  onClick={onSetLiveRace}
                  className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-md shadow-red-600/30 transition-all flex items-center space-x-1.5"
                  title={hasAnyLiveRace ? "Anderes Rennen als Live setzen" : "Dieses Rennen als Live setzen"}
                >
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                  <span>{hasAnyLiveRace ? 'Als Live-Rennen wechseln' : 'Set as Live Race'}</span>
                </button>
              )}
              {hasAnyLiveRace && onStopLiveRace && (
                <button
                  type="button"
                  onClick={onStopLiveRace}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-300 hover:text-white border border-rose-500/40 text-xs font-bold transition-all shadow-sm flex items-center space-x-1"
                  title="Stop live broadcast (no race live)"
                >
                  <span>Stop Live</span>
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            className={`p-2 rounded-xl border text-xs font-bold transition-colors ${
              isMuted
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-400 hover:bg-rose-500/30'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
            }`}
            title={isMuted ? 'Hupsignale stummschalten' : 'Hupsignale aktiv'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Sequence Preset Switcher Bar */}
      <div className="py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 relative z-10">
        <div className="flex items-center space-x-2 overflow-x-auto pb-1">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">
            Sequenz:
          </span>
          {[
            { key: '5min', label: '5 Min (RRS 26 Standard)' },
            { key: '3min', label: '3 Min (Bundesliga / Match)' },
            { key: '1min', label: '1 Min (Schnellstart)' },
            { key: 'custom', label: 'Benutzerdefiniert (Custom)' },
          ].map((preset) => (
            <button
              key={preset.key}
              type="button"
              disabled={isRunning || isArmed}
              onClick={() => handleSelectPreset(preset.key as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all disabled:opacity-40 whitespace-nowrap ${
                selectedPreset === preset.key
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30 font-black'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={isRunning || isArmed}
          onClick={() => {
            setShowCustomTable(!showCustomTable);
            setSelectedPreset('custom');
          }}
          className="text-xs font-bold text-sky-400 hover:text-sky-300 flex items-center space-x-1"
        >
          <span>{showCustomTable ? 'Signal-Tabelle ausblenden' : 'Signal-Schritte anpassen / anzeigen'}</span>
        </button>
      </div>

      {/* Custom Sequence Signal Steps Table */}
      {showCustomTable && (
        <div className="my-4 bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-4 relative z-10 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-200">
                Signal-Schritte &amp; Flaggen-Konfiguration
              </h4>
              <p className="text-[11px] text-slate-400">
                Passe Gesamtlaufzeit, Zeitpunkte, Hupen (Akustik) und Flaggen flexibel an.
              </p>
            </div>
            <button
              type="button"
              disabled={isRunning || isArmed}
              onClick={handleAddStep}
              className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center space-x-1 disabled:opacity-40 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Step</span>
            </button>
          </div>

          {/* Adjustable Total Sequence Duration */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>Gesamtdauer der Startsequenz (Total Sequence Time)</span>
              </span>
              <p className="text-[11px] text-slate-400">
                Gesamte Countdown-Laufzeit vor dem eigentlichen Startsignal (0:00).
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-mono text-xs">
                <input
                  type="number"
                  min={0}
                  max={60}
                  disabled={isRunning || isArmed}
                  value={customTotalMinutes}
                  onChange={(e) =>
                    handleCustomDurationChange(
                      Math.max(0, parseInt(e.target.value, 10) || 0),
                      customTotalSeconds
                    )
                  }
                  className="w-8 bg-transparent text-center font-bold focus:outline-none"
                  placeholder="Min"
                />
                <span className="text-slate-500 font-bold">m</span>
                <span className="text-slate-500 font-bold">:</span>
                <input
                  type="number"
                  min={0}
                  max={59}
                  disabled={isRunning || isArmed}
                  value={customTotalSeconds}
                  onChange={(e) =>
                    handleCustomDurationChange(
                      customTotalMinutes,
                      Math.max(0, Math.min(59, parseInt(e.target.value, 10) || 0))
                    )
                  }
                  className="w-8 bg-transparent text-center font-bold focus:outline-none"
                  placeholder="Sek"
                />
                <span className="text-slate-500 font-bold">s</span>
              </div>
              <span className="text-xs font-mono font-bold text-amber-400">
                = {formatSecondsToTime(customTotalMinutes * 60 + customTotalSeconds)}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 font-bold border-b border-slate-800">
                  <th className="pb-2 w-7"></th>
                  <th className="pb-2">Zeit (Min:Sek)</th>
                  <th className="pb-2 text-center">Hupe (Ton)</th>
                  <th className="pb-2">Flagge / Signal</th>
                  <th className="pb-2">Flaggen-Aktion</th>
                  <th className="pb-2 text-right">Aktion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {steps.map((step, idx) => (
                  <tr
                    key={step.id}
                    draggable={!isRunning && !isArmed}
                    onDragStart={(e) => {
                      setDraggedStepIdx(idx);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', String(idx));
                    }}
                    onDragEnter={(e) => {
                      e.preventDefault();
                      if (dragOverStepIdx !== idx) setDragOverStepIdx(idx);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverStepIdx !== idx) setDragOverStepIdx(idx);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedStepIdx !== null && draggedStepIdx !== idx) {
                        setSteps((prev) => {
                          const next = [...prev];
                          const [moved] = next.splice(draggedStepIdx, 1);
                          next.splice(idx, 0, moved);
                          return next;
                        });
                      }
                      setDraggedStepIdx(null);
                      setDragOverStepIdx(null);
                    }}
                    onDragEnd={() => {
                      setDraggedStepIdx(null);
                      setDragOverStepIdx(null);
                    }}
                    className={`hover:bg-slate-900/50 transition-colors ${
                      draggedStepIdx === idx
                        ? 'opacity-40'
                        : dragOverStepIdx === idx
                        ? 'bg-amber-500/10 border-t-2 border-amber-400'
                        : ''
                    }`}
                  >
                    <td className="py-2.5 pr-1.5">
                      <span
                        className={`inline-flex items-center justify-center text-slate-500 ${
                          isRunning || isArmed ? 'opacity-30 cursor-not-allowed' : 'cursor-grab active:cursor-grabbing hover:text-amber-400'
                        }`}
                        title="Per Drag & Drop verschieben"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>
                    </td>
                    <td className="py-2.5 pr-2">
                      <div className="flex items-center space-x-1">
                        <input
                          type="number"
                          min={0}
                          max={60}
                          disabled={isRunning || isArmed}
                          value={step.minutes}
                          onChange={(e) =>
                            handleUpdateStep(step.id, {
                              minutes: Math.max(0, parseInt(e.target.value, 10) || 0),
                            })
                          }
                          className="w-12 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-center text-xs text-white"
                        />
                        <span className="text-slate-400 font-bold">:</span>
                        <input
                          type="number"
                          min={0}
                          max={59}
                          disabled={isRunning || isArmed}
                          value={step.seconds}
                          onChange={(e) =>
                            handleUpdateStep(step.id, {
                              seconds: Math.max(0, Math.min(59, parseInt(e.target.value, 10) || 0)),
                            })
                          }
                          className="w-12 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-center text-xs text-white"
                        />
                      </div>
                    </td>

                    <td className="py-2.5 px-2 text-center">
                      <label className="inline-flex items-center space-x-1 cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={isRunning || isArmed}
                          checked={step.honk}
                          onChange={(e) => handleUpdateStep(step.id, { honk: e.target.checked })}
                          className="rounded border-slate-700 text-amber-500 focus:ring-0 w-4 h-4"
                        />
                        <span className="text-[11px] text-slate-300 font-sans">
                          {step.honk ? 'Hupe' : 'Keine'}
                        </span>
                      </label>
                    </td>

                    <td className="py-2.5 px-2">
                      <input
                        type="text"
                        disabled={isRunning || isArmed}
                        value={step.flagName}
                        onChange={(e) => handleUpdateStep(step.id, { flagName: e.target.value })}
                        placeholder="z.B. P, I, Black, Orange, 3 min"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white font-sans"
                      />
                    </td>

                    <td className="py-2.5 px-2">
                      <select
                        disabled={isRunning || isArmed}
                        value={step.flagAction}
                        onChange={(e) =>
                          handleUpdateStep(step.id, { flagAction: e.target.value as any })
                        }
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white font-sans focus:outline-none"
                      >
                        <option value="up">↑ Gehisst (UP)</option>
                        <option value="down">↓ Gedippt / Ab (DOWN)</option>
                        <option value="none">— Keine Bewegung</option>
                      </select>
                    </td>

                    <td className="py-2.5 pl-2 text-right">
                      {steps.length > 1 && (
                        <button
                          type="button"
                          disabled={isRunning || isArmed}
                          onClick={() => handleRemoveStep(step.id)}
                          className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Main Countdown Display Card */}
      <div className="py-6 flex flex-col items-center justify-center space-y-4 relative z-10">
        {/* Countdown / Post-Start Elapsed Digits */}
        <div className="flex items-baseline space-x-2">
          <div
            className={`text-6xl sm:text-7xl font-mono font-black tracking-tight ${
              elapsedSeconds !== null && !isRunning && timeLeft === 0
                ? 'text-emerald-400 drop-shadow-[0_0_25px_rgba(52,211,153,0.25)]'
                : 'text-amber-400 drop-shadow-[0_0_25px_rgba(251,191,36,0.25)]'
            }`}
          >
            {elapsedSeconds !== null && !isRunning && timeLeft === 0
              ? formatSecondsToTime(elapsedSeconds)
              : formatSecondsToTime(timeLeft)}
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono">
            {isRunning
              ? 'RUNNING'
              : elapsedSeconds !== null && timeLeft === 0
              ? 'LAUFZEIT'
              : timeLeft === 0
              ? 'STARTED'
              : 'READY'}
          </span>
        </div>

        {/* Active Phase / Flag Banner */}
        <div className="w-full max-w-xl bg-slate-800/80 border border-slate-700 rounded-2xl p-3.5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm ${
                activeStep?.flagAction === 'up'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : activeStep?.flagAction === 'down'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}
            >
              {activeStep?.flagAction === 'up' ? (
                <ArrowUp className="w-5 h-5" />
              ) : activeStep?.flagAction === 'down' ? (
                <ArrowDown className="w-5 h-5" />
              ) : (
                <Flag className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="text-xs font-bold text-white flex items-center space-x-1.5">
                <span>Signal:</span>
                <span className="text-amber-300 font-extrabold">
                  {activeStep ? activeStep.flagName : nextStep ? `Warten auf ${nextStep.flagName}` : 'Bereit'}
                </span>
                {activeStep && (
                  <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-700 text-slate-200">
                    {activeStep.flagAction === 'up' ? 'GEHISST' : activeStep.flagAction === 'down' ? 'GEDIPPT' : ''}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                {activeStep?.honk ? 'Akustisches Signal (Hupe) erfolgt' : 'Kein Tonsignal bei diesem Schritt'}
              </p>
            </div>
          </div>

          {nextStep && (
            <div className="text-right pl-3 border-l border-slate-700">
              <span className="text-[10px] text-slate-400 block uppercase font-bold">Next Signal in</span>
              <span className="text-xs font-mono font-bold text-sky-400">
                {formatSecondsToTime(timeLeft - (nextStep.minutes * 60 + nextStep.seconds))}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Armed Status Bar (if programmed start is active) */}
      {isArmed && (
        <div className="mb-4 bg-amber-500/15 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-200 animate-pulse relative z-10">
          <div className="flex items-center space-x-3">
            <Clock className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                Programmierter Start ist scharf geschaltet!
              </div>
              <div className="text-xs text-amber-200/90 font-mono">
                Startet automatisch um <strong>{scheduledHour}:{scheduledMinute}:{scheduledSecond}</strong>{' '}
                (in {secondsUntilArmedStart !== null ? formatSecondsToTime(secondsUntilArmedStart) : '...'})
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancelArmed}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-600 transition-colors"
          >
            Scharfschaltung abbrechen
          </button>
        </div>
      )}

      {/* Control Actions Bar: Direct Start vs Scheduled Start */}
      <div className="pt-4 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
        {/* OPTION 1: Direct Start Now */}
        <div className="bg-slate-850 bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-300">
              <Play className="w-4 h-4 text-emerald-400" />
              <span>1. Sofortiger Start (Direct Start)</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Startet die Countdown-Sequenz ({formatSecondsToTime(getSequenceDurationSec())}) sofort per Klick.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            {!isRunning ? (
              <button
                type="button"
                disabled={isArmed}
                onClick={handleStartNow}
                className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black text-xs shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-40"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Sequenz JETZT starten</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleTogglePause}
                className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/30 transition-all flex items-center justify-center space-x-2"
              >
                <Pause className="w-4 h-4 fill-current" />
                <span>Pausieren</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors"
              title="Reset sequence"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleAPPostponement}
              className="px-3.5 py-3 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white font-black text-xs border border-rose-500/50 shadow-lg shadow-rose-600/20 transition-all flex items-center space-x-1.5"
              title="Start abbrechen: Countdown reset, 2 Hupsignale, Flagge AP am Signalmast hissen"
            >
              <Flag className="w-4 h-4 fill-white" />
              <span>AP</span>
            </button>
          </div>
        </div>

        {/* OPTION 2: Scheduled Start Time */}
        <div className="bg-slate-850 bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-300">
              <Calendar className="w-4 h-4 text-sky-400" />
              <span>2. Start auf Uhrzeit programmieren (Scheduled Start)</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Choose the exact time. The sequence will arm and start at the scheduled time.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1 bg-slate-950 border border-slate-700 rounded-xl px-2 py-1.5 font-mono text-xs text-white">
              <input
                type="number"
                min={0}
                max={23}
                disabled={isRunning || isArmed}
                value={scheduledHour}
                onChange={(e) => setScheduledHour(e.target.value.padStart(2, '0'))}
                className="w-8 bg-transparent text-center focus:outline-none"
                placeholder="HH"
              />
              <span className="text-slate-500 font-bold">:</span>
              <input
                type="number"
                min={0}
                max={59}
                disabled={isRunning || isArmed}
                value={scheduledMinute}
                onChange={(e) => setScheduledMinute(e.target.value.padStart(2, '0'))}
                className="w-8 bg-transparent text-center focus:outline-none"
                placeholder="MM"
              />
              <span className="text-slate-500 font-bold">:</span>
              <input
                type="number"
                min={0}
                max={59}
                disabled={isRunning || isArmed}
                value={scheduledSecond}
                onChange={(e) => setScheduledSecond(e.target.value.padStart(2, '0'))}
                className="w-8 bg-transparent text-center focus:outline-none"
                placeholder="SS"
              />
            </div>

            <button
              type="button"
              disabled={isRunning || isArmed}
              onClick={handleArmScheduledStart}
              className="flex-1 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-black text-xs shadow-lg shadow-sky-600/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-40"
            >
              <Clock className="w-4 h-4" />
              <span>Uhrzeit scharfstellen</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
