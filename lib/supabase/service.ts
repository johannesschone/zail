import { 
  Regatta, 
  Registration, 
  LeagueFlight, 
  RaceResult, 
  RegattaDocument,
  PenaltyStatus,
  CheckInStatus,
  ProtestEntry
} from "../types";
import { 
  MOCK_REGATTAS, 
  MOCK_REGISTRATIONS, 
  MOCK_FLIGHTS, 
  MOCK_RESULTS, 
  MOCK_DOCUMENTS,
  MOCK_PROTESTS
} from "./mock-data";
import { supabase, isSupabaseConfigured } from "./client";
import { generateBundesligaFlights } from "../tracking/bundesliga-rotations";
import { getRandomBoatColor } from "../utils";

const STORAGE_KEYS = {
  REGATTAS: 'zail_regattas',
  REGISTRATIONS: 'zail_registrations',
  FLIGHTS: 'zail_flights',
  RESULTS: 'zail_results',
  DOCUMENTS: 'zail_documents',
  PROTESTS: 'zail_protests',
};

// ============================================================================
// DATA MAPPERS (PostgreSQL snake_case <-> TypeScript camelCase)
// ============================================================================

function mapRegattaFromRow(d: any): Regatta {
  const currentInfo = d.current_race_info || {};
  const hasUnconfiguredPgDefaults =
    !MOCK_REGATTA_IDS.has(d.id) &&
    !currentInfo.courseConfigured &&
    d.course_type === 'windward_leeward' &&
    (d.course_length_nm === null || d.course_length_nm === undefined) &&
    Number(d.laps) === 2 &&
    d.gate_type === 'single';

  return {
    id: d.id,
    name: d.name,
    type: d.type,
    boatClass: d.boat_class || 'Standard',
    location: d.location,
    address: d.address || currentInfo.address || undefined,
    organizerId: d.organizer_id || 'guest-host',
    organizerName: d.organizer_name || 'Regattaleitung',
    organizerClub: d.organizer_club,
    accessPin: d.access_pin || '',
    startDate: d.start_date,
    endDate: d.end_date,
    registrationOpensAt: d.registration_opens_at || currentInfo.registrationOpensAt || undefined,
    registrationDeadline: d.registration_deadline,
    status: d.status,
    usesTracking: d.uses_tracking ?? true,
    scoringSystem: d.scoring_system || 'low-point',
    discardRule: d.discard_rule || { enabled: false, racesForFirstDiscard: 99999, racesForSecondDiscard: 99999 },
    entryFeeEur: d.entry_fee_eur !== null && d.entry_fee_eur !== undefined ? Number(d.entry_fee_eur) : undefined,
    allowProtests: d.allow_protests !== false,
    courseType: hasUnconfiguredPgDefaults ? undefined : (d.course_type || undefined),
    courseLengthNm: d.course_length_nm !== null && d.course_length_nm !== undefined ? Number(d.course_length_nm) : undefined,
    laps: hasUnconfiguredPgDefaults ? undefined : (d.laps !== null && d.laps !== undefined ? Number(d.laps) : undefined),
    gateType: hasUnconfiguredPgDefaults ? undefined : (d.gate_type || undefined),
    classes: d.current_race_info?.classes || d.classes || undefined,
    totalRacesPlanned: d.total_races_planned || d.current_race_info?.totalRacesPlanned || undefined,
    currentRaceInfo: d.current_race_info || undefined,
    description: d.description || '',
    imageUrl: d.image_url || currentInfo.imageUrl || undefined,
    paymentInfo: d.payment_info || '',
    coordinates: d.coordinates || { lat: 54.43, lon: 10.17, zoom: 13 },
    fleetSize: d.fleet_size || 20,
    boatsPerRace: d.boats_per_race || 6,
    createdAt: d.created_at,
    updatedAt: d.updated_at,
  };
}

function mapRegattaToRow(reg: Partial<Regatta>): any {
  const row: any = {};
  if (reg.id !== undefined) row.id = reg.id;
  if (reg.name !== undefined) row.name = reg.name;
  if (reg.type !== undefined) row.type = reg.type;
  if (reg.boatClass !== undefined) row.boat_class = reg.boatClass;
  if (reg.location !== undefined) row.location = reg.location;
  if (reg.address !== undefined) row.address = reg.address;
  if (reg.organizerId !== undefined) row.organizer_id = reg.organizerId;
  if (reg.organizerName !== undefined) row.organizer_name = reg.organizerName;
  if (reg.organizerClub !== undefined) row.organizer_club = reg.organizerClub;
  if (reg.accessPin !== undefined) row.access_pin = reg.accessPin;
  if (reg.startDate !== undefined) row.start_date = reg.startDate;
  if (reg.endDate !== undefined) row.end_date = reg.endDate;
  if (reg.registrationOpensAt !== undefined) row.registration_opens_at = reg.registrationOpensAt;
  if (reg.registrationDeadline !== undefined) row.registration_deadline = reg.registrationDeadline;
  if (reg.status !== undefined) row.status = reg.status;
  if (reg.usesTracking !== undefined) row.uses_tracking = reg.usesTracking;
  if (reg.scoringSystem !== undefined) row.scoring_system = reg.scoringSystem;
  if (reg.discardRule !== undefined) row.discard_rule = reg.discardRule;
  if (reg.entryFeeEur !== undefined) row.entry_fee_eur = reg.entryFeeEur;
  if (reg.allowProtests !== undefined) row.allow_protests = reg.allowProtests;
  if (reg.courseType !== undefined) row.course_type = reg.courseType;
  if (reg.courseLengthNm !== undefined) row.course_length_nm = reg.courseLengthNm;
  if (reg.laps !== undefined) row.laps = reg.laps;
  if (reg.gateType !== undefined) row.gate_type = reg.gateType;
  if (reg.description !== undefined) row.description = reg.description;
  if (reg.imageUrl !== undefined) row.image_url = reg.imageUrl;
  if (reg.paymentInfo !== undefined) row.payment_info = reg.paymentInfo;
  if (reg.coordinates !== undefined) row.coordinates = reg.coordinates;
  if (reg.fleetSize !== undefined) row.fleet_size = reg.fleetSize;
  if (reg.boatsPerRace !== undefined) row.boats_per_race = reg.boatsPerRace;

  // Mirror imageUrl, address, registrationOpensAt, classes and totalRacesPlanned in current_race_info JSONB
  if (
    reg.currentRaceInfo !== undefined ||
    reg.imageUrl !== undefined ||
    reg.address !== undefined ||
    reg.registrationOpensAt !== undefined ||
    reg.classes !== undefined ||
    reg.totalRacesPlanned !== undefined
  ) {
    const currentInfo = { ...(reg.currentRaceInfo || {}) };
    if (reg.imageUrl !== undefined) currentInfo.imageUrl = reg.imageUrl;
    if (reg.address !== undefined) currentInfo.address = reg.address;
    if (reg.registrationOpensAt !== undefined) currentInfo.registrationOpensAt = reg.registrationOpensAt;
    if (reg.classes !== undefined) currentInfo.classes = reg.classes;
    if (reg.totalRacesPlanned !== undefined) currentInfo.totalRacesPlanned = reg.totalRacesPlanned;
    row.current_race_info = currentInfo;
  }

  row.updated_at = new Date().toISOString();
  return row;
}

function mapRegistrationFromRow(d: any): Registration {
  let parsedNote = d.contact_info;
  let emergencyName = d.emergency_contact_name;
  let emergencyPhone = d.emergency_contact_phone;
  let competitorPin = d.competitor_pin;

  if (typeof d.contact_info === 'string' && d.contact_info.startsWith('{')) {
    try {
      const parsed = JSON.parse(d.contact_info);
      if (parsed && typeof parsed === 'object') {
        parsedNote = parsed.note;
        if (!emergencyName) emergencyName = parsed.emergencyContactName;
        if (!emergencyPhone) emergencyPhone = parsed.emergencyContactPhone;
        if (!competitorPin) competitorPin = parsed.competitorPin;
      }
    } catch {}
  }

  return {
    id: d.id,
    regattaId: d.regatta_id,
    teamName: d.team_name,
    skipperName: d.skipper_name,
    club: d.club,
    clubShort: d.club_short,
    sailNumber: d.sail_number || undefined,
    boatClass: d.boat_class,
    yardstick: d.yardstick !== null && d.yardstick !== undefined ? Number(d.yardstick) : undefined,
    checkInStatus: d.check_in_status || 'registered',
    contactEmail: d.contact_email || undefined,
    contactPhone: d.contact_phone || undefined,
    emergencyContactName: emergencyName || undefined,
    emergencyContactPhone: emergencyPhone || undefined,
    contactInfo: parsedNote || undefined,
    competitorPin: competitorPin || undefined,
    crewMembers: Array.isArray(d.crew_members) ? d.crew_members : [],
    colorHex: d.color_hex || '#0284c7',
    createdAt: d.created_at,
  };
}

