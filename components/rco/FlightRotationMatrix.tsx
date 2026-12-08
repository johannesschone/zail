'use client';

import React, { useState, useEffect } from 'react';
import { LeagueFlight, Registration } from '@/lib/types';
import {
  Grid,
  CheckCircle2,
  Download,
  Sliders,
  Users,
  Ship,
  Sparkles,
  AlertCircle,
  RotateCw,
  Table,
} from 'lucide-react';
import { exportToCsv } from '@/lib/utils';
import { calculateFlightMatrixMetrics } from '@/lib/tracking/bundesliga-rotations';

interface FlightRotationMatrixProps {
  regattaId?: string;
  flights: LeagueFlight[];
  teams: Registration[];
  boatsPerRace?: number;
  totalFlightsPlanned?: number;
  currentFlightId: string | null;
  onSelectFlight?: (flightId: string) => void;
  onUpdateBoatsPerRace?: (newBoatsPerRace: number) => Promise<void>;
  onUpdateLeagueConfig?: (newBoatsPerRace: number, newTotalFlights: number) => Promise<void>;
  onMatrixRegenerated?: () => void;
  readOnly?: boolean;
}

export default function FlightRotationMatrix({
  regattaId,
  flights,
  teams,
  boatsPerRace = 6,
  totalFlightsPlanned,
  currentFlightId,
  onSelectFlight,
  onUpdateBoatsPerRace,
  onUpdateLeagueConfig,
  onMatrixRegenerated,
  readOnly = false,
}: FlightRotationMatrixProps) {
  const maxFlight = Math.max(...flights.map((f) => f.flightNumber), 1);
  // 0 means "All Flights" (full matrix online view)
  const [selectedFlightNum, setSelectedFlightNum] = useState<number>(readOnly ? 0 : 1);
  const [boatsCountInput, setBoatsCountInput] = useState<number>(boatsPerRace || 6);
  const [flightsCountInput, setFlightsCountInput] = useState<number>(totalFlightsPlanned || 16);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [successToast, setSuccessToast] = useState<boolean>(false);

  const getClubShortCode = (teamId?: string, fallback?: string) => {
    const reg = teamId ? teams.find((t) => t.id === teamId) : undefined;
    return reg?.clubShort || fallback || '-';
  };

  React.useEffect(() => {
    if (totalFlightsPlanned && totalFlightsPlanned !== flightsCountInput) {
      setFlightsCountInput(totalFlightsPlanned);
    }
  }, [totalFlightsPlanned]);

  // Keep selected flight number within available range
  React.useEffect(() => {
    if (selectedFlightNum > maxFlight) {
      setSelectedFlightNum(maxFlight);
    }
  }, [maxFlight, selectedFlightNum]);

  // Sync selected flight number when currentFlightId prop changes (RCO mode only)
  React.useEffect(() => {
    if (!readOnly && currentFlightId) {
      const flight = flights.find((f) => f.id === currentFlightId);
      if (flight && flight.flightNumber !== selectedFlightNum) {
        setSelectedFlightNum(flight.flightNumber);
      }
    }
  }, [currentFlightId, flights, readOnly]);

  const sortedAllFlights = React.useMemo(
    () =>
      [...flights].sort((a, b) => {
        if (a.flightNumber !== b.flightNumber) return a.flightNumber - b.flightNumber;
        return a.raceNumber - b.raceNumber;
      }),
    [flights]
  );

  const currentFlightList =
    selectedFlightNum === 0
      ? sortedAllFlights
      : sortedAllFlights.filter((f) => f.flightNumber === selectedFlightNum);

  // Compute live matrix metrics based on teams (N) and boats per race (K)
  const metrics = calculateFlightMatrixMetrics(
    teams.length,
    boatsCountInput || 6,
    maxFlight
  );

  const handleApplyConfig = async () => {
    setIsApplying(true);
    try {
      if (onUpdateLeagueConfig) {
        await onUpdateLeagueConfig(boatsCountInput, flightsCountInput);
      } else if (onUpdateBoatsPerRace) {
        await onUpdateBoatsPerRace(boatsCountInput);
      }
      setSuccessToast(true);
      setTimeout(() => setSuccessToast(false), 3000);
      if (onMatrixRegenerated) {
        onMatrixRegenerated();
      }
    } catch (e) {
      console.error('Failed to update league configuration:', e);
    } finally {
      setIsApplying(false);
    }
  };

  const handleDownloadMatrix = () => {
    if (flights.length === 0) return;

    // Sort all races chronologically: F1R1, F1R2, F1R3, F2R1, ...
    const sortedRaces = [...flights].sort((a, b) => {
      if (a.flightNumber !== b.flightNumber) return a.flightNumber - b.flightNumber;
      return a.raceNumber - b.raceNumber;
    });

    // Find highest boat number
    const maxBoat = Math.max(
      ...flights.flatMap((f) => f.mappings.map((m) => m.boatNumber)),
      boatsCountInput || 6
    );

    // Swapped rows and columns: Columns are now Boats (Boat 1..K), Rows are Races!
    const headers = ['Race', 'Flight', ...Array.from({ length: maxBoat }, (_, i) => `Boat ${i + 1}`)];

    const rows: (string | number)[][] = [];

    for (const race of sortedRaces) {
      const rowCells: (string | number)[] = [
        `F${race.flightNumber} R${race.raceNumber}`,
        `Flight ${race.flightNumber}`,
      ];

      for (let b = 1; b <= maxBoat; b++) {
        const mapping = race.mappings.find((m) => m.boatNumber === b);
        if (!mapping) {
          rowCells.push('-');
        } else if (mapping.isNoShow) {
          rowCells.push('BYE');
        } else {
          rowCells.push(getClubShortCode(mapping.teamId, mapping.clubShort));
        }
      }

      rows.push(rowCells);
    }

    exportToCsv('Sailing_League_Flight_Matrix', headers, rows);
  };

  return (
    <div className="bg-white border border-slate-300 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-600">
            <Grid className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">League Flight Pairings &amp; Boat Rotation</h2>
            <p className="text-xs text-slate-500">
              Dynamic pairing matrix according to Sailing League / Sailing Champions League rules
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 text-xs font-bold transition-all flex items-center space-x-1 ${
                viewMode === 'table'
                  ? 'bg-purple-600 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Table className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 text-xs font-bold transition-all flex items-center space-x-1 ${
                viewMode === 'cards'
                  ? 'bg-purple-600 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
          </div>

          {/* Download Flight Matrix CSV Button */}
          <button
            type="button"
            onClick={handleDownloadMatrix}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 hover:text-purple-800 text-xs font-bold border border-purple-200 transition-colors shadow-sm"
            title="Download Flight Matrix as CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Matrix (CSV)</span>
          </button>

          {/* Flight Selector Buttons */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 max-w-full">
            <button
              type="button"
              onClick={() => setSelectedFlightNum(0)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                selectedFlightNum === 0
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200'
              }`}
            >
              All Flights
            </button>
            {Array.from({ length: maxFlight }, (_, i) => i + 1).map((fNum) => (
              <button
                key={fNum}
                type="button"
                onClick={() => setSelectedFlightNum(fNum)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  selectedFlightNum === fNum
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200'
                }`}
              >
                F{fNum}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* RCO Fleet Configuration Bar (Change Boats per Race K) */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {!readOnly && (
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-purple-600 shrink-0" />
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Boats / Race (K):
              </label>
              <input
                type="number"
                min={2}
                max={18}
                value={boatsCountInput}
                onChange={(e) => setBoatsCountInput(Math.max(2, parseInt(e.target.value, 10) || 2))}
                className="w-14 bg-white border border-slate-300 rounded-xl px-2 py-1.5 text-xs text-center font-mono font-bold text-slate-900 focus:outline-none focus:border-purple-500 shadow-sm"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Grid className="w-4 h-4 text-purple-600 shrink-0" />
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Planned Flights:
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={flightsCountInput}
                onChange={(e) => setFlightsCountInput(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-14 bg-white border border-slate-300 rounded-xl px-2 py-1.5 text-xs text-center font-mono font-bold text-slate-900 focus:outline-none focus:border-purple-500 shadow-sm"
              />
            </div>

            {(onUpdateLeagueConfig || onUpdateBoatsPerRace) && (
              <button
                type="button"
                disabled={isApplying}
                onClick={handleApplyConfig}
                className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-600/20 transition-all flex items-center space-x-1.5 disabled:opacity-50"
              >
                <RotateCw className={`w-3.5 h-3.5 ${isApplying ? 'animate-spin' : ''}`} />
                <span>{isApplying ? 'Calculating...' : 'Apply & Recalculate Matrix'}</span>
              </button>
            )}

            {successToast && (
              <span className="flex items-center space-x-1 text-xs font-bold text-emerald-600 animate-in fade-in">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Matrix updated!</span>
              </span>
            )}
          </div>
        )}

        {/* Live Mathematical Dimensions Badge */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700">
            <strong>N = {metrics.N}</strong> Teams
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-purple-700 font-bold">
            <strong>K = {metrics.K}</strong> Boats
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700">
            <strong>{metrics.racesPerFlight}</strong> Races / Flight
          </span>
          <span
            className={`px-2.5 py-1 rounded-lg border ${
              metrics.hasDummySlots
                ? 'bg-amber-50 text-amber-700 border-amber-200 font-bold'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            {metrics.dummySlotsPerFlight > 0
              ? `${metrics.dummySlotsPerFlight} No Show`
              : 'No Bye (Full)'}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-amber-400 font-bold">
            {metrics.totalRacesPlanned} Total Races
          </span>
        </div>
      </div>

      {/* Flight Races — Table View */}
      {viewMode === 'table' && (
        <div className="overflow-x-auto">
          {(() => {
            const maxBoat = Math.max(
              ...currentFlightList.flatMap((r) => r.mappings.map((m) => m.boatNumber)),
              boatsPerRace || 1
            );
            return (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="px-3 py-2 text-left font-bold text-slate-700 border border-slate-200">Race</th>
                    <th className="px-3 py-2 text-center font-bold text-slate-700 border border-slate-200">Status</th>
                    {Array.from({ length: maxBoat }, (_, i) => (
                      <th key={i} className="px-3 py-2 text-center font-bold text-purple-700 border border-slate-200">
                        Boat {i + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {currentFlightList.map((race) => {
                    const isActive = race.id === currentFlightId;
                    return (
                      <tr
                        key={race.id}
                        onClick={() => onSelectFlight && onSelectFlight(race.id)}
                        className={`${onSelectFlight ? 'cursor-pointer' : ''} transition-colors ${
                          isActive
                            ? 'bg-sky-50 ring-1 ring-sky-400'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-3 py-2 font-black text-slate-900 border border-slate-200 whitespace-nowrap">
                          F{race.flightNumber} R{race.raceNumber}
                          {isActive && (
                            <span className="ml-2 px-1.5 py-0.5 rounded text-[9px] font-bold bg-sky-500/20 text-sky-600 border border-sky-500/30">
                              Active
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center border border-slate-200">
                          {race.status === 'finished' && (
                            <span className="inline-flex items-center space-x-1 text-emerald-600 font-semibold">
                              <CheckCircle2 className="w-3 h-3" /><span>Scored</span>
                            </span>
                          )}
                          {race.status === 'running' && (
                            <span className="inline-flex items-center space-x-1 text-red-500 font-bold animate-pulse">
                              <span className="w-2 h-2 rounded-full bg-red-400" /><span>Live</span>
                            </span>
                          )}
                          {race.status === 'pending' && (
                            <span className="text-slate-500 font-semibold">Ready</span>
                          )}
                        </td>
                        {Array.from({ length: maxBoat }, (_, i) => {
                          const m = race.mappings.find((mp) => mp.boatNumber === i + 1);
                          const isBye = m?.isNoShow;
                          const shortCode = m ? getClubShortCode(m.teamId, m.clubShort) : '-';
                          return (
                            <td
                              key={i}
                              className={`px-3 py-2 text-center border border-slate-200 font-mono ${
                                isBye
                                  ? 'bg-amber-50 text-amber-700 italic'
                                  : 'text-slate-900 font-bold'
                              }`}
                            >
                              {!m ? '-' : isBye ? 'BYE' : shortCode}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            );
          })()}
        </div>
      )}

      {/* Flight Races — Cards View */}
      {viewMode === 'cards' && (
      <div className="space-y-4">
        {currentFlightList.map((race) => {
          const isCurrentActive = race.id === currentFlightId;

          return (
            <div
              key={race.id}
              onClick={() => onSelectFlight && onSelectFlight(race.id)}
              className={`p-4 rounded-2xl border transition-all ${onSelectFlight ? 'cursor-pointer' : ''} ${
                isCurrentActive
                  ? 'bg-slate-50 border-sky-500 ring-1 ring-sky-500 shadow-xl'
                  : 'bg-slate-50/60 border-slate-300/80 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-300/80 mb-3">
                <div className="flex items-center space-x-2">
                  <span className="font-black text-sm text-slate-900">
                    Flight {race.flightNumber} – Race {race.raceNumber}
                  </span>
                  {isCurrentActive && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-400 border border-sky-500/30">
                      Active Race
                    </span>
                  )}
                </div>

                <div>
                  {race.status === 'finished' && (
                    <span className="flex items-center space-x-1 text-xs text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Scored</span>
                    </span>
                  )}
                  {race.status === 'running' && (
                    <span className="flex items-center space-x-1 text-xs text-red-400 font-bold animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-red-400" />
                      <span>Live</span>
                    </span>
                  )}
                  {race.status === 'pending' && (
                    <span className="text-xs text-slate-500 font-semibold">Ready</span>
                  )}
                </div>
              </div>

              {/* Boat Slots */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {race.mappings.map((m) => {
                  const isBye = m.isNoShow;
                  const shortCode = getClubShortCode(m.teamId, m.clubShort);
                  return (
                    <div
                      key={m.boatNumber}
                      className={`p-2.5 rounded-xl border flex flex-col justify-between transition-all ${
                        isBye
                          ? 'bg-amber-50/60 border-amber-200/80 text-amber-900 border-dashed'
                          : 'bg-white border-slate-200 shadow-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`text-[10px] font-mono font-bold ${
                            isBye ? 'text-amber-600' : 'text-purple-600'
                          }`}
                        >
                          Boat {m.boatNumber}
                        </span>
                      </div>
                      <div
                        className={`text-sm font-mono truncate ${
                          isBye
                            ? 'font-medium italic text-amber-700'
                            : 'font-black text-slate-900'
                        }`}
                      >
                        {isBye ? 'BYE' : shortCode}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      )}

    </div>
  );
}
