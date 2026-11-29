// Types for the mock data. More are added as later steps need them (see PLAN.md section 8).

export type Role = 'manager' | 'desk' | 'manager-senior';

export interface User {
  id: string;
  name: string;
  role: Role;
}

export interface Ward {
  id: string;
  name: string;
  hospital: string;
  beds: number;
  /** Fixed numbers for wards without live mock data (only Neuro Ward B is live). */
  mockFreeBeds?: number;
  mockOpenAlerts?: number;
}

export type BedStatus = 'occupied' | 'ready' | 'cleaning' | 'reserved' | 'oos';

export interface Bed {
  id: number;
  status: BedStatus;
  /** When the bed entered its current status (ISO time). */
  since: string;
  cameraId: string;
  patientId?: string;
  /** Name of the queue patient the bed is held for (status "reserved"). */
  reservedFor?: string;
}

export interface Camera {
  id: string;
  /** Beds this camera covers; empty for corridor and station cameras. */
  beds: number[];
  online: boolean;
  offlineSince?: string;
}

/** Something the camera AI saw. Wording stays honest: a visit is "seen by camera", never "dose verified". */
export interface CameraEvent {
  id: string;
  cameraId: string;
  bedId: number;
  kind: 'fall' | 'visit';
  at: string;
  staff?: string;
  /** Seconds until a nurse reached the bed (falls). */
  responseSecs?: number;
}

export type BedEventKind = 'admitted' | 'discharged' | 'cleaningStart' | 'cleaningDone' | 'markedReady' | 'oos' | 'reserved';

/** One line in a bed's history (D7). Cleaning events also form its cleaning log. */
export interface BedEvent {
  id: string;
  bedId: number;
  at: string;
  kind: BedEventKind;
  by: string;
  patient?: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  sex: 'F' | 'M';
  bedId?: number;
  allergies: string[];
  fallRisk: 'high' | 'medium' | 'low';
  summary: string;
}

export interface Staff {
  id: string;
  name: string;
  role: 'nurse' | 'senior' | 'doctor';
  beds: number[];
  openTasks: number;
  overdue: number;
}

/** M = Morning 8 AM–2 PM, E = Evening 2 PM–10 PM, N = Night 10 PM–8 AM. */
export type ShiftCode = 'M' | 'E' | 'N' | 'off';

export interface ShiftPlan {
  weekStart: string;
  /** Nurse ID → 7 days, Monday first. */
  cells: Record<string, ShiftCode[]>;
  status: 'draft' | 'published';
  aiProposed: boolean;
  publishedAt?: string;
  publishedBy?: string;
  note?: string;
  /** Edited after it was published: needs publishing again. */
  changedSincePublish?: boolean;
}

export interface SwapRequest {
  id: string;
  fromId: string;
  toId: string;
  /** Day of the plan week, 0 = Monday. */
  day: number;
  reason: string;
  at: string;
  status: 'open' | 'approved' | 'declined';
  answer?: string;
  by?: string;
}

export type IncidentStep = 'sent' | 'escalated' | 'acknowledged' | 'resolved';

/** A fall or a missed dose, with its alarm timeline (D16, D17). */
export interface Incident {
  id: string;
  kind: 'fall' | 'missed';
  bedId: number;
  patient: string;
  at: string;
  status: 'open' | 'resolved';
  /** Seconds from alarm to the first person acknowledging it. */
  responseSecs?: number;
  drug?: string;
  timeline: { step: IncidentStep; at: string; by?: string; note?: string }[];
  /** Translation key of the outcome, e.g. "outcome.noInjury". */
  outcome?: string;
  notes?: string;
  /** The nurse's alarm went unanswered, so it reached the ward manager full screen. */
  managerAlarm?: boolean;
}

export type AlertTier = 'critical' | 'high' | 'normal';
export type AlertKind = 'fall' | 'overdue' | 'visit' | 'bed' | 'request' | 'camera' | 'approval' | 'test';

/** Text stored as a translation key + values, so it switches language. Drug and person names stay as written. */
export interface Msg {
  key: string;
  vars?: Record<string, string | number>;
}

export interface Alert {
  id: string;
  tier: AlertTier;
  kind: AlertKind;
  title: Msg;
  detail: Msg;
  bedId?: number;
  at: string;
  acknowledged: boolean;
  acknowledgedBy?: string;
}

export type Priority = 'P1' | 'P2' | 'P3';

export type QueueSource = 'emergency' | 'opd' | 'referral';
export type BedType = 'General' | 'ICU';

export interface UrgencyRequest {
  reason: string;
  at: string;
  status: 'open' | 'raised' | 'declined';
  /** What the patient sees in their Health Profile app. */
  answer?: string;
  answeredBy?: string;
}

export interface QueueEntry {
  id: string;
  name: string;
  phone?: string;
  age?: number;
  priority: Priority;
  source: QueueSource;
  bookedAt: string;
  bedType: BedType;
  urgencyRequest?: UrgencyRequest;
  /** Manager override: extra points with the reason, shown in "Why here?". */
  override?: { points: number; reason: string; by: string };
}

export interface AuditEntry {
  id: string;
  at: string;
  by: string;
  action: string;
  reason: string;
}

/** A medicine the patient is already on (approved). Read-only in the dashboard. */
export interface ActiveMed {
  drug: string;
  dose: string;
  route: string;
  /** Times of day, "08:00". */
  times: string[];
}

export type LineStatus = 'pending' | 'approved' | 'rejected';

/** One medicine line read by the AI from a prescription photo, or typed by a nurse (W33, W34). */
export interface MedLine {
  id: string;
  drug: string;
  dose: string;
  route: string;
  /** How often, as written: "Once daily", "3 times daily". */
  frequency: string;
  times: string[];
  /** AI reading confidence 0..1; below 0.75 the line is marked "check against the image". Absent for typed lines. */
  confidence?: number;
  /** What the prescription really says, when the AI misread it (mock only: drawn on the image). */
  asWritten?: string;
  status: LineStatus;
  decidedBy?: string;
  decidedAt?: string;
  /** Why it was rejected, approved despite a warning, or edited. */
  reason?: string;
  /** Set when the approver corrected the AI reading; keeps what was read. */
  editedFrom?: string;
}

export interface MedOrder {
  id: string;
  patientId: string;
  bedId: number;
  /** Photo of a paper prescription (AI-read) or typed by a nurse in the Ward app. */
  source: 'photo' | 'typed';
  prescriber: string;
  submittedBy: string;
  submittedAt: string;
  lines: MedLine[];
}
