'use client';

import React, { useState } from 'react';
import { LeagueFlight, PenaltyStatus, Registration, RaceResult } from '@/lib/types';
import { ShieldAlert, AlertOctagon, CheckCircle2, Flag, Scale } from 'lucide-react';
import { regattaService } from '@/lib/supabase/service';
import { getPenaltyLabel } from '@/lib/utils';

interface LivePenaltyManagerProps {
  regattaId: string;
  allFlights: LeagueFlight[];
  currentFlightId?: string | null;
  results: RaceResult[];
  registrations: Registration[];
  isLeague?: boolean;
  onPenaltyUpdated: () => void;
}

export default function LivePenaltyManager({
  regattaId,
  allFlights,
  currentFlightId,
  results,
  registrations,
  isLeague = false,
  onPenaltyUpdated,
}: LivePenaltyManagerProps) {
  const [selectedFlightId, setSelectedFlightId] = useState<string>(() => {
    return currentFlightId || allFlights[0]?.id || '';
  });
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [isApplying, setIsApplying] = useState(false);

  // Sync if selectedFlightId is empty
  const activeFlight = allFlights.find((f) => f.id === selectedFlightId) || allFlights[0] || null;

  const penalties: { type: PenaltyStatus; label: string; desc: string; color: string }[] = [
    { type: 'OCS', label: 'OCS (Early Start)', desc: 'On Course Side at start signal', color: 'bg-red-600 hover:bg-red-500 text-white' },
    { type: 'STP', label: 'STP (Wertungsstrafe)', desc: 'Scoring Penalty nach Protest / RRS', color: 'bg-amber-600 hover:bg-amber-500 text-white' },
    { type: 'RET', label: 'RET (Retired)', desc: 'Retired after incident / damage', color: 'bg-rose-600 hover:bg-rose-500 text-white' },
    { type: 'DNF', label: 'DNF (Did Not Finish)', desc: 'Did Not Finish / time limit expired', color: 'bg-orange-600 hover:bg-orange-500 text-white' },
    { type: 'DSQ', label: 'DSQ (Disqualifiziert)', desc: 'Disqualified by Protest / Jury Hearing', color: 'bg-red-700 hover:bg-red-600 text-white' },
    { type: 'BFD', label: 'BFD (Schwarze Flagge)', desc: 'Black Flag Rule 30.4 Disqualification', color: 'bg-slate-900 hover:bg-slate-800 text-white border border-slate-700' },
    { type: 'UFD', label: 'UFD (U-Flag Disq.)', desc: 'U-Flag Rule 30.3 Disqualification', color: 'bg-purple-700 hover:bg-purple-600 text-white' },
    { type: 'RDG', label: 'RDG (Wiedergutmachung)', desc: 'Redress Given by Jury Decision', color: 'bg-sky-600 hover:bg-sky-500 text-white' },
    { type: 'OK', label: 'OK (Clear Penalty)', desc: 'Remove penalty / restore status', color: 'bg-emerald-600 hover:bg-emerald-500 text-white' },
  ];

  const handleApplyPenalty = async (penalty: PenaltyStatus) => {
    if (!selectedTeamId || !activeFlight) return;

    setIsApplying(true);
    try {
      await regattaService.applyPenalty(activeFlight.id, regattaId, selectedTeamId, penalty);
      onPenaltyUpdated();
      setSelectedTeamId(null);
    } catch (err) {
      console.error('Failed to apply penalty:', err);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm text-slate-900 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">Jury-Strafen &amp; Disqualifikationen</h2>
            <p className="text-xs text-slate-500 font-medium">
              Select a race and boat to immediately assign or clear penalties (OCS, DSQ, STP, DNF).
            </p>
          </div>
        </div>

        {activeFlight && (
          <span className="text-xs font-bold bg-slate-100 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-xl shrink-0">
            Selected: {activeFlight.flightNumber > 1 ? `F${activeFlight.flightNumber} ` : ''}Race {activeFlight.raceNumber}
          </span>
        )}
      </div>

      {/* Race Selector Pills for Jury */}
      <div>
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
          1. Select Race for Jury Decision:
        </label>
        <div className="flex items-center space-x-2 overflow-x-auto pb-1">
          {allFlights.map((f) => {
            const isSelected = f.id === activeFlight?.id;
            const hasPenalties = results.some(
              (r) => r.raceId === f.id && r.status && r.status !== 'OK'
            );

            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setSelectedFlightId(f.id);
                  setSelectedTeamId(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center space-x-1.5 ${
                  isSelected
                    ? 'bg-red-600 text-white shadow-md shadow-red-600/25 font-black'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                }`}
              >
                <span>{f.flightNumber > 1 ? `F${f.flightNumber} ` : ''}R{f.raceNumber}</span>
                {hasPenalties && (
                  <span className="w-2 h-2 rounded-full bg-amber-400" title="Strafen in diesem Rennen vergeben" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {!activeFlight ? (
        <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">
          Keine Wettfahrt vorhanden.
        </div>
      ) : (
        <>
          {/* Select Boat Grid */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
              2. Select Boat / Competitor:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {(() => {
                const allowedIds = new Set(registrations.map((r) => r.id));
                const visibleMappings = activeFlight.mappings.filter((m) => !m.isNoShow && allowedIds.has(m.teamId));
                if (visibleMappings.length === 0) {
                  return (
                    <div className="col-span-full p-6 text-center text-slate-500 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold">
                      No registered boats found for the selected class.
                    </div>
                  );
                }
                return visibleMappings.map((m) => {
                const currentRes = results.find(
                  (r) => r.raceId === activeFlight.id && r.teamId === m.teamId
                );
                const isSelected = selectedTeamId === m.teamId;
                const currentPenalty = currentRes?.status || 'OK';
                const penaltyBadge = getPenaltyLabel(currentPenalty);
                const reg = registrations.find((r) => r.id === m.teamId);

                return (
                  <button
                    key={m.boatNumber}
                    type="button"
                    onClick={() => setSelectedTeamId(isSelected ? null : m.teamId)}
                    className={`p-3 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                      isSelected
                        ? 'bg-red-50 border-red-500 ring-2 ring-red-400 shadow-md'
                        : currentPenalty !== 'OK'
                        ? 'bg-amber-50/60 border-amber-300 text-slate-800'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-black text-xs font-mono text-slate-800 shadow-sm">
                        {isLeague ? `B${m.boatNumber}` : (reg?.sailNumber || `Boot ${m.boatNumber}`)}
                      </span>

                      {currentPenalty !== 'OK' ? (
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black border ${penaltyBadge.bg}`}>
                          {currentPenalty}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-bold">OK</span>
                      )}
                    </div>

                    <div>
                      <div className="text-xs font-bold truncate text-slate-900">{m.teamName}</div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5 truncate">
                        {isLeague ? m.clubShort : (reg?.sailNumber || m.clubShort)}
                      </div>
                    </div>
                  </button>
                );
              });
              })()}
            </div>
          </div>

          {/* Penalty Action Triggers */}
          {selectedTeamId ? (
            <div className="pt-4 border-t border-slate-200 animate-in fade-in space-y-3">
              <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
                3. Assign Penalty for Selected Boat:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {penalties.map((p) => (
                  <button
                    key={p.type}
                    type="button"
                    disabled={isApplying}
                    onClick={() => handleApplyPenalty(p.type)}
                    className={`px-4 py-3 rounded-2xl font-bold text-xs transition-all shadow-sm text-left flex flex-col justify-between ${p.color}`}
                  >
                    <span className="font-black">{p.label}</span>
                    <span className="text-[10px] opacity-85 font-normal mt-0.5">{p.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500 font-medium">
              Klicke oben auf ein Boot, um eine Strafe (z.B. OCS, DSQ) zuzuweisen oder aufzuheben.
            </div>
          )}
        </>
      )}
    </div>
  );
}
