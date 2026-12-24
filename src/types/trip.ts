export type Lang = 'en' | 'gu' | 'hi';

export interface LocalizedText {
  en: string;
  gu: string;
  hi?: string;
}

export type DriverId = 'me' | 'fil';

export type StopKind = 'departure' | 'break' | 'sightseeing' | 'temple' | 'cng' | 'stay' | 'arrival';

export type CngZoneStatus = 'reliable' | 'caution' | 'desert_no_cng';

export interface TripStop {
  id: string;
  time: string;
  durationLabel: LocalizedText;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  kind: StopKind;
  distanceFromPrevKm: number;
  driveMinutes?: number;
  breakMinutes?: number;
  defaultDriver?: DriverId;
  hasCng?: boolean;
  cngNote?: LocalizedText;
  toddlerTip: LocalizedText;
  elderTip?: LocalizedText;
  mapsQuery: string;
  mapCoord: { x: number; y: number };
  isCustom?: boolean;
  addedAt?: string;
}

export interface CustomTripStop extends TripStop {
  dayNumber: number;
  isCustom: true;
  addedAt: string;
}

export interface CrossedStopRecord {
  crossedAt: string;
}

export type GalleryMediaType = 'photo' | 'video';

export interface GalleryMediaItem {
  id: string;
  filename: string;
  url: string;
  mediaType: GalleryMediaType;
  mimeType: string;
  sizeBytes: number;
  dayNumber: number;
  stopId: string;
  caption: string;
  createdAt: string;
}

export interface TripDay {
  dayNumber: number;
  dateShort: LocalizedText;
  dateFull: LocalizedText;
  title: LocalizedText;
  tagline: LocalizedText;
  routeSummary: LocalizedText;
  totalKm: number;
  pureDriveHours: number;
  totalBreakMinutes: number;
  focusLabel: LocalizedText;
  stayBase: LocalizedText;
  stayStatus: 'confirmed' | 'book' | 'home';
  cngStatus: CngZoneStatus;
  cngBannerText: LocalizedText;
  heroImage: string;
  heroCaption: LocalizedText;
  highlightNote: LocalizedText;
  stops: TripStop[];
}

export type CrewRoleId = 'me' | 'wife' | 'toddler' | 'fil' | 'mil';

export interface CrewMember {
  id: CrewRoleId;
  name: LocalizedText;
  roleTitle: LocalizedText;
  seatLabel: LocalizedText;
  tagline: LocalizedText;
  superpower: LocalizedText;
  roadTip: LocalizedText;
  accentColor: string;
}

export interface CngStation {
  id: string;
  name: LocalizedText;
  corridor: LocalizedText;
  dayTags: number[];
  kmMarker: LocalizedText;
  reliability: CngZoneStatus;
  actionTip: LocalizedText;
  mapsQuery: string;
}

export interface ToddlerActivity {
  id: string;
  mode: 'in_car' | 'tea_break';
  title: LocalizedText;
  duration: LocalizedText;
  description: LocalizedText;
  bestForDay: LocalizedText;
}

export type ChecklistCategory = 'toddler' | 'car_cng' | 'elders' | 'clothes_temple';

export interface ChecklistItem {
  id: string;
  category: ChecklistCategory;
  label: LocalizedText;
  note?: LocalizedText;
  isCustom?: boolean;
}

// --- Vehicle & Schedule Customization + Post-Trip Reviews ---

export type VehicleFuelType = 'cng_petrol' | 'petrol' | 'diesel' | 'ev';

export interface VehicleProfile {
  id: string;
  name: string;
  fuelType: VehicleFuelType;
  seats: number;
  bootLiters: number;
  cngMileage: number; // km/kg (used when fuelType === 'cng_petrol')
  liquidMileage: number; // km/L for petrol/diesel, or km/kWh for EV
  usableCngKg: number; // usable CNG per fill
  tankCapacity: number; // Liters (petrol/diesel) or kWh (EV)
  defaultCngSharePct: number; // 0-100
  luggageNote: string;
  isCustom?: boolean;
}

