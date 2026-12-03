import { 
  Regatta, 
  Registration, 
  LeagueFlight, 
  RaceResult, 
  RegattaDocument,
  ProtestEntry 
} from "../types";
import { generateBundesligaFlights } from "../tracking/bundesliga-rotations";

export const MOCK_REGATTAS: Regatta[] = [
  {
    id: "a1111111-1111-1111-1111-111111111111",
    name: "German Sailing League 2026 - Act 1 Hamburg",
    type: "league",
    boatClass: "J/70 (Club Pool)",
    location: "Lake Alster, Hamburg (NRV)",
    organizerId: "user-nrv",
    organizerName: "Max Mustermann",
    organizerClub: "North German Regatta Club",
    accessPin: "1234",
    startDate: "2026-08-21",
    endDate: "2026-08-23",
    registrationDeadline: "2026-08-15T23:59:59Z",
    status: "live",
    usesTracking: true,
    scoringSystem: "league",
    entryFeeEur: 350,
    courseType: "windward_leeward",
    courseLengthNm: 0.6,
    laps: 2,
    gateType: "gate",
    currentRaceInfo: {
      activeRaceNumber: 3,
      totalRacesPlanned: 45,
      windSpeedKnots: 14,
      windDirectionDegrees: 45,
      statusNote: "Flight 1 completed, Flight 2 Race 1 running",
      courseType: "Windward/Leeward with Leeward Gate",
      courseLengthNm: 0.6,
      laps: 2
    },
    description: "Act 1 of the German Sailing League on Lake Alster hosted by NRV. 18 top clubs compete in 15 flights on matched J/70 one-design keelboats with live umpiring.",
    coordinates: {
      lat: 53.5683,
      lon: 10.0035,
      zoom: 16
    },
    fleetSize: 18,
    boatsPerRace: 6,
    createdAt: "2026-08-01T10:00:00Z"
  },
  {
    id: "b2222222-2222-2222-2222-222222222222",
    name: "Kieler Woche 2026 - ILCA 7 International Cup",
    type: "fleet",
    boatClass: "ILCA 7 (Laser Standard)",
    location: "Kiel-Schilksee, Baltic Sea (KYC)",
    organizerId: "user-kyc",
    organizerName: "Sarah Becker",
    organizerClub: "Kiel Yacht Club",
    accessPin: "1234",
    startDate: "2026-08-27",
    endDate: "2026-08-30",
    registrationDeadline: "2026-08-20T23:59:59Z",
    status: "live",
    usesTracking: true,
    scoringSystem: "low-point",
    entryFeeEur: 120,
    courseType: "windward_leeward",
    courseLengthNm: 1.1,
    laps: 2,
    gateType: "gate",
    discardRule: {
      racesForFirstDiscard: 4,
      racesForSecondDiscard: 8,
      enabled: true
    },
    currentRaceInfo: {
      activeRaceNumber: 4,
      totalRacesPlanned: 6,
      windSpeedKnots: 16,
      windDirectionDegrees: 60,
      statusNote: "Race 4 scored (1 discard strike active)",
      courseType: "Windward/Leeward (Course 2)",
      courseLengthNm: 1.1,
      laps: 2
    },
    description: "World-class one-design Olympic dinghy fleet racing on Course Area Foxtrott. Official World Sailing RRS Appendix A Low-Point scoring with discards.",
    coordinates: {
      lat: 54.4300,
      lon: 10.1700,
      zoom: 14
    },
    fleetSize: 10,
    boatsPerRace: 10,
    createdAt: "2026-08-05T10:00:00Z"
  },
  {
    id: "c3333333-3333-3333-3333-333333333333",
    name: "Blue Ribbon of the Alster 2026",
    type: "yardstick",
    boatClass: "Yardstick Open (Keelboats & Dinghies)",
    location: "Lake Alster, Hamburg",
    organizerId: "user-nrv",
    organizerName: "Max Mustermann",
    organizerClub: "North German Regatta Club",
    accessPin: "1234",
    startDate: "2026-09-12",
    endDate: "2026-09-13",
    registrationDeadline: "2026-09-08T23:59:59Z",
    status: "upcoming",
    usesTracking: true,
    scoringSystem: "yardstick",
    entryFeeEur: 45,
    courseType: "triangle",
    courseLengthNm: 2.4,
    laps: 1,
    currentRaceInfo: {
      activeRaceNumber: 1,
      totalRacesPlanned: 3,
      windSpeedKnots: 11,
      windDirectionDegrees: 90,
      statusNote: "Race 1 computed with DSV Yardstick handicap formula",
      courseType: "Alster Triangle Tour",
      courseLengthNm: 2.4,
      laps: 1
    },
    description: "Traditional handicap distance race with corrected times calculated by DSV Yardstick ratings. Open for all mixed fleets from Folkeboats to Melges 24.",
    coordinates: {
      lat: 53.5650,
      lon: 9.9990,
      zoom: 15
    },
    fleetSize: 8,
    boatsPerRace: 8,
    createdAt: "2026-08-10T10:00:00Z"
  },
  {
    id: "d4444444-4444-4444-4444-444444444444",
    name: "Lake Constance Autumn Cup 2026 - Dragon",
    type: "fleet",
    boatClass: "Dragon",
    location: "Lake Constance / Bavaria (BYC)",
    organizerId: "user-byc",
    organizerName: "Michael Lindner",
    organizerClub: "Bavarian Yacht Club",
    accessPin: "1234",
    startDate: "2026-07-17",
    endDate: "2026-07-19",
    registrationDeadline: "2026-07-10T23:59:59Z",
    status: "completed",
    usesTracking: true,
    scoringSystem: "low-point",
    entryFeeEur: 160,
    courseType: "windward_leeward",
    courseLengthNm: 1.4,
    laps: 3,
    description: "Prestigious Dragon class regatta in alpine scenery. Classic Up-and-Down tactical courses.",
    coordinates: {
      lat: 47.6508,
      lon: 9.4795,
      zoom: 15
    },
    fleetSize: 6,
    boatsPerRace: 6,
    createdAt: "2026-07-01T10:00:00Z"
  }
];