function mapRegistrationToRow(r: Partial<Registration>): any {
  const row: any = {};
  if (r.id !== undefined) row.id = r.id;
  if (r.regattaId !== undefined) row.regatta_id = r.regattaId;
  if (r.teamName !== undefined) row.team_name = r.teamName;
  if (r.skipperName !== undefined) row.skipper_name = r.skipperName;
  if (r.club !== undefined) row.club = r.club;
  if (r.clubShort !== undefined) row.club_short = r.clubShort;
  if (r.sailNumber !== undefined) row.sail_number = r.sailNumber;
  if (r.boatClass !== undefined) row.boat_class = r.boatClass;
  if (r.yardstick !== undefined) row.yardstick = r.yardstick;
  if (r.checkInStatus !== undefined) row.check_in_status = r.checkInStatus;
  if (r.contactEmail !== undefined) row.contact_email = r.contactEmail;
  if (r.contactPhone !== undefined) row.contact_phone = r.contactPhone;
  
  if (r.competitorPin !== undefined) row.competitor_pin = r.competitorPin || null;
  if (r.emergencyContactName !== undefined || r.emergencyContactPhone !== undefined || r.contactInfo !== undefined || r.competitorPin !== undefined) {
    row.contact_info = JSON.stringify({
      note: r.contactInfo || '',
      emergencyContactName: r.emergencyContactName || '',
      emergencyContactPhone: r.emergencyContactPhone || '',
      competitorPin: r.competitorPin || '',
    });
  }
  if (r.crewMembers !== undefined) row.crew_members = r.crewMembers;
  if (r.colorHex !== undefined) row.color_hex = r.colorHex;
  return row;
}

function mapFlightFromRow(d: any): LeagueFlight {
  return {
    id: d.id,
    regattaId: d.regatta_id,
    flightNumber: d.flight_number,
    raceNumber: d.race_number,
    status: d.status,
    startTime: d.start_time || undefined,
    endTime: d.end_time || undefined,
    mappings: Array.isArray(d.mappings) ? d.mappings : [],
    windSpeedKnots: d.wind_speed_knots !== null && d.wind_speed_knots !== undefined ? Number(d.wind_speed_knots) : undefined,
    windDirectionDegrees: d.wind_direction_degrees !== null && d.wind_direction_degrees !== undefined ? Number(d.wind_direction_degrees) : undefined,
  };
}

function mapFlightToRow(f: Partial<LeagueFlight>): any {
  const row: any = {};
  if (f.id !== undefined) row.id = f.id;
  if (f.regattaId !== undefined) row.regatta_id = f.regattaId;
  if (f.flightNumber !== undefined) row.flight_number = f.flightNumber;
  if (f.raceNumber !== undefined) row.race_number = f.raceNumber;
  if (f.status !== undefined) row.status = f.status;
  if (f.startTime !== undefined) row.start_time = f.startTime;
  if (f.endTime !== undefined) row.end_time = f.endTime;
  if (f.mappings !== undefined) row.mappings = f.mappings;
  if (f.windSpeedKnots !== undefined) row.wind_speed_knots = f.windSpeedKnots;
  if (f.windDirectionDegrees !== undefined) row.wind_direction_degrees = f.windDirectionDegrees;
  return row;
}

function mapResultFromRow(d: any): RaceResult {
  return {
    id: d.id,
    raceId: d.race_id,
    regattaId: d.regatta_id,
    teamId: d.team_id,
    finishPosition: d.finish_position !== null && d.finish_position !== undefined ? Number(d.finish_position) : null,
    points: Number(d.points || 0),
    status: d.status || 'OK',
    notes: d.notes || undefined,
    elapsedSeconds: d.elapsed_seconds !== null && d.elapsed_seconds !== undefined ? Number(d.elapsed_seconds) : undefined,
    correctedSeconds: d.corrected_seconds !== null && d.corrected_seconds !== undefined ? Number(d.corrected_seconds) : undefined,
    finishTimeStr: d.finish_time_str || undefined,
    isDiscarded: Boolean(d.is_discarded),
  };
}

function mapResultToRow(r: Partial<RaceResult>): any {
  const row: any = {};
  if (r.id !== undefined) row.id = r.id;
  if (r.raceId !== undefined) row.race_id = r.raceId;
  if (r.regattaId !== undefined) row.regatta_id = r.regattaId;
  if (r.teamId !== undefined) row.team_id = r.teamId;
  if (r.finishPosition !== undefined) row.finish_position = r.finishPosition;
  if (r.points !== undefined) row.points = r.points;
  if (r.status !== undefined) row.status = r.status;
  if (r.notes !== undefined) row.notes = r.notes;
  if (r.elapsedSeconds !== undefined) row.elapsed_seconds = r.elapsedSeconds;
  if (r.correctedSeconds !== undefined) row.corrected_seconds = r.correctedSeconds;
  if (r.finishTimeStr !== undefined) row.finish_time_str = r.finishTimeStr;
  if (r.isDiscarded !== undefined) row.is_discarded = r.isDiscarded;
  return row;
}

function mapProtestFromRow(d: any): ProtestEntry {
  return {
    id: d.id,
    regattaId: d.regatta_id,
    raceNumber: d.race_number,
    flightId: d.flight_id || undefined,
    flightNumber: d.flight_number || undefined,
    initiatorTeamId: d.initiator_team_id,
    initiatorTeamName: d.initiator_team_name,
    initiatorSailNo: d.initiator_sail_no,
    protestedTeamId: d.protested_team_id || undefined,
    protestedTeamName: d.protested_team_name || undefined,
    protestedSailNo: d.protested_sail_no || undefined,
    ruleViolated: d.rule_violated,
    incidentTime: d.incident_time,
    description: d.description,
    witnesses: d.witnesses || undefined,
    hearingTime: d.hearing_time || undefined,
    hearingLocation: d.hearing_location || undefined,
    status: d.status,
    decision: d.decision || undefined,
    penaltyAwarded: d.penalty_awarded || undefined,
    submittedAt: d.submitted_at,
  };
}

function mapProtestToRow(p: Partial<ProtestEntry>): any {
  const row: any = {};
  if (p.id !== undefined) row.id = p.id;
  if (p.regattaId !== undefined) row.regatta_id = p.regattaId;
  if (p.raceNumber !== undefined) row.race_number = p.raceNumber;
  if (p.flightId !== undefined) row.flight_id = p.flightId;
  if (p.flightNumber !== undefined) row.flight_number = p.flightNumber;
  if (p.initiatorTeamId !== undefined) row.initiator_team_id = p.initiatorTeamId;
  if (p.initiatorTeamName !== undefined) row.initiator_team_name = p.initiatorTeamName;
  if (p.initiatorSailNo !== undefined) row.initiator_sail_no = p.initiatorSailNo;
  if (p.protestedTeamId !== undefined) row.protested_team_id = p.protestedTeamId;
  if (p.protestedTeamName !== undefined) row.protested_team_name = p.protestedTeamName;
  if (p.protestedSailNo !== undefined) row.protested_sail_no = p.protestedSailNo;
  if (p.ruleViolated !== undefined) row.rule_violated = p.ruleViolated;
  if (p.incidentTime !== undefined) row.incident_time = p.incidentTime;
  if (p.description !== undefined) row.description = p.description;
  if (p.witnesses !== undefined) row.witnesses = p.witnesses;
  if (p.hearingTime !== undefined) row.hearing_time = p.hearingTime;
  if (p.hearingLocation !== undefined) row.hearing_location = p.hearingLocation;
  if (p.status !== undefined) row.status = p.status;
  if (p.decision !== undefined) row.decision = p.decision;
  if (p.penaltyAwarded !== undefined) row.penalty_awarded = p.penaltyAwarded;
  return row;
}

