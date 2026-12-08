'use client';

import React, { useState, useEffect } from 'react';
import { formatSecondsToTime } from '@/lib/utils';
import { FlagpoleState } from '@/lib/types';
import { 
  Flag, 
  Volume2, 
  Clock, 
  CheckCircle2, 
  X, 
  ChevronRight, 
  Sparkles, 
  Info,
  ShieldAlert,
  AlertTriangle,
  RotateCcw,
  Edit3,
  Save,
  Plus,
  Check
} from 'lucide-react';

export interface FlagDefinition {
  id: string;
  name: string;
  type: 'flag' | 'pennant';
  category: 'postponement' | 'start' | 'safety' | 'abandonment' | 'info';
  meaning: string;
  soundSignal?: string;
  renderSvg: (className?: string) => React.ReactNode;
}

export const SIGNAL_FLAGS: Record<string, FlagDefinition> = {
  AP: {
    id: 'AP',
    name: 'Pennant AP (Answering Pennant)',
    type: 'pennant',
    category: 'postponement',
    meaning: 'Postponement. Races not started are postponed.',
    soundSignal: '2 horn signals when hoisted / 1 horn signal when lowered (1 min before warning)',
    renderSvg: (className = 'w-16 h-9') => (
      <svg viewBox="0 0 100 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <clipPath id="pennant-clip">
            <polygon points="0,0 100,25 0,50" />
          </clipPath>
        </defs>
        <g clipPath="url(#pennant-clip)">
          <rect x="0" y="0" width="20" height="50" fill="#dc2626" />
          <rect x="20" y="0" width="20" height="50" fill="#ffffff" />
          <rect x="40" y="0" width="20" height="50" fill="#dc2626" />
          <rect x="60" y="0" width="20" height="50" fill="#ffffff" />
          <rect x="80" y="0" width="20" height="50" fill="#dc2626" />
        </g>
        <polygon points="0,0 100,25 0,50" fill="none" stroke="#64748b" strokeWidth="1" />
      </svg>
    ),
  },
  D: {
    id: 'D',
    name: 'Flag D (Delta)',
    type: 'flag',
    category: 'start',
    meaning: 'Harbor departure granted! Boats may leave the harbor / beach and proceed to the race area.',
    soundSignal: '1 horn signal when hoisted',
    renderSvg: (className = 'w-14 h-10') => (
      <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="70" height="50" fill="#facc15" stroke="#64748b" strokeWidth="1" />
        <rect x="0" y="16.5" width="70" height="17" fill="#1d4ed8" />
      </svg>
    ),
  },
  A: {
    id: 'A',
    name: 'Flag A (Alpha)',
    type: 'flag',
    category: 'postponement',
    meaning: 'No more racing today.',
    soundSignal: 'No separate sound signal (usually flown below AP or N)',
    renderSvg: (className = 'w-14 h-10') => (
      <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <polygon points="0,0 70,0 50,25 70,50 0,50" fill="#ffffff" stroke="#64748b" strokeWidth="1" />
        <polygon points="35,0 70,0 50,25 70,50 35,50 35,0" fill="#1d4ed8" />
      </svg>
    ),
  },
  H: {
    id: 'H',
    name: 'Flag H (Hotel)',
    type: 'flag',
    category: 'postponement',
    meaning: 'Further signals will be made ashore.',
    soundSignal: 'Hoisted together with main signal flag',
    renderSvg: (className = 'w-14 h-10') => (
      <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="35" height="50" fill="#ffffff" stroke="#64748b" strokeWidth="1" />
        <rect x="35" y="0" width="35" height="50" fill="#dc2626" stroke="#64748b" strokeWidth="1" />
      </svg>
    ),
  },
  N: {
    id: 'N',
    name: 'Flag N (November)',
    type: 'flag',
    category: 'abandonment',
    meaning: 'Race abandoned. All boats return to the starting area.',
    soundSignal: '3 horn signals when hoisted / 1 horn signal when lowered',
    renderSvg: (className = 'w-14 h-10') => (
      <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="checkers-n" width="35" height="25" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="17.5" height="12.5" fill="#1d4ed8" />
            <rect x="17.5" y="0" width="17.5" height="12.5" fill="#ffffff" />
            <rect x="0" y="12.5" width="17.5" height="12.5" fill="#ffffff" />
            <rect x="17.5" y="12.5" width="17.5" height="12.5" fill="#1d4ed8" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="70" height="50" fill="url(#checkers-n)" stroke="#64748b" strokeWidth="1" />
      </svg>
    ),
  },
  Y: {
    id: 'Y',
    name: 'Flag Y (Yankee)',
    type: 'flag',
    category: 'safety',
    meaning: 'Personal flotation devices (lifejackets) required (RRS 40)! All competitors must wear PFDs.',
    soundSignal: '1 horn signal when hoisted',
    renderSvg: (className = 'w-14 h-10') => (
      <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <clipPath id="rect-clip-y">
            <rect x="0" y="0" width="70" height="50" />
          </clipPath>
        </defs>
        <g clipPath="url(#rect-clip-y)">
          <rect x="0" y="0" width="70" height="50" fill="#facc15" stroke="#64748b" strokeWidth="1" />
          {[-40, -20, 0, 20, 40, 60, 80].map((offset, i) => (
            <polygon key={i} points={`${offset},0 ${offset + 15},0 ${offset + 45},50 ${offset + 30},50`} fill="#dc2626" />
          ))}
        </g>
        <rect x="0" y="0" width="70" height="50" fill="none" stroke="#64748b" strokeWidth="1" />
      </svg>
    ),
  },
  L: {
    id: 'L',
    name: 'Flag L (Lima)',
    type: 'flag',
    category: 'info',
    meaning: 'Come within hail or check the Official Notice Board.',
    soundSignal: '1 horn signal when hoisted',
    renderSvg: (className = 'w-14 h-10') => (
      <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="35" height="25" fill="#facc15" />
        <rect x="35" y="0" width="35" height="25" fill="#0f172a" />
        <rect x="0" y="25" width="35" height="25" fill="#0f172a" />
        <rect x="35" y="25" width="35" height="25" fill="#facc15" />
        <rect x="0" y="0" width="70" height="50" fill="none" stroke="#64748b" strokeWidth="1" />
      </svg>
    ),
  },
  P: {
    id: 'P',
    name: 'Flag P (Papa / Blue Peter)',
    type: 'flag',
    category: 'start',
    meaning: 'Preparatory Signal (4 minutes before start).',
    soundSignal: '1 horn signal when hoisted / 1 long horn signal when lowered (1 min before start)',
    renderSvg: (className = 'w-14 h-10') => (
      <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="70" height="50" fill="#1d4ed8" stroke="#64748b" strokeWidth="1" />
        <rect x="23" y="16.5" width="24" height="17" fill="#ffffff" />
      </svg>
    ),
  },
  I: {
    id: 'I',
    name: 'Flag I (India / Round-an-End)',
    type: 'flag',
    category: 'start',
    meaning: 'RRS 30.1: Boat on course side must sail around the ends of the starting line to start.',
    soundSignal: '1 horn signal',
    renderSvg: (className = 'w-14 h-10') => (
      <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="70" height="50" fill="#facc15" stroke="#64748b" strokeWidth="1" />
        <circle cx="35" cy="25" r="11" fill="#0f172a" />
      </svg>
    ),
  },
  U: {
    id: 'U',
    name: 'Flag U (Uniform Flag)',
    type: 'flag',
    category: 'start',
    meaning: 'RRS 30.3: Disqualification (UFD) if boat is in the triangle in the last minute before start.',
    soundSignal: '1 horn signal',
    renderSvg: (className = 'w-14 h-10') => (
      <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="35" height="25" fill="#dc2626" />
        <rect x="35" y="0" width="35" height="25" fill="#ffffff" />
        <rect x="0" y="25" width="35" height="25" fill="#ffffff" />
        <rect x="35" y="25" width="35" height="25" fill="#dc2626" />
        <rect x="0" y="0" width="70" height="50" fill="none" stroke="#64748b" strokeWidth="1" />
      </svg>
    ),
  },
  BLACK: {
    id: 'BLACK',
    name: 'Black Flag (Black Flag Rule)',
    type: 'flag',
    category: 'start',
    meaning: 'RRS 30.4: Immediate disqualification (BFD) without a hearing for starting in the last minute.',
    soundSignal: '1 horn signal',
    renderSvg: (className = 'w-14 h-10') => (
      <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="70" height="50" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
      </svg>
    ),
  },
  PENNANT_1: {
    id: '1',
    name: 'Numeral Pennant 1',
    type: 'pennant',
    category: 'postponement',
    meaning: 'Postponed by 1 hour.',
    renderSvg: (className = 'w-16 h-9') => (
      <svg viewBox="0 0 100 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <clipPath id="pennant-clip-1">
            <polygon points="0,0 100,25 0,50" />
          </clipPath>
        </defs>
        <g clipPath="url(#pennant-clip-1)">
          <rect x="0" y="0" width="100" height="50" fill="#ffffff" />
          <circle cx="35" cy="25" r="14" fill="#dc2626" />
        </g>
        <polygon points="0,0 100,25 0,50" fill="none" stroke="#64748b" strokeWidth="1" />
      </svg>
    ),
  },
  PENNANT_2: {
    id: '2',
    name: 'Numeral Pennant 2',
    type: 'pennant',
    category: 'postponement',
    meaning: 'Postponed by 2 hours.',
    renderSvg: (className = 'w-16 h-9') => (
      <svg viewBox="0 0 100 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <clipPath id="pennant-clip-2">
            <polygon points="0,0 100,25 0,50" />
          </clipPath>
        </defs>
        <g clipPath="url(#pennant-clip-2)">
          <rect x="0" y="0" width="100" height="50" fill="#1d4ed8" />
          <circle cx="35" cy="25" r="14" fill="#ffffff" />
        </g>
        <polygon points="0,0 100,25 0,50" fill="none" stroke="#64748b" strokeWidth="1" />
      </svg>
    ),
  },
  '3': {
    id: '3',
    name: 'Start Flag 3 (3 Minutes)',
    type: 'flag',
    category: 'start',
    meaning: 'Start Sequence: 3 minutes to start (Flag 3 hoisted).',
    soundSignal: '1 horn signal when hoisted',
    renderSvg: (className = 'w-14 h-10') => (
      <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="70" height="50" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" rx="2" />
        <text x="35" y="37" fill="#38bdf8" fontSize="32" fontWeight="900" textAnchor="middle" fontFamily="ui-sans-serif, system-ui, sans-serif">3</text>
      </svg>
    ),
  },
  '2': {
    id: '2',
    name: 'Start Flag 2 (2 Minutes)',
    type: 'flag',
    category: 'start',
    meaning: 'Start Sequence: 2 minutes to start (Flag 2 hoisted).',
    soundSignal: '1 horn signal when hoisted',
    renderSvg: (className = 'w-14 h-10') => (
      <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="70" height="50" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" rx="2" />
        <text x="35" y="37" fill="#facc15" fontSize="32" fontWeight="900" textAnchor="middle" fontFamily="ui-sans-serif, system-ui, sans-serif">2</text>
      </svg>
    ),
  },
  '1': {
    id: '1',
    name: 'Start Flag 1 (1 Minute)',
    type: 'flag',
    category: 'start',
    meaning: 'Start Sequence: 1 minute to start (Flag 1 hoisted).',
    soundSignal: '1 long horn signal when hoisted',
    renderSvg: (className = 'w-14 h-10') => (
      <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="70" height="50" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" rx="2" />
        <text x="35" y="37" fill="#ef4444" fontSize="32" fontWeight="900" textAnchor="middle" fontFamily="ui-sans-serif, system-ui, sans-serif">1</text>
      </svg>
    ),
  },
};