export interface DayScheduleOverride {
  dateShort?: string;
  title?: string;
  stayBase?: string;
  stayStatus?: 'confirmed' | 'book' | 'home';
  totalKm?: number;
}

export interface StopScheduleOverride {
  time?: string;
  title?: string;
  subtitle?: string;
  durationLabel?: string;
  kind?: StopKind;
}

export type JourneyWeatherTrigger =
  | 'journey_start'
  | 'stop_crossed'
  | 'auto_interval'
  | 'manual'
  | 'journey_end';

export interface WeatherTempReadingStop {
  stopId: string;
  stopName: string;
  tempCelsius: number;
  apparentCelsius: number;
  weatherCode: number;
  humidity?: number;
  windSpeed?: number;
}

export interface JourneyWeatherSnapshot {
  id: string;
  recordedAt: string;
  trigger: JourneyWeatherTrigger;
  dayNumber?: number;
  stopId?: string;
  provider?: 'openweather' | 'openmeteo';
  readings: Record<string, WeatherTempReadingStop>;
}

export interface JourneyStatus {
  isStarted?: boolean;
  startedAt?: string;
  isFinished: boolean;
  finishedAt?: string;
  overallRating?: number; // 1-5
  actualKm?: number;
  actualFuelSpend?: number;
  favoriteHighlight?: string;
  closingNote?: string;
}

export interface ToddlerRoutineConfig {
  enabled: boolean;
  morningMilkTime: string; // HH:MM 24h e.g. '07:00'
  lunchTime: string; // HH:MM 24h e.g. '12:00'
  napStartTime: string; // HH:MM 24h e.g. '13:45'
  napDurationMin: number; // e.g. 90
  eveningSnackTime: string; // HH:MM 24h e.g. '17:00'
  dinnerTime: string; // HH:MM 24h e.g. '19:45'
}

export type CustomBreakCategory = 'break' | 'halt';

export interface CustomBreakPreset {
  id: string;
  label: string;
  minutes: number;
  category: CustomBreakCategory;
}

export type RoadTripActivityMode = 'tea_break' | 'halt' | 'in_car';

export interface CustomRoadTripActivity {
  id: string;
  mode: RoadTripActivityMode;
  title: string;
  durationMinutes: number;
  description: string;
  bestForDay: string;
  createdAt: string;
}

export interface DriverShiftEntry {
  id: string;
  driver: DriverId;
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  stopLabel?: string;
  note?: string;
}

export interface DriverShiftState {
  activeDriver: DriverId;
  shiftStartedAt?: string;
  lastBreakAt?: string;
  logs: DriverShiftEntry[];
}

export interface CngRefillState {
  lastRefilledAt?: string;
  lastStationName?: string;
  crossedCountAtFill?: number;
  manualRemainingKm?: number;
}

export type LivePulseMode = 'cruising' | 'break' | 'darshan' | 'settled';

export interface LiveTripPulseState {
  mode: LivePulseMode;
  dayNumber?: number;
  stopId?: string;
  stopTitle?: string;
  note?: string;
  updatedAt: string;
  updatedBy?: string;
}

export type ElderNudgeKind =
  | 'tea_rest'
  | 'washroom'
  | 'water_stretch'
  | 'slow_down'
  | 'all_good';

export type ElderNudgeStatus = 'active' | 'acknowledged' | 'resolved';

export interface ElderComfortNudge {
  id: string;
  kind: ElderNudgeKind;
  senderRole: 'nana_nani' | 'dada_dadi' | 'fil' | 'mil' | 'elders';
  senderLabel?: string;
  note?: string;
  dayNumber?: number;
  stopId?: string;
  stopTitle?: string;
  status: ElderNudgeStatus;
  createdAt: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  driverReply?: string;
  etaMinutes?: number;
  resolvedAt?: string;
}

export interface ElderComfortState {
  currentNudge?: ElderComfortNudge;
  recentNudges: ElderComfortNudge[];
}