function mapDocumentFromRow(d: any): RegattaDocument {
  return {
    id: d.id,
    regattaId: d.regatta_id,
    title: d.title,
    category: d.category,
    fileUrl: d.file_url,
    fileType: d.file_type || 'application/pdf',
    fileSizeKb: d.file_size_kb !== null && d.file_size_kb !== undefined ? Number(d.file_size_kb) : 0,
    publishedAt: d.published_at,
  };
}

function mapDocumentToRow(d: Partial<RegattaDocument>): any {
  const row: any = {};
  if (d.id !== undefined) row.id = d.id;
  if (d.regattaId !== undefined) row.regatta_id = d.regattaId;
  if (d.title !== undefined) row.title = d.title;
  if (d.category !== undefined) row.category = d.category;
  if (d.fileUrl !== undefined) row.file_url = d.fileUrl;
  if (d.fileType !== undefined) row.file_type = d.fileType;
  if (d.fileSizeKb !== undefined) row.file_size_kb = d.fileSizeKb;
  return row;
}

// ============================================================================
// MOCK DATA CONTROLS & ENVIRONMENT CHECKS
// ============================================================================
export const isMockEnabled = process.env.NEXT_PUBLIC_ENABLE_MOCK_DATA === 'true';

export const MOCK_REGATTA_IDS = new Set([
  'a1111111-1111-1111-1111-111111111111',
  'b2222222-2222-2222-2222-222222222222',
  'c3333333-3333-3333-3333-333333333333',
  'd4444444-4444-4444-4444-444444444444',
]);

// ============================================================================
// IN-MEMORY / LOCAL STORAGE FALLBACK STATE
// ============================================================================
let memoryRegattas: Regatta[] = isMockEnabled ? [...MOCK_REGATTAS] : [];
let memoryRegistrations: Registration[] = isMockEnabled ? [...MOCK_REGISTRATIONS] : [];
let memoryFlights: LeagueFlight[] = isMockEnabled ? [...MOCK_FLIGHTS] : [];
let memoryResults: RaceResult[] = isMockEnabled ? [...MOCK_RESULTS] : [];
let memoryDocuments: RegattaDocument[] = isMockEnabled ? [...MOCK_DOCUMENTS] : [];
let memoryProtests: ProtestEntry[] = isMockEnabled ? [...MOCK_PROTESTS] : [];

function initClientStorage() {
  if (typeof window === 'undefined') return;

  try {
    const r = localStorage.getItem(STORAGE_KEYS.REGATTAS);
    if (r) {
      const parsed = JSON.parse(r);
      memoryRegattas = isMockEnabled
        ? parsed
        : (Array.isArray(parsed) ? parsed.filter((reg: Regatta) => !MOCK_REGATTA_IDS.has(reg.id)) : []);
      if (!isMockEnabled) localStorage.setItem(STORAGE_KEYS.REGATTAS, JSON.stringify(memoryRegattas));
    } else if (isMockEnabled) {
      localStorage.setItem(STORAGE_KEYS.REGATTAS, JSON.stringify(memoryRegattas));
    }

    const reg = localStorage.getItem(STORAGE_KEYS.REGISTRATIONS);
    if (reg) {
      const parsed = JSON.parse(reg);
      memoryRegistrations = isMockEnabled
        ? parsed
        : (Array.isArray(parsed) ? parsed.filter((item: Registration) => !MOCK_REGATTA_IDS.has(item.regattaId)) : []);
      if (!isMockEnabled) localStorage.setItem(STORAGE_KEYS.REGISTRATIONS, JSON.stringify(memoryRegistrations));
    } else if (isMockEnabled) {
      localStorage.setItem(STORAGE_KEYS.REGISTRATIONS, JSON.stringify(memoryRegistrations));
    }

    const f = localStorage.getItem(STORAGE_KEYS.FLIGHTS);
    if (f) {
      const parsed = JSON.parse(f);
      memoryFlights = isMockEnabled
        ? parsed
        : (Array.isArray(parsed) ? parsed.filter((item: LeagueFlight) => !MOCK_REGATTA_IDS.has(item.regattaId)) : []);
      if (!isMockEnabled) localStorage.setItem(STORAGE_KEYS.FLIGHTS, JSON.stringify(memoryFlights));
    } else if (isMockEnabled) {
      localStorage.setItem(STORAGE_KEYS.FLIGHTS, JSON.stringify(memoryFlights));
    }

    const res = localStorage.getItem(STORAGE_KEYS.RESULTS);
    if (res) {
      const parsed = JSON.parse(res);
      memoryResults = isMockEnabled
        ? parsed
        : (Array.isArray(parsed) ? parsed.filter((item: RaceResult) => !MOCK_REGATTA_IDS.has(item.regattaId)) : []);
      if (!isMockEnabled) localStorage.setItem(STORAGE_KEYS.RESULTS, JSON.stringify(memoryResults));
    } else if (isMockEnabled) {
      localStorage.setItem(STORAGE_KEYS.RESULTS, JSON.stringify(memoryResults));
    }

    const d = localStorage.getItem(STORAGE_KEYS.DOCUMENTS);
    if (d) {
      const parsed = JSON.parse(d);
      memoryDocuments = isMockEnabled
        ? parsed
        : (Array.isArray(parsed) ? parsed.filter((item: RegattaDocument) => !MOCK_REGATTA_IDS.has(item.regattaId)) : []);
      if (!isMockEnabled) localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(memoryDocuments));
    } else if (isMockEnabled) {
      localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(memoryDocuments));
    }

    const p = localStorage.getItem(STORAGE_KEYS.PROTESTS);
    if (p) {
      const parsed = JSON.parse(p);
      memoryProtests = isMockEnabled
        ? parsed
        : (Array.isArray(parsed) ? parsed.filter((item: ProtestEntry) => !MOCK_REGATTA_IDS.has(item.regattaId)) : []);
      if (!isMockEnabled) localStorage.setItem(STORAGE_KEYS.PROTESTS, JSON.stringify(memoryProtests));
    } else if (isMockEnabled) {
      localStorage.setItem(STORAGE_KEYS.PROTESTS, JSON.stringify(memoryProtests));
    }
  } catch (e) {
    console.warn('LocalStorage error:', e);
  }
}

// ============================================================================
// REALTIME & EVENT SUBSCRIBERS
// ============================================================================
type Listener = () => void;
const listeners: Set<Listener> = new Set();
let realtimeChannel: any = null;

export function subscribeToRegattaStore(listener: Listener): () => void {
  listeners.add(listener);

  // Set up Supabase Realtime channel once when client is configured
  if (isSupabaseConfigured && supabase && !realtimeChannel && typeof window !== 'undefined') {
    try {
      realtimeChannel = supabase
        .channel('zail-db-changes')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public' },
          () => {
            listeners.forEach(fn => fn());
          }
        )
        .subscribe();
    } catch (e) {
      console.warn('Supabase Realtime subscription error:', e);
    }
  }

  return () => {
    listeners.delete(listener);
  };
}

function notifySubscribers() {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEYS.REGATTAS, JSON.stringify(memoryRegattas));
      localStorage.setItem(STORAGE_KEYS.REGISTRATIONS, JSON.stringify(memoryRegistrations));
      localStorage.setItem(STORAGE_KEYS.FLIGHTS, JSON.stringify(memoryFlights));
      localStorage.setItem(STORAGE_KEYS.RESULTS, JSON.stringify(memoryResults));
      localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(memoryDocuments));
      localStorage.setItem(STORAGE_KEYS.PROTESTS, JSON.stringify(memoryProtests));
    } catch {}
  }
  listeners.forEach(fn => fn());
}

// ============================================================================
// REGATTA SERVICE (SUPABASE CRUD WITH IN-MEMORY FALLBACK)
// ============================================================================
// Per-regatta sequential update queue to prevent concurrent currentRaceInfo overwrites
const regattaUpdateQueues = new Map<string, Promise<void>>();

