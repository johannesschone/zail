export type RegattaType = 'fleet' | 'yardstick' | 'league' | 'classic';
export type RegattaStatus = 'upcoming' | 'live' | 'completed' | 'cancelled';
export type FlightStatus = 'pending' | 'running' | 'finished' | 'abandoned';
export type PenaltyStatus = 'OK' | 'OCS' | 'RET' | 'STP' | 'DNF' | 'DSQ' | 'DNS' | 'BFD' | 'UFD' | 'DNC' | 'RDG';
export type CheckInStatus = 'registered' | 'paid' | 'checked_in';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'race_officer' | 'club_admin' | 'sailor';
  club: string;
  clubShort: string;
  avatarUrl?: string;
}

export interface RegattaCoordinates {
  lat: number;
  lon: number;
  zoom: number;
}

export interface DiscardRule {
  racesForFirstDiscard: number; // e.g. 4
  racesForSecondDiscard: number; // e.g. 8
  enabled: boolean;
}

export interface ClassCourseSettings {
  courseType?: 'windward_leeward' | 'triangle' | 'trapezoid' | 'coastal' | 'custom';
  courseLengthNm?: number;
  laps?: number;
  gateType?: 'gate' | 'single';
}

export interface BoatClassConfig {
  id?: string;
  name: string;
  entryFeeEur?: number;
  discardRule?: DiscardRule;
  usesTracking?: boolean;
  crewSize?: number;
  totalRacesPlanned?: number;
  courseSettings?: ClassCourseSettings;
}

export interface FlagpoleState {
  topFlag?: string; // Left/Starboard top flag: 'AP', 'D', 'N', 'Y', 'L', 'P', 'I', 'Z', 'U', 'BLACK', '3', '2', '1', or 'CUSTOM:TEXT'
  bottomFlag?: string; // Left/Starboard bottom flag: '1', '2', '3', 'H', 'A', or 'CUSTOM:TEXT'
  rightTopFlag?: string; // Right/Port top flag (e.g. 'P' alongside class flag during start sequence)
  rightBottomFlag?: string; // Right/Port bottom flag
  raisedAt?: string; // ISO date string
  description?: string; // e.g. "Start verschoben: 1 Hupsignal beim Niederholen"
  soundSignal?: string; // e.g. "2 Hupsignale"
  participantNotice?: string; // Custom instruction / note for participants
  activeRaceNumber?: number; // Currently counting down or active race number
  activeFlightNumber?: number; // Currently counting down or active flight number (league)
  activeFlightId?: string; // Exact flight/race ID for disambiguation across flights
  activeClassName?: string; // Currently active/starting boat class (for multi-class regattas)
  countdownSeconds?: number;
  countdownTargetTime?: string; // ISO date string when countdown hits 0
  isStartSequence?: boolean;
  sequencePreset?: '5min' | '3min' | '1min' | 'custom'; // Used for zero-delay local flag transitions
  raceStartedAt?: string; // ISO date string when start signal (0:00) fired; stopwatch counts up until finished/AP/reset
}