export function resolveFlagDef(flagId?: string): FlagDefinition | undefined {
  if (!flagId) return undefined;
  if (flagId.startsWith('CUSTOM:')) {
    const customText = flagId.slice(7);
    return {
      id: flagId,
      name: customText,
      type: 'flag',
      category: 'info',
      meaning: customText,
      soundSignal: '1 horn signal when hoisted',
      renderSvg: (className = 'w-14 h-10') => (
        <svg viewBox="0 0 70 50" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="0" y="0" width="70" height="50" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" rx="3" />
          <text
            x="35"
            y="34"
            fill="#ffffff"
            fontSize={customText.length > 5 ? 12 : customText.length > 3 ? 16 : 22}
            fontWeight="900"
            textAnchor="middle"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            {customText}
          </text>
        </svg>
      ),
    };
  }
  return SIGNAL_FLAGS[flagId];
}

export const PRESET_COMBINATIONS = [
  {
    label: '🚩 AP (Start postponed)',
    topFlag: 'AP',
    bottomFlag: undefined,
    description: 'Start postponed (AP hoisted). 1 horn signal when lowered (1 min before warning).',
    soundSignal: '2 horn signals when hoisted',
  },
  {
    label: '🚩 AP over 1 (1 hr postponement)',
    topFlag: 'AP',
    bottomFlag: '1',
    description: 'Start postponed by 1 hour from scheduled warning time.',
    soundSignal: '2 horn signals when hoisted',
  },
  {
    label: '🚩 AP over H (Wait ashore)',
    topFlag: 'AP',
    bottomFlag: 'H',
    description: 'Start postponed. Further signals will be made ashore.',
    soundSignal: '2 horn signals when hoisted',
  },
  {
    label: '🚩 AP over A (No more races today)',
    topFlag: 'AP',
    bottomFlag: 'A',
    description: 'No more racing today. Regatta concluded for the day.',
    soundSignal: '2 horn signals when hoisted',
  },
  {
    label: '🚩 Flag D (Harbor departure)',
    topFlag: 'D',
    bottomFlag: undefined,
    description: 'Harbor departure granted! Boats may leave the harbor.',
    soundSignal: '1 horn signal when hoisted',
  },
  {
    label: '🚩 Flag Y (PFDs required)',
    topFlag: 'Y',
    bottomFlag: undefined,
    description: 'Lifejackets mandatory (RRS 40)! All competitors must wear PFDs.',
    soundSignal: '1 horn signal when hoisted',
  },
  {
    label: '🚩 N over A (Abandoned for today)',
    topFlag: 'N',
    bottomFlag: 'A',
    description: 'All races abandoned. No more racing today.',
    soundSignal: '3 horn signals when hoisted',
  },
  {
    label: '🚩 Flag L (Notice Board)',
    topFlag: 'L',
    bottomFlag: undefined,
    description: 'Check the Official Notice Board or race committee updates.',
    soundSignal: '1 horn signal when hoisted',
  },
];