// -------------------------------------------------------------
// REGISTRATIONS
// -------------------------------------------------------------
export const MOCK_REGISTRATIONS: Registration[] = [
  // 1. Bundesliga Regatta Teams
  {
    id: "t0111111-1111-1111-1111-111111111101",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    teamName: "Norddeutscher Regatta Verein",
    skipperName: "Tobias Schadewaldt",
    club: "Norddeutscher Regatta Verein",
    clubShort: "NRV",
    sailNumber: "GER-1",
    boatClass: "J/70",
    checkInStatus: "checked_in",
    crewMembers: ["Florian Haufe", "Klaas Höpcke", "Malte Päsler"],
    colorHex: "#0284c7"
  },
  {
    id: "t0111111-1111-1111-1111-111111111102",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    teamName: "Bayerischer Yacht-Club",
    skipperName: "Julian Stückl",
    club: "Bayerischer Yacht-Club",
    clubShort: "BYC",
    sailNumber: "GER-2",
    boatClass: "J/70",
    checkInStatus: "checked_in",
    crewMembers: ["Patrick Follmann", "Moritz Follmann", "Luis Tarabochia"],
    colorHex: "#059669"
  },
  {
    id: "t0111111-1111-1111-1111-111111111103",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    teamName: "Chiemsee Yacht Club",
    skipperName: "Leopold Fricke",
    club: "Chiemsee Yacht Club",
    clubShort: "CYC",
    sailNumber: "GER-3",
    boatClass: "J/70",
    checkInStatus: "checked_in",
    crewMembers: ["Christoph Müller", "Simon Fietz", "Moritz Fricke"],
    colorHex: "#dc2626"
  },
  {
    id: "t0111111-1111-1111-1111-111111111104",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    teamName: "Berliner Yacht-Club",
    skipperName: "Stefan Meister",
    club: "Berliner Yacht-Club",
    clubShort: "BYC-B",
    sailNumber: "GER-4",
    boatClass: "J/70",
    checkInStatus: "checked_in",
    crewMembers: ["Valentin Gebhardt", "Frederik Eichhorst", "Philipp Meisel"],
    colorHex: "#d97706"
  },
  {
    id: "t0111111-1111-1111-1111-111111111105",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    teamName: "Verein Seglerhaus am Wannsee",
    skipperName: "Marcus Brennecke",
    club: "Verein Seglerhaus am Wannsee",
    clubShort: "VSaW",
    sailNumber: "GER-5",
    boatClass: "J/70",
    checkInStatus: "checked_in",
    crewMembers: ["Jens Steinborn", "Max Kleinsorg", "Carlotta Crüsemann"],
    colorHex: "#7c3aed"
  },
  {
    id: "t0111111-1111-1111-1111-111111111106",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    teamName: "Deutscher Touring Yacht-Club",
    skipperName: "Julian Autenrieth",
    club: "Deutscher Touring Yacht-Club",
    clubShort: "DTYC",
    sailNumber: "GER-6",
    boatClass: "J/70",
    checkInStatus: "checked_in",
    crewMembers: ["Philipp Autenrieth", "Nico Jansen", "Moritz Jansen"],
    colorHex: "#db2777"
  },
  {
    id: "t0111111-1111-1111-1111-111111111107",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    teamName: "Flensburger Segel-Club",
    skipperName: "Gordon Nickel",
    club: "Flensburger Segel-Club",
    clubShort: "FSC",
    sailNumber: "GER-7",
    boatClass: "J/70",
    checkInStatus: "paid",
    crewMembers: ["Morten Nickel", "Finn Nickel", "Ole Hansen"],
    colorHex: "#0891b2"
  },
  {
    id: "t0111111-1111-1111-1111-111111111108",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    teamName: "Mühlenberger Segel-Club",
    skipperName: "Magnus Simon",
    club: "Mühlenberger Segel-Club",
    clubShort: "MSC",
    sailNumber: "GER-8",
    boatClass: "J/70",
    checkInStatus: "checked_in",
    crewMembers: ["Till Krüger", "Jonas Lyssewski", "Tim Fietz"],
    colorHex: "#4b5563"
  },
  {
    id: "t0111111-1111-1111-1111-111111111109",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    teamName: "Kieler Yacht-Club",
    skipperName: "Paul Kohlhoff",
    club: "Kieler Yacht-Club",
    clubShort: "KYC",
    sailNumber: "GER-9",
    boatClass: "J/70",
    checkInStatus: "checked_in",
    crewMembers: ["Carolina Werner", "Max Kohlhoff", "Arne Wittemer"],
    colorHex: "#2563eb"
  },
  {
    id: "t0111111-1111-1111-1111-111111111110",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    teamName: "Württembergischer Yacht-Club",
    skipperName: "Marvin Frisch",
    club: "Württembergischer Yacht-Club",
    clubShort: "WYC",
    sailNumber: "GER-10",
    boatClass: "J/70",
    checkInStatus: "checked_in",
    crewMembers: ["Simon Diesch", "Felix Diesch", "Conrad Rebholz"],
    colorHex: "#ea580c"
  },

  // 2. Kieler Woche ILCA 7 Fleet Teams
  {
    id: "t02-1",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    teamName: "Philipp Buhl",
    skipperName: "Philipp Buhl",
    club: "Segelclub Alpsee-Immenstadt / KYC",
    clubShort: "SCAI",
    sailNumber: "GER 218940",
    boatClass: "ILCA 7",
    checkInStatus: "checked_in",
    crewMembers: [],
    colorHex: "#0284c7"
  },
  {
    id: "t02-2",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    teamName: "Niko Heilmann",
    skipperName: "Niko Heilmann",
    club: "Norddeutscher Regatta Verein",
    clubShort: "NRV",
    sailNumber: "GER 219100",
    boatClass: "ILCA 7",
    checkInStatus: "checked_in",
    crewMembers: [],
    colorHex: "#059669"
  },
  {
    id: "t02-3",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    teamName: "Julia Büsselberg",
    skipperName: "Julia Büsselberg",
    club: "Verein Seglerhaus am Wannsee",
    clubShort: "VSaW",
    sailNumber: "GER 220455",
    boatClass: "ILCA 7",
    checkInStatus: "checked_in",
    crewMembers: [],
    colorHex: "#dc2626"
  },
  {
    id: "t02-4",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    teamName: "Gauthier Verhulst",
    skipperName: "Gauthier Verhulst",
    club: "Club Nautique de Pully",
    clubShort: "CNP",
    sailNumber: "SUI 213901",
    boatClass: "ILCA 7",
    checkInStatus: "checked_in",
    crewMembers: [],
    colorHex: "#d97706"
  },
  {
    id: "t02-5",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    teamName: "Justus Schön",
    skipperName: "Justus Schön",
    club: "Kieler Yacht-Club",
    clubShort: "KYC",
    sailNumber: "GER 216789",
    boatClass: "ILCA 7",
    checkInStatus: "checked_in",
    crewMembers: [],
    colorHex: "#7c3aed"
  },
  {
    id: "t02-6",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    teamName: "Tonci Stipanovic",
    skipperName: "Tonci Stipanovic",
    club: "JK Mornar Split",
    clubShort: "CRO",
    sailNumber: "CRO 212014",
    boatClass: "ILCA 7",
    checkInStatus: "checked_in",
    crewMembers: [],
    colorHex: "#db2777"
  },
  {
    id: "t02-7",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    teamName: "Finn Kenter",
    skipperName: "Finn Kenter",
    club: "Bayerischer Yacht-Club",
    clubShort: "BYC",
    sailNumber: "GER 208765",
    boatClass: "ILCA 7",
    checkInStatus: "paid",
    crewMembers: [],
    colorHex: "#0891b2"
  },
  {
    id: "t02-8",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    teamName: "Lorenzo Chiavarini",
    skipperName: "Lorenzo Chiavarini",
    club: "Fraglia Vela Riva",
    clubShort: "ITA",
    sailNumber: "ITA 219800",
    boatClass: "ILCA 7",
    checkInStatus: "checked_in",
    crewMembers: [],
    colorHex: "#ea580c"
  },

  // 3. Blaues Band Yardstick Teams
  {
    id: "t03-1",
    regattaId: "c3333333-3333-3333-3333-333333333333",
    teamName: "Nordlicht (J/70)",
    skipperName: "Henrik Peters",
    club: "Norddeutscher Regatta Verein",
    clubShort: "NRV",
    sailNumber: "GER 1120",
    boatClass: "J/70",
    yardstick: 93,
    checkInStatus: "checked_in",
    crewMembers: ["Max Meier", "Lars Hansen", "Jan Becker"],
    colorHex: "#0284c7"
  },
  {
    id: "t03-2",
    regattaId: "c3333333-3333-3333-3333-333333333333",
    teamName: "Freya (Nordisches Folkeboot)",
    skipperName: "Svenja Ahlers",
    club: "Hamburger Segel-Club",
    clubShort: "HSC",
    sailNumber: "FG 740",
    boatClass: "Folkeboot",
    yardstick: 114,
    checkInStatus: "checked_in",
    crewMembers: ["Olaf Ahlers", "Torben Schmidt"],
    colorHex: "#059669"
  },
  {
    id: "t03-3",
    regattaId: "c3333333-3333-3333-3333-333333333333",
    teamName: "Speedy (Melges 24)",
    skipperName: "Carsten Kemmling",
    club: "Mühlenberger Segel-Club",
    clubShort: "MSC",
    sailNumber: "GER 642",
    boatClass: "Melges 24",
    yardstick: 89,
    checkInStatus: "checked_in",
    crewMembers: ["Florian Spalte", "Arne Wolters", "Timo Lange"],
    colorHex: "#dc2626"
  },
  {
    id: "t03-4",
    regattaId: "c3333333-3333-3333-3333-333333333333",
    teamName: "Albatross (H-Boot)",
    skipperName: "Dirk Stadler",
    club: "Segelclub Rheingau",
    clubShort: "SCR",
    sailNumber: "GER 1410",
    boatClass: "H-Boot",
    yardstick: 106,
    checkInStatus: "checked_in",
    crewMembers: ["Markus Korte", "Christian Voss"],
    colorHex: "#d97706"
  },
  {
    id: "t03-5",
    regattaId: "c3333333-3333-3333-3333-333333333333",
    teamName: "Rocket (505er Jolle)",
    skipperName: "Stefan Böhm",
    club: "Kieler Yacht-Club",
    clubShort: "KYC",
    sailNumber: "GER 9180",
    boatClass: "505er",
    yardstick: 95,
    checkInStatus: "checked_in",
    crewMembers: ["Gerald Roos"],
    colorHex: "#7c3aed"
  },
  {
    id: "t03-6",
    regattaId: "c3333333-3333-3333-3333-333333333333",
    teamName: "Marie (Drachen)",
    skipperName: "Dr. Klaus Hunger",
    club: "Norddeutscher Regatta Verein",
    clubShort: "NRV",
    sailNumber: "GER 1008",
    boatClass: "Drachen",
    yardstick: 107,
    checkInStatus: "paid",
    crewMembers: ["Marc Pickel", "Thomas Auracher"],
    colorHex: "#db2777"
  },

  // 4. Bodensee Herbstpokal Drachen Teams
  {
    id: "t04-1",
    regattaId: "d4444444-4444-4444-4444-444444444444",
    teamName: "Sinewave (GER 1170)",
    skipperName: "Philipp Ocker",
    club: "Bayerischer Yacht-Club",
    clubShort: "BYC",
    sailNumber: "GER 1170",
    boatClass: "Drachen",
    checkInStatus: "checked_in",
    crewMembers: ["Florian Grosser", "Oliver Davies"],
    colorHex: "#0284c7"
  },
  {
    id: "t04-2",
    regattaId: "d4444444-4444-4444-4444-444444444444",
    teamName: "Desert Storm (GER 1205)",
    skipperName: "Stephan Link",
    club: "Bayerischer Yacht-Club",
    clubShort: "BYC",
    sailNumber: "GER 1205",
    boatClass: "Drachen",
    checkInStatus: "checked_in",
    crewMembers: ["Frank Butzmann", "Michael Lipp"],
    colorHex: "#059669"
  }
];

