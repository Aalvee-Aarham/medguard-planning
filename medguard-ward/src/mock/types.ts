// Data types for the Ward app (PLAN.md section 9). Every record carries who made it and when.
export type ISO = string
export type Lang = 'en' | 'bn'

export type StaffRole = 'nurse' | 'doctor' | 'manager' | 'desk'
/** Permission tier used by can() (PLAN.md section 8). An intern is role doctor + tier intern. */
export type RoleKey = 'staffNurse' | 'seniorNurse' | 'doctor' | 'intern' | 'manager' | 'desk'

export interface Staff {
  id: string
  name: string
  /** "Nurse Rina", "Dr. Karim": how the app names them in labels */
  short: string
  role: StaffRole
  isSenior?: boolean
  tier?: 'consultant' | 'mo' | 'intern'
  supervisor?: string
  dutyDoctor?: boolean
  wards: string[]
  beds?: number[]
  phone: string
}

export interface Ward {
  id: string
  name: string
  hospital: string
  cameras: { id: string; from: number; to: number }[]
}

export type BedStatus = 'occupied' | 'ready' | 'cleaning' | 'out'
export interface Bed {
  id: string
  wardId: string
  number: number
  status: BedStatus
  patientId?: string
}

export interface Allergy {
  name: string
  reaction?: string
}

export interface RecordItem {
  id: string
  kind: 'condition' | 'medicine' | 'test' | 'allergy' | 'visit'
  title: string
  detail?: string
  date: ISO
  source: string
}

export interface Patient {
  id: string
  name: string
  age: number
  sex: 'F' | 'M'
  bedId: string
  /** undefined = allergies not recorded yet (shown as a warning, never blank) */
  allergies?: Allergy[]
  diagnosis: string
  fallRisk: 'high' | 'medium' | 'low'
  priority: 'critical' | 'high' | 'routine'
  attending: string
  admittedAt: ISO
  status: 'admitted' | 'discharged'
  access: 'qr' | 'emergency' | 'new'
  newResults?: boolean
  record: RecordItem[]
  createdBy: string
  createdAt: ISO
}

export type OrderStatus = 'awaiting' | 'active' | 'held' | 'stopped' | 'rejected'
export type Freq = 'once' | 'twice' | 'thrice' | 'four' | 'night' | 'prn'
export interface MedOrder {
  id: string
  patientId: string
  drug: string
  brand?: string
  dose: string
  unit: string
  route: string
  freq: Freq
  times: string[]
  days?: number
  instructions?: string
  status: OrderStatus
  source: 'ai' | 'nurse' | 'doctor' | 'intern'
  requestId?: string
  docId?: string
  /** line of that original (index into Doc.lines) */
  line?: number
  /** AI confidence per field, 0..1. Below 0.75 is highlighted. */
  confidence?: Partial<Record<'drug' | 'dose' | 'freq', number>>
  createdBy: string
  createdAt: ISO
  decidedBy?: string
  decidedAt?: ISO
  reason?: string
}

export type DoseStatus = 'due' | 'given' | 'late' | 'notGiven' | 'held' | 'missed'
export interface Dose {
  id: string
  orderId: string
  patientId: string
  due: ISO
  status: DoseStatus
  by?: string
  at?: ISO
  reason?: string
  cameraVisitAt?: ISO
}

export interface Vital {
  id: string
  patientId: string
  at: ISO
  by: string
  source: 'typed' | 'voice'
  bpSys?: number
  bpDia?: number
  pulse?: number
  temp?: number
  spo2?: number
  rr?: number
  sugar?: number
}

export interface AiFieldT {
  /** line of the original (index into Doc.lines) this value was read from; only this mapping is ever highlighted */
  line?: number
  key: string
  label: string
  value: string
  confidence: number
  confirmedBy?: string
  confirmedAt?: ISO
}

export interface Doc {
  id: string
  patientId: string
  kind: 'prescription' | 'test' | 'imaging' | 'discharge'
  title: string
  pages: number
  /** lines drawn on the mock "photo" of the original */
  lines: string[]
  fields: AiFieldT[]
  createdBy: string
  createdAt: ISO
}

export interface Note {
  id: string
  patientId: string
  kind: 'doctor' | 'nursing' | 'voice'
  text: string
  by: string
  at: ISO
}

export type Tier = 'critical' | 'high' | 'normal'
export type AlertKind = 'fall' | 'overdue' | 'result' | 'vital' | 'approval' | 'bed' | 'urgency' | 'handover' | 'shift' | 'conflict' | 'stop'
export interface Alert {
  id: string
  tier: Tier
  kind: AlertKind
  /** English text is the i18n key; values go in vars (drug names are never translated) */
  title: string
  body?: string
  vars?: Record<string, string | number>
  patientId?: string
  bedId?: string
  doseId?: string
  at: ISO
  /** who receives it; staff ids get it directly */
  to: (RoleKey | string)[]
  ackBy?: string
  ackAt?: ISO
  goingBy?: string
  goingAt?: ISO
  escalatedAt?: ISO
  closedAt?: ISO
  outcome?: 'none' | 'injury' | 'false'
  outcomeNote?: string
}

export type ShiftKind = 'morning' | 'evening' | 'night'
export interface Shift {
  id: string
  staffId: string
  date: string
  kind: ShiftKind
  published: boolean
}

export interface Swap {
  id: string
  from: string
  to: string
  shiftId: string
  reason: string
  status: 'pending' | 'approved' | 'declined'
  at: ISO
  decidedBy?: string
  decisionReason?: string
}

export interface Handover {
  id: string
  from: string
  to: string
  at: ISO
  note: string
  pendingDoses: number
  admissions: number
  openAlerts: number
  ackAt?: ISO
}

export interface QueueEntry {
  id: string
  name: string
  age: number
  sex: 'F' | 'M'
  reason: string
  priority: 'emergency' | 'urgent' | 'routine'
  addedAt: ISO
  addedBy: string
  urgency?: { reason: string; at: ISO; status: 'pending' | 'raised' | 'declined'; decisionReason?: string }
}

export interface PendingAction {
  id: string
  label: string
  at: ISO
  by: string
  kind?: 'dose'
  target?: string
}

export interface ConflictVersion {
  by: string
  at: ISO
  status: DoseStatus
}
export interface Conflict {
  id: string
  doseId: string
  local: ConflictVersion
  server: ConflictVersion
  createdAt: ISO
  resolved?: { choice: 'local' | 'server'; reason: string; by: string; at: ISO }
}

export interface Audit {
  id: string
  action: string
  target: string
  by: string
  at: ISO
}

export interface SimilarCase {
  id: string
  summary: string
  match: string
  outcome: string
}
