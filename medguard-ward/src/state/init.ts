import { makeSeed, WARD_ID } from '../mock/seed'
import type { AiFieldT, Allergy, Audit, Conflict, Freq, Lang, PendingAction } from '../mock/types'

export const VERSION = 1

export interface DraftLine {
  id: string
  drug: string
  brand?: string
  dose: string
  unit: string
  route: string
  freq: Freq
  confidence: Partial<Record<'drug' | 'dose' | 'freq', number>>
  confirmed?: boolean
  decision?: 'approved' | 'rejected'
  reason?: string
}

/** Admission wizard draft (W24–W31). Nothing reaches the ward until W31 commits it. */
export interface AdmitDraft {
  bedId?: string
  queueId?: string
  mode?: 'qr' | 'emergency' | 'new'
  patient?: { id: string; name: string; age: number; sex: 'F' | 'M'; allergies?: Allergy[]; diagnosis: string }
  emergencyReason?: string
  pages: string[]
  page: string[]
  fields: AiFieldT[]
  lines: DraftLine[]
  medDecision?: 'approved' | 'sent'
  consent?: { by: 'patient' | 'guardian'; guardian?: string; method: 'signature' | 'thumb'; camera: boolean; data: boolean; at: string }
  done?: { patientId: string }
}

export interface DischargeDraft {
  summary: string
  signedBy?: string
  signedAt?: string
  meds: Record<string, { include: boolean; days: number }>
  sendToProfile: boolean
}

export interface Dev {
  offline: boolean
  serverDown: boolean
  forceErrors: boolean
  denyPermission: boolean
  forcedUpdate: boolean
  maintenance: boolean
  conflictArmed: boolean
}

export interface AppState extends ReturnType<typeof makeSeed> {
  v: number
  savedAt: string
  device: { connected: boolean; code?: string; kind: 'personal' | 'shared' }
  settings: { lang: Lang; langChosen: boolean; textSize: number; biometric: boolean; autoLockMin?: number; sound: boolean; notif: Record<string, boolean> }
  session: { userId?: string; locked: boolean; wardId: string; pins: Record<string, string>; recent: string[]; pendingPhone?: string; shiftStarted: Record<string, boolean>; photos: Record<string, string>; similarOk?: boolean }
  pending: PendingAction[]
  conflicts: Conflict[]
  audit: Audit[]
  lastSynced: string
  admit: AdmitDraft
  discharge: Record<string, DischargeDraft>
  dev: Dev
}

// Demo: staff who have used this shared device before, with PIN 123456 (Dev panel can switch anyone in)
const DEMO_RECENT = ['s-rina', 's-karim', 's-shahana', 's-poly', 's-joba', 's-tanvir', 's-habib']

export function initial(now = Date.now()): AppState {
  return {
    ...makeSeed(now),
    v: VERSION,
    savedAt: new Date(now).toISOString(),
    device: { connected: false, kind: 'shared' },
    settings: { lang: 'en', langChosen: false, textSize: 1, biometric: true, sound: true, notif: { overdue: true, results: true, approvals: true, handover: true, shifts: true, beds: true, conflicts: true } },
    session: { locked: false, wardId: WARD_ID, pins: Object.fromEntries(DEMO_RECENT.map((id) => [id, '123456'])), recent: DEMO_RECENT, shiftStarted: {}, photos: {} },
    pending: [],
    conflicts: [],
    audit: [],
    lastSynced: new Date(now).toISOString(),
    admit: { pages: [], page: [], fields: [], lines: [] },
    discharge: {},
    dev: { offline: false, serverDown: false, forceErrors: false, denyPermission: false, forcedUpdate: false, maintenance: false, conflictArmed: false },
  }
}

