'use client';

import React, { useState, useEffect } from 'react';
import { LeagueFlight, RaceResult, Registration, PenaltyStatus } from '@/lib/types';
import { Clock, CheckCircle2, RotateCcw, ArrowRight, Timer, Calculator, ShieldAlert } from 'lucide-react';
import { regattaService } from '@/lib/supabase/service';
import { 
  calculateYardstickCorrectedSeconds, 
  formatSecondsToHms, 
  parseTimeToSeconds, 
  getPenaltyLabel 
} from '@/lib/utils';
import confetti from 'canvas-confetti';

interface YardstickFinishRecorderProps {
  regattaId: string;
  currentRace: LeagueFlight | null;
  allRaces: LeagueFlight[];
  registrations: Registration[];
  results: RaceResult[];
  onFinishSaved: () => void;
  onAdvanceToNextRace: (nextRaceId: string) => void;
}

interface YardstickEntryState {
  teamId: string;
  sailNumber: string;
  teamName: string;
  boatClass: string;
  yardstick: number;
  timeInput: string; // e.g. "48:20"
  elapsedSeconds: number;
  correctedSeconds: number;
  status: PenaltyStatus;
}

export default function YardstickFinishRecorder({
  regattaId,
  currentRace,
  allRaces,
  registrations,
  results,
  onFinishSaved,
  onAdvanceToNextRace,
}: YardstickFinishRecorderProps) {
  const [entries, setEntries] = useState<YardstickEntryState[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isDone, setIsDone] = useState(false);

  // Initialize or synchronize existing race results
  useEffect(() => {
    if (!currentRace) return;

    const existingResults = results.filter(r => r.raceId === currentRace.id);

    const initEntries: YardstickEntryState[] = registrations.map(t => {
      const existing = existingResults.find(r => r.teamId === t.id);
      const ys = t.yardstick || 100;
      const elapsed = existing?.elapsedSeconds || 0;
      const corrected = existing?.correctedSeconds || (elapsed ? calculateYardstickCorrectedSeconds(elapsed, ys) : 0);
      const timeStr = existing?.finishTimeStr || (elapsed ? formatSecondsToHms(elapsed) : '');

      return {
        teamId: t.id,
        sailNumber: t.sailNumber || '',
        teamName: t.teamName || t.skipperName,
        boatClass: t.boatClass,
        yardstick: ys,
        timeInput: timeStr,
        elapsedSeconds: elapsed,
        correctedSeconds: corrected,
        status: existing?.status || 'OK',
      };
    });

    setEntries(initEntries);
    setIsDone(existingResults.length > 0 && currentRace.status === 'finished');
  }, [currentRace, results, registrations]);

  if (!currentRace) return null;

  const handleTimeChange = (teamId: string, val: string) => {
    const elapsedSec = parseTimeToSeconds(val);
    setEntries(prev => prev.map(item => {
      if (item.teamId === teamId) {
        const corrected = elapsedSec > 0 ? calculateYardstickCorrectedSeconds(elapsedSec, item.yardstick) : 0;
        return {
          ...item,
          timeInput: val,
          elapsedSeconds: elapsedSec,
          correctedSeconds: corrected,
        };
      }
      return item;
    }));
  };

  const handleStatusChange = (teamId: string, newStatus: PenaltyStatus) => {
    setEntries(prev => prev.map(item => {
      if (item.teamId === teamId) {
        return { ...item, status: newStatus };
      }
      return item;
    }));
  };

  const handleCaptureTimestamp = (teamId: string) => {
    // Demo quick capture: defaults to ~50 mins elapsed if fresh
    const nowSec = 48 * 60 + Math.floor(Math.random() * 600);
    handleTimeChange(teamId, formatSecondsToHms(nowSec));
  };

  // Rank entries based on corrected time (lowest corrected time = 1st place)
  const rankedEntries = [...entries].sort((a, b) => {
    // Penalties go to end
    const aIsPenalty = a.status !== 'OK';
    const bIsPenalty = b.status !== 'OK';
    if (aIsPenalty && !bIsPenalty) return 1;
    if (!aIsPenalty && bIsPenalty) return -1;

    // No time entered goes after timed entries
    if (a.correctedSeconds === 0 && b.correctedSeconds > 0) return 1;
    if (b.correctedSeconds === 0 && a.correctedSeconds > 0) return -1;

    return a.correctedSeconds - b.correctedSeconds;
  });

  const handleSave = async () => {
    if (!currentRace) return;
    setIsSaving(true);

    try {
      const maxPoints = registrations.length + 1;
      let currentPos = 1;

      const resultsToSave = rankedEntries.map(item => {
        let finishPos: number | null = null;
        let points = maxPoints;

        if (item.status === 'OK' && item.correctedSeconds > 0) {
          finishPos = currentPos++;
          points = finishPos;
        } else if (item.status === 'RDG') {
          finishPos = currentPos;
          points = currentPos;
        } else {
          points = maxPoints;
        }

        return {
          teamId: item.teamId,
          finishPosition: finishPos,
          points,
          status: item.status,
          elapsedSeconds: item.elapsedSeconds,
          correctedSeconds: item.correctedSeconds,
          finishTimeStr: item.timeInput,
        };
      });

      await regattaService.saveRaceResults(currentRace.id, regattaId, resultsToSave);
      setIsDone(
        resultsToSave.length > 0 &&
        resultsToSave.every((r) => r.finishPosition !== null || (r.status && r.status !== 'OK'))
      );
      onFinishSaved();

      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.8 },
        });
      } catch {}
    } catch (err) {
      console.error('Failed to save yardstick results:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const currentIdx = allRaces.findIndex(r => r.id === currentRace.id);
  const nextRace = currentIdx >= 0 && currentIdx < allRaces.length - 1 ? allRaces[currentIdx + 1] : null;

  return (
    <div className="bg-white border border-slate-300 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-300 gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">DSV Yardstick Zeiterfassung & Berechnung</h2>
            <p className="text-xs text-slate-500">
              Formel: <code>Berechnete Zeit = (Gesegelte Zeit × 100) / Yardstick</code>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            Race {currentRace.raceNumber}
          </span>
        </div>
      </div>

      {/* Yardstick Table Input Grid */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-300 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-3 w-12 text-center">Rank</th>
              <th className="py-3 px-3">Segel-Nr. & Boot</th>
              <th className="py-3 px-3">Klasse</th>
              <th className="py-3 px-3 text-center">Yardstick</th>
              <th className="py-3 px-3">Gesegelte Zeit (MM:SS)</th>
              <th className="py-3 px-3 font-bold text-sky-400">Berechnete Zeit</th>
              <th className="py-3 px-3 text-right">Status / Strafe</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {rankedEntries.map((item, idx) => {
              const hasTime = item.elapsedSeconds > 0;
              const isWinner = idx === 0 && hasTime && item.status === 'OK';
              const penaltyInfo = getPenaltyLabel(item.status);

              return (
                <tr
                  key={item.teamId}
                  className={`hover:bg-slate-100/40 transition-colors ${
                    isWinner ? 'bg-amber-500/5' : ''
                  }`}
                >
                  {/* Rank */}
                  <td className="py-3 px-3 text-center font-bold">
                    {hasTime && item.status === 'OK' ? (
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-lg text-xs font-mono font-black ${
                        idx === 0 ? 'bg-amber-500 text-slate-950 shadow-md' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {idx + 1}
                      </span>
                    ) : (
                      <span className="text-slate-600 font-mono">-</span>
                    )}
                  </td>

                  {/* Sail & Team Name */}
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-900 flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded bg-slate-50 text-slate-700 font-mono text-[11px] border border-slate-300">
                        {item.sailNumber}
                      </span>
                      <span>{item.teamName}</span>
                    </div>
                  </td>

                  {/* Boat Class */}
                  <td className="py-3 px-3 text-slate-500">
                    {item.boatClass}
                  </td>

                  {/* Yardstick number */}
                  <td className="py-3 px-3 text-center">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-950/60 text-indigo-300 border border-indigo-500/30 font-mono font-bold">
                      {item.yardstick}
                    </span>
                  </td>

                  {/* Time input + fast capture */}
                  <td className="py-3 px-3">
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        placeholder="z.B. 48:20"
                        value={item.timeInput}
                        onChange={(e) => handleTimeChange(item.teamId, e.target.value)}
                        className="w-28 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-mono text-center focus:outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleCaptureTimestamp(item.teamId)}
                        title="Aktuelle Zeit als Zieldurchgang erfassen"
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900"
                      >
                        <Timer className="w-3.5 h-3.5 text-sky-400" />
                      </button>
                    </div>
                  </td>

                  {/* Corrected time calculation */}
                  <td className="py-3 px-3 font-mono font-bold text-sky-400 text-sm">
                    {hasTime ? (
                      <span>{formatSecondsToHms(item.correctedSeconds)}</span>
                    ) : (
                      <span className="text-slate-600 font-normal text-xs">-</span>
                    )}
                  </td>

                  {/* Penalty / Status */}
                  <td className="py-3 px-3 text-right">
                    <select
                      value={item.status}
                      onChange={(e) => handleStatusChange(item.teamId, e.target.value as PenaltyStatus)}
                      className={`bg-slate-50 border rounded-lg px-2 py-1 text-xs font-bold focus:outline-none ${penaltyInfo.bg}`}
                    >
                      <option value="OK">OK</option>
                      <option value="OCS">OCS (On Course Side)</option>
                      <option value="DNF">DNF (Nicht im Ziel)</option>
                      <option value="DSQ">DSQ (Disqualifiziert)</option>
                      <option value="DNS">DNS (Nicht gestartet)</option>
                      <option value="RET">RET (Aufgegeben)</option>
                      <option value="RDG">RDG (Wiedergutmachung)</option>
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-300">
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center space-x-2 px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-slate-900 font-bold text-sm shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-50"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isSaving ? 'Calculating & Saving...' : 'Confirm & Publish Yardstick Result'}</span>
        </button>

        {nextRace && (
          <button
            type="button"
            onClick={() => onAdvanceToNextRace(nextRace.id)}
            className="flex items-center space-x-2 px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm border border-slate-300 transition-all"
          >
            <span>Next Race (R{nextRace.raceNumber})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

    </div>
  );
}
