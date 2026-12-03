'use client';

import React, { useState, useEffect, useRef } from 'react';
import { LeagueFlight, PenaltyStatus, RaceResult, Registration } from '@/lib/types';
import { 
  Flag, 
  CheckCircle2, 
  RotateCcw, 
  ArrowRight, 
  Search, 
  Keyboard, 
  ChevronUp, 
  ChevronDown, 
  X,
  AlertCircle,
  Sparkles,
  SlidersHorizontal,
  Calculator,
  Pencil
} from 'lucide-react';
import { regattaService } from '@/lib/supabase/service';
import { getPenaltyLabel } from '@/lib/utils';
import confetti from 'canvas-confetti';

interface FinishRecorderProps {
  regattaId: string;
  currentFlight: LeagueFlight | null;
  allFlights: LeagueFlight[];
  results: RaceResult[];
  registrations?: Registration[];
  onFinishSaved: () => void;
  onAdvanceToNextRace: (nextFlightId: string, prevFlightId?: string) => void;
  isLeague?: boolean;
}

export default function FinishRecorder({
  regattaId,
  currentFlight,
  allFlights,
  results,
  registrations = [],
  onFinishSaved,
  onAdvanceToNextRace,
  isLeague = false,
}: FinishRecorderProps) {
  const [finishOrder, setFinishOrder] = useState<string[]>([]);
  const [penalties, setPenalties] = useState<{ [teamId: string]: PenaltyStatus }>({});
  const [quickInput, setQuickInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [missingBoatErrors, setMissingBoatErrors] = useState<string[]>([]);

  const prevFlightIdRef = useRef<string | null>(null);
  const prevRegKeyRef = useRef<string>('');
  const isLocalEditRef = useRef<boolean>(false);
  const editTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Adjustment Modal State
  const [adjustModalTeamId, setAdjustModalTeamId] = useState<string | null>(null);
  const [adjustPoints, setAdjustPoints] = useState<number>(1);
  const [adjustStatus, setAdjustStatus] = useState<PenaltyStatus>('RDG');
  const [adjustPos, setAdjustPos] = useState<string>('');
  const [adjustNotes, setAdjustNotes] = useState<string>('');

  const openAdjustModal = (teamId: string) => {
    const existing = results.find(r => r.raceId === currentFlight?.id && r.teamId === teamId);
    const otherResults = results.filter(
      r => r.teamId === teamId && r.raceId !== currentFlight?.id && (r.finishPosition !== null || (r.status && r.status !== 'OK'))
    );
    const sum = otherResults.reduce((acc, r) => acc + r.points, 0);
    const avg = otherResults.length > 0 ? Math.round((sum / otherResults.length) * 10) / 10 : null;

    setAdjustModalTeamId(teamId);
    setAdjustPoints(existing ? existing.points : (avg ?? 1));
    setAdjustStatus(existing?.status || (avg !== null ? 'RDG' : 'OK'));
    setAdjustPos(existing?.finishPosition ? String(existing.finishPosition) : '');
    setAdjustNotes(
      existing?.notes ||
      (avg !== null ? `Wiedergutmachung (RDG): Schnitt aus ${otherResults.length} Wettfahrten (${avg} Pkt)` : '')
    );
  };

  const handleApplyAveragePoints = () => {
    if (!adjustModalTeamId) return;
    const otherResults = results.filter(
      r => r.teamId === adjustModalTeamId && r.raceId !== currentFlight?.id && (r.finishPosition !== null || (r.status && r.status !== 'OK'))
    );
    if (otherResults.length === 0) return;
    const sum = otherResults.reduce((acc, r) => acc + r.points, 0);
    const avg = Math.round((sum / otherResults.length) * 10) / 10;
    setAdjustPoints(avg);
    setAdjustStatus('RDG');
    setAdjustNotes(`Wiedergutmachung (RDG): Schnitt aus ${otherResults.length} Wettfahrten (${avg} Pkt)`);
  };

  const handleSaveAdjustedResult = async () => {
    if (!adjustModalTeamId || !currentFlight) return;
    setIsSaving(true);
    try {
      const parsedPos = adjustPos.trim() ? parseInt(adjustPos, 10) : null;
      await regattaService.adjustRaceResult(currentFlight.id, regattaId, adjustModalTeamId, {
        points: Number(adjustPoints),
        finishPosition: !isNaN(parsedPos as number) ? parsedPos : null,
        status: adjustStatus,
        notes: adjustNotes.trim() || undefined,
      });

      if (adjustStatus !== 'OK') {
        setPenalties(prev => ({ ...prev, [adjustModalTeamId]: adjustStatus }));
      }
      setAdjustModalTeamId(null);
      onFinishSaved();
    } catch (err) {
      console.error('Error saving adjusted result:', err);
    } finally {
      setIsSaving(false);
    }
  };

  // Sync existing results when changing flights, classes, or when remote data arrives
  useEffect(() => {
    if (!currentFlight) return;

    const regKey = registrations.map((r) => r.id).sort().join(',');
    const isFlightOrClassChange = currentFlight.id !== prevFlightIdRef.current || regKey !== prevRegKeyRef.current;
    if (isFlightOrClassChange) {
      prevFlightIdRef.current = currentFlight.id;
      prevRegKeyRef.current = regKey;
      isLocalEditRef.current = false;
    }

    const allowedIds = new Set(registrations.map((r) => r.id));

    const existing = results
      .filter((r) => r.raceId === currentFlight.id && r.finishPosition !== null && allowedIds.has(r.teamId))
      .sort((a, b) => (a.finishPosition || 0) - (b.finishPosition || 0))
      .map((r) => r.teamId);

    const existingPenalties: { [teamId: string]: PenaltyStatus } = {};
    results
      .filter((r) => r.raceId === currentFlight.id && allowedIds.has(r.teamId))
      .forEach((r) => {
        if (r.status !== 'OK') {
          existingPenalties[r.teamId] = r.status;
        }
      });

    // Guard against deselect flicker during ongoing local clicks
    if (!isFlightOrClassChange && isLocalEditRef.current && existing.length < finishOrder.length) {
      return;
    }

    if (existing.length > 0 || Object.keys(existingPenalties).length > 0) {
      setFinishOrder(existing);
      setPenalties(existingPenalties);
    } else if (isFlightOrClassChange) {
      setFinishOrder([]);
      setPenalties({});
    }
    setMissingBoatErrors([]);
  }, [currentFlight?.id, results, registrations]);

  if (!currentFlight) return null;

  // Helper to persist current state immediately to the store
  const persistStateImmediately = async (newOrder: string[], newPenalties: { [teamId: string]: PenaltyStatus }) => {
    if (!currentFlight) return;
    isLocalEditRef.current = true;
    if (editTimeoutRef.current) clearTimeout(editTimeoutRef.current);
    editTimeoutRef.current = setTimeout(() => {
      isLocalEditRef.current = false;
    }, 2500);

    const allowedIds = new Set(registrations.map((r) => r.id));
    const visibleMappings = currentFlight.mappings.filter((m) => !m.isNoShow && allowedIds.has(m.teamId));
    const maxPoints = Math.max(visibleMappings.length, 1) + 1;

    // Results for the currently visible/filtered class boats
    const classResults = visibleMappings.map((m) => {
      const orderIdx = newOrder.indexOf(m.teamId);
      const position = orderIdx >= 0 ? orderIdx + 1 : null;
      const status = newPenalties[m.teamId] || 'OK';

      let points = position || maxPoints;
      if (status !== 'OK' && status !== 'RDG') {
        points = maxPoints;
      }

      return {
        teamId: m.teamId,
        finishPosition: position,
        points,
        status,
      };
    });

    // Preserve any existing results from other classes in the same race
    const otherClassResults = results
      .filter((r) => r.raceId === currentFlight.id && !allowedIds.has(r.teamId))
      .map((r) => ({
        teamId: r.teamId,
        finishPosition: r.finishPosition,
        points: r.points,
        status: r.status,
        notes: r.notes,
        elapsedSeconds: r.elapsedSeconds,
        correctedSeconds: r.correctedSeconds,
        finishTimeStr: r.finishTimeStr,
      }));

    await regattaService.saveRaceResults(currentFlight.id, regattaId, [...classResults, ...otherClassResults]);
    onFinishSaved();
  };

  const handleSelectBoat = (teamId: string) => {
    // Only add the boat to the finish order if it hasn't been recorded yet.
    if (!finishOrder.includes(teamId)) {
      const updated = [...finishOrder, teamId];
      setFinishOrder(updated);
      // Clear any missing error for this boat.
      setMissingBoatErrors(prev => prev.filter(id => id !== teamId));
      // Persist state immediately after adding.
      persistStateImmediately(updated, penalties);
    }
    // If the boat is already recorded, do nothing (retain its position).
  };

  const handleRemoveBoat = (teamId: string) => {
    const updated = finishOrder.filter((id) => id !== teamId);
    setFinishOrder(updated);
    persistStateImmediately(updated, penalties);
  };

  const handleMoveUp = (teamId: string) => {
    const allowedIds = new Set(registrations.map((r) => r.id));
    const visible = finishOrder.filter((id) => allowedIds.has(id));
    const idx = visible.indexOf(teamId);
    if (idx <= 0) return;
    const updated = [...visible];
    const temp = updated[idx - 1];
    updated[idx - 1] = updated[idx];
    updated[idx] = temp;
    setFinishOrder(updated);
    persistStateImmediately(updated, penalties);
  };

  const handleMoveDown = (teamId: string) => {
    const allowedIds = new Set(registrations.map((r) => r.id));
    const visible = finishOrder.filter((id) => allowedIds.has(id));
    const idx = visible.indexOf(teamId);
    if (idx < 0 || idx >= visible.length - 1) return;
    const updated = [...visible];
    const temp = updated[idx + 1];
    updated[idx + 1] = updated[idx];
    updated[idx] = temp;
    setFinishOrder(updated);
    persistStateImmediately(updated, penalties);
  };

  const handleQuickKeypadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickInput.trim()) return;

    const term = quickInput.trim().toLowerCase();
    const allowedIds = new Set(registrations.map((r) => r.id));

    // Match boat by sail number, team name, or boat number within the selected class
    const found = currentFlight.mappings.find((m) => {
      if (!allowedIds.has(m.teamId)) return false;
      const reg = registrations.find((r) => r.id === m.teamId);
      const sailNo = reg?.sailNumber?.toLowerCase() || '';
      return (
        sailNo.includes(term) ||
        m.teamName.toLowerCase().includes(term) ||
        m.clubShort.toLowerCase().includes(term) ||
        String(m.boatNumber) === term
      );
    });

    if (found) {
      if (!finishOrder.includes(found.teamId)) {
        const updated = [...finishOrder, found.teamId];
        setFinishOrder(updated);
        setMissingBoatErrors(prev => prev.filter(id => id !== found.teamId));
        persistStateImmediately(updated, penalties);
      }
      setQuickInput('');
    }
  };

  const handleSetPenalty = (teamId: string, status: PenaltyStatus) => {
    const updatedPenalties = {
      ...penalties,
      [teamId]: status,
    };
    setPenalties(updatedPenalties);
    setMissingBoatErrors(prev => prev.filter(id => id !== teamId));
    persistStateImmediately(finishOrder, updatedPenalties);
  };

  // Explicit Save
  const handleSaveResults = async () => {
    setIsSaving(true);
    try {
      await persistStateImmediately(finishOrder, penalties);
      try {
        confetti({
          particleCount: 40,
          spread: 60,
          origin: { y: 0.8 },
        });
      } catch {}
    } catch (err) {
      console.error('Failed to save results:', err);
    } finally {
      setIsSaving(false);
    }
  };

  // Advance to Next Race with auto-save
  const handleNextRaceClick = async (nextFlightId: string) => {
    // Auto-save results before advancing if any have been recorded
    if (finishOrder.length > 0 || Object.keys(penalties).length > 0) {
      await persistStateImmediately(finishOrder, penalties);
    }
    onAdvanceToNextRace(nextFlightId, currentFlight.id);
  };

  const currentIdx = allFlights.findIndex((f) => f.id === currentFlight.id);
  const nextFlight = currentIdx >= 0 && currentIdx < allFlights.length - 1 ? allFlights[currentIdx + 1] : null;

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm text-slate-900 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
            <Flag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-950">Finish Line & Position Recorder</h2>
            <p className="text-xs text-slate-500 font-medium">
              Click boat or type sail number to instantly record finishes. Live table updates in real-time.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (confirm('Clear recorded finish positions for this race?')) {
              setFinishOrder([]);
              setPenalties({});
              setMissingBoatErrors([]);
              persistStateImmediately([], {});
            }
          }}
          className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-xs font-bold transition-colors shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Finishes</span>
        </button>
      </div>

      {/* Missing Boats Error Warning Alert */}
      {missingBoatErrors.length > 0 && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start space-x-3 animate-in fade-in slide-in-from-top-1">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold text-red-900">Cannot Advance: Missing Finish Positions</div>
            <div className="text-xs text-red-700 mt-0.5">
              Please enter finish positions or assign status (DNF/DSQ/DNS) for all highlighted boats below.
            </div>
          </div>
        </div>
      )}

      {/* Quick Search / Keypad Input on Committee Boat */}
      <form onSubmit={handleQuickKeypadSubmit} className="flex items-center space-x-2">
        <div className="relative flex-1">
          <Keyboard className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder={isLeague ? "Type boat number (1-6) or club/team & press [Enter]..." : "Type sail number / boat & press [Enter] (e.g. 218 or B1)..."}
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 font-medium"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-slate-900 font-bold text-xs shadow-sm transition-all shrink-0"
        >
          + Record Finish
        </button>
      </form>

      {/* Grid of Boats to click – preserves original start order (B1, B2, B3...) */}
      <div>
        {(() => {
          const allowedIds = new Set(registrations.map((r) => r.id));
          const visibleMappings = [...currentFlight.mappings.filter((m) => !m.isNoShow && allowedIds.has(m.teamId))]
            .sort((a, b) => a.boatNumber - b.boatNumber);
          if (visibleMappings.length === 0) {
            return (
              <div className="p-8 text-center text-slate-500 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold">
                No registered boats found for the selected class.
              </div>
            );
          }
          return (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {visibleMappings.map((m) => {
            const finishPos = finishOrder.indexOf(m.teamId);
            const isRanked = finishPos >= 0;
            const reg = registrations.find((r) => r.id === m.teamId);
            const penalty = penalties[m.teamId] || 'OK';
            const isMissing = missingBoatErrors.includes(m.teamId);

            return (
              <div
                key={m.boatNumber}
                className={`p-3.5 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                  isMissing
                    ? 'bg-red-50 border-red-500 ring-2 ring-red-400 shadow-md'
                    : isRanked
                    ? 'bg-emerald-50 border-emerald-400 text-slate-900 shadow-sm'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <button
                    type="button"
                    onClick={() => handleSelectBoat(m.teamId)}
                    className="flex items-center space-x-2 text-left"
                  >
                    <span className="px-2 py-0.5 rounded-lg bg-sky-100 text-sky-700 border border-sky-200 flex items-center justify-center font-black text-xs font-mono">
                      {isLeague ? `B${m.boatNumber}` : (reg?.sailNumber || `Boot ${m.boatNumber}`)}
                    </span>
                    {isLeague && (
                      <span className="px-1.5 py-0.5 rounded bg-white text-slate-700 font-mono text-[10px] border border-slate-200 font-bold">
                        {m.clubShort}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectBoat(m.teamId)}
                    className="p-1"
                  >
                    {isRanked ? (
                      <span className="w-7 h-7 rounded-lg bg-emerald-600 text-slate-900 font-black text-xs flex items-center justify-center shadow-sm animate-in zoom-in">
                        {finishPos + 1}
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500 font-bold hover:text-emerald-600">+ Finish</span>
                    )}
                  </button>
                </div>

                <div className="text-xs font-bold truncate text-slate-950 mb-1">
                  {m.teamName}
                </div>

                {isMissing && (
                  <div className="text-[10px] font-bold text-red-600 mb-1 flex items-center space-x-1">
                    <span>⚠️ Position for boat missing</span>
                  </div>
                )}

                {/* Quick Penalty Dropdown & Adjust */}
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-1">
                  <div className="flex items-center space-x-1">
                    <span className="text-[10px] text-slate-500 font-medium">Status:</span>
                    <select
                      value={penalty}
                      onChange={(e) => handleSetPenalty(m.teamId, e.target.value as PenaltyStatus)}
                      className="bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[10px] text-slate-800 font-bold focus:outline-none focus:border-sky-500"
                    >
                      <option value="OK">OK</option>
                      <option value="OCS">OCS</option>
                      <option value="DNF">DNF</option>
                      <option value="DSQ">DSQ</option>
                      <option value="DNS">DNS</option>
                      <option value="BFD">BFD</option>
                      <option value="UFD">UFD</option>
                      <option value="RET">RET</option>
                      <option value="RDG">RDG</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAdjustModal(m.teamId)}
                    className="p-1 rounded bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-sky-600 border border-slate-200"
                    title="Punkte anpassen / Durchschnittspunkte (RDG)"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                  </button>
                </div>
              </div>
              );
              })}
            </div>
          );
        })()}
      </div>

      {/* Recorded Finish Order List with Up/Down adjusters */}
      {(() => {
        const allowedIds = new Set(registrations.map((r) => r.id));
        const visibleFinishOrder = finishOrder.filter((id) => allowedIds.has(id));
        if (visibleFinishOrder.length === 0) return null;
        return (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
            Recorded Finish Order ({visibleFinishOrder.length} finished) – Adjust with arrows:
          </div>

          <div className="space-y-1.5">
            {visibleFinishOrder.map((teamId, idx) => {
              const mapping = currentFlight.mappings.find((m) => m.teamId === teamId);
              const reg = registrations.find((r) => r.id === teamId);

              return (
                <div
                  key={teamId}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 shadow-sm"
                >
                  <div className="flex items-center space-x-2">
                    <span className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-800 font-mono flex items-center justify-center text-[11px] font-black">
                      {idx + 1}
                    </span>
                    <span className="font-mono text-sky-700">
                      {isLeague ? `Boot ${mapping?.boatNumber}` : (reg?.sailNumber || `Boat ${mapping?.boatNumber}`)}
                    </span>
                    <span className="truncate max-w-xs text-slate-800">{mapping?.teamName}</span>
                  </div>

                  <div className="flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => openAdjustModal(teamId)}
                      className="p-1 rounded bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-sky-600 border border-slate-200"
                      title="Ergebnis anpassen / RDG"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveUp(teamId)}
                      className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-30 border border-slate-200"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === visibleFinishOrder.length - 1}
                      onClick={() => handleMoveDown(teamId)}
                      className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-30 border border-slate-200"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveBoat(teamId)}
                      className="p-1 rounded bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-red-600 ml-1 border border-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        );
      })()}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={handleSaveResults}
          disabled={isSaving || finishOrder.length === 0}
          className="flex items-center space-x-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-slate-900 font-bold text-sm shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isSaving ? 'Saving Standings...' : 'Save & Publish Race Results'}</span>
        </button>

        {nextFlight && (
          <button
            type="button"
            onClick={() => handleNextRaceClick(nextFlight.id)}
            className="flex items-center space-x-2 px-5 py-3 rounded-2xl bg-sky-600 hover:bg-sky-500 text-slate-900 font-bold text-sm shadow-md shadow-sky-600/20 transition-all"
          >
            <span>Next Race (Race {nextFlight.raceNumber})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Result Adjustment / Average Points (RDG) Modal */}
      {adjustModalTeamId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white border border-slate-300 rounded-3xl w-full max-w-md p-6 shadow-2xl text-slate-900 relative">
            <button
              onClick={() => setAdjustModalTeamId(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                <Calculator className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Ergebnis anpassen / RDG</h3>
                <p className="text-xs text-slate-500">
                  {registrations.find(r => r.id === adjustModalTeamId)?.teamName ||
                   currentFlight.mappings.find(m => m.teamId === adjustModalTeamId)?.teamName}
                </p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              {/* Average Points (RRS A10(a)) Action */}
              {(() => {
                const otherResults = results.filter(
                  r => r.teamId === adjustModalTeamId && r.raceId !== currentFlight.id && (r.finishPosition !== null || (r.status && r.status !== 'OK'))
                );
                const count = otherResults.length;
                const sum = otherResults.reduce((acc, r) => acc + r.points, 0);
                const avg = count > 0 ? Math.round((sum / count) * 10) / 10 : null;

                return (
                  <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between font-bold text-sky-900">
                      <span>Durchschnittspunkte (RRS A10(a))</span>
                      <span className="font-mono text-xs bg-sky-200/80 px-2 py-0.5 rounded-lg">
                        {avg !== null ? `${avg} Pkt` : 'Keine Vorrennen'}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      {count > 0
                        ? `Berechnet aus ${count} anderen beendeten Wettfahrten dieser Serie.`
                        : 'No other completed races recorded for this boat yet.'}
                    </p>
                    {avg !== null && (
                      <button
                        type="button"
                        onClick={handleApplyAveragePoints}
                        className="w-full py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs transition-colors shadow-sm flex items-center justify-center space-x-1.5"
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        <span>Apply Avg {avg} Pts as RDG</span>
                      </button>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Punkte (Points) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={adjustPoints}
                    onChange={(e) => setAdjustPoints(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:border-sky-500 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={adjustStatus}
                    onChange={(e) => setAdjustStatus(e.target.value as PenaltyStatus)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 font-bold focus:outline-none focus:border-sky-500"
                  >
                    <option value="OK">OK (Gewertet)</option>
                    <option value="RDG">RDG (Redress / Wiedergutmachung)</option>
                    <option value="DNF">DNF (Did Not Finish)</option>
                    <option value="DSQ">DSQ (Disqualified)</option>
                    <option value="OCS">OCS (On Course Side)</option>
                    <option value="BFD">BFD (Black Flag)</option>
                    <option value="UFD">UFD (U Flag)</option>
                    <option value="DNS">DNS (Did Not Start)</option>
                    <option value="RET">RET (Retired)</option>
                    <option value="DNC">DNC (Did Not Compete)</option>
                    <option value="STP">STP (Standard Penalty)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Einlaufplatzierung (optional)
                </label>
                <input
                  type="number"
                  placeholder="z.B. 3 oder leer lassen bei RDG"
                  value={adjustPos}
                  onChange={(e) => setAdjustPos(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Reason / Note (optional)
                </label>
                <input
                  type="text"
                  placeholder="z.B. Juryentscheidung Protest Nr. 2"
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setAdjustModalTeamId(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 font-semibold"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveAdjustedResult}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition-colors shadow-sm disabled:opacity-50"
                >
                  {isSaving ? 'Speichern...' : 'Ergebnis speichern'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}


