import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { 
  PenaltyStatus, 
  OverallTeamStanding, 
  Registration, 
  RaceResult, 
  LeagueFlight, 
  DiscardRule,
  RegattaType 
} from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getRandomBoatColor(): string {
  const PALETTE = [
    '#0284c7', // Sky Blue
    '#059669', // Emerald Green
    '#dc2626', // Crimson Red
    '#d97706', // Amber
    '#7c3aed', // Purple
    '#ea580c', // Orange
    '#0891b2', // Cyan
    '#4f46e5', // Indigo
    '#be123c', // Rose
    '#15803d', // Forest Green
    '#6366f1', // Violet
    '#0f766e', // Teal
  ];
  return PALETTE[Math.floor(Math.random() * PALETTE.length)];
}

export function formatDateRange(start: string, end: string): string {
  try {
    const s = new Date(start);
    const e = new Date(end);
    const sStr = s.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    const eStr = e.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    return `${sStr} – ${eStr}`;
  } catch {
    return `${start} – ${end}`;
  }
}

export function formatTime(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return dateStr;
  }
}

export function formatSecondsToTime(seconds: number): string {
  const m = Math.floor(Math.abs(seconds) / 60);
  const s = Math.floor(Math.abs(seconds) % 60);
  const prefix = seconds < 0 ? "-" : "";
  return `${prefix}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function getEffectiveRegattaStatus(regatta: { status?: string; startDate?: string; endDate?: string }): 'live' | 'upcoming' | 'completed' {
  if (regatta.status === 'completed' || regatta.status === 'cancelled') return 'completed';
  if (regatta.status === 'live') return 'live';

  const today = new Date().toISOString().split('T')[0];
  if (regatta.endDate && regatta.endDate < today) {
    return 'completed';
  }
  if (regatta.startDate && regatta.endDate && regatta.startDate <= today && regatta.endDate >= today) {
    return 'live';
  }
  if (regatta.startDate && regatta.startDate > today) {
    return 'upcoming';
  }
  return (regatta.status as any) || 'upcoming';
}

export function formatSecondsToHms(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function parseTimeToSeconds(timeStr: string): number {
  if (!timeStr) return 0;
  const parts = timeStr.trim().split(':').map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  } else if (parts.length === 1 && !isNaN(parts[0])) {
    return parts[0];
  }
  return 0;
}

export function calculateYardstickCorrectedSeconds(elapsedSeconds: number, yardstickNumber: number): number {
  if (!yardstickNumber || yardstickNumber <= 0) return elapsedSeconds;
  return Math.round((elapsedSeconds * 100) / yardstickNumber);
}

export function getPenaltyLabel(status: PenaltyStatus): { label: string; bg: string; text: string } {
  switch (status) {
    case 'OK':
      return { label: 'OK', bg: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30', text: 'text-emerald-600' };
    case 'OCS':
      return { label: 'OCS (Early Start)', bg: 'bg-red-500/10 text-red-700 border-red-500/30', text: 'text-red-600' };
    case 'STP':
      return { label: 'STP (Scoring Penalty)', bg: 'bg-amber-500/10 text-amber-700 border-amber-500/30', text: 'text-amber-600' };
    case 'RET':
      return { label: 'RET (Retired)', bg: 'bg-rose-500/10 text-rose-700 border-rose-500/30', text: 'text-rose-600' };
    case 'DNF':
      return { label: 'DNF (Did Not Finish)', bg: 'bg-orange-500/10 text-orange-700 border-orange-500/30', text: 'text-orange-600' };
    case 'DSQ':
      return { label: 'DSQ (Disqualified)', bg: 'bg-red-600/10 text-red-800 border-red-600/30', text: 'text-red-700' };
    case 'DNS':
      return { label: 'DNS (Did Not Start)', bg: 'bg-slate-500/10 text-slate-700 border-slate-500/30', text: 'text-slate-600' };
    case 'BFD':
      return { label: 'BFD (Black Flag DSQ)', bg: 'bg-slate-900/10 text-slate-900 border-slate-900/30', text: 'text-slate-900' };
    case 'UFD':
      return { label: 'UFD (U-Flag DSQ)', bg: 'bg-red-500/10 text-red-700 border-red-500/30', text: 'text-red-600' };
    case 'RDG':
      return { label: 'RDG (Redress Given)', bg: 'bg-sky-500/10 text-sky-700 border-sky-500/30', text: 'text-sky-600' };
    default:
      return { label: status, bg: 'bg-slate-500/10 text-slate-700', text: 'text-slate-600' };
  }
}

export function calculateDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // metres
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

// -------------------------------------------------------------
// 1. LEAGUE STANDINGS (BUNDESLIGA FORMAT)
// -------------------------------------------------------------
export function calculateLeagueStandings(
  teams: Registration[],
  results: RaceResult[],
  flights: LeagueFlight[]
): OverallTeamStanding[] {
  const standingsMap: { [teamId: string]: OverallTeamStanding } = {};

  teams.forEach(t => {
    standingsMap[t.id] = {
      rank: 0,
      teamId: t.id,
      teamName: t.teamName || t.skipperName || 'Boat ' + t.sailNumber,
      skipperName: t.skipperName,
      sailNumber: t.sailNumber,
      boatClass: t.boatClass,
      yardstick: t.yardstick,
      club: t.club,
      clubShort: t.clubShort || t.club.substring(0, 4).toUpperCase(),
      colorHex: t.colorHex || '#0284c7',
      totalPoints: 0,
      netPoints: 0,
      racesSailed: 0,
      firstPlaces: 0,
      secondPlaces: 0,
      thirdPlaces: 0,
      scoresByRace: {},
    };
  });

  const isScoredResult = (res: RaceResult) =>
    res.finishPosition !== null || (Boolean(res.status) && res.status !== 'OK');

  results.forEach(res => {
    if (!isScoredResult(res)) return;
    const entry = standingsMap[res.teamId];
    if (entry) {
      const race = flights.find(f => f.id === res.raceId);
      if (!race) return;
      entry.totalPoints += res.points;
      entry.netPoints += res.points;
      entry.racesSailed += 1;
      if (res.finishPosition === 1 && res.status === 'OK') entry.firstPlaces += 1;
      if (res.finishPosition === 2 && res.status === 'OK') entry.secondPlaces += 1;
      if (res.finishPosition === 3 && res.status === 'OK') entry.thirdPlaces += 1;
      
      const raceKey = `F${race.flightNumber}R${race.raceNumber}`;
      entry.scoresByRace[raceKey] = {
        points: res.points,
        status: res.status,
        position: res.finishPosition,
      };
    }
  });

  const list = Object.values(standingsMap);

  const completedFlights = flights.filter(f => f.status === 'finished');

  list.sort((a, b) => {
    if (a.racesSailed === 0 && b.racesSailed > 0) return 1;
    if (b.racesSailed === 0 && a.racesSailed > 0) return -1;
    if (a.totalPoints !== b.totalPoints) {
      return a.totalPoints - b.totalPoints;
    }
    return breakTieWorldSailingA8(a, b, completedFlights);
  });

  list.forEach((item, idx) => {
    item.rank = idx + 1;
  });

  return list;
}

/**
 * Official World Sailing RRS Appendix A8 Tie-Breaking
 * A8.1: If there is a series-score tie between two or more boats, each boat's race scores
 *       shall be listed in order of best to worst, and at the first point(s) where there is a difference
 *       the tie shall be broken in favour of the boat(s) with the best score(s). No excluded scores shall be used.
 * A8.2: If a tie remains between two or more boats, they shall be ranked in order of their scores in the last race.
 *       Any remaining ties shall be broken by using the tied boats' scores in the next-to-last race and so on
 *       until all ties are broken. These scores shall be used even if some of them are excluded scores.
 */
export function breakTieWorldSailingA8(
  a: OverallTeamStanding,
  b: OverallTeamStanding,
  completedRacesChronological: LeagueFlight[]
): number {
  // A8.1: Sort counting (non-discarded) scores best to worst (ascending points, lowest is best)
  const aCounting = Object.values(a.scoresByRace)
    .filter(s => !s.isDiscarded)
    .map(s => s.points)
    .sort((x, y) => x - y);

  const bCounting = Object.values(b.scoresByRace)
    .filter(s => !s.isDiscarded)
    .map(s => s.points)
    .sort((x, y) => x - y);

  const maxLen = Math.max(aCounting.length, bCounting.length);
  for (let i = 0; i < maxLen; i++) {
    const aScore = aCounting[i] ?? 999;
    const bScore = bCounting[i] ?? 999;
    if (aScore !== bScore) {
      return aScore - bScore; // Lower points wins
    }
  }

  // A8.2: Compare scores in reverse chronological order (last race backwards, even if excluded)
  for (let i = completedRacesChronological.length - 1; i >= 0; i--) {
    const race = completedRacesChronological[i];
    const keysToCheck = [
      `W${race.raceNumber}`,
      `F${race.flightNumber}R${race.raceNumber}`,
      race.id,
    ];

    let aScore = 999;
    let bScore = 999;

    for (const k of keysToCheck) {
      if (a.scoresByRace[k] !== undefined) {
        aScore = a.scoresByRace[k].points;
        break;
      }
    }
    for (const k of keysToCheck) {
      if (b.scoresByRace[k] !== undefined) {
        bScore = b.scoresByRace[k].points;
        break;
      }
    }

    if (aScore !== bScore) {
      return aScore - bScore; // Lower points in latest race breaks tie
    }
  }

  // If still tied, tie remains (World Sailing RRS A8.2 final sentence) or alphabetical fallback
  return a.teamName.localeCompare(b.teamName);
}

// -------------------------------------------------------------
// 2. FLEET STANDINGS (LOW-POINT SYSTEM WORLD SAILING APPENDIX A WITH DISCARDS)
// -------------------------------------------------------------
export function calculateFleetStandings(
  teams: Registration[],
  results: RaceResult[],
  races: LeagueFlight[],
  discardRule: DiscardRule = { racesForFirstDiscard: 4, racesForSecondDiscard: 8, enabled: true }
): OverallTeamStanding[] {
  const standingsMap: { [teamId: string]: OverallTeamStanding } = {};

  teams.forEach(t => {
    standingsMap[t.id] = {
      rank: 0,
      teamId: t.id,
      teamName: t.teamName || t.skipperName || (t.sailNumber ? `Boat ${t.sailNumber}` : 'Competitor'),
      skipperName: t.skipperName,
      sailNumber: t.sailNumber,
      boatClass: t.boatClass,
      yardstick: t.yardstick,
      club: t.club,
      clubShort: t.clubShort || t.club.substring(0, 4).toUpperCase(),
      colorHex: t.colorHex || '#0284c7',
      totalPoints: 0,
      netPoints: 0,
      racesSailed: 0,
      firstPlaces: 0,
      secondPlaces: 0,
      thirdPlaces: 0,
      scoresByRace: {},
    };
  });

  const isScoredResult = (res: RaceResult) =>
    res.finishPosition !== null || (Boolean(res.status) && res.status !== 'OK');

  // Calculate completed races count (all teams in class have a recorded result, or finished fallback when no teams)
  const completedRaces = races.filter(r =>
    teams.length > 0
      ? teams.every(t =>
          results.some(res => res.raceId === r.id && res.teamId === t.id && isScoredResult(res))
        )
      : r.status === 'finished'
  );
  const numCompleted = completedRaces.length;

  // Determine how many discards apply
  let numDiscards = 0;
  if (discardRule.enabled) {
    if (numCompleted >= discardRule.racesForSecondDiscard) {
      numDiscards = 2;
    } else if (numCompleted >= discardRule.racesForFirstDiscard) {
      numDiscards = 1;
    }
  }

  // Populate raw scores (only scored results for races included in the `races` list)
  results.forEach(res => {
    if (!isScoredResult(res)) return;
    const entry = standingsMap[res.teamId];
    if (entry) {
      const race = races.find(r => r.id === res.raceId);
      if (!race) return;
      const raceKey = `W${race.raceNumber}`;
      entry.scoresByRace[raceKey] = {
        points: res.points,
        status: res.status,
        position: res.finishPosition,
        isDiscarded: false,
      };
      entry.racesSailed += 1;
      if (res.finishPosition === 1 && res.status === 'OK') entry.firstPlaces += 1;
      if (res.finishPosition === 2 && res.status === 'OK') entry.secondPlaces += 1;
      if (res.finishPosition === 3 && res.status === 'OK') entry.thirdPlaces += 1;
    }
  });

  // Apply Discards (Streichresultate) & Calculate Net vs Gross points
  Object.values(standingsMap).forEach(entry => {
    const raceEntries = Object.entries(entry.scoresByRace);
    let gross = 0;
    raceEntries.forEach(([_, score]) => {
      gross += score.points;
    });
    entry.totalPoints = gross;

    if (numDiscards > 0 && raceEntries.length >= discardRule.racesForFirstDiscard) {
      // Find the highest point scores (worst results) to discard
      // Exclude DNE (Disqualification Not Excludable) if any
      const sortable = [...raceEntries].sort((a, b) => b[1].points - a[1].points);
      
      let discardedCount = 0;
      for (let i = 0; i < sortable.length && discardedCount < numDiscards; i++) {
        const [raceKey, score] = sortable[i];
        entry.scoresByRace[raceKey].isDiscarded = true;
        discardedCount++;
      }
    }

    // Calculate Net Points (Gross minus discarded)
    let net = 0;
    Object.values(entry.scoresByRace).forEach(score => {
      if (!score.isDiscarded) {
        net += score.points;
      }
    });
    entry.netPoints = net;
  });

  const list = Object.values(standingsMap);

  // Official World Sailing Appendix A8 Tiebreaker (A8.1 & A8.2)
  list.sort((a, b) => {
    if (a.racesSailed === 0 && b.racesSailed > 0) return 1;
    if (b.racesSailed === 0 && a.racesSailed > 0) return -1;

    // 1. Net Points (Low-Point)
    if (a.netPoints !== b.netPoints) {
      return a.netPoints - b.netPoints;
    }

    // 2. Gross Points
    if (a.totalPoints !== b.totalPoints) {
      return a.totalPoints - b.totalPoints;
    }

    // 3. World Sailing RRS Appendix A8 Tiebreaker
    return breakTieWorldSailingA8(a, b, completedRaces);
  });

  list.forEach((item, idx) => {
    item.rank = idx + 1;
  });

  return list;
}

// -------------------------------------------------------------
// 3. YARDSTICK STANDINGS (DSV HANDICAP SYSTEM)
// -------------------------------------------------------------
export function calculateYardstickStandings(
  teams: Registration[],
  results: RaceResult[],
  races: LeagueFlight[],
  discardRule?: DiscardRule
): OverallTeamStanding[] {
  // First run Fleet Low-Point to calculate discards and points
  const fleetStandings = calculateFleetStandings(teams, results, races, discardRule);

  // Populate Yardstick specific details into each race score
  fleetStandings.forEach(entry => {
    results.forEach(res => {
      if (res.teamId === entry.teamId) {
        const race = races.find(r => r.id === res.raceId);
        const raceKey = race ? `W${race.raceNumber}` : res.raceId;
        if (entry.scoresByRace[raceKey]) {
          entry.scoresByRace[raceKey].elapsedSeconds = res.elapsedSeconds;
          entry.scoresByRace[raceKey].correctedSeconds = res.correctedSeconds;
          entry.scoresByRace[raceKey].finishTimeStr = res.finishTimeStr;
        }
      }
    });
  });

  return fleetStandings;
}

// -------------------------------------------------------------
// 4. GENERAL STANDINGS DISPATCHER
// -------------------------------------------------------------
export function calculateStandings(
  teams: Registration[],
  results: RaceResult[],
  races: LeagueFlight[],
  type: RegattaType = 'fleet',
  discardRule?: DiscardRule
): OverallTeamStanding[] {
  if (type === 'league') {
    return calculateLeagueStandings(teams, results, races);
  } else if (type === 'yardstick') {
    return calculateYardstickStandings(teams, results, races, discardRule);
  } else {
    return calculateFleetStandings(teams, results, races, discardRule);
  }
}

export const calculateOverallStandings = calculateStandings;

// -------------------------------------------------------------
// 5. CSV EXPORT UTILITY
// -------------------------------------------------------------
export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const csvContent = [
    headers.map(h => `"${h.replace(/"/g, '""')}"`).join(';'),
    ...rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(';'))
  ].join('\n');

  const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