// -------------------------------------------------------------
// FLIGHTS & RACES
// -------------------------------------------------------------
export const MOCK_FLIGHTS: LeagueFlight[] = [
  // 1. Bundesliga Flights (45 races across 15 flights)
  ...generateBundesligaFlights("a1111111-1111-1111-1111-111111111111", MOCK_REGISTRATIONS.slice(0, 18), 15, 6),

  // 2. Kieler Woche Fleet Races (5 races)
  {
    id: "race-kw-1",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    flightNumber: 1,
    raceNumber: 1,
    status: "finished",
    mappings: MOCK_REGISTRATIONS.filter(r => r.regattaId === "b2222222-2222-2222-2222-222222222222").map((t, idx) => ({
      boatNumber: idx + 1,
      teamId: t.id,
      teamName: t.teamName || t.skipperName,
      clubShort: t.clubShort
    })),
    windSpeedKnots: 15,
    windDirectionDegrees: 55
  },
  {
    id: "race-kw-2",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    flightNumber: 1,
    raceNumber: 2,
    status: "finished",
    mappings: MOCK_REGISTRATIONS.filter(r => r.regattaId === "b2222222-2222-2222-2222-222222222222").map((t, idx) => ({
      boatNumber: idx + 1,
      teamId: t.id,
      teamName: t.teamName || t.skipperName,
      clubShort: t.clubShort
    })),
    windSpeedKnots: 16,
    windDirectionDegrees: 60
  },
  {
    id: "race-kw-3",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    flightNumber: 1,
    raceNumber: 3,
    status: "finished",
    mappings: MOCK_REGISTRATIONS.filter(r => r.regattaId === "b2222222-2222-2222-2222-222222222222").map((t, idx) => ({
      boatNumber: idx + 1,
      teamId: t.id,
      teamName: t.teamName || t.skipperName,
      clubShort: t.clubShort
    })),
    windSpeedKnots: 14,
    windDirectionDegrees: 50
  },
  {
    id: "race-kw-4",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    flightNumber: 1,
    raceNumber: 4,
    status: "finished",
    mappings: MOCK_REGISTRATIONS.filter(r => r.regattaId === "b2222222-2222-2222-2222-222222222222").map((t, idx) => ({
      boatNumber: idx + 1,
      teamId: t.id,
      teamName: t.teamName || t.skipperName,
      clubShort: t.clubShort
    })),
    windSpeedKnots: 17,
    windDirectionDegrees: 65
  },
  {
    id: "race-kw-5",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    flightNumber: 1,
    raceNumber: 5,
    status: "running",
    mappings: MOCK_REGISTRATIONS.filter(r => r.regattaId === "b2222222-2222-2222-2222-222222222222").map((t, idx) => ({
      boatNumber: idx + 1,
      teamId: t.id,
      teamName: t.teamName || t.skipperName,
      clubShort: t.clubShort
    })),
    windSpeedKnots: 18,
    windDirectionDegrees: 60
  },

  // 3. Blaues Band Yardstick Races
  {
    id: "race-bb-1",
    regattaId: "c3333333-3333-3333-3333-333333333333",
    flightNumber: 1,
    raceNumber: 1,
    status: "finished",
    mappings: MOCK_REGISTRATIONS.filter(r => r.regattaId === "c3333333-3333-3333-3333-333333333333").map((t, idx) => ({
      boatNumber: idx + 1,
      teamId: t.id,
      teamName: t.teamName || t.skipperName,
      clubShort: t.clubShort
    })),
    windSpeedKnots: 11,
    windDirectionDegrees: 90
  },
  {
    id: "race-bb-2",
    regattaId: "c3333333-3333-3333-3333-333333333333",
    flightNumber: 1,
    raceNumber: 2,
    status: "running",
    mappings: MOCK_REGISTRATIONS.filter(r => r.regattaId === "c3333333-3333-3333-3333-333333333333").map((t, idx) => ({
      boatNumber: idx + 1,
      teamId: t.id,
      teamName: t.teamName || t.skipperName,
      clubShort: t.clubShort
    })),
    windSpeedKnots: 13,
    windDirectionDegrees: 85
  }
];