export type SignalRiskLevel = 'good' | 'patchy' | 'dead_zone';

export interface CachedDayBriefStop {
  id: string;
  time: string;
  title: string;
  mapsQuery: string;
  hasCng?: boolean;
}

export interface CachedDayBrief {
  dayNumber: number;
  cachedAt: string;
  totalStops: number;
  totalKm: number;
  stayBase: string;
  sunsetTargetTime: string;
  sunsetLocation: string;
  cngAdvisory: string;
  signalRisk: SignalRiskLevel;
  offlineNote?: string;
  stopsDigest: CachedDayBriefStop[];
}

export interface PacePlannerSettings {
  departureShiftByDay: Record<number, number>;
  sunsetAlertThresholdMin: number;
}

export type TripStatus = 'planning' | 'active' | 'completed';
export type TripPresetKind = 'kutch' | 'blank' | 'weekend' | 'hills' | 'coastal';

export interface TripMeta {
  id: string;
  title: string;
  destination: string;
  origin: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: TripStatus;
  preset: TripPresetKind;
  crewSummary: string;
  vehicleSummary?: string;
  notesSummary?: string;
  updatedAt: string;
}

export type UpcomingPostVisibility = 'community' | 'private';
export type UpcomingRsvpStatus = 'going' | 'interested' | 'maybe';

export interface UpcomingTripPost {
  id: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL?: string;
  title: string;
  destination: string;
  origin?: string;
  startDate?: string;
  endDate?: string;
  durationDays: number;
  estimatedBudget?: string;
  summary: string;
  highlights: string[];
  openToJoin: boolean;
  visibility: UpcomingPostVisibility;
  linkedTripId?: string;
  rsvpGoingCount?: number;
  rsvpInterestedCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface UpcomingPostRsvp {
  uid: string;
  postId: string;
  userName: string;
  status: UpcomingRsvpStatus;
  note?: string;
  updatedAt: string;
}

export interface TripConfig {
  meta?: Partial<TripMeta>;
  customBaseDays?: TripDay[];
  removedDayNumbers?: number[];
  vehicle?: VehicleProfile;
  dayOverrides: Record<number, DayScheduleOverride>;
  stopOverrides: Record<string, StopScheduleOverride>;
  hiddenStopIds: string[];
  stopOrderByDay: Record<number, string[]>;
  journeyStatus: JourneyStatus;
  weatherLog?: JourneyWeatherSnapshot[];
  toddlerRoutine?: ToddlerRoutineConfig;
  customBreaks?: CustomBreakPreset[];
  customActivities?: CustomRoadTripActivity[];
  driverShift?: DriverShiftState;
  cngRefill?: CngRefillState;
  liveStatus?: LiveTripPulseState;
  elderComfort?: ElderComfortState;
  paceSettings?: PacePlannerSettings;
  cachedDayBriefs?: Record<number, CachedDayBrief>;
  tastedDishIds?: string[];
  dailyHighlights?: Record<number, string>;
  preflightChecks?: Record<string, boolean>;
}

export type ReviewCategory = 'place' | 'road' | 'food' | 'stay' | 'family';
export type ReviewVerdict = 'must_do' | 'worth_it' | 'skip';

export interface TripReviewItem {
  id: string;
  category: ReviewCategory;
  title: string;
  content: string;
  rating: number; // 1-5
  author: string;
  verdict: ReviewVerdict;
  dayNumber?: number;
  stopId?: string;
  createdAt: string;
}

export type ExpenseCategory = 'cng' | 'petrol' | 'toll' | 'food' | 'stay' | 'tickets' | 'other';
export type ExpensePayer = 'me' | 'wife' | 'fil' | 'mil' | 'shared';

export interface TripExpenseItem {
  id: string;
  category: ExpenseCategory;
  amount: number;
  title: string;
  dayNumber: number;
  paidBy: ExpensePayer;
  stopLabel?: string;
  cngKg?: number;
  odometerKm?: number;
  createdAt: string;
}