export interface Regatta {
  id: string;
  name: string;
  type: RegattaType;
  boatClass: string;
  location: string;
  address?: string; // Full street address / venue details
  organizerId: string;
  organizerName: string;
  organizerClub?: string;
  accessPin?: string;
  startDate: string;
  endDate: string;
  registrationOpensAt?: string; // Date when registration opens
  registrationDeadline?: string; // ISO date string when registration closes
  status: RegattaStatus;
  usesTracking: boolean;
  scoringSystem?: 'low-point' | 'yardstick' | 'league';
  discardRule?: DiscardRule;
  entryFeeEur?: number;
  classes?: BoatClassConfig[];
  totalRacesPlanned?: number;
  allowProtests?: boolean; // When false, competitors cannot submit protests online
  courseType?: 'windward_leeward' | 'triangle' | 'trapezoid' | 'coastal' | 'custom';
  courseLengthNm?: number;
  laps?: number;
  gateType?: 'gate' | 'single';
  currentRaceInfo?: {
    activeRaceNumber: number;
    activeFlightNumber?: number;
    activeFlightId?: string;
    activeClassName?: string;
    totalRacesPlanned: number;
    totalFlightsPlanned?: number;
    windSpeedKnots?: number;
    windDirectionDegrees?: number;
    windUpdatedAt?: string; // ISO date timestamp of last wind broadcast
    statusNote?: string;
    courseType?: string;
    courseLengthNm?: number;
    laps?: number;
    courseConfigured?: boolean;
    flagpole?: FlagpoleState;
    flagpolesByClass?: { [className: string]: FlagpoleState };
    liveRacesByClass?: { [className: string]: { raceNumber: number; flightId?: string; flightNumber?: number } };
    imageUrl?: string;
    address?: string;
    registrationOpensAt?: string;
    classes?: BoatClassConfig[];
  };
  description?: string;
  imageUrl?: string;
  paymentInfo?: string; // IBAN, bank transfer details shown at registration
  coordinates: RegattaCoordinates;
  fleetSize: number;
  boatsPerRace: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Registration {
  id: string;
  regattaId: string;
  teamName?: string;
  skipperName: string;
  club: string;
  clubShort: string;
  sailNumber?: string;
  boatClass: string;
  yardstick?: number; // e.g. 114 for Folkeboot, 93 for J/70
  checkInStatus?: CheckInStatus;
  contactEmail?: string;
  contactPhone?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  contactInfo?: string; // Additional contact / emergency info
  competitorPin?: string; // 4-digit PIN for protest verification
  crewMembers: string[];
  colorHex: string;
  createdAt?: string;
}

export interface FlightMapping {
  boatNumber: number;
  teamId: string;
  teamName: string;
  clubShort: string;
  isNoShow?: boolean;
}

export interface LeagueFlight {
  id: string;
  regattaId: string;
  flightNumber: number;
  raceNumber: number;
  boatClass?: string;
  status: FlightStatus;
  startTime?: string;
  endTime?: string;
  mappings: FlightMapping[];
  windSpeedKnots?: number;
  windDirectionDegrees?: number;
}

export interface RaceResult {
  id: string;
  raceId: string;
  regattaId: string;
  teamId: string;
  finishPosition: number | null;
  points: number;
  status: PenaltyStatus;
  notes?: string;
  // Yardstick specific fields
  elapsedSeconds?: number;
  correctedSeconds?: number;
  finishTimeStr?: string;
  isDiscarded?: boolean;
}

export interface ProtestEntry {
  id: string;
  regattaId: string;
  raceNumber: number;
  flightId?: string;
  flightNumber?: number;
  initiatorTeamId: string;
  initiatorTeamName: string;
  initiatorSailNo: string;
  protestedTeamId?: string;
  protestedTeamName?: string;
  protestedSailNo?: string;
  ruleViolated: string; // e.g. "Regel 10 (Backbord vor Steuerbord)", "Regel 18 (Bahnmarken-Raum)"
  incidentTime: string;
  description: string;
  witnesses?: string;
  hearingTime?: string;
  hearingLocation?: string;
  status: 'pending' | 'scheduled' | 'decided' | 'dismissed';
  decision?: string; // e.g. "Protest stattgegeben: DSQ für GER 219100"
  penaltyAwarded?: PenaltyStatus;
  submittedAt: string;
}

export interface TrackPoint {
  id?: string | number;
  raceId: string;
  teamId: string;
  boatNumber: number;
  teamName: string;
  clubShort: string;
  colorHex: string;
  lat: number;
  lon: number;
  speedKnots: number;
  heading: number;
  timestamp: string; // ISO String
  penaltyStatus?: PenaltyStatus;
  distanceToMarkMeters?: number;
  currentLeg?: string; // 'start', 'upwind', 'spreader', 'downwind', 'gate', 'finish'
}

export interface RegattaDocument {
  id: string;
  regattaId: string;
  title: string;
  category: 'Notice' | 'NOR' | 'SI' | 'Amendments' | 'Jury Dec' | 'Course Info' | string;
  fileUrl: string;
  fileType: string;
  fileSizeKb: number;
  publishedAt: string;
}

export interface MarkPosition {
  name: string;
  type: 'start_pin' | 'start_committee' | 'windward' | 'spreader' | 'gate_left' | 'gate_right' | 'finish_pin' | 'finish_committee';
  lat: number;
  lon: number;
  color?: string;
}

export interface RaceCourse {
  name: string;
  windDirection: number; // in degrees (e.g. 45 = NE)
  windSpeedKnots: number;
  marks: MarkPosition[];
}

export interface OverallTeamStanding {
  rank: number;
  teamId: string;
  teamName: string;
  skipperName?: string;
  sailNumber?: string;
  boatClass?: string;
  yardstick?: number;
  club: string;
  clubShort: string;
  colorHex: string;
  totalPoints: number; // Brutto
  netPoints: number; // Netto (after discards)
  racesSailed: number;
  firstPlaces: number;
  secondPlaces: number;
  thirdPlaces: number;
  scoresByRace: {
    [raceKey: string]: {
      points: number;
      status: PenaltyStatus;
      position: number | null;
      isDiscarded?: boolean;
      elapsedSeconds?: number;
      correctedSeconds?: number;
      finishTimeStr?: string;
    };
  };
}