interface ProvisionalResultItem {
  rankLabel: string;
  sailOrBoat: string;
  teamName: string;
}

interface FlagpoleCourseSettings {
  courseType?: string;
  courseLengthNm?: number;
  laps?: number;
  gateType?: string;
}

interface DigitalFlagpoleProps {
  flagpole?: FlagpoleState;
  onUpdateFlagpole?: (newState: FlagpoleState) => Promise<void> | void;
  mode?: 'interactive' | 'display';
  provisionalResults?: ProvisionalResultItem[];
  onViewAllResults?: () => void;
  courseSettings?: FlagpoleCourseSettings;
}

export default function DigitalFlagpole({
  flagpole,
  onUpdateFlagpole,
  mode = 'display',
  provisionalResults,
  onViewAllResults,
  courseSettings,
}: DigitalFlagpoleProps) {
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [pickingSlot, setPickingSlot] = useState<'top' | 'bottom' | 'rightTop' | 'rightBottom'>('top');
  const [isSaving, setIsSaving] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [descriptionInput, setDescriptionInput] = useState(flagpole?.description || '');
  const [isEditingNotice, setIsEditingNotice] = useState(false);
  const [noticeInput, setNoticeInput] = useState(flagpole?.participantNotice || '');
  const [customFlagText, setCustomFlagText] = useState('');

  // Live countdown ticker (250ms for crisp zero-delay flag flips)
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(() => {
    if (flagpole?.countdownTargetTime) {
      const diff = Math.max(0, Math.round((new Date(flagpole.countdownTargetTime).getTime() - Date.now()) / 1000));
      return diff;
    }
    return flagpole?.countdownSeconds ?? null;
  });

  useEffect(() => {
    if (!flagpole?.countdownTargetTime) {
      setSecondsRemaining(flagpole?.countdownSeconds ?? null);
      return;
    }
    const updateCountdown = () => {
      const diff = Math.max(0, Math.round((new Date(flagpole.countdownTargetTime!).getTime() - Date.now()) / 1000));
      setSecondsRemaining(diff);
    };
    updateCountdown();
    const interval = setInterval(updateCountdown, 250);
    return () => clearInterval(interval);
  }, [flagpole?.countdownTargetTime, flagpole?.countdownSeconds]);

  // Compute zero-delay flags locally during start sequence when preset is known
  const sequenceReachedZero = Boolean(
    flagpole?.isStartSequence &&
      flagpole?.countdownTargetTime &&
      secondsRemaining === 0
  );

  const effectiveFlags = (() => {
    if (sequenceReachedZero) {
      // Starting gun has fired at countdownTargetTime: all starting flags are down
      return { top: undefined, bottom: undefined, rightTop: undefined, rightBottom: undefined };
    }
    if (
      flagpole?.isStartSequence &&
      flagpole?.countdownTargetTime &&
      secondsRemaining !== null &&
      secondsRemaining > 0 &&
      flagpole.sequencePreset &&
      flagpole.sequencePreset !== 'custom'
    ) {
      const classFlagId = flagpole.activeClassName ? `CUSTOM:${flagpole.activeClassName}` : 'CUSTOM:CLASS';
      if (flagpole.sequencePreset === '5min') {
        if (secondsRemaining > 240) return { top: classFlagId, bottom: undefined, rightTop: undefined, rightBottom: undefined };
        if (secondsRemaining > 60) return { top: classFlagId, bottom: undefined, rightTop: 'P', rightBottom: undefined };
        return { top: classFlagId, bottom: undefined, rightTop: undefined, rightBottom: undefined };
      }
      if (flagpole.sequencePreset === '3min') {
        if (secondsRemaining > 120) return { top: '3', bottom: undefined, rightTop: undefined, rightBottom: undefined };
        if (secondsRemaining > 60) return { top: '2', bottom: undefined, rightTop: undefined, rightBottom: undefined };
        return { top: '1', bottom: undefined, rightTop: undefined, rightBottom: undefined };
      }
      if (flagpole.sequencePreset === '1min') {
        return { top: '1', bottom: undefined, rightTop: undefined, rightBottom: undefined };
      }
    }
    return {
      top: flagpole?.topFlag,
      bottom: flagpole?.bottomFlag,
      rightTop: flagpole?.rightTopFlag,
      rightBottom: flagpole?.rightBottomFlag,
    };
  })();

  const topDef = effectiveFlags.top ? resolveFlagDef(effectiveFlags.top) : undefined;
  const bottomDef = effectiveFlags.bottom ? resolveFlagDef(effectiveFlags.bottom) : undefined;
  const rightTopDef = effectiveFlags.rightTop ? resolveFlagDef(effectiveFlags.rightTop) : undefined;
  const rightBottomDef = effectiveFlags.rightBottom ? resolveFlagDef(effectiveFlags.rightBottom) : undefined;
  const hasFlags = !!(topDef || bottomDef || rightTopDef || rightBottomDef);

  // Post-start elapsed stopwatch (counts UP after 0:00 until finished or AP/reset)
  const effectiveRaceStartedAt =
    !hasFlags && (flagpole?.raceStartedAt || (sequenceReachedZero ? flagpole?.countdownTargetTime : undefined))
      ? (flagpole?.raceStartedAt || flagpole?.countdownTargetTime)
      : undefined;

  const isCountingDown = Boolean(
    !effectiveRaceStartedAt &&
      (flagpole?.isStartSequence || (secondsRemaining !== null && secondsRemaining > 0))
  );

  const [raceElapsedSeconds, setRaceElapsedSeconds] = useState<number | null>(() => {
    if (effectiveRaceStartedAt && !isCountingDown && !hasFlags) {
      return Math.max(0, Math.floor((Date.now() - new Date(effectiveRaceStartedAt).getTime()) / 1000));
    }
    return null;
  });

  useEffect(() => {
    if (!effectiveRaceStartedAt || isCountingDown || hasFlags) {
      setRaceElapsedSeconds(null);
      return;
    }
    const updateElapsed = () => {
      setRaceElapsedSeconds(Math.max(0, Math.floor((Date.now() - new Date(effectiveRaceStartedAt).getTime()) / 1000)));
    };
    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);
    return () => clearInterval(interval);
  }, [effectiveRaceStartedAt, isCountingDown, hasFlags]);

  useEffect(() => {
    if (flagpole?.description) {
      setDescriptionInput(flagpole.description);
    }
  }, [flagpole?.description]);

  useEffect(() => {
    if (flagpole?.participantNotice !== undefined) {
      setNoticeInput(flagpole.participantNotice);
    }
  }, [flagpole?.participantNotice]);

  const getDefaultNotice = () => {
    if (flagpole?.participantNotice) return flagpole.participantNotice;
    if (flagpole?.topFlag === 'D') return 'Harbor departure granted. Please proceed to the starting area in good time.';
    if (flagpole?.topFlag === 'AP' && flagpole?.bottomFlag === 'A') return 'No more races today. You may pack up.';
    if (flagpole?.topFlag === 'AP') return 'Start postponed. Watch for AP being lowered (1 horn signal, 1 minute before the warning signal).';
    if (flagpole?.topFlag === 'Y') return 'Wearing personal flotation devices (lifejackets) is now mandatory for all crew.';
    return 'Please follow all Race Committee instructions.';
  };

  const handleSaveDescription = async () => {
    if (!onUpdateFlagpole || !flagpole) return;
    setIsSaving(true);
    try {
      await onUpdateFlagpole({
        ...flagpole,
        description: descriptionInput.trim(),
      });
      setIsEditingDescription(false);
    } catch (err) {
      console.error('Failed to update flagpole description:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveNotice = async () => {
    if (!onUpdateFlagpole || !flagpole) return;
    setIsSaving(true);
    try {
      await onUpdateFlagpole({
        ...flagpole,
        participantNotice: noticeInput.trim() || undefined,
      });
      setIsEditingNotice(false);
    } catch (err) {
      console.error('Failed to update participant notice:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleApplyPreset = async (preset: typeof PRESET_COMBINATIONS[0]) => {
    if (!onUpdateFlagpole) return;
    setIsSaving(true);
    try {
      await onUpdateFlagpole({
        topFlag: preset.topFlag,
        bottomFlag: preset.bottomFlag,
        rightTopFlag: undefined,
        rightBottomFlag: undefined,
        raisedAt: new Date().toISOString(),
        description: preset.description,
        soundSignal: preset.soundSignal,
      });
      setIsSelectorOpen(false);
    } catch (err) {
      console.error('Failed to update flagpole:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearMast = async () => {
    if (!onUpdateFlagpole) return;
    setIsSaving(true);
    try {
      await onUpdateFlagpole({
        topFlag: undefined,
        bottomFlag: undefined,
        rightTopFlag: undefined,
        rightBottomFlag: undefined,
        raisedAt: new Date().toISOString(),
        description: 'Mast clear / flags lowered.',
        soundSignal: '1 horn signal when lowering AP',
      });
      setIsSelectorOpen(false);
    } catch (err) {
      console.error('Failed to clear flagpole:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectIndividualFlag = async (flagId: string) => {
    if (!onUpdateFlagpole) return;
    setIsSaving(true);
    try {
      const newTop = pickingSlot === 'top' ? flagId : flagpole?.topFlag;
      const newBottom = pickingSlot === 'bottom' ? flagId : flagpole?.bottomFlag;
      const newRightTop = pickingSlot === 'rightTop' ? flagId : flagpole?.rightTopFlag;
      const newRightBottom = pickingSlot === 'rightBottom' ? flagId : flagpole?.rightBottomFlag;
      const def = resolveFlagDef(flagId);

      await onUpdateFlagpole({
        ...(flagpole || {}),
        topFlag: newTop,
        bottomFlag: newBottom,
        rightTopFlag: newRightTop,
        rightBottomFlag: newRightBottom,
        raisedAt: new Date().toISOString(),
        description: def?.meaning || 'Signal flag hoisted',
        soundSignal: def?.soundSignal || '1 horn signal',
      });
      setIsSelectorOpen(false);
      setCustomFlagText('');
    } catch (err) {
      console.error('Failed to set flag:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const formatRaisedTime = (isoString?: string) => {
    if (!isoString) return null;
    try {
      const date = new Date(isoString);
      const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
      const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60000);
      
      let relativeStr = '';
      if (diffMinutes < 1) relativeStr = 'just now';
      else if (diffMinutes < 60) relativeStr = `${diffMinutes}m ago`;
      else {
        const hours = Math.floor(diffMinutes / 60);
        relativeStr = `${hours}h ago`;
      }

      return `${timeStr} (${relativeStr})`;
    } catch {
      return null;
    }
  };

  return (
    <div className="bg-white border border-slate-300 rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shadow-sm">
            <Flag className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-slate-900 flex flex-wrap items-center gap-2">
              <span>Digital Flagpole</span>
              {flagpole?.activeClassName && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-sky-100 text-sky-800 border border-sky-200">
                  {flagpole.activeClassName}
                </span>
              )}
              {hasFlags && (
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-700 border border-amber-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                  <span>SIGNALS HOISTED</span>
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-500">
              Official World Sailing Signal Flags &amp; Acoustic Horn Signals
            </p>
          </div>
        </div>

        {mode === 'interactive' && (
          <div className="flex items-center space-x-2">
            {hasFlags && (
              <button
                type="button"
                onClick={handleClearMast}
                disabled={isSaving}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 transition-colors flex items-center space-x-1.5"
                title="Lower flags / clear mast"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Mast</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsSelectorOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md shadow-sky-600/20 transition-all flex items-center space-x-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Set / Change Flag</span>
            </button>
          </div>
        )}
      </div>

      {/* Active Start Sequence Countdown Ticker */}
      {isCountingDown && (
        <div className="mt-4 bg-gradient-to-r from-red-600 via-amber-600 to-orange-500 text-white p-3.5 rounded-2xl shadow-lg flex items-center justify-between animate-pulse">
          <div className="flex items-center space-x-2.5">
            <span className="w-3 h-3 rounded-full bg-white animate-ping" />
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-red-100 flex items-center space-x-1.5 flex-wrap gap-y-1">
                <span>World Sailing Start Sequence Active</span>
                {flagpole?.activeClassName && (
                  <span className="bg-white/20 border border-white/30 px-2 py-0.5 rounded-full font-bold">
                    {flagpole.activeClassName}
                  </span>
                )}
                {flagpole?.activeFlightNumber && (
                  <span className="bg-black/30 border border-white/30 px-2 py-0.5 rounded-full font-bold">
                    Flight {flagpole.activeFlightNumber}
                  </span>
                )}
                {flagpole?.activeRaceNumber && (
                  <span className="bg-black/30 border border-white/30 px-2 py-0.5 rounded-full font-bold">
                    Race {flagpole.activeRaceNumber}
                  </span>
                )}
              </div>
              <div className="text-sm font-extrabold text-white">
                {secondsRemaining !== null && secondsRemaining > 0 
                  ? `Start in ${Math.floor(secondsRemaining / 60)}:${String(secondsRemaining % 60).padStart(2, '0')} min` 
                  : 'START SIGNAL GIVEN (00:00)'}
              </div>
            </div>
          </div>
          <div className="font-mono text-2xl font-black bg-black/30 px-3.5 py-1 rounded-xl tracking-wider border border-white/20">
            {secondsRemaining !== null ? `${Math.floor(secondsRemaining / 60)}:${String(secondsRemaining % 60).padStart(2, '0')}` : '00:00'}
          </div>
        </div>
      )}

      {/* Post-Start Elapsed Race Stopwatch (after 0:00 until finished/AP/reset) */}
      {raceElapsedSeconds !== null && !isCountingDown && !hasFlags && (
        <div className="mt-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-3.5 rounded-2xl shadow-lg flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <span className="w-3 h-3 rounded-full bg-white animate-ping" />
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-emerald-100 flex items-center space-x-1.5 flex-wrap gap-y-1">
                <span>Race Live</span>
                {flagpole?.activeClassName && (
                  <span className="bg-white/20 border border-white/30 px-2 py-0.5 rounded-full font-bold">
                    {flagpole.activeClassName}
                  </span>
                )}
                {flagpole?.activeFlightNumber && (
                  <span className="bg-black/25 border border-white/30 px-2 py-0.5 rounded-full font-bold">
                    Flight {flagpole.activeFlightNumber}
                  </span>
                )}
                {flagpole?.activeRaceNumber && (
                  <span className="bg-black/25 border border-white/30 px-2 py-0.5 rounded-full font-bold">
                    Race {flagpole.activeRaceNumber}
                  </span>
                )}
              </div>
              <div className="text-sm font-extrabold text-white">
                All starting flags lowered &bull; Race timer running
              </div>
            </div>
          </div>
          <div className="font-mono text-2xl font-black bg-black/25 px-3.5 py-1 rounded-xl tracking-wider border border-white/20">
            {Math.floor(raceElapsedSeconds / 60)}:{String(raceElapsedSeconds % 60).padStart(2, '0')}
          </div>
        </div>
      )}

      {/* Latest 3 Provisional Results inside Flagpole Card */}
      {provisionalResults && provisionalResults.length > 0 && (
        <div className="mt-4 p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-black uppercase tracking-wider text-sky-900 flex items-center space-x-1.5 flex-wrap gap-y-1">
              <span>Latest Results</span>
              {(flagpole?.activeFlightNumber || flagpole?.activeRaceNumber) && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200 normal-case">
                  {flagpole?.activeFlightNumber ? `Flight ${flagpole.activeFlightNumber} • ` : ''}
                  {flagpole?.activeRaceNumber ? `Race ${flagpole.activeRaceNumber}` : ''}
                </span>
              )}
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 normal-case">
                provisional
              </span>
            </div>
            {onViewAllResults && (
              <button
                type="button"
                onClick={onViewAllResults}
                className="text-xs font-bold text-sky-700 hover:text-sky-900 hover:underline flex items-center space-x-1"
              >
                <span>View all results &rarr;</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {provisionalResults.slice(0, 3).map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between bg-white border border-sky-200/80 rounded-xl px-3 py-2 text-xs shadow-sm"
              >
                <div className="flex items-center space-x-2 min-w-0">
                  <span className="font-mono font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md shrink-0">
                    {item.rankLabel}
                  </span>
                  <span className="font-mono font-bold text-slate-700 shrink-0">{item.sailOrBoat}</span>
                  <span className="font-semibold text-slate-900 truncate">{item.teamName}</span>
                </div>
                <span className="text-[10px] text-slate-400 italic ml-1 shrink-0">(provisional)</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Graphic & Information Display */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-5 items-center">
        
        {/* Schematic Flagpole Graphic (4 cols) */}
        <div className="md:col-span-5 flex items-center justify-center bg-slate-50 border border-slate-200 rounded-2xl p-6 min-h-[200px] relative">
          
          {/* Mast Structure */}
          <div className="relative flex items-center justify-center w-full max-w-[260px]">
            
            {/* The vertical pole */}
            <div className="w-2.5 h-48 bg-gradient-to-r from-slate-400 via-slate-200 to-slate-400 rounded-full shadow-inner relative z-0">
              {/* Truck / Ball Finial at top */}
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-gradient-to-tr from-amber-600 to-amber-300 shadow-sm border border-amber-700/40" />
              
              {/* Mast Yardarm / Crossbar (both sides) */}
              <div className="absolute top-5 left-1/2 -translate-x-1/2 w-48 h-1.5 bg-slate-400 rounded-full" />
              
              {/* Left Halyard line */}
              <div className="absolute top-5 -left-12 w-[1px] h-40 bg-slate-400/80" />
              {/* Right Halyard line */}
              <div className="absolute top-5 -right-12 w-[1px] h-40 bg-slate-400/80" />
            </div>

            {/* Left Flag Hoist Container */}
            <div className="absolute top-8 right-1/2 mr-4 flex flex-col space-y-2 z-10">
              {/* Left Top Flag Slot */}
              <div
                onClick={() => {
                  if (mode === 'interactive') {
                    setPickingSlot('top');
                    setIsSelectorOpen(true);
                  }
                }}
                className={`transition-all ${mode === 'interactive' ? 'cursor-pointer hover:scale-105' : ''}`}
                title={topDef ? `${topDef.name}: ${topDef.meaning}` : 'Top Left (Click to set)'}
              >
                {topDef ? (
                  <div className="drop-shadow-md">
                    {topDef.renderSvg('w-16 h-10')}
                  </div>
                ) : (
                  <div className="w-16 h-10 rounded-lg border-2 border-dashed border-slate-300 bg-white/70 flex items-center justify-center text-[10px] text-slate-500 font-bold hover:border-sky-400 hover:text-sky-600">
                    {mode === 'interactive' ? '+ L1' : 'Empty'}
                  </div>
                )}
              </div>

              {/* Left Bottom Flag Slot */}
              <div
                onClick={() => {
                  if (mode === 'interactive') {
                    setPickingSlot('bottom');
                    setIsSelectorOpen(true);
                  }
                }}
                className={`transition-all ${mode === 'interactive' ? 'cursor-pointer hover:scale-105' : ''}`}
                title={bottomDef ? `${bottomDef.name}: ${bottomDef.meaning}` : 'Bottom Left (e.g. Numeral 1 or A)'}
              >
                {bottomDef ? (
                  <div className="drop-shadow-md">
                    {bottomDef.renderSvg('w-16 h-10')}
                  </div>
                ) : (
                  <div className="w-16 h-10 rounded-lg border-2 border-dashed border-slate-300 bg-white/70 flex items-center justify-center text-[10px] text-slate-500 font-bold hover:border-sky-400 hover:text-sky-600">
                    {mode === 'interactive' ? '+ L2' : 'Empty'}
                  </div>
                )}
              </div>
            </div>

            {/* Right Flag Hoist Container */}
            <div className="absolute top-8 left-1/2 ml-4 flex flex-col space-y-2 z-10">
              {/* Right Top Flag Slot */}
              <div
                onClick={() => {
                  if (mode === 'interactive') {
                    setPickingSlot('rightTop');
                    setIsSelectorOpen(true);
                  }
                }}
                className={`transition-all ${mode === 'interactive' ? 'cursor-pointer hover:scale-105' : ''}`}
                title={rightTopDef ? `${rightTopDef.name}: ${rightTopDef.meaning}` : 'Top Right (Click to set)'}
              >
                {rightTopDef ? (
                  <div className="drop-shadow-md">
                    {rightTopDef.renderSvg('w-16 h-10')}
                  </div>
                ) : (
                  <div className="w-16 h-10 rounded-lg border-2 border-dashed border-slate-300 bg-white/70 flex items-center justify-center text-[10px] text-slate-500 font-bold hover:border-sky-400 hover:text-sky-600">
                    {mode === 'interactive' ? '+ R1' : 'Empty'}
                  </div>
                )}
              </div>

              {/* Right Bottom Flag Slot */}
              <div
                onClick={() => {
                  if (mode === 'interactive') {
                    setPickingSlot('rightBottom');
                    setIsSelectorOpen(true);
                  }
                }}
                className={`transition-all ${mode === 'interactive' ? 'cursor-pointer hover:scale-105' : ''}`}
                title={rightBottomDef ? `${rightBottomDef.name}: ${rightBottomDef.meaning}` : 'Bottom Right (Click to set)'}
              >
                {rightBottomDef ? (
                  <div className="drop-shadow-md">
                    {rightBottomDef.renderSvg('w-16 h-10')}
                  </div>
                ) : (
                  <div className="w-16 h-10 rounded-lg border-2 border-dashed border-slate-300 bg-white/70 flex items-center justify-center text-[10px] text-slate-500 font-bold hover:border-sky-400 hover:text-sky-600">
                    {mode === 'interactive' ? '+ R2' : 'Empty'}
                  </div>
                )}
              </div>
            </div>

          </div>

        </div>

        {/* Status & Signal Explanations (7 cols) */}
        <div className="md:col-span-7 space-y-3.5">
          {hasFlags ? (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-700 flex items-center space-x-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>Active Flag Signal</span>
                  </span>
                  {flagpole?.raisedAt && (
                    <span className="text-[11px] font-mono text-slate-500 flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatRaisedTime(flagpole.raisedAt)}</span>
                    </span>
                  )}
                </div>

                <div className="font-extrabold text-slate-900 text-sm">
                  {[
                    topDef ? `${topDef.name}${bottomDef ? ` over ${bottomDef.name}` : ''}` : null,
                    rightTopDef ? `${rightTopDef.name}${rightBottomDef ? ` over ${rightBottomDef.name}` : ''}` : null,
                  ].filter(Boolean).join('  +  ')}
                </div>

                {isEditingDescription ? (
                  <div className="space-y-2 pt-1">
                    <textarea
                      value={descriptionInput}
                      onChange={(e) => setDescriptionInput(e.target.value)}
                      rows={2}
                      className="w-full bg-white border border-amber-400 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500 font-sans"
                      placeholder="Enter custom description / instruction for competitors..."
                    />
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={handleSaveDescription}
                        disabled={isSaving}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center space-x-1 shadow-sm"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save &amp; Publish Notice</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingDescription(false);
                          setDescriptionInput(flagpole?.description || '');
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs hover:bg-white"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="text-xs text-slate-700 leading-relaxed font-medium">
                      {flagpole?.description || topDef?.meaning}
                    </p>
                    {mode === 'interactive' && (
                      <button
                        type="button"
                        onClick={() => setIsEditingDescription(true)}
                        className="text-[11px] font-bold text-amber-700 hover:text-amber-900 hover:underline flex items-center space-x-1 pt-0.5"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit notice for competitors</span>
                      </button>
                    )}
                  </div>
                )}

                {flagpole?.soundSignal && (
                  <div className="flex items-center space-x-2 pt-1 text-xs text-amber-800 font-bold border-t border-amber-500/20">
                    <Volume2 className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Sound Signal: {flagpole.soundSignal}</span>
                  </div>
                )}
              </div>

              {/* Instructions for sailors */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start space-x-2.5">
                <Info className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                <div className="space-y-1.5 w-full">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-800">Notice for Competitors:</p>
                    {mode === 'interactive' && !isEditingNotice && (
                      <button
                        type="button"
                        onClick={() => setIsEditingNotice(true)}
                        className="text-[11px] font-bold text-sky-700 hover:text-sky-900 hover:underline flex items-center space-x-1"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit Notice</span>
                      </button>
                    )}
                  </div>

                  {isEditingNotice ? (
                    <div className="space-y-2 pt-1">
                      <textarea
                        value={noticeInput}
                        onChange={(e) => setNoticeInput(e.target.value)}
                        rows={2}
                        className="w-full bg-white border border-sky-400 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-sky-500 font-sans"
                        placeholder="Enter custom notice for competitors..."
                      />
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={handleSaveNotice}
                          disabled={isSaving}
                          className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center space-x-1 shadow-sm"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Notice</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingNotice(false);
                            setNoticeInput(flagpole?.participantNotice || '');
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs hover:bg-white"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="leading-relaxed">
                      {getDefaultNotice()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <h4 className="font-extrabold text-sm text-emerald-950">Flagpole Clear (No Flags Hoisted)</h4>
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                There are currently no postponements or special signals. The regular schedule per the Notice of Race applies.
              </p>
            </div>
          )}
        </div>

      </div>

      {/* Class-specific Course Settings inside Flagpole Card */}
      {courseSettings !== undefined && (
        <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-bold text-slate-500 uppercase tracking-wider">
            Course Settings{flagpole?.activeClassName ? ` (${flagpole.activeClassName})` : ''}
          </span>
          <div className="flex flex-wrap items-center gap-4 text-slate-700">
            <div>
              <span className="text-slate-500 mr-1">Course:</span>
              <span className="font-bold text-slate-900">
                {courseSettings.courseType === 'windward_leeward'
                  ? 'Windward-Leeward'
                  : courseSettings.courseType === 'triangle'
                  ? 'Triangle'
                  : courseSettings.courseType === 'trapezoid'
                  ? 'Trapezoid'
                  : courseSettings.courseType === 'coastal'
                  ? 'Coastal'
                  : courseSettings.courseType || 'n/a'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 mr-1">Length:</span>
              <span className="font-bold text-slate-900">
                {courseSettings.courseLengthNm ? `${courseSettings.courseLengthNm} nm` : 'n/a'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 mr-1">Laps:</span>
              <span className="font-bold text-slate-900">{courseSettings.laps ?? 'n/a'}</span>
            </div>
            <div>
              <span className="text-slate-500 mr-1">Finish:</span>
              <span className="font-bold text-slate-900">
                {courseSettings.gateType
                  ? courseSettings.gateType === 'gate'
                    ? 'Finish Gate'
                    : 'Single Mark'
                  : 'n/a'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Flag Selector Modal (interactive mode) */}
      {isSelectorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white border border-slate-300 rounded-3xl w-full max-w-xl p-6 shadow-2xl text-slate-900 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsSelectorOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-2.5 mb-5 pb-3 border-b border-slate-200">
              <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                <Flag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Hoist Signal Flag</h3>
                <p className="text-xs text-slate-500">
                  Select an official signal combination or individual flag
                </p>
              </div>
            </div>

            {/* Quick 1-Click Presets */}
            <div className="space-y-4">

              {/* Custom Flag Designer */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3 shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-200 flex items-center space-x-1.5">
                    <Flag className="w-4 h-4 text-sky-400" />
                    <span>Create Custom Flag (Dark Gray with Text)</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-semibold">
                    Position: {pickingSlot === 'top' ? 'Top Left' : pickingSlot === 'bottom' ? 'Bottom Left' : pickingSlot === 'rightTop' ? 'Top Right' : 'Bottom Right'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-11 shrink-0 bg-slate-700 rounded-lg border border-slate-500 flex items-center justify-center font-black text-white text-sm shadow-inner truncate px-1">
                    {customFlagText.trim() || 'ABC'}
                  </div>
                  <div className="flex-1 space-y-1">
                    <input
                      type="text"
                      maxLength={12}
                      value={customFlagText}
                      onChange={(e) => setCustomFlagText(e.target.value.toUpperCase())}
                      placeholder="e.g. J/70, RESTART, OCS, S..."
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white uppercase font-bold focus:outline-none focus:border-sky-400"
                    />
                    <p className="text-[10px] text-slate-400">Displays as a dark gray signal flag with white text</p>
                  </div>
                  <button
                    type="button"
                    disabled={!customFlagText.trim() || isSaving}
                    onClick={() => handleSelectIndividualFlag(`CUSTOM:${customFlagText.trim()}`)}
                    className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-black text-xs shrink-0 transition-all shadow-md"
                  >
                    Hoist
                  </button>
                </div>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                  Quick Select: Common Signals
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PRESET_COMBINATIONS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleApplyPreset(preset)}
                      className="p-3 rounded-2xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-300 text-left transition-all flex items-center justify-between group"
                    >
                      <div>
                        <div className="font-bold text-xs text-slate-900 group-hover:text-sky-700">
                          {preset.label}
                        </div>
                        <div className="text-[10px] text-slate-500 line-clamp-1">
                          {preset.description}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 shrink-0 ml-1" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Individual Flags Catalog */}
              <div className="pt-3 border-t border-slate-200">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                  Single signal flag for {pickingSlot === 'top' ? 'Top Position (Main Hoist)' : 'Bottom Position'}
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {Object.values(SIGNAL_FLAGS).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSelectIndividualFlag(f.id)}
                      className="p-2.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-left transition-all flex items-center space-x-3 group"
                    >
                      <div className="shrink-0 drop-shadow-sm">
                        {f.renderSvg('w-12 h-8')}
                      </div>
                      <div className="truncate">
                        <div className="font-bold text-xs text-slate-900 group-hover:text-sky-600 truncate">
                          {f.name}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {f.meaning}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleClearMast}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
                >
                  Clear Mast (Lower Flags)
                </button>

                <button
                  type="button"
                  onClick={() => setIsSelectorOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800"
                >
                  Close
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}

