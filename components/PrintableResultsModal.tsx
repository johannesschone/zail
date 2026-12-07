'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Regatta, Registration, LeagueFlight, RaceResult } from '@/lib/types';
import { X, Printer } from 'lucide-react';
import { calculateStandings, formatDateRange } from '@/lib/utils';

interface PrintableResultsModalProps {
  isOpen: boolean;
  onClose: () => void;
  regatta: Regatta;
  registrations: Registration[];
  flights: LeagueFlight[];
  results: RaceResult[];
  selectedClass?: string;
}

export default function PrintableResultsModal({
  isOpen,
  onClose,
  regatta,
  registrations,
  flights,
  results,
  selectedClass,
}: PrintableResultsModalProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

  const isYardstick = regatta.type === 'yardstick';
  const isLeague = regatta.type === 'league';
  const effectiveClass =
    selectedClass && selectedClass !== 'all'
      ? selectedClass
      : regatta.classes?.[0]?.name || regatta.boatClass;
  const classRegistrations =
    selectedClass && selectedClass !== 'all'
      ? registrations.filter((r) => r.boatClass === selectedClass)
      : registrations;
  const classCfg = regatta.classes?.find((c) => c.name === effectiveClass);
  const effectiveDiscardRule = classCfg?.discardRule || regatta.discardRule;
  const standings = calculateStandings(classRegistrations, results, flights, regatta.type, effectiveDiscardRule);
  const completedRaces = flights.filter(f =>
    classRegistrations.length > 0
      ? classRegistrations.some(t =>
          results.some(r => r.raceId === f.id && r.teamId === t.id && (r.finishPosition !== null || (r.status && r.status !== 'OK')))
        )
      : f.status === 'finished'
  );

  const handlePrint = () => {
    window.print();
  };

  return createPortal(
    <div
      id="printable-results-portal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto print:p-0 print:bg-white print:static print:block print:overflow-visible"
    >
      <div
        id="printable-results-root"
        className="bg-white border border-slate-300 rounded-3xl w-full max-w-4xl shadow-2xl text-slate-900 overflow-hidden my-auto print:bg-white print:text-black print:border-none print:shadow-none print:w-full print:max-w-none print:rounded-none print:m-0"
      >
        
        {/* Action Header - Hidden on Print */}
        <div className="px-6 py-4 border-b border-slate-300 flex items-center justify-between bg-slate-50/60 print:hidden">
          <div className="flex items-center space-x-2">
            <Printer className="w-5 h-5 text-sky-400" />
            <h3 className="text-sm font-bold text-slate-900">
              Print View: Offizielles Regatta-Result {effectiveClass ? `(${effectiveClass})` : ''}
            </h3>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-slate-900 font-bold text-xs shadow-lg shadow-sky-600/30 transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Drucken / Als PDF speichern</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-6 sm:p-10 space-y-6 bg-white text-slate-900 print:p-0 print:space-y-3">
          
          {/* Document Header (DSV / World Sailing Format) */}
          <div className="border-b-2 border-slate-300 pb-4 print:pb-2 flex flex-col sm:flex-row sm:items-end justify-between gap-4 print:gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-1">
                Official Results Sheet &bull; {regatta.organizerClub || 'Sailing Federation'}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl print:text-xl font-black text-slate-950 tracking-tight">
                  {regatta.name}
                </h1>
                {effectiveClass && (
                  <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white text-xs print:text-[10px] font-black uppercase tracking-wider">
                    {effectiveClass}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs print:text-[10px] text-slate-600 mt-2 print:mt-1 font-medium">
                <span>Venue: <strong>{regatta.location}</strong></span>
                <span>•</span>
                <span>Date: <strong>{formatDateRange(regatta.startDate, regatta.endDate)}</strong></span>
                <span>•</span>
                <span>Class: <strong>{effectiveClass}</strong></span>
                {regatta.scoringSystem && (
                  <>
                    <span>•</span>
                    <span>System: <strong>{isYardstick ? 'Yardstick Handicap' : isLeague ? 'Sailing League' : 'Low-Point (Appendix A)'}</strong></span>
                  </>
                )}
              </div>
            </div>

            <div className="text-right text-[11px] print:text-[9px] text-slate-500 font-mono shrink-0">
              <div>Printed: {new Date().toLocaleDateString('en-US')} • {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}</div>
            </div>
          </div>

          {/* Results Table */}
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-left border-collapse text-xs print:text-[10px]">
              <thead>
                <tr className="border-b-2 border-slate-300 text-[11px] print:text-[9px] font-black text-slate-900 uppercase">
                  <th className="py-2.5 px-2 print:py-1 print:px-1 text-center w-10">Pos.</th>
                  {!isLeague && <th className="py-2.5 px-2 print:py-1 print:px-1">Sail No.</th>}
                  {!isLeague && <th className="py-2.5 px-2 print:py-1 print:px-1">Helmsperson / Crew</th>}
                  <th className="py-2.5 px-2 print:py-1 print:px-1">Club</th>
                  {isYardstick && <th className="py-2.5 px-2 print:py-1 print:px-1 text-center">YS</th>}
                  
                  {/* Individual Race Columns */}
                  {completedRaces.map((r) => (
                    <th key={r.id} className="py-2.5 px-2 print:py-1 print:px-1 text-center font-bold">
                      {isLeague ? `F${r.flightNumber}R${r.raceNumber}` : `R${r.raceNumber}`}
                    </th>
                  ))}

                  <th className="py-2.5 px-2 print:py-1 print:px-1 text-right font-black">Gross</th>
                  <th className="py-2.5 px-2 print:py-1 print:px-1 text-right font-black text-slate-950">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {standings.map((team) => {
                  return (
                    <tr key={team.teamId} className="hover:bg-slate-50">
                      {/* Rank */}
                      <td className="py-2 px-2 print:py-1 print:px-1 text-center font-black font-mono">
                        {team.rank}.
                      </td>

                      {/* Sail Number (Hidden in Bundesliga format) */}
                      {!isLeague && (
                        <td className="py-2 px-2 print:py-1 print:px-1 font-mono font-bold text-slate-900">
                          {team.sailNumber || '-'}
                        </td>
                      )}

                      {/* Skipper & Crew */}
                      {!isLeague && (
                        <td className="py-2 px-2 print:py-1 print:px-1">
                          <div className="font-bold text-slate-950">{team.skipperName || team.teamName}</div>
                        </td>
                      )}

                      {/* Club */}
                      <td className="py-2 px-2 print:py-1 print:px-1 text-slate-900 font-bold">
                        {team.club || team.teamName || team.clubShort}
                      </td>

                      {/* Yardstick */}
                      {isYardstick && (
                        <td className="py-2 px-2 print:py-1 print:px-1 text-center font-mono font-semibold text-slate-700">
                          {team.yardstick || 100}
                        </td>
                      )}

                      {/* Race Scores */}
                      {completedRaces.map((r) => {
                        const raceKey = isLeague ? `F${r.flightNumber}R${r.raceNumber}` : `R${r.raceNumber}`;
                        const score = team.scoresByRace[raceKey] || team.scoresByRace[`W${r.raceNumber}`];

                        if (!score) {
                          return <td key={r.id} className="py-2 px-2 print:py-1 print:px-1 text-center text-slate-500 font-mono">-</td>;
                        }

                        const isDiscarded = score.isDiscarded;

                        return (
                          <td key={r.id} className="py-2 px-2 print:py-1 print:px-1 text-center font-mono">
                            {score.status !== 'OK' ? (
                              <span className="font-bold text-red-600 text-[10px] print:text-[9px]">
                                {isDiscarded ? `[${score.status}]` : score.status}
                              </span>
                            ) : isDiscarded ? (
                              <span className="text-slate-500 line-through">[{score.points}]</span>
                            ) : (
                              <span className="font-bold text-slate-900">{score.points}</span>
                            )}
                          </td>
                        );
                      })}

                      {/* Total Gross */}
                      <td className="py-2 px-2 print:py-1 print:px-1 text-right font-mono text-slate-500">
                        {team.totalPoints.toFixed(1)}
                      </td>

                      {/* Total Net */}
                      <td className="py-2 px-2 print:py-1 print:px-1 text-right font-mono font-black text-slate-950 text-sm print:text-xs">
                        {team.netPoints.toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer Notes (no signature line) */}
          <div className="pt-4 print:pt-2 border-t border-slate-300 text-xs text-slate-600">
            <div>
              <p className="font-semibold text-slate-800 print:text-[10px]">Scoring Notes:</p>
              <p className="text-[11px] print:text-[9px] text-slate-500 leading-relaxed mt-0.5">
                Scored according to World Sailing RRS Appendix A (Low-Point System). 
                Square brackets [ ] indicate discarded race scores. Ties are broken in accordance with RRS A8.
              </p>
            </div>
          </div>

        </div>

      </div>
    </div>,
    document.body
  );
}
