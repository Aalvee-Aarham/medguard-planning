import type { PlatformAppId } from './prefs';

export type ISOString = string;

export interface SharedBedState {
  wardKey: 'nb' | 'ma';
  number: number;
  status: 'occupied' | 'ready' | 'cleaning' | 'reserved' | 'oos';
  since: ISOString;
  patientId?: string;
  patientName?: string;
  reservedFor?: string;
  oosReason?: string;
}

export interface SharedQueueEntry {
  id: string;
  profileId?: string;
  name: string;
  age: number;
  sex: 'F' | 'M';
  reason: string;
  priority: 'P1' | 'P2' | 'P3';
  source: 'Emergency' | 'OPD' | 'Referral';
  bookedAt: ISOString;
  bedType: 'General' | 'ICU' | 'Observation' | 'Private';
  override?: { points: number; reason: string; by: string };
  urgencyRequest?: {
    reason: string;
    at: ISOString;
    status: 'open' | 'raised' | 'declined';
    answer?: string;
    answeredBy?: string;
  };
}

export interface SharedQrToken {
  token: string;
  profileId: string;
  name: string;
  age: number;
  sex: 'F' | 'M';
  allergies: { name: string; reaction?: string }[];
  diagnosis: string;
  issuedAt: ISOString;
  expiresAt: ISOString;
}

export interface SharedEmergencyEvent {
  id: string;
  profileId: string;
  patientId: string;
  patientName: string;
  hospitalName: string;
  wardName: string;
  staffId: string;
  staffName: string;
  reason: string;
  at: ISOString;
  status: 'pending' | 'reviewed' | 'escalated';
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: ISOString;
}

export interface SharedAccessEvent {
  id: string;
  profileId: string;
  who: string;
  action: 'viewed' | 'added' | 'edited' | 'emergency' | 'shared';
  at: ISOString;
  reason?: string;
  emergencyId?: string;
}

export interface SharedDischargeRecord {
  id: string;
  patientId: string;
  profileId?: string;
  patientName: string;
  hospital: string;
  ward: string;
  bedNumber: number;
  from: ISOString;
  to: ISOString;
  summary: string;
  medicines: {
    drug: string;
    dose: string;
    unit: string;
    route: string;
    freq: string;
    times: string[];
    days: number;
  }[];
  sendToProfile: boolean;
  signedBy: string;
  at: ISOString;
}

export interface SharedFallEvent {
  id: string;
  bedNumber: number;
  patientId?: string;
  patientName: string;
  cameraId: string;
  at: ISOString;
  escalatedAt?: ISOString;
  ackBy?: string;
  ackAt?: ISOString;
  outcome?: 'none' | 'injury' | 'false';
  outcomeNote?: string;
  closedAt?: ISOString;
}

export interface SharedBedAdmission {
  id: string;
  bedNumber: number;
  wardKey: 'nb' | 'ma';
  patientId: string;
  profileId?: string;
  name: string;
  age: number;
  sex: 'F' | 'M';
  allergies?: { name: string; reaction?: string }[];
  diagnosis: string;
  attending: string;
  access: 'qr' | 'emergency' | 'new';
  admittedAt: ISOString;
}

export interface SharedHospitalLinkOverride {
  profileId: string;
  hospital?: {
    state: 'admitted' | 'waiting';
    hospital: string;
    ward: string;
    bed?: string;
    since: ISOString;
    patientId?: string;
    queuePosition?: number;
    urgency?: { reason: string; sentAt: ISOString; answer?: 'raised' | 'declined'; answerNote?: string };
  } | null;
  updatedAt: ISOString;
}

export interface SharedStaffItem {
  id: string;
  name: string;
  short: string;
  phone: string;
  role: 'nurse' | 'doctor' | 'manager' | 'desk';
  isSenior?: boolean;
  tier?: 'consultant' | 'mo' | 'intern';
  wards: string[];
  beds?: number[];
  status: 'active' | 'invited' | 'deactivated';
}

export interface SharedDrugItem {
  id: string;
  brand: string;
  generic: string;
  strength: string;
  form: string;
  active: boolean;
}

export interface SharedVitalRange {
  key: 'bp_sys' | 'bp_dia' | 'hr' | 'spo2' | 'temp' | 'rr' | 'glucose';
  unit: string;
  enabled: boolean;
  min: number;
  max: number;
}

export interface SharedAuditEvent {
  id: string;
  sourceApp: PlatformAppId | 'portal';
  who: string;
  action: string;
  target: string;
  details?: string;
  at: ISOString;
}

export interface DemoLaunchTicket {
  id: string;
  app: PlatformAppId;
  userId: string;
  role?: string;
  area?: 'hospital' | 'medguard';
  profileId?: string;
  issuedAt: ISOString;
}

export interface PlatformDB {
  version: 1;
  updatedAt: ISOString;
  demoLaunch?: DemoLaunchTicket;
  beds: SharedBedState[];
  queue: SharedQueueEntry[];
  qrTokens: SharedQrToken[];
  admissions: SharedBedAdmission[];
  hospitalLinks: Record<string, SharedHospitalLinkOverride>;
  emergencyEvents: SharedEmergencyEvent[];
  accessEvents: SharedAccessEvent[];
  discharges: SharedDischargeRecord[];
  falls: SharedFallEvent[];
  bedAssignments: Record<string, number[]>;
  shiftPlan?: {
    weekStart: string;
    cells: Record<string, ('M' | 'E' | 'N' | 'off')[]>;
    status: 'draft' | 'published';
    publishedAt?: ISOString;
    publishedBy?: string;
    note?: string;
  };
  staffOverrides: SharedStaffItem[];
  shiftRules: {
    patientsPerNurse: number;
    minRestHours: number;
  };
  vitalsOverrides: SharedVitalRange[];
  formularyAdditions: SharedDrugItem[];
  cameraStatus: Record<string, boolean>;
  audit: SharedAuditEvent[];
}

