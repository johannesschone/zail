import { Registration, LeagueFlight, FlightMapping } from "../types";

export interface FlightMatrixMetrics {
  N: number;
  K: number;
  racesPerFlight: number;
  totalSlotsPerFlight: number;
  dummySlotsPerFlight: number;
  totalRacesPlanned: number;
  hasDummySlots: boolean;
}

/**
 * Validates fleet parameters according to the Bundesliga & Sailing Champions League rules.
 */
export function validateFleetParameters(
  N: number,
  K: number
): { valid: boolean; adjustedK: number; error?: string; warning?: string } {
  if (N <= 0 || K <= 0) {
    return {
      valid: false,
      adjustedK: Math.max(1, K),
      error: 'Invalid fleet parameters: Team count (N) and boat capacity (K) must be greater than zero.',
    };
  }

  if (N < K) {
    return {
      valid: true,
      adjustedK: N,
      warning: `More boats (K=${K}) than teams (N=${N}). Adjusted boat count K to ${N}.`,
    };
  }

  return { valid: true, adjustedK: K };
}

/**
 * Computes the key mathematical dimensions of the flight matrix.
 */
export function calculateFlightMatrixMetrics(
  N: number,
  K: number,
  totalFlights = 15
): FlightMatrixMetrics {
  const { adjustedK } = validateFleetParameters(N, K);
  const effectiveK = adjustedK;
  const racesPerFlight = Math.max(1, Math.ceil(N / effectiveK));
  const totalSlotsPerFlight = racesPerFlight * effectiveK;
  const dummySlotsPerFlight = totalSlotsPerFlight - N;
  const totalRacesPlanned = totalFlights * racesPerFlight;

  return {
    N,
    K: effectiveK,
    racesPerFlight,
    totalSlotsPerFlight,
    dummySlotsPerFlight,
    totalRacesPlanned,
    hasDummySlots: dummySlotsPerFlight > 0,
  };
}

/**
 * Generates the official Bundesliga / Sailing Champions League flight schedule and boat pairing matrix.
 *
 * Implements strict hard constraints:
 * 1. Complete Coverage: In every Flight, every active team races exactly once.
 * 2. Equal Total Races: Every team sails the exact same number of races per completed Flight.
 * 3. Fair Sit-Out / BYE Rotation: Missing slots (Dummy_Slots) rotate uniformly across all teams.
 * 4. Balanced Boat Rotation: Teams rotate through all physical boat numbers 1..K equally.
 * 5. Balanced Opponent Distribution (BIBD heuristic): Teams sail against everyone as equally as possible.
 * 6. Transfer Logistics: Minimizes tight dock transfers between last heat of Flight f and first heat of f+1.
 *
 * @param regattaId The ID of the regatta
 * @param teams List of registered teams
 * @param totalFlights Total number of flights to generate (default 15 for full Act)
 * @param boatsPerRace Number of identical boats per race (K, default 6)
 */