export const regattaService = {
  init() {
    initClientStorage();
  },

  // --------------------------------------------------------------------------
  // 1. REGATTAS
  // --------------------------------------------------------------------------
  async getRegattas(): Promise<Regatta[]> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('regattas')
          .select('*')
          .order('start_date', { ascending: false });

        if (error) throw error;
        if (data) {
          const list: Regatta[] = data.map(mapRegattaFromRow);
          return isMockEnabled ? list : list.filter((r: Regatta) => !MOCK_REGATTA_IDS.has(r.id));
        }
      } catch (err) {
        console.warn('Supabase getRegattas error, falling back to local:', err);
      }
    }
    initClientStorage();
    return isMockEnabled ? [...memoryRegattas] : memoryRegattas.filter((r: Regatta) => !MOCK_REGATTA_IDS.has(r.id));
  },

  async getUserRegattas(userId: string): Promise<Regatta[]> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('regattas')
          .select('*')
          .eq('organizer_id', userId)
          .order('start_date', { ascending: false });

        if (error) throw error;
        if (data) {
          const list: Regatta[] = data.map(mapRegattaFromRow);
          return isMockEnabled ? list : list.filter((r: Regatta) => !MOCK_REGATTA_IDS.has(r.id));
        }
      } catch (err) {
        console.warn('Supabase getUserRegattas error, falling back to local:', err);
      }
    }
    initClientStorage();
    const list = memoryRegattas.filter((r: Regatta) => r.organizerId === userId);
    return isMockEnabled ? list : list.filter((r: Regatta) => !MOCK_REGATTA_IDS.has(r.id));
  },

  async getRegattaById(id: string): Promise<Regatta | null> {
    if (!isMockEnabled && MOCK_REGATTA_IDS.has(id)) {
      return null;
    }
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('regattas')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (error) throw error;
        if (data) {
          return mapRegattaFromRow(data);
        }
      } catch (err) {
        console.warn(`Supabase getRegattaById(${id}) error, falling back:`, err);
      }
    }
    initClientStorage();
    const found = memoryRegattas.find(r => r.id === id);
    if (!found || (!isMockEnabled && MOCK_REGATTA_IDS.has(found.id))) {
      return null;
    }
    return found;
  },

  async createRegatta(newRegatta: Omit<Regatta, 'id' | 'createdAt'>): Promise<Regatta> {
    const id = 'reg-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now();
    const classMax =
      Array.isArray(newRegatta.classes) && newRegatta.classes.length > 0
        ? Math.max(...newRegatta.classes.map((c) => c.totalRacesPlanned || 5), 1)
        : 5;
    const racesCount =
      newRegatta.type === 'league'
        ? (newRegatta.totalRacesPlanned || 45)
        : Math.max(newRegatta.totalRacesPlanned || 1, classMax);
    const created: Regatta = {
      ...newRegatta,
      id,
      totalRacesPlanned: racesCount,
      currentRaceInfo: {
        activeRaceNumber: 1,
        totalRacesPlanned: racesCount,
        classes: newRegatta.classes,
        ...(newRegatta.currentRaceInfo || {}),
      },
      createdAt: new Date().toISOString(),
    };

    // Newly created regattas start clean without pre-seeded mock competitors
    const initialTeams: Registration[] = [];
    const initialFlights: LeagueFlight[] = [];

    // Pre-create planned races for fleet/yardstick/classic regattas
    if (newRegatta.type !== 'league') {
      for (let r = 1; r <= racesCount; r++) {
        initialFlights.push({
          id: `race-${id}-${r}`,
          regattaId: id,
          flightNumber: 1,
          raceNumber: r,
          status: 'pending',
          mappings: [],
        });
      }
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const row = mapRegattaToRow(created);
        row.course_type = created.courseType ?? null;
        row.course_length_nm = created.courseLengthNm ?? null;
        row.laps = created.laps ?? null;
        row.gate_type = created.gateType ?? null;
        const { error: regError } = await supabase
          .from('regattas')
          .insert(row);

        if (regError) {
          console.warn('Initial insert regatta failed, retrying without optional column keys:', regError);
          delete row.image_url;
          delete row.address;
          delete row.registration_opens_at;
          const { error: retryError } = await supabase.from('regattas').insert(row);
          if (retryError) throw retryError;
        }

        if (initialTeams.length > 0) {
          const { error: teamError } = await supabase
            .from('registrations')
            .insert(initialTeams.map(mapRegistrationToRow));
          if (teamError) console.warn('Supabase insert initial teams warning:', teamError);
        }

        if (initialFlights.length > 0) {
          const { error: flightError } = await supabase
            .from('league_flights')
            .insert(initialFlights.map(mapFlightToRow));
          if (flightError) console.warn('Supabase insert initial flights warning:', flightError);
        }
      } catch (err) {
        console.warn('Supabase createRegatta error, saving locally:', err);
      }
    }

    initClientStorage();
    memoryRegattas.unshift(created);
    memoryRegistrations.push(...initialTeams);
    memoryFlights.push(...initialFlights);
    notifySubscribers();

    return created;
  },

  async updateRegatta(id: string, updates: Partial<Regatta>): Promise<void> {
    const previous = regattaUpdateQueues.get(id) || Promise.resolve();
    const run = previous.then(async () => {
      initClientStorage();
      const existingMem = memoryRegattas.find(r => r.id === id);

      // Safely merge currentRaceInfo with latest DB/memory state so classes & other devices' flagpoles/liveRaces aren't wiped
      let mergedUpdates: Partial<Regatta> = { ...updates };
      if (updates.currentRaceInfo !== undefined) {
        let baseInfo: any = existingMem?.currentRaceInfo || {};
        if (isSupabaseConfigured && supabase) {
          try {
            const { data: latestRow } = await supabase
              .from('regattas')
              .select('current_race_info')
              .eq('id', id)
              .single();
            if (latestRow?.current_race_info && typeof latestRow.current_race_info === 'object') {
              baseInfo = latestRow.current_race_info;
            }
          } catch {}
        }
        mergedUpdates.currentRaceInfo = {
          ...baseInfo,
          ...updates.currentRaceInfo,
          classes: updates.classes || updates.currentRaceInfo.classes || baseInfo.classes || existingMem?.classes,
          flagpolesByClass: {
            ...(baseInfo.flagpolesByClass || {}),
            ...(updates.currentRaceInfo.flagpolesByClass || {}),
          },
          liveRacesByClass: updates.currentRaceInfo.liveRacesByClass !== undefined
            ? updates.currentRaceInfo.liveRacesByClass
            : baseInfo.liveRacesByClass,
        };
      }

      if (isSupabaseConfigured && supabase) {
        try {
          const row = mapRegattaToRow(mergedUpdates);
          delete row.id;
          const { error } = await supabase
            .from('regattas')
            .update(row)
            .eq('id', id);

          if (error) {
            console.warn('First updateRegatta attempt failed, retrying without optional top-level columns:', error);
            delete row.image_url;
            delete row.address;
            delete row.registration_opens_at;
            const retryRes = await supabase
              .from('regattas')
              .update(row)
              .eq('id', id);
            if (retryRes.error) {
              console.error('Supabase updateRegatta error after fallback:', retryRes.error);
            }
          }
        } catch (err) {
          console.warn(`Supabase updateRegatta(${id}) error:`, err);
        }
      }

      const reg = memoryRegattas.find(r => r.id === id);
      if (reg) {
        Object.assign(reg, mergedUpdates);
        if (!reg.currentRaceInfo) reg.currentRaceInfo = {} as any;
        if (mergedUpdates.imageUrl !== undefined) reg.currentRaceInfo!.imageUrl = mergedUpdates.imageUrl;
        if (mergedUpdates.address !== undefined) reg.currentRaceInfo!.address = mergedUpdates.address;
        if (mergedUpdates.registrationOpensAt !== undefined) reg.currentRaceInfo!.registrationOpensAt = mergedUpdates.registrationOpensAt;
        if (mergedUpdates.classes !== undefined) reg.currentRaceInfo!.classes = mergedUpdates.classes;
      }

      // Ensure non-league regattas have enough race flights up to max planned races across all classes
      if (reg?.type !== 'league' && (updates.classes !== undefined || updates.totalRacesPlanned !== undefined)) {
        const classMax = updates.classes?.length
          ? Math.max(...updates.classes.map((c) => c.totalRacesPlanned || 5), 1)
          : 0;
        const targetMax = Math.max(updates.totalRacesPlanned || 0, classMax);
        if (targetMax > 0) {
          const existingFlights = await this.getLeagueFlights(id);
          const existingMaxRace = existingFlights.reduce((max, f) => Math.max(max, f.raceNumber), 0);
          if (targetMax > existingMaxRace) {
            const baseMappings = existingFlights[0]?.mappings || [];
            const newFlights: LeagueFlight[] = [];
            for (let r = existingMaxRace + 1; r <= targetMax; r++) {
              newFlights.push({
                id: `race-${id}-${r}`,
                regattaId: id,
                flightNumber: 1,
                raceNumber: r,
                status: 'pending',
                mappings: baseMappings,
              });
            }
            if (isSupabaseConfigured && supabase && newFlights.length > 0) {
              await supabase.from('league_flights').insert(newFlights.map(mapFlightToRow));
            }
            memoryFlights.push(...newFlights);
          }
        }
      }

      notifySubscribers();
    });

    const settled = run.catch(() => {});
    regattaUpdateQueues.set(id, settled);
    return run;
  },

  async deleteRegatta(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('regattas')
          .delete()
          .eq('id', id);

        if (error) throw error;
      } catch (err) {
        console.warn(`Supabase deleteRegatta(${id}) error:`, err);
      }
    }

    initClientStorage();
    memoryRegattas = memoryRegattas.filter(r => r.id !== id);
    memoryRegistrations = memoryRegistrations.filter(r => r.regattaId !== id);
    memoryFlights = memoryFlights.filter(f => f.regattaId !== id);
    memoryResults = memoryResults.filter(r => r.regattaId !== id);
    memoryDocuments = memoryDocuments.filter(d => d.regattaId !== id);
    memoryProtests = memoryProtests.filter(p => p.regattaId !== id);
    notifySubscribers();
  },

  // --------------------------------------------------------------------------
  // 2. REGISTRATIONS / ENTRIES
  // --------------------------------------------------------------------------
  async getAllRegistrationCounts(): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('registrations')
          .select('regatta_id');
        if (!error && data) {
          for (const row of data) {
            counts[row.regatta_id] = (counts[row.regatta_id] || 0) + 1;
          }
          return counts;
        }
      } catch (err) {
        console.warn('Supabase getAllRegistrationCounts error:', err);
      }
    }
    initClientStorage();
    for (const r of memoryRegistrations) {
      if (!isMockEnabled && MOCK_REGATTA_IDS.has(r.regattaId)) continue;
      counts[r.regattaId] = (counts[r.regattaId] || 0) + 1;
    }
    return counts;
  },

  async getRegistrations(regattaId: string): Promise<Registration[]> {
    if (!isMockEnabled && MOCK_REGATTA_IDS.has(regattaId)) {
      return [];
    }
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('registrations')
          .select('*')
          .eq('regatta_id', regattaId)
          .order('created_at', { ascending: true });

        if (error) throw error;
        if (data) {
          return data.map(mapRegistrationFromRow);
        }
      } catch (err) {
        console.warn(`Supabase getRegistrations(${regattaId}) error:`, err);
      }
    }
    initClientStorage();
    return memoryRegistrations.filter(r => r.regattaId === regattaId);
  },

  async addRegistration(regattaId: string, entry: Omit<Registration, 'id' | 'regattaId' | 'createdAt'>): Promise<Registration> {
    const id = 'entry-' + Math.random().toString(36).substring(2, 9);
    const resolvedTeamName = entry.teamName || entry.skipperName || (entry.sailNumber ? `Boat ${entry.sailNumber}` : 'Competitor');
    const newEntry: Registration = {
      ...entry,
      id,
      regattaId,
      teamName: resolvedTeamName,
      colorHex: entry.colorHex || getRandomBoatColor(),
      checkInStatus: entry.checkInStatus || 'registered',
      createdAt: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('registrations')
          .insert(mapRegistrationToRow(newEntry));

        if (error) throw error;

        // Fetch regatta to handle league or fleet mapping updates
        const { data: regData } = await supabase
          .from('regattas')
          .select('*')
          .eq('id', regattaId)
          .maybeSingle();

        if (regData?.type === 'league') {
          // Re-generate flights with updated team count
          const { data: allTeamsData } = await supabase
            .from('registrations')
            .select('*')
            .eq('regatta_id', regattaId);

          const allTeams = (allTeamsData || []).map(mapRegistrationFromRow);
          const k = regData.boats_per_race || 6;
          const newGenerated = generateBundesligaFlights(regattaId, allTeams, 16, k);

          // Preserve finished flights
          const { data: existingFlightsData } = await supabase
            .from('league_flights')
            .select('*')
            .eq('regatta_id', regattaId);

          const finishedFlights = (existingFlightsData || []).filter((f: any) => f.status === 'finished');
          const merged = newGenerated.map(nf => {
            const finished = finishedFlights.find(
              (ff: any) => ff.flight_number === nf.flightNumber && ff.race_number === nf.raceNumber
            );
            return finished ? mapFlightFromRow(finished) : nf;
          });

          // Replace flights
          await supabase.from('league_flights').delete().eq('regatta_id', regattaId);
          await supabase.from('league_flights').insert(merged.map(mapFlightToRow));
        } else {
          // Add to pending fleet flights
          const { data: pendingFlights } = await supabase
            .from('league_flights')
            .select('*')
            .eq('regatta_id', regattaId);

          if (pendingFlights) {
            for (const pf of pendingFlights) {
              const currentMappings = Array.isArray(pf.mappings) ? pf.mappings : [];
              if (!currentMappings.some((m: any) => m.teamId === newEntry.id)) {
                currentMappings.push({
                  boatNumber: currentMappings.length + 1,
                  teamId: newEntry.id,
                  teamName: resolvedTeamName,
                  clubShort: newEntry.clubShort,
                });
                await supabase
                  .from('league_flights')
                  .update({ mappings: currentMappings })
                  .eq('id', pf.id);
              }
            }
          }
        }
      } catch (err) {
        console.warn(`Supabase addRegistration error:`, err);
      }
    }

    initClientStorage();
    memoryRegistrations.push(newEntry);

    // In-memory sync
    const regatta = memoryRegattas.find(r => r.id === regattaId);
    if (regatta?.type === 'league') {
      const allTeams = memoryRegistrations.filter(r => r.regattaId === regattaId);
      const k = regatta.boatsPerRace || 6;
      const existingFlights = memoryFlights.filter(f => f.regattaId === regattaId);
      const finishedFlights = existingFlights.filter(f => f.status === 'finished');
      const newGenerated = generateBundesligaFlights(regattaId, allTeams, 16, k);

      const mergedFlights = newGenerated.map(nf => {
        const finished = finishedFlights.find(
          ff => ff.flightNumber === nf.flightNumber && ff.raceNumber === nf.raceNumber
        );
        return finished || nf;
      });

      memoryFlights = memoryFlights.filter(f => f.regattaId !== regattaId).concat(mergedFlights);
    } else {
      const flights = memoryFlights.filter(f => f.regattaId === regattaId);
      flights.forEach(f => {
        if (!f.mappings.some(m => m.teamId === newEntry.id)) {
          f.mappings.push({
            boatNumber: f.mappings.length + 1,
            teamId: newEntry.id,
            teamName: resolvedTeamName,
            clubShort: newEntry.clubShort,
          });
        }
      });
    }

    notifySubscribers();
    return newEntry;
  },

  async updateRegistrationStatus(teamId: string, checkInStatus: CheckInStatus): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('registrations')
          .update({ check_in_status: checkInStatus })
          .eq('id', teamId);

        if (error) throw error;
      } catch (err) {
        console.warn(`Supabase updateRegistrationStatus error:`, err);
      }
    }

    initClientStorage();
    const reg = memoryRegistrations.find(r => r.id === teamId);
    if (reg) {
      reg.checkInStatus = checkInStatus;
    }
    notifySubscribers();
  },

  async updateRegistration(teamId: string, updates: Partial<Registration>): Promise<void> {
    initClientStorage();
    const existingMem = memoryRegistrations.find(r => r.id === teamId);

    if (isSupabaseConfigured && supabase) {
      try {
        let mergedForContact = updates;
        const needsContactMerge =
          updates.emergencyContactName !== undefined ||
          updates.emergencyContactPhone !== undefined ||
          updates.contactInfo !== undefined ||
          updates.competitorPin !== undefined;

        let currentReg: Registration | undefined = existingMem;
        if (!currentReg) {
          const { data: existingRow } = await supabase
            .from('registrations')
            .select('*')
            .eq('id', teamId)
            .maybeSingle();
          if (existingRow) currentReg = mapRegistrationFromRow(existingRow);
        }

        if (needsContactMerge && currentReg) {
          mergedForContact = {
            ...updates,
            contactInfo: updates.contactInfo !== undefined ? updates.contactInfo : currentReg.contactInfo,
            emergencyContactName: updates.emergencyContactName !== undefined ? updates.emergencyContactName : currentReg.emergencyContactName,
            emergencyContactPhone: updates.emergencyContactPhone !== undefined ? updates.emergencyContactPhone : currentReg.emergencyContactPhone,
            competitorPin: updates.competitorPin !== undefined ? updates.competitorPin : currentReg.competitorPin,
          };
        }

        const row = mapRegistrationToRow(mergedForContact);
        delete row.id;
        const { error } = await supabase
          .from('registrations')
          .update(row)
          .eq('id', teamId);

        if (error) throw error;

        // Sync updated teamName / clubShort inside flight mappings
        if ((updates.teamName !== undefined || updates.clubShort !== undefined || updates.skipperName !== undefined) && currentReg?.regattaId) {
          const nextTeamName = updates.teamName ?? currentReg.teamName ?? updates.skipperName ?? currentReg.skipperName;
          const nextClubShort = updates.clubShort ?? currentReg.clubShort;
          const { data: regFlights } = await supabase
            .from('league_flights')
            .select('id, mappings')
            .eq('regatta_id', currentReg.regattaId);
          if (regFlights) {
            for (const fl of regFlights) {
              if (!Array.isArray(fl.mappings)) continue;
              let changed = false;
              const updatedMappings = fl.mappings.map((m: any) => {
                if (m.teamId === teamId) {
                  changed = true;
                  return {
                    ...m,
                    teamName: nextTeamName,
                    clubShort: nextClubShort,
                  };
                }
                return m;
              });
              if (changed) {
                await supabase
                  .from('league_flights')
                  .update({ mappings: updatedMappings })
                  .eq('id', fl.id);
              }
            }
          }
        }
      } catch (err) {
        console.warn(`Supabase updateRegistration error:`, err);
      }
    }

    const reg = memoryRegistrations.find(r => r.id === teamId);
    if (reg) {
      Object.assign(reg, updates);
      if (updates.teamName !== undefined || updates.clubShort !== undefined || updates.skipperName !== undefined) {
        const nextTeamName = reg.teamName || reg.skipperName;
        const nextClubShort = reg.clubShort;
        memoryFlights.forEach(f => {
          if (f.regattaId === reg.regattaId && Array.isArray(f.mappings)) {
            f.mappings = f.mappings.map(m =>
              m.teamId === teamId ? { ...m, teamName: nextTeamName, clubShort: nextClubShort } : m
            );
          }
        });
      }
    }
    notifySubscribers();
  },

  async deleteRegistration(teamId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('registrations')
          .delete()
          .eq('id', teamId);

        if (error) throw error;
      } catch (err) {
        console.warn(`Supabase deleteRegistration error:`, err);
      }
    }

    initClientStorage();
    const targetReg = memoryRegistrations.find(r => r.id === teamId);
    const regattaId = targetReg?.regattaId;

    memoryRegistrations = memoryRegistrations.filter(r => r.id !== teamId);
    memoryResults = memoryResults.filter(r => r.teamId !== teamId);

    if (regattaId) {
      const regatta = memoryRegattas.find(r => r.id === regattaId);
      if (regatta?.type === 'league') {
        const allTeams = memoryRegistrations.filter(r => r.regattaId === regattaId);
        const k = regatta.boatsPerRace || 6;
        const existingFlights = memoryFlights.filter(f => f.regattaId === regattaId);
        const finishedFlights = existingFlights.filter(f => f.status === 'finished');
        const newGenerated = generateBundesligaFlights(regattaId, allTeams, 16, k);

        const mergedFlights = newGenerated.map(nf => {
          const finished = finishedFlights.find(
            ff => ff.flightNumber === nf.flightNumber && ff.raceNumber === nf.raceNumber
          );
          return finished || nf;
        });

        memoryFlights = memoryFlights.filter(f => f.regattaId !== regattaId).concat(mergedFlights);
      } else {
        memoryFlights.forEach(f => {
          f.mappings = f.mappings.filter(m => m.teamId !== teamId);
        });
      }
    }

    notifySubscribers();
  },

  // --------------------------------------------------------------------------
  // 3. FLIGHTS & RACES
  // --------------------------------------------------------------------------
  async getLeagueFlights(regattaId: string): Promise<LeagueFlight[]> {
    if (!isMockEnabled && MOCK_REGATTA_IDS.has(regattaId)) {
      return [];
    }
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('league_flights')
          .select('*')
          .eq('regatta_id', regattaId)
          .order('flight_number', { ascending: true })
          .order('race_number', { ascending: true });

        if (error) throw error;
        if (data) {
          return data.map(mapFlightFromRow);
        }
      } catch (err) {
        console.warn(`Supabase getLeagueFlights(${regattaId}) error:`, err);
      }
    }
    initClientStorage();
    return memoryFlights.filter(f => f.regattaId === regattaId);
  },

  async recalculateLeagueFlights(
    regattaId: string, 
    customBoatsPerRace?: number,
    customNumFlights?: number
  ): Promise<LeagueFlight[]> {
    let allTeams: Registration[] = [];
    let k = customBoatsPerRace || 6;
    let numFlights = customNumFlights || 16;

    if (isSupabaseConfigured && supabase) {
      try {
        const { data: regData } = await supabase.from('regattas').select('*').eq('id', regattaId).maybeSingle();
        if (regData) {
          k = customBoatsPerRace || regData.boats_per_race || 6;
          const cri = regData.current_race_info || {};
          numFlights = customNumFlights || cri.totalFlightsPlanned || 16;
        }

        const regUpdates: any = {};
        if (customBoatsPerRace) regUpdates.boats_per_race = customBoatsPerRace;
        if (customNumFlights) {
          const existingInfo = regData?.current_race_info || {};
          regUpdates.current_race_info = {
            ...existingInfo,
            totalFlightsPlanned: customNumFlights,
          };
        }

        if (Object.keys(regUpdates).length > 0) {
          await supabase.from('regattas').update(regUpdates).eq('id', regattaId);
        }

        const { data: teamsData } = await supabase.from('registrations').select('*').eq('regatta_id', regattaId);
        allTeams = (teamsData || []).map(mapRegistrationFromRow);

        const { data: existingFlightsData } = await supabase.from('league_flights').select('*').eq('regatta_id', regattaId);
        const finishedFlights = (existingFlightsData || []).filter((f: any) => f.status === 'finished');

        const newGenerated = generateBundesligaFlights(regattaId, allTeams, numFlights, k);
        const merged = newGenerated.map(nf => {
          const finished = finishedFlights.find(
            (ff: any) => ff.flight_number === nf.flightNumber && ff.race_number === nf.raceNumber
          );
          return finished ? mapFlightFromRow(finished) : nf;
        });

        await supabase.from('league_flights').delete().eq('regatta_id', regattaId);
        await supabase.from('league_flights').insert(merged.map(mapFlightToRow));

        return merged;
      } catch (err) {
        console.warn(`Supabase recalculateLeagueFlights error:`, err);
      }
    }

    initClientStorage();
    const regatta = memoryRegattas.find(r => r.id === regattaId);
    allTeams = memoryRegistrations.filter(r => r.regattaId === regattaId);
    k = customBoatsPerRace || regatta?.boatsPerRace || 6;
    numFlights = customNumFlights || regatta?.currentRaceInfo?.totalFlightsPlanned || 16;

    if (regatta) {
      regatta.boatsPerRace = k;
      if (customNumFlights) {
        regatta.currentRaceInfo = {
          ...(regatta.currentRaceInfo || { activeRaceNumber: 1, totalRacesPlanned: 15 }),
          totalFlightsPlanned: customNumFlights,
        };
      }
    }

    const existingFlights = memoryFlights.filter(f => f.regattaId === regattaId);
    const finishedFlights = existingFlights.filter(f => f.status === 'finished');
    const newGenerated = generateBundesligaFlights(regattaId, allTeams, numFlights, k);

    const mergedFlights = newGenerated.map(nf => {
      const finished = finishedFlights.find(
        ff => ff.flightNumber === nf.flightNumber && ff.raceNumber === nf.raceNumber
      );
      return finished || nf;
    });

    memoryFlights = memoryFlights.filter(f => f.regattaId !== regattaId).concat(mergedFlights);
    notifySubscribers();
    return mergedFlights;
  },

  async updateLeagueBoatsPerRace(regattaId: string, boatsPerRace: number): Promise<LeagueFlight[]> {
    return this.recalculateLeagueFlights(regattaId, boatsPerRace);
  },

  async updateLeagueFlightsConfig(regattaId: string, boatsPerRace: number, totalFlights: number): Promise<LeagueFlight[]> {
    return this.recalculateLeagueFlights(regattaId, boatsPerRace, totalFlights);
  },

  async addFlight(regattaId: string, flightData: Partial<LeagueFlight>): Promise<LeagueFlight> {
    const flightId = flightData.id || ('flight-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now());
    const newFlight: LeagueFlight = {
      id: flightId,
      regattaId,
      flightNumber: flightData.flightNumber || 1,
      raceNumber: flightData.raceNumber || 1,
      status: flightData.status || 'pending',
      mappings: flightData.mappings || [],
      windSpeedKnots: flightData.windSpeedKnots,
      windDirectionDegrees: flightData.windDirectionDegrees,
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('league_flights')
          .insert(mapFlightToRow(newFlight));
        if (error) throw error;
        notifySubscribers();
        return newFlight;
      } catch (err) {
        console.warn('Supabase addFlight error, saving locally:', err);
      }
    }

    initClientStorage();
    memoryFlights.push(newFlight);
    notifySubscribers();
    return newFlight;
  },

  async updateFlightStatus(flightId: string, status: LeagueFlight['status']): Promise<void> {
    const updates: any = { status };
    if (status === 'running') {
      updates.start_time = new Date().toISOString();
    } else if (status === 'finished') {
      updates.end_time = new Date().toISOString();
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('league_flights')
          .update(updates)
          .eq('id', flightId);

        if (error) throw error;
      } catch (err) {
        console.warn(`Supabase updateFlightStatus error:`, err);
      }
    }

    initClientStorage();
    const flight = memoryFlights.find(f => f.id === flightId);
    if (flight) {
      flight.status = status;
      if (status === 'running') flight.startTime = updates.start_time;
      if (status === 'finished') flight.endTime = updates.end_time;
    }
    notifySubscribers();
  },

  // --------------------------------------------------------------------------
  // 4. RESULTS & PENALTIES
  // --------------------------------------------------------------------------
  async getResults(regattaId: string): Promise<RaceResult[]> {
    if (!isMockEnabled && MOCK_REGATTA_IDS.has(regattaId)) {
      return [];
    }
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('race_results')
          .select('*')
          .eq('regatta_id', regattaId);

        if (error) throw error;
        if (data) {
          return data.map(mapResultFromRow);
        }
      } catch (err) {
        console.warn(`Supabase getResults(${regattaId}) error:`, err);
      }
    }
    initClientStorage();
    return memoryResults.filter(r => r.regattaId === regattaId);
  },

  async saveRaceResults(
    raceId: string,
    regattaId: string,
    resultsData: { 
      teamId: string; 
      finishPosition: number | null; 
      points: number; 
      status: PenaltyStatus; 
      notes?: string;
      elapsedSeconds?: number;
      correctedSeconds?: number;
      finishTimeStr?: string;
    }[]
  ): Promise<void> {
    const newResults: RaceResult[] = resultsData.map(r => ({
      id: 'res-' + Math.random().toString(36).substring(2, 9),
      raceId,
      regattaId,
      teamId: r.teamId,
      finishPosition: r.finishPosition,
      points: r.points,
      status: r.status,
      notes: r.notes,
      elapsedSeconds: r.elapsedSeconds,
      correctedSeconds: r.correctedSeconds,
      finishTimeStr: r.finishTimeStr,
    }));

    const allParticipantsScored =
      newResults.length > 0 &&
      newResults.every((r) => r.finishPosition !== null || (r.status && r.status !== 'OK'));

    if (isSupabaseConfigured && supabase) {
      try {
        // Delete previous results for this race
        await supabase
          .from('race_results')
          .delete()
          .eq('race_id', raceId);

        // Insert new results
        if (newResults.length > 0) {
          const { error: insError } = await supabase
            .from('race_results')
            .insert(newResults.map(mapResultToRow));
          if (insError) throw insError;
        }

        // Mark race as finished ONLY when all participants have a placement or penalty status
        await supabase
          .from('league_flights')
          .update(
            allParticipantsScored
              ? { status: 'finished', end_time: new Date().toISOString() }
              : { status: newResults.some((r) => r.finishPosition !== null || r.status !== 'OK') ? 'running' : 'pending' }
          )
          .eq('id', raceId);
      } catch (err) {
        console.warn(`Supabase saveRaceResults error:`, err);
      }
    }

    initClientStorage();
    memoryResults = memoryResults.filter(r => r.raceId !== raceId);
    memoryResults.push(...newResults);

    const flight = memoryFlights.find(f => f.id === raceId);
    if (flight) {
      if (allParticipantsScored) {
        flight.status = 'finished';
        flight.endTime = new Date().toISOString();
      } else {
        flight.status = newResults.some((r) => r.finishPosition !== null || r.status !== 'OK') ? 'running' : 'pending';
      }
    }

    notifySubscribers();
  },

  async applyPenalty(raceId: string, regattaId: string, teamId: string, penalty: PenaltyStatus): Promise<void> {
    initClientStorage();
    const regatta = memoryRegattas.find(r => r.id === regattaId);
    const flight = memoryFlights.find(f => f.id === raceId);
    let maxPoints = (regatta?.fleetSize || 10) + 1;
    if (regatta?.type === 'league') {
      const raceBoats = flight?.mappings?.length || regatta.boatsPerRace || 6;
      maxPoints = raceBoats + 1;
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { data: existing } = await supabase
          .from('race_results')
          .select('*')
          .eq('race_id', raceId)
          .eq('team_id', teamId)
          .maybeSingle();

        if (existing) {
          await supabase
            .from('race_results')
            .update({
              status: penalty,
              points: penalty !== 'OK' ? maxPoints : existing.points,
            })
            .eq('id', existing.id);
        } else {
          await supabase
            .from('race_results')
            .insert({
              race_id: raceId,
              regatta_id: regattaId,
              team_id: teamId,
              finish_position: null,
              points: maxPoints,
              status: penalty,
            });
        }
      } catch (err) {
        console.warn(`Supabase applyPenalty error:`, err);
      }
    }

    const existingMem = memoryResults.find(r => r.raceId === raceId && r.teamId === teamId);
    if (existingMem) {
      existingMem.status = penalty;
      if (penalty !== 'OK') existingMem.points = maxPoints;
    } else {
      memoryResults.push({
        id: 'res-' + Math.random().toString(36).substring(2, 9),
        raceId,
        regattaId,
        teamId,
        finishPosition: null,
        points: maxPoints,
        status: penalty,
      });
    }

    notifySubscribers();
  },

  async adjustRaceResult(
    raceId: string,
    regattaId: string,
    teamId: string,
    updates: {
      points: number;
      finishPosition?: number | null;
      status?: PenaltyStatus;
      notes?: string;
    }
  ): Promise<void> {
    initClientStorage();
    const flight = memoryFlights.find(f => f.id === raceId);
    if (flight && flight.status !== 'finished') {
      flight.status = 'finished';
      flight.endTime = new Date().toISOString();
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { data: existing } = await supabase
          .from('race_results')
          .select('*')
          .eq('race_id', raceId)
          .eq('team_id', teamId)
          .maybeSingle();

        if (existing) {
          const rowUpdates: any = {
            points: updates.points,
          };
          if (updates.finishPosition !== undefined) rowUpdates.finish_position = updates.finishPosition;
          if (updates.status !== undefined) rowUpdates.status = updates.status;
          if (updates.notes !== undefined) rowUpdates.notes = updates.notes;

          await supabase
            .from('race_results')
            .update(rowUpdates)
            .eq('id', existing.id);
        } else {
          await supabase
            .from('race_results')
            .insert({
              race_id: raceId,
              regatta_id: regattaId,
              team_id: teamId,
              finish_position: updates.finishPosition ?? null,
              points: updates.points,
              status: updates.status || 'OK',
              notes: updates.notes,
            });
        }

        // Also ensure race is marked finished in Supabase if needed
        await supabase
          .from('league_flights')
          .update({ status: 'finished' })
          .eq('id', raceId);
      } catch (err) {
        console.warn('Supabase adjustRaceResult error:', err);
      }
    }

    const existingMem = memoryResults.find(r => r.raceId === raceId && r.teamId === teamId);
    if (existingMem) {
      existingMem.points = updates.points;
      if (updates.finishPosition !== undefined) existingMem.finishPosition = updates.finishPosition;
      if (updates.status !== undefined) existingMem.status = updates.status;
      if (updates.notes !== undefined) existingMem.notes = updates.notes;
    } else {
      memoryResults.push({
        id: 'res-' + Math.random().toString(36).substring(2, 9),
        raceId,
        regattaId,
        teamId,
        finishPosition: updates.finishPosition ?? null,
        points: updates.points,
        status: updates.status || 'OK',
        notes: updates.notes,
      });
    }

    notifySubscribers();
  },

  // --------------------------------------------------------------------------
  // 5. PROTEST HEARING DESK
  // --------------------------------------------------------------------------
  async getProtests(regattaId: string): Promise<ProtestEntry[]> {
    if (!isMockEnabled && MOCK_REGATTA_IDS.has(regattaId)) {
      return [];
    }
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('protest_entries')
          .select('*')
          .eq('regatta_id', regattaId)
          .order('submitted_at', { ascending: false });

        if (error) throw error;
        if (data) {
          return data.map(mapProtestFromRow);
        }
      } catch (err) {
        console.warn(`Supabase getProtests(${regattaId}) error:`, err);
      }
    }
    initClientStorage();
    return memoryProtests.filter(p => p.regattaId === regattaId);
  },

  async addProtest(regattaId: string, protest: Omit<ProtestEntry, 'id' | 'regattaId' | 'submittedAt'>): Promise<ProtestEntry> {
    const id = 'prot-' + Math.random().toString(36).substring(2, 9);
    const newProtest: ProtestEntry = {
      ...protest,
      id,
      regattaId,
      submittedAt: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('protest_entries')
          .insert(mapProtestToRow(newProtest));

        if (error) throw error;
      } catch (err) {
        console.warn(`Supabase addProtest error:`, err);
      }
    }

    initClientStorage();
    memoryProtests.unshift(newProtest);
    notifySubscribers();
    return newProtest;
  },

  async updateProtest(protestId: string, updates: Partial<ProtestEntry>): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      try {
        const row = mapProtestToRow(updates);
        delete row.id;
        const { error } = await supabase
          .from('protest_entries')
          .update(row)
          .eq('id', protestId);

        if (error) throw error;

        if (updates.penaltyAwarded && updates.protestedTeamId) {
          const { data: prot } = await supabase
            .from('protest_entries')
            .select('*')
            .eq('id', protestId)
            .maybeSingle();

          if (prot) {
            const { data: flights } = await supabase
              .from('league_flights')
              .select('*')
              .eq('regatta_id', prot.regatta_id);

            const flightList: LeagueFlight[] = (flights || []).map(mapFlightFromRow);
            const targetRace = (prot.flight_id && flightList.find((f: LeagueFlight) => f.id === prot.flight_id)) ||
              flightList.find((f: LeagueFlight) => f.raceNumber === prot.race_number && (!prot.flight_number || f.flightNumber === prot.flight_number)) ||
              flightList.find((f: LeagueFlight) => f.raceNumber === prot.race_number) || flightList[0];

            if (targetRace) {
              await this.applyPenalty(targetRace.id, prot.regatta_id, updates.protestedTeamId, updates.penaltyAwarded);
            }
          }
        }
      } catch (err) {
        console.warn(`Supabase updateProtest error:`, err);
      }
    }

    initClientStorage();
    const prot = memoryProtests.find(p => p.id === protestId);
    if (prot) {
      Object.assign(prot, updates);
      if (updates.penaltyAwarded && updates.protestedTeamId) {
        const flights = memoryFlights.filter(f => f.regattaId === prot.regattaId);
        const targetRace = (prot.flightId && flights.find(f => f.id === prot.flightId)) ||
          flights.find(f => f.raceNumber === prot.raceNumber && (!prot.flightNumber || f.flightNumber === prot.flightNumber)) ||
          flights.find(f => f.raceNumber === prot.raceNumber) || flights[0];
        if (targetRace) {
          await this.applyPenalty(targetRace.id, prot.regattaId, updates.protestedTeamId, updates.penaltyAwarded);
        }
      }
    }

    notifySubscribers();
  },

  // --------------------------------------------------------------------------
  // 6. DOCUMENTS / NOTICE BOARD
  // --------------------------------------------------------------------------
  async getDocuments(regattaId: string): Promise<RegattaDocument[]> {
    if (!isMockEnabled && MOCK_REGATTA_IDS.has(regattaId)) {
      return [];
    }
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('regatta_documents')
          .select('*')
          .eq('regatta_id', regattaId)
          .order('published_at', { ascending: false });

        if (error) throw error;
        if (data) {
          return data.map(mapDocumentFromRow);
        }
      } catch (err) {
        console.warn(`Supabase getDocuments(${regattaId}) error:`, err);
      }
    }
    initClientStorage();
    return memoryDocuments.filter(d => d.regattaId === regattaId);
  },

  async addDocument(regattaId: string, doc: Omit<RegattaDocument, 'id' | 'regattaId' | 'publishedAt'>): Promise<RegattaDocument> {
    const newDoc: RegattaDocument = {
      ...doc,
      id: 'doc-' + Math.random().toString(36).substring(2, 9),
      regattaId,
      publishedAt: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('regatta_documents')
          .insert(mapDocumentToRow(newDoc));

        if (error) throw error;
      } catch (err) {
        console.warn(`Supabase addDocument error:`, err);
      }
    }

    initClientStorage();
    memoryDocuments.unshift(newDoc);
    notifySubscribers();
    return newDoc;
  },

  async deleteDocument(docId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('regatta_documents')
          .delete()
          .eq('id', docId);

        if (error) throw error;
      } catch (err) {
        console.warn(`Supabase deleteDocument error:`, err);
      }
    }

    initClientStorage();
    memoryDocuments = memoryDocuments.filter(d => d.id !== docId);
    notifySubscribers();
  },

  // --------------------------------------------------------------------------
  // RESET DEMO DATA
  // --------------------------------------------------------------------------
  async resetDemoData() {
    if (typeof window !== 'undefined') {
      localStorage.clear();
    }
    if (isMockEnabled) {
      memoryRegattas = [...MOCK_REGATTAS];
      memoryRegistrations = [...MOCK_REGISTRATIONS];
      memoryFlights = [...MOCK_FLIGHTS];
      memoryResults = [...MOCK_RESULTS];
      memoryDocuments = [...MOCK_DOCUMENTS];
      memoryProtests = [...MOCK_PROTESTS];
    } else {
      memoryRegattas = [];
      memoryRegistrations = [];
      memoryFlights = [];
      memoryResults = [];
      memoryDocuments = [];
      memoryProtests = [];
    }

    notifySubscribers();
  }
};
