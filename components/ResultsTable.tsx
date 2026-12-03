'use client';

import React, { useState } from 'react';
import { 
  Trophy, 
  Search, 
  Grid, 
  Download, 
  Printer, 
  CheckCircle2, 
  Layers, 
  Calculator,
  Flame,
  Info
} from 'lucide-react';
import { Registration, LeagueFlight, RaceResult, RegattaType, DiscardRule, Regatta } from '@/lib/types';
import { 
  calculateStandings, 
  exportToCsv, 
  formatSecondsToHms, 
  getPenaltyLabel 
} from '@/lib/utils';
import PrintableResultsModal from './PrintableResultsModal';

interface ResultsTableProps {
  teams: Registration[];
  flights: LeagueFlight[];
  results: RaceResult[];
  regattaType: RegattaType;
  discardRule?: DiscardRule;
  regatta?: Regatta;
  selectedClass?: string;
}

export default function ResultsTable({
  teams,
  flights,
  results,
  regattaType,
  discardRule,
  regatta,
  selectedClass,
}: ResultsTableProps) {
  const [viewMode, setViewMode] = useState<'table' | 'flights'>('table');
  const [selectedFlight, setSelectedFlight] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const standings = calculateStandings(teams, results, flights, regattaType, discardRule);
  const completedRaces = flights.filter(f =>
    teams.length > 0
      ? teams.some(t =>
          results.some(r => r.raceId === f.id && r.teamId === t.id && (r.finishPosition !== null || (r.status && r.status !== 'OK')))
        )
      : f.status === 'finished'
  );

  const isYardstick = regattaType === 'yardstick';
  const isLeague = regattaType === 'league';

  // League: group results by completed flights only
  const completedFlightNumbers = React.useMemo(() => {
    if (!isLeague) return [];
    return Array.from(new Set(completedRaces.map((r) => r.flightNumber))).sort((a, b) => a - b);
  }, [isLeague, completedRaces]);

  const RACE_COLORS: { [raceNumber: number]: { bg: string; text: string; border: string; label: string } } = {
    1: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-300', label: 'Rennen 1' },
    2: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-300', label: 'Rennen 2' },
    3: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-300', label: 'Rennen 3' },
    4: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-300', label: 'Rennen 4' },
    5: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-300', label: 'Rennen 5' },
    6: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-300', label: 'Rennen 6' },
  };

  const filteredStandings = standings.filter(s =>
    s.teamName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.skipperName?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
    (s.sailNumber?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
    s.club.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.clubShort.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const maxFlightNumber = Math.max(...flights.map(f => f.flightNumber), 1);
  const flightRaces = flights.filter(f => f.flightNumber === selectedFlight);

  const handleExportCsv = () => {
    const regName = regatta?.name || 'Regatta_Results';
    const headers = [
      'Rank',
      ...(!isLeague ? ['Sail Number', 'Skipper / Team'] : []),
      'Club',
      ...(isYardstick ? ['Yardstick'] : []),
      ...completedRaces.map(r => isLeague ? `F${r.flightNumber}R${r.raceNumber}` : `R${r.raceNumber}`),
      'Gross',
      'Net'
    ];

    const rows = filteredStandings.map(t => [
      t.rank,
      ...(!isLeague ? [t.sailNumber || '', t.skipperName || t.teamName] : []),
      t.club || t.clubShort,
      ...(isYardstick ? [t.yardstick || 100] : []),
      ...completedRaces.map(r => {
        const key = isLeague ? `F${r.flightNumber}R${r.raceNumber}` : `W${r.raceNumber}`;
        const score = t.scoresByRace[key];
        if (!score) return '-';
        if (score.status !== 'OK') return score.status;
        return score.isDiscarded ? `[${score.points}]` : score.points;
      }),
      t.totalPoints.toFixed(1),
      t.netPoints.toFixed(1)
    ]);

    exportToCsv(regName, headers, rows);
  };

  return (
    <div className="space-y-6">
      
      {/* View Switcher, Search & Action Bar */}
      <div className="bg-white border border-slate-300 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Active Class Indicator + Toggle Mode */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {(selectedClass || regatta?.boatClass) && (
            <div className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-black flex items-center space-x-1.5">
              <span>Klasse:</span>
              <span>{selectedClass || regatta?.boatClass}</span>
            </div>
          )}
          <div className="flex items-center space-x-1 bg-slate-50 p-1 rounded-xl border border-slate-300 flex-1 md:flex-initial">
          <button
            onClick={() => setViewMode('table')}
            className={`flex-1 md:flex-initial flex items-center justify-center space-x-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'table'
                ? 'bg-sky-600 text-slate-900 shadow-md shadow-sky-600/30'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>Results Table</span>
          </button>

          {isLeague && (
            <button
              onClick={() => setViewMode('flights')}
              className={`flex-1 md:flex-initial flex items-center justify-center space-x-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'flights'
                  ? 'bg-sky-600 text-slate-900 shadow-md shadow-sky-600/30'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Grid className="w-4 h-4" />
              <span>Flight Matrix &amp; Races</span>
            </button>
          )}
          </div>
        </div>

        {/* Search and Action Buttons */}
        <div className="flex flex-wrap items-center space-x-2 w-full md:w-auto justify-end">
          
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Sail number, skipper or club..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-all"
            />
          </div>

          <button
            onClick={handleExportCsv}
            title="Download results as CSV"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-300 text-xs transition-colors"
          >
            <Download className="w-4 h-4" />
          </button>

          {regatta && (
            <button
              onClick={() => setIsPrintModalOpen(true)}
              title="Open official print view"
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-300 text-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
            </button>
          )}
        </div>

      </div>

      {/* 1. OVERALL TABLE VIEW */}
      {viewMode === 'table' && (
        <div className="space-y-3">
          
          {/* Discard / Yardstick Info Badge */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500">
            <div className="flex items-center space-x-2">
              <Info className="w-4 h-4 text-sky-400" />
              <span>
                {isYardstick
                  ? 'DSV Yardstick Handicap • Ranking by calculated Net Total Time'
                  : isLeague
                  ? 'German Sailing League Low-Point • 1st Place = 1 Pt, 6th Place = 6 Pts'
                  : 'Low-Point System (RRS Appendix A) • [ ] Discards'}
              </span>
            </div>

            <div className="text-[11px] text-slate-500 font-mono">
              {completedRaces.length} of {flights.length} races completed
            </div>
          </div>

          {/* Table */}
          <div className="bg-white border border-slate-300 rounded-2xl shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-300 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-3 w-12 text-center">Rank</th>
                    {!isLeague && <th className="py-3.5 px-3">Sail No.</th>}
                    {!isLeague && <th className="py-3.5 px-3">Skipper / Team</th>}
                    <th className="py-3.5 px-3">Club</th>
                    {isYardstick && <th className="py-3.5 px-3 text-center">YS</th>}
                    
                    {/* Dynamic Flight Columns for League, or Race Columns for Fleet */}
                    {isLeague ? (
                      completedFlightNumbers.map((fNum) => (
                        <th key={fNum} className="py-3.5 px-3 text-center font-extrabold text-slate-800 whitespace-nowrap bg-slate-100/60 border-x border-slate-200">
                          Flight {fNum}
                        </th>
                      ))
                    ) : (
                      completedRaces.map((r) => (
                        <th key={r.id} className="py-3.5 px-2.5 text-center font-bold text-slate-600">
                          R{r.raceNumber}
                        </th>
                      ))
                    )}

                    <th className="py-3.5 px-3 text-right text-slate-500 font-semibold">Gross</th>
                    <th className="py-3.5 px-4 text-right font-black text-sky-400">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredStandings.map((team, idx) => {
                    const isTop1 = team.rank === 1;
                    const isTop2 = team.rank === 2;
                    const isTop3 = team.rank === 3;

                    return (
                      <tr
                        key={team.teamId}
                        className={`hover:bg-slate-100/40 transition-colors ${
                          isTop1 ? 'bg-amber-500/5' : isTop2 ? 'bg-slate-400/5' : isTop3 ? 'bg-amber-800/5' : ''
                        }`}
                      >
                        {/* Rank */}
                        <td className="py-3.5 px-3 text-center font-bold">
                          <div className="flex items-center justify-center">
                            {isTop1 ? (
                              <span className="w-7 h-7 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-xs shadow-lg shadow-amber-500/30">
                                1
                              </span>
                            ) : isTop2 ? (
                              <span className="w-7 h-7 rounded-xl bg-slate-300 text-slate-950 flex items-center justify-center font-black text-xs shadow-md">
                                2
                              </span>
                            ) : isTop3 ? (
                              <span className="w-7 h-7 rounded-xl bg-amber-700 text-slate-900 flex items-center justify-center font-black text-xs shadow-md">
                                3
                              </span>
                            ) : (
                              <span className="text-slate-500 font-mono font-bold text-xs">{team.rank}</span>
                            )}
                          </div>
                        </td>

                        {/* Sail Number (Hidden in Bundesliga League format) */}
                        {!isLeague && (
                          <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                            <span className="px-2 py-0.5 rounded bg-slate-50 text-slate-700 border border-slate-300">
                              {team.sailNumber || '-'}
                            </span>
                          </td>
                        )}

                        {/* Skipper & Team Name (Fleet / Yardstick only) */}
                        {!isLeague && (
                          <td className="py-3.5 px-3">
                            <div className="flex items-center space-x-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: team.colorHex || '#0284c7' }}
                              />
                              <div>
                                <div className="font-bold text-slate-900">{team.skipperName || team.teamName}</div>
                                <div className="text-[10px] text-slate-500 sm:hidden">{team.clubShort}</div>
                              </div>
                            </div>
                          </td>
                        )}

                        {/* Club */}
                        <td className="py-3.5 px-3 text-slate-900 font-bold">
                          <div className="flex items-center space-x-2">
                            {isLeague && (
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: team.colorHex || '#0284c7' }}
                              />
                            )}
                            <span>{team.club || team.teamName || team.clubShort}</span>
                            {team.clubShort && team.club && team.clubShort !== team.club && (
                              <span className="text-[10px] text-slate-500 font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                                {team.clubShort}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Yardstick */}
                        {isYardstick && (
                          <td className="py-3.5 px-3 text-center font-mono font-bold text-indigo-400">
                            {team.yardstick || 100}
                          </td>
                        )}

                        {/* Dynamic Flight Scores for League, or Individual Race Scores for Fleet */}
                        {isLeague ? (
                          completedFlightNumbers.map((fNum) => {
                            const flightRaces = flights.filter((f) => f.flightNumber === fNum);
                            let teamScore: any = null;
                            let teamRace: any = null;

                            for (const race of flightRaces) {
                              const raceKey = `F${race.flightNumber}R${race.raceNumber}`;
                              const score = team.scoresByRace[raceKey];
                              if (score) {
                                teamScore = score;
                                teamRace = race;
                                break;
                              }
                            }

                            if (!teamScore || !teamRace) {
                              return <td key={fNum} className="py-3.5 px-3 text-center text-slate-400 font-mono border-x border-slate-100">-</td>;
                            }

                            const color = RACE_COLORS[teamRace.raceNumber] || {
                              bg: 'bg-slate-100',
                              text: 'text-slate-800',
                              border: 'border-slate-300',
                              label: `Rennen ${teamRace.raceNumber}`,
                            };
                            const penaltyInfo = getPenaltyLabel(teamScore.status);

                            return (
                              <td key={fNum} className="py-2.5 px-2.5 text-center font-mono border-x border-slate-100">
                                <div
                                  className={`inline-flex items-center justify-center min-w-[34px] px-2 py-1 rounded-xl text-xs font-black border shadow-sm transition-transform hover:scale-110 ${
                                    teamScore.status !== 'OK'
                                      ? `${penaltyInfo.bg}`
                                      : `${color.bg} ${color.text} ${color.border}`
                                  }`}
                                  title={`Flight ${fNum} • Rennen ${teamRace.raceNumber} • Platz ${teamScore.position || teamScore.points}`}
                                >
                                  <span>{teamScore.status !== 'OK' ? teamScore.status : teamScore.points}</span>
                                  <span className="text-[9px] opacity-65 font-bold ml-1">R{teamRace.raceNumber}</span>
                                </div>
                              </td>
                            );
                          })
                        ) : (
                          completedRaces.map((r) => {
                            const raceKey = `W${r.raceNumber}`;
                            const score = team.scoresByRace[raceKey];

                            if (!score) {
                              return <td key={r.id} className="py-3.5 px-2.5 text-center text-slate-600 font-mono">-</td>;
                            }

                            const isDiscarded = score.isDiscarded;
                            const penaltyInfo = getPenaltyLabel(score.status);

                            return (
                              <td key={r.id} className="py-3.5 px-2.5 text-center font-mono">
                                {score.status !== 'OK' ? (
                                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${penaltyInfo.bg} ${
                                    isDiscarded ? 'opacity-50 line-through' : ''
                                  }`}>
                                    {isDiscarded ? `[${score.status}]` : score.status}
                                  </span>
                                ) : isDiscarded ? (
                                  <span className="text-slate-500 font-semibold line-through bg-slate-50/60 px-1.5 py-0.5 rounded">
                                    [{score.points}]
                                  </span>
                                ) : (
                                  <span className={`font-bold ${score.points === 1 ? 'text-amber-400 font-black' : 'text-slate-900'}`}>
                                    {score.points}
                                  </span>
                                )}
                              </td>
                            );
                          })
                        )}

                        {/* Gross Points */}
                        <td className="py-3.5 px-3 text-right font-mono text-slate-500">
                          {team.totalPoints.toFixed(1)}
                        </td>

                        {/* Net Points */}
                        <td className="py-3.5 px-4 text-right font-black text-sm text-sky-400 font-mono">
                          {team.netPoints.toFixed(1)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* League Color Legend */}
          {isLeague && completedFlightNumbers.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 px-3 py-2 text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-700">Rennen im Flight:</span>
              {[1, 2, 3, 4].map((rNum) => {
                const c = RACE_COLORS[rNum];
                if (!c) return null;
                return (
                  <div key={rNum} className="flex items-center space-x-1.5">
                    <span className={`w-3.5 h-3.5 rounded-md border ${c.bg} ${c.border} flex items-center justify-center text-[9px] font-bold ${c.text}`}>
                      {rNum}
                    </span>
                    <span className="text-[11px] text-slate-600">Rennen {rNum}</span>
                  </div>
                );
              })}
              <span className="text-[11px] text-slate-500 ml-auto hidden sm:inline">
                (Gleiche Platzierung in unterschiedlichen Rennen farblich differenziert)
              </span>
            </div>
          )}
        </div>
      )}

      {/* 2. FLIGHT MATRIX VIEW (LEAGUE ONLY) */}
      {viewMode === 'flights' && isLeague && (
        <div className="space-y-6">
          
          {/* Flight Number Picker */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none">
            {Array.from({ length: maxFlightNumber }, (_, i) => i + 1).map((fNum) => {
              const isSelected = selectedFlight === fNum;
              const flRaces = flights.filter(f => f.flightNumber === fNum);
              const allDone = flRaces.every(r => r.status === 'finished');
              const hasRunning = flRaces.some(r => r.status === 'running');

              return (
                <button
                  key={fNum}
                  onClick={() => setSelectedFlight(fNum)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-2 ${
                    isSelected
                      ? 'bg-sky-600 text-slate-900 shadow-lg shadow-sky-600/30'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-300'
                  }`}
                >
                  <span>Flight {fNum}</span>
                  {allDone ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : hasRunning ? (
                    <span className="w-2 h-2 rounded-full bg-red-400 animate-ping" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Races in Selected Flight */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {flightRaces.map((race) => {
              const raceResults = results.filter(r => r.raceId === race.id);
              const isFinished = race.status === 'finished';
              const isRunning = race.status === 'running';

              return (
                <div
                  key={race.id}
                  className="bg-white border border-slate-300 rounded-2xl p-5 shadow-xl flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-slate-300 mb-4">
                      <div>
                        <span className="text-xs font-bold text-sky-400">Flight {race.flightNumber}</span>
                        <h4 className="text-base font-bold text-slate-900">Race {race.raceNumber}</h4>
                      </div>

                      {isRunning && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse">
                          Live Now
                        </span>
                      )}
                      {isFinished && (
                        <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Finished
                        </span>
                      )}
                    </div>

                    <div className="space-y-2">
                      {race.mappings.map((mapping) => {
                        const isBye = mapping.isNoShow;
                        const boatRes = !isBye ? raceResults.find(r => r.teamId === mapping.teamId) : null;
                        const penaltyInfo = boatRes ? getPenaltyLabel(boatRes.status) : null;
                        const reg = teams.find(t => t.id === mapping.teamId);

                        return (
                          <div
                            key={mapping.boatNumber}
                            className={`flex items-center justify-between p-2 rounded-xl border text-xs ${
                              isBye
                                ? 'bg-amber-50/50 border-amber-200/60 text-amber-900 border-dashed'
                                : 'bg-slate-50/60 border-slate-300/80'
                            }`}
                          >
                            <div className="flex items-center space-x-2.5">
                              <span
                                className={`px-2 py-0.5 rounded-lg flex items-center justify-center font-bold font-mono text-[10px] ${
                                  isBye
                                    ? 'bg-amber-100 text-amber-700 border border-amber-300'
                                    : 'bg-sky-500/10 text-sky-600 border border-sky-500/30'
                                }`}
                              >
                                {regattaType === 'league' ? `B${mapping.boatNumber}` : (reg?.sailNumber || `Boot ${mapping.boatNumber}`)}
                              </span>
                              <div>
                                <div
                                  className={`font-semibold truncate max-w-[160px] ${
                                    isBye ? 'italic text-amber-700' : 'text-slate-900'
                                  }`}
                                >
                                  {isBye ? 'No Show' : mapping.teamName}
                                </div>
                                <div className="text-[10px] text-slate-500">{mapping.clubShort}</div>
                              </div>
                            </div>

                            <div>
                              {isBye ? (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                                  BYE
                                </span>
                              ) : boatRes ? (
                                <div className="flex items-center space-x-1.5">
                                  {boatRes.status !== 'OK' && (
                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${penaltyInfo?.bg}`}>
                                      {boatRes.status}
                                    </span>
                                  )}
                                  <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-900 font-bold flex items-center justify-center font-mono">
                                    {boatRes.finishPosition || '-'}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-slate-400 font-mono">-</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* Printable Modal */}
      {regatta && (
        <PrintableResultsModal
          isOpen={isPrintModalOpen}
          onClose={() => setIsPrintModalOpen(false)}
          regatta={regatta}
          registrations={teams}
          flights={flights}
          results={results}
          selectedClass={selectedClass}
        />
      )}

    </div>
  );
}