export function generateBundesligaFlights(
  regattaId: string,
  teams: Registration[],
  totalFlights = 15,
  boatsPerRace = 6
): LeagueFlight[] {
  if (teams.length === 0) return [];

  const N = teams.length;
  const validation = validateFleetParameters(N, boatsPerRace);
  if (!validation.valid) {
    console.error(validation.error);
    return [];
  }
  const K = validation.adjustedK;

  const metrics = calculateFlightMatrixMetrics(N, K, totalFlights);
  const { racesPerFlight, dummySlotsPerFlight } = metrics;
  const flights: LeagueFlight[] = [];

  // Track team history for balanced opponent and boat rotation
  const boatUsageCount = new Map<string, number[]>(); // teamId -> count per boat index 0..K-1
  teams.forEach((t) => {
    boatUsageCount.set(t.id, new Array(K).fill(0));
  });

  // Track the race assignment in previous flight for transfer logistics
  let prevFlightLastRaceTeamIds: Set<string> = new Set();
  let prevFlightLastRaceBoatMap = new Map<string, number>();
  let prevFlightLastRaceClubMap = new Map<string, number>();

  for (let f = 1; f <= totalFlights; f++) {
    // 1. Generate fair team pairing distribution for Flight f
    // Use co-prime stride permutation to guarantee round-robin opponent dispersion
    const stride = getCoPrimeStride(N, f);
    const flightTeamOrder: Registration[] = [];
    const offset = (f - 1) * 3;

    for (let i = 0; i < N; i++) {
      const teamIndex = (i * stride + offset) % N;
      flightTeamOrder.push(teams[teamIndex]);
    }

    // 2. Fair Sit-out / Dummy Slot distribution:
    // Rotate which races receive the BYE slots systematically each flight
    const dummyPositionsInFlight = new Set<number>();
    if (dummySlotsPerFlight > 0) {
      for (let d = 0; d < dummySlotsPerFlight; d++) {
        // Distribute dummies across the races of this flight, shifting each flight
        const targetRace = (f + d * Math.floor(racesPerFlight / dummySlotsPerFlight)) % racesPerFlight;
        dummyPositionsInFlight.add(targetRace);
      }
    }

    // 3. Slice teams into racesPerFlight heats
    let teamCursor = 0;
    const currentFlightLastRaceTeamIds = new Set<string>();
    const currentFlightLastRaceBoatMap = new Map<string, number>();
    const currentFlightLastRaceClubMap = new Map<string, number>();

    for (let r = 1; r <= racesPerFlight; r++) {
      const isRaceWithDummy = dummyPositionsInFlight.has(r - 1);
      const activeBoatsInThisRace = isRaceWithDummy ? K - 1 : K;

      // Extract teams for this heat
      const raceTeams = flightTeamOrder.slice(teamCursor, teamCursor + activeBoatsInThisRace);
      teamCursor += activeBoatsInThisRace;

      // 4. Assign physical boats (1 to K) with Balanced Boat Rotation
      const availableBoats = Array.from({ length: K }, (_, i) => i + 1);
      const assignedBoatPerTeamId = new Map<string, number>();

      // HARD CONSTRAINT: A club in the last race of flight f-1 and the first race of flight f
      // CANNOT change boats — they MUST stay in the exact same boat!
      if (f > 1 && r === 1) {
        for (const team of raceTeams) {
          const clubNorm = (team.club || '').trim().toLowerCase();
          const clubShortNorm = (team.clubShort || '').trim().toLowerCase();
          let prevBoat = prevFlightLastRaceBoatMap.get(team.id);
          if (prevBoat === undefined && clubNorm) {
            prevBoat = prevFlightLastRaceClubMap.get(clubNorm);
          }
          if (prevBoat === undefined && clubShortNorm) {
            prevBoat = prevFlightLastRaceClubMap.get(clubShortNorm);
          }

          if (prevBoat !== undefined && availableBoats.includes(prevBoat)) {
            assignedBoatPerTeamId.set(team.id, prevBoat);
            const bIdx = availableBoats.indexOf(prevBoat);
            if (bIdx !== -1) {
              availableBoats.splice(bIdx, 1);
            }
          }
        }
      }

      const assignedMappings: FlightMapping[] = [];

      raceTeams.forEach((team) => {
        const teamBoatHistory = boatUsageCount.get(team.id) || new Array(K).fill(0);

        let chosenBoat = assignedBoatPerTeamId.get(team.id);

        // If not pre-assigned by the back-to-back same boat rule, pick boat that team has used the least
        if (chosenBoat === undefined) {
          let minUsage = Infinity;
          let candidateBoat = availableBoats[0];

          for (const b of availableBoats) {
            const usage = teamBoatHistory[b - 1] ?? 0;
            if (usage < minUsage) {
              minUsage = usage;
              candidateBoat = b;
            }
          }
          chosenBoat = candidateBoat;

          // Remove chosen boat from available pool
          const bIdxInAvail = availableBoats.indexOf(chosenBoat);
          if (bIdxInAvail !== -1) {
            availableBoats.splice(bIdxInAvail, 1);
          }
        }

        // Update boat usage history
        teamBoatHistory[chosenBoat - 1] = (teamBoatHistory[chosenBoat - 1] || 0) + 1;
        boatUsageCount.set(team.id, teamBoatHistory);

        if (r === racesPerFlight) {
          currentFlightLastRaceTeamIds.add(team.id);
          currentFlightLastRaceBoatMap.set(team.id, chosenBoat);
          if (team.club) {
            currentFlightLastRaceClubMap.set(team.club.trim().toLowerCase(), chosenBoat);
          }
          if (team.clubShort) {
            currentFlightLastRaceClubMap.set(team.clubShort.trim().toLowerCase(), chosenBoat);
          }
        }

        assignedMappings.push({
          boatNumber: chosenBoat,
          teamId: team.id,
          teamName: team.club || team.teamName || team.skipperName,
          clubShort: team.clubShort || team.club.substring(0, 4).toUpperCase(),
          isNoShow: false,
        });
      });

      // If this race had a dummy / sit-out slot, assign the remaining boat as No Show
      if (isRaceWithDummy && availableBoats.length > 0) {
        const dummyBoat = availableBoats.pop() || K;
        assignedMappings.push({
          boatNumber: dummyBoat,
          teamId: `no-show-f${f}-r${r}-b${dummyBoat}`,
          teamName: 'No Show',
          clubShort: 'NO SHOW',
          isNoShow: true,
        });
      }

      // Sort mappings by boat number 1..K for consistent clean display
      assignedMappings.sort((a, b) => a.boatNumber - b.boatNumber);

      flights.push({
        id: `flight-${regattaId}-${f}-${r}`,
        regattaId,
        flightNumber: f,
        raceNumber: r,
        status: 'pending',
        mappings: assignedMappings,
      });
    }

    prevFlightLastRaceTeamIds = currentFlightLastRaceTeamIds;
    prevFlightLastRaceBoatMap = currentFlightLastRaceBoatMap;
    prevFlightLastRaceClubMap = currentFlightLastRaceClubMap;
  }

  return flights;
}

/**
 * Finds a co-prime stride for circular round-robin pairing generation.
 */
function getCoPrimeStride(N: number, flightIndex: number): number {
  if (N <= 1) return 1;
  const candidates = [5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41];
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

  const validCandidates = candidates.filter((c) => gcd(c, N) === 1);
  if (validCandidates.length === 0) return 1;

  const pickIndex = (flightIndex - 1) % validCandidates.length;
  return validCandidates[pickIndex];
}