// -------------------------------------------------------------
// RACE RESULTS
// -------------------------------------------------------------
export const MOCK_RESULTS: RaceResult[] = [
  // Bundesliga Act 1 Hamburg (F1R1 finished, F1R2 finished)
  { id: "r-1-1-1", raceId: MOCK_FLIGHTS[0].id, regattaId: "a1111111-1111-1111-1111-111111111111", teamId: MOCK_FLIGHTS[0].mappings[0].teamId, finishPosition: 1, points: 1, status: "OK" },
  { id: "r-1-1-2", raceId: MOCK_FLIGHTS[0].id, regattaId: "a1111111-1111-1111-1111-111111111111", teamId: MOCK_FLIGHTS[0].mappings[1].teamId, finishPosition: 2, points: 2, status: "OK" },
  { id: "r-1-1-3", raceId: MOCK_FLIGHTS[0].id, regattaId: "a1111111-1111-1111-1111-111111111111", teamId: MOCK_FLIGHTS[0].mappings[2].teamId, finishPosition: 3, points: 3, status: "OK" },
  { id: "r-1-1-4", raceId: MOCK_FLIGHTS[0].id, regattaId: "a1111111-1111-1111-1111-111111111111", teamId: MOCK_FLIGHTS[0].mappings[3].teamId, finishPosition: 4, points: 4, status: "OK" },
  { id: "r-1-1-5", raceId: MOCK_FLIGHTS[0].id, regattaId: "a1111111-1111-1111-1111-111111111111", teamId: MOCK_FLIGHTS[0].mappings[4].teamId, finishPosition: 5, points: 5, status: "OK" },
  { id: "r-1-1-6", raceId: MOCK_FLIGHTS[0].id, regattaId: "a1111111-1111-1111-1111-111111111111", teamId: MOCK_FLIGHTS[0].mappings[5].teamId, finishPosition: 6, points: 6, status: "OK" },

  { id: "r-1-2-1", raceId: MOCK_FLIGHTS[1].id, regattaId: "a1111111-1111-1111-1111-111111111111", teamId: MOCK_FLIGHTS[1].mappings[0].teamId, finishPosition: 2, points: 2, status: "OK" },
  { id: "r-1-2-2", raceId: MOCK_FLIGHTS[1].id, regattaId: "a1111111-1111-1111-1111-111111111111", teamId: MOCK_FLIGHTS[1].mappings[1].teamId, finishPosition: 1, points: 1, status: "OK" },
  { id: "r-1-2-3", raceId: MOCK_FLIGHTS[1].id, regattaId: "a1111111-1111-1111-1111-111111111111", teamId: MOCK_FLIGHTS[1].mappings[2].teamId, finishPosition: 3, points: 3, status: "OK" },
  { id: "r-1-2-4", raceId: MOCK_FLIGHTS[1].id, regattaId: "a1111111-1111-1111-1111-111111111111", teamId: MOCK_FLIGHTS[1].mappings[3].teamId, finishPosition: 4, points: 4, status: "OK" },
  { id: "r-1-2-5", raceId: MOCK_FLIGHTS[1].id, regattaId: "a1111111-1111-1111-1111-111111111111", teamId: MOCK_FLIGHTS[1].mappings[4].teamId, finishPosition: 5, points: 5, status: "OK" },
  { id: "r-1-2-6", raceId: MOCK_FLIGHTS[1].id, regattaId: "a1111111-1111-1111-1111-111111111111", teamId: MOCK_FLIGHTS[1].mappings[5].teamId, finishPosition: 6, points: 6, status: "OK" },

  // Kieler Woche ILCA 7 Fleet Results (W1, W2, W3, W4)
  // W1
  { id: "res-kw-1-1", raceId: "race-kw-1", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-1", finishPosition: 1, points: 1, status: "OK" },
  { id: "res-kw-1-2", raceId: "race-kw-1", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-2", finishPosition: 3, points: 3, status: "OK" },
  { id: "res-kw-1-3", raceId: "race-kw-1", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-3", finishPosition: 2, points: 2, status: "OK" },
  { id: "res-kw-1-4", raceId: "race-kw-1", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-4", finishPosition: 4, points: 4, status: "OK" },
  { id: "res-kw-1-5", raceId: "race-kw-1", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-5", finishPosition: 5, points: 5, status: "OK" },
  { id: "res-kw-1-6", raceId: "race-kw-1", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-6", finishPosition: 6, points: 6, status: "OK" },
  { id: "res-kw-1-7", raceId: "race-kw-1", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-7", finishPosition: 7, points: 7, status: "OK" },
  { id: "res-kw-1-8", raceId: "race-kw-1", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-8", finishPosition: 8, points: 8, status: "OK" },

  // W2
  { id: "res-kw-2-1", raceId: "race-kw-2", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-1", finishPosition: 2, points: 2, status: "OK" },
  { id: "res-kw-2-2", raceId: "race-kw-2", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-2", finishPosition: 1, points: 1, status: "OK" },
  { id: "res-kw-2-3", raceId: "race-kw-2", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-3", finishPosition: 4, points: 4, status: "OK" },
  { id: "res-kw-2-4", raceId: "race-kw-2", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-4", finishPosition: 3, points: 3, status: "OK" },
  { id: "res-kw-2-5", raceId: "race-kw-2", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-5", finishPosition: 6, points: 6, status: "OK" },
  { id: "res-kw-2-6", raceId: "race-kw-2", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-6", finishPosition: 5, points: 5, status: "OK" },
  { id: "res-kw-2-7", raceId: "race-kw-2", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-7", finishPosition: 7, points: 7, status: "OK" },
  { id: "res-kw-2-8", raceId: "race-kw-2", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-8", finishPosition: 8, points: 8, status: "OK" },

  // W3
  { id: "res-kw-3-1", raceId: "race-kw-3", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-1", finishPosition: 5, points: 5, status: "OK" }, // Will be discarded!
  { id: "res-kw-3-2", raceId: "race-kw-3", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-2", finishPosition: 2, points: 2, status: "OK" },
  { id: "res-kw-3-3", raceId: "race-kw-3", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-3", finishPosition: 1, points: 1, status: "OK" },
  { id: "res-kw-3-4", raceId: "race-kw-3", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-4", finishPosition: 3, points: 3, status: "OK" },
  { id: "res-kw-3-5", raceId: "race-kw-3", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-5", finishPosition: 4, points: 4, status: "OK" },
  { id: "res-kw-3-6", raceId: "race-kw-3", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-6", finishPosition: 6, points: 6, status: "OK" },
  { id: "res-kw-3-7", raceId: "race-kw-3", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-7", finishPosition: 7, points: 7, status: "OK" },
  { id: "res-kw-3-8", raceId: "race-kw-3", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-8", finishPosition: 8, points: 8, status: "OK" },

  // W4
  { id: "res-kw-4-1", raceId: "race-kw-4", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-1", finishPosition: 1, points: 1, status: "OK" },
  { id: "res-kw-4-2", raceId: "race-kw-4", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-2", finishPosition: 4, points: 4, status: "OK" },
  { id: "res-kw-4-3", raceId: "race-kw-4", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-3", finishPosition: 3, points: 3, status: "OK" },
  { id: "res-kw-4-4", raceId: "race-kw-4", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-4", finishPosition: 2, points: 2, status: "OK" },
  { id: "res-kw-4-5", raceId: "race-kw-4", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-5", finishPosition: 5, points: 5, status: "OK" },
  { id: "res-kw-4-6", raceId: "race-kw-4", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-6", finishPosition: 6, points: 6, status: "OK" },
  { id: "res-kw-4-7", raceId: "race-kw-4", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-7", finishPosition: 7, points: 7, status: "OK" },
  { id: "res-kw-4-8", raceId: "race-kw-4", regattaId: "b2222222-2222-2222-2222-222222222222", teamId: "t02-8", finishPosition: 8, points: 8, status: "OK" },

  // Blaues Band Yardstick Results (Race 1 with calculated times)
  // J/70 (YS 93): Elapsed 48:20 (2900s) -> Corrected (2900 * 100) / 93 = 3118s (51:58)
  { id: "res-bb-1-1", raceId: "race-bb-1", regattaId: "c3333333-3333-3333-3333-333333333333", teamId: "t03-1", finishPosition: 2, points: 2, status: "OK", elapsedSeconds: 2900, correctedSeconds: 3118, finishTimeStr: "48:20" },
  // Folkeboot (YS 114): Elapsed 56:10 (3370s) -> Corrected (3370 * 100) / 114 = 2956s (49:16) -> Winner on Yardstick!
  { id: "res-bb-1-2", raceId: "race-bb-1", regattaId: "c3333333-3333-3333-3333-333333333333", teamId: "t03-2", finishPosition: 1, points: 1, status: "OK", elapsedSeconds: 3370, correctedSeconds: 2956, finishTimeStr: "56:10" },
  // Melges 24 (YS 89): Elapsed 47:15 (2835s) -> Corrected (2835 * 100) / 89 = 3185s (53:05)
  { id: "res-bb-1-3", raceId: "race-bb-1", regattaId: "c3333333-3333-3333-3333-333333333333", teamId: "t03-3", finishPosition: 3, points: 3, status: "OK", elapsedSeconds: 2835, correctedSeconds: 3185, finishTimeStr: "47:15" },
  // H-Boot (YS 106): Elapsed 57:40 (3460s) -> Corrected (3460 * 100) / 106 = 3264s (54:24)
  { id: "res-bb-1-4", raceId: "race-bb-1", regattaId: "c3333333-3333-3333-3333-333333333333", teamId: "t03-4", finishPosition: 4, points: 4, status: "OK", elapsedSeconds: 3460, correctedSeconds: 3264, finishTimeStr: "57:40" },
  // 505er (YS 95): Elapsed 52:10 (3130s) -> Corrected (3130 * 100) / 95 = 3294s (54:54)
  { id: "res-bb-1-5", raceId: "race-bb-1", regattaId: "c3333333-3333-3333-3333-333333333333", teamId: "t03-5", finishPosition: 5, points: 5, status: "OK", elapsedSeconds: 3130, correctedSeconds: 3294, finishTimeStr: "52:10" },
  // Drachen (YS 107): Elapsed 59:00 (3540s) -> Corrected (3540 * 100) / 107 = 3308s (55:08)
  { id: "res-bb-1-6", raceId: "race-bb-1", regattaId: "c3333333-3333-3333-3333-333333333333", teamId: "t03-6", finishPosition: 6, points: 6, status: "OK", elapsedSeconds: 3540, correctedSeconds: 3308, finishTimeStr: "59:00" },
];

// -------------------------------------------------------------
// DOCUMENTS (ONB)
// -------------------------------------------------------------
export const MOCK_DOCUMENTS: RegattaDocument[] = [
  {
    id: "d1111111-1111-1111-1111-111111111101",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    title: "Notice of Race (NOR) - Sailing League 2026",
    category: "NOR",
    fileUrl: "https://example.com/nor-sailing-league-2026.pdf",
    fileType: "PDF",
    fileSizeKb: 340,
    publishedAt: "2026-08-10T14:30:00Z"
  },
  {
    id: "d1111111-1111-1111-1111-111111111102",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    title: "Sailing Instructions (SI) & Flight Rotation Guide",
    category: "SI",
    fileUrl: "https://example.com/si-rotations-guide.pdf",
    fileType: "PDF",
    fileSizeKb: 512,
    publishedAt: "2026-08-15T09:00:00Z"
  },
  {
    id: "d1111111-1111-1111-1111-111111111103",
    regattaId: "a1111111-1111-1111-1111-111111111103",
    title: "Notice 1: Course Marks on Lake Alster & Towing Procedures",
    category: "Course Info",
    fileUrl: "https://example.com/notice-1-course-marks.pdf",
    fileType: "PDF",
    fileSizeKb: 180,
    publishedAt: "2026-08-20T08:15:00Z"
  },
  {
    id: "d1111111-1111-1111-1111-111111111104",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    title: "Jury Decision Protest #1 (F1R2: BYC vs KYC)",
    category: "Jury Dec",
    fileUrl: "https://example.com/jury-decision-f1r2.pdf",
    fileType: "PDF",
    fileSizeKb: 95,
    publishedAt: "2026-08-21T11:45:00Z"
  },

  // Kieler Woche Docs
  {
    id: "d02-1",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    title: "Official Notice of Race (NOR) Kieler Woche ILCA 7",
    category: "NOR",
    fileUrl: "https://example.com/kiel-week-ilca7-nor.pdf",
    fileType: "PDF",
    fileSizeKb: 420,
    publishedAt: "2026-08-12T10:00:00Z"
  },
  {
    id: "d02-2",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    title: "Sailing Instructions & Schilksee Course Foxtrott Chart",
    category: "SI",
    fileUrl: "https://example.com/schilksee-course-chart.pdf",
    fileType: "PDF",
    fileSizeKb: 610,
    publishedAt: "2026-08-20T16:00:00Z"
  },
  {
    id: "d02-3",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    title: "Amendment #1 to Sailing Instructions: Race 5 start brought forward to 14:15",
    category: "Amendments",
    fileUrl: "https://example.com/si-amendment-1.pdf",
    fileType: "PDF",
    fileSizeKb: 110,
    publishedAt: "2026-08-28T10:30:00Z"
  }
];

// -------------------------------------------------------------
// PROTESTS (JURY HEARING DESK)
// -------------------------------------------------------------
export const MOCK_PROTESTS: ProtestEntry[] = [
  {
    id: "prot-1",
    regattaId: "a1111111-1111-1111-1111-111111111111",
    raceNumber: 2,
    initiatorTeamId: "t0111111-1111-1111-1111-111111111102",
    initiatorTeamName: "Bavarian Yacht Club",
    initiatorSailNo: "GER-2",
    protestedTeamId: "t0111111-1111-1111-1111-111111111109",
    protestedTeamName: "Kiel Yacht Club",
    protestedSailNo: "GER-9",
    ruleViolated: "Rule 10 (Port tack gives way to Starboard tack)",
    incidentTime: "14:22 at Windward Mark 1",
    description: "KYC crossed on port tack forcing an avoidance maneuver from BYC on starboard without executing a penalty turn.",
    witnesses: "Boat 4 (Berlin YC)",
    hearingTime: "16:30",
    hearingLocation: "Jury Room 2 / NRV Clubhouse",
    status: "decided",
    decision: "Protest upheld. KYC disqualified (DSQ in Flight 1 Race 2).",
    penaltyAwarded: "DSQ",
    submittedAt: "2026-08-21T15:00:00Z"
  },
  {
    id: "prot-2",
    regattaId: "b2222222-2222-2222-2222-222222222222",
    raceNumber: 3,
    initiatorTeamId: "t02-1",
    initiatorTeamName: "Philipp Buhl",
    initiatorSailNo: "GER 218940",
    protestedTeamId: "t02-2",
    protestedTeamName: "Niko Heilmann",
    protestedSailNo: "GER 219100",
    ruleViolated: "Rule 18.2 (Giving mark-room at leeward gate)",
    incidentTime: "12:15 at Leeward Gate",
    description: "Failed to give inside mark-room despite overlap established when entering the 3-boat-length zone.",
    witnesses: "Race Committee Pin Boat",
    hearingTime: "17:00",
    hearingLocation: "Race Office Schilksee",
    status: "scheduled",
    submittedAt: "2026-08-28T13:00:00Z"
  }
];