export interface PlatformBusMessage {
  senderId: string;
  kind: 'sync' | 'reset';
  at: ISOString;
}

const DB_KEY = 'medguard-platform-db-v1';
const CHANNEL_NAME = 'medguard-sync-v1';
const CLIENT_ID = typeof Math !== 'undefined' ? `c-${Math.random().toString(36).slice(2, 9)}` : 'ssr';

let channel: BroadcastChannel | null = null;
function getBusChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!channel) channel = new BroadcastChannel(CHANNEL_NAME);
  return channel;
}

export function createEmptyPlatformDB(): PlatformDB {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    beds: [],
    queue: [],
    qrTokens: [],
    admissions: [],
    hospitalLinks: {},
    emergencyEvents: [],
    accessEvents: [],
    discharges: [],
    falls: [],
    bedAssignments: {},
    staffOverrides: [],
    shiftRules: { patientsPerNurse: 6, minRestHours: 11 },
    vitalsOverrides: [],
    formularyAdditions: [],
    cameraStatus: {},
    audit: [],
  };
}

export function readPlatformDB(): PlatformDB {
  if (typeof localStorage === 'undefined') return createEmptyPlatformDB();
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return createEmptyPlatformDB();
    const parsed = JSON.parse(raw) as Partial<PlatformDB>;
    return { ...createEmptyPlatformDB(), ...parsed, version: 1 };
  } catch {
    return createEmptyPlatformDB();
  }
}

export function updatePlatformDB(mutator: (db: PlatformDB) => void, kind: PlatformBusMessage['kind'] = 'sync'): PlatformDB {
  const db = readPlatformDB();
  mutator(db);
  db.updatedAt = new Date().toISOString();
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }
  const msg: PlatformBusMessage = { senderId: CLIENT_ID, kind, at: db.updatedAt };
  getBusChannel()?.postMessage(msg);
  return db;
}

export function resetPlatformDB(): PlatformDB {
  const empty = createEmptyPlatformDB();
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(DB_KEY, JSON.stringify(empty));
  }
  getBusChannel()?.postMessage({ senderId: CLIENT_ID, kind: 'reset', at: empty.updatedAt } satisfies PlatformBusMessage);
  return empty;
}

export function subscribePlatformDB(onUpdate: (db: PlatformDB, msg: PlatformBusMessage) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const ch = getBusChannel();
  const onMsg = (ev: MessageEvent<PlatformBusMessage>) => {
    if (!ev.data || ev.data.senderId === CLIENT_ID) return;
    onUpdate(readPlatformDB(), ev.data);
  };
  const onStorage = (ev: StorageEvent) => {
    if (ev.key !== DB_KEY) return;
    onUpdate(readPlatformDB(), { senderId: 'storage', kind: 'sync', at: new Date().toISOString() });
  };
  ch?.addEventListener('message', onMsg);
  window.addEventListener('storage', onStorage);
  return () => {
    ch?.removeEventListener('message', onMsg);
    window.removeEventListener('storage', onStorage);
  };
}

export function appendPlatformAudit(
  db: PlatformDB,
  entry: Omit<SharedAuditEvent, 'id' | 'at'> & { at?: ISOString },
) {
  db.audit.unshift({
    id: `AUD-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    at: entry.at ?? new Date().toISOString(),
    ...entry,
  });
  if (db.audit.length > 200) db.audit.length = 200;
}

const DEMO_CONSUMED_CACHE = new Map<PlatformAppId, { ticket: DemoLaunchTicket; consumedAt: number }>();

export function queueDemoLaunch(ticket: Omit<DemoLaunchTicket, 'id' | 'issuedAt'>): DemoLaunchTicket {
  DEMO_CONSUMED_CACHE.delete(ticket.app);
  const full: DemoLaunchTicket = {
    ...ticket,
    id: `launch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    issuedAt: new Date().toISOString(),
  };
  updatePlatformDB((db) => {
    db.demoLaunch = full;
  });
  return full;
}

export function consumeDemoLaunch(app: PlatformAppId): DemoLaunchTicket | null {
  const cached = DEMO_CONSUMED_CACHE.get(app);
  if (cached && Date.now() - cached.consumedAt < 2000) {
    return cached.ticket;
  }
  const db = readPlatformDB();
  const ticket = db.demoLaunch;
  if (!ticket || ticket.app !== app) return null;
  if (Date.now() - new Date(ticket.issuedAt).getTime() > 120_000) return null;
  DEMO_CONSUMED_CACHE.set(app, { ticket, consumedAt: Date.now() });
  // Consume quietly in storage so StrictMode double-init gets the cached ticket and no redundant sync storm fires.
  if (typeof localStorage !== 'undefined') {
    db.demoLaunch = undefined;
    db.updatedAt = new Date().toISOString();
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }
  return ticket;
}
