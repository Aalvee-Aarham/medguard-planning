import { createContext, useCallback, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react';
import { canAccessApp, consumeDemoLaunch, getAppLaunchParams, getCentralSession, readPlatformDB, readPlatformPrefs, signOutCentral, subscribePlatformDB, subscribePlatformPrefs, writePlatformPrefs, type PlatformDB } from '@medguard/shared';
import { applyPlatformToAdminSlice, publishAdminChangeToPlatform } from '../mock/platformBridge';
import bn from '../i18n/bn.json';
import en from '../i18n/en.json';
import { HOSPITAL_ADMIN_USER, MEDGUARD_TEAM_USERS } from '../mock/auth';
import {
  INITIAL_AUDIT,
  INITIAL_BED_ZONES,
  INITIAL_BEDS,
  INITIAL_BMDC_CHECKS,
  INITIAL_CAMERAS,
  INITIAL_DEVICES,
  INITIAL_DRUGS,
  INITIAL_EMERGENCY_ACCESS,
  INITIAL_HOSPITALS,
  INITIAL_INVOICES,
  INITIAL_PLANS,
  INITIAL_ROOMS,
  INITIAL_SERVERS,
  INITIAL_SHIFT_RULES,
  INITIAL_STAFF,
  INITIAL_SUPPORT_ACCOUNTS,
  INITIAL_VITALS,
  INITIAL_WARDS,
} from '../mock/data';
import type {
  Area,
  AuditEntry,
  AuthUser,
  Bed,
  BedType,
  BedZone,
  BmdcCheck,
  Camera,
  Device,
  Drug,
  EmergencyAccess,
  Hospital,
  Invoice,
  Lang,
  MaintenanceMode,
  PlanId,
  PlanTier,
  Room,
  ServerInfo,
  ShiftRule,
  Staff,
  SupportAccount,
  VitalConfig,
  Ward,
} from '../mock/types';

export interface Toast {
  id: string;
  text: string;
}

export interface State {
  lang: Lang;
  session: 'out' | 'in' | 'locked';
  user: AuthUser;
  lockReason: 'idle' | 'manual';
  quickLock: boolean;
  serverDown: boolean;
  forceErrors: boolean;
  forceLoading: boolean;
  forceUpdate: boolean;
  maintenance: { mode: MaintenanceMode; start: string; end: string };
  toasts: Toast[];

  hospitals: Hospital[];
  wards: Ward[];
  rooms: Room[];
  beds: Bed[];
  staff: Staff[];
  shiftRules: ShiftRule[];
  vitals: VitalConfig[];
  drugs: Drug[];
  cameras: Camera[];
  bedZones: BedZone[];
  servers: ServerInfo[];
  devices: Device[];
  emergencyAccess: EmergencyAccess[];
  audit: AuditEntry[];
  plans: PlanTier[];
  invoices: Invoice[];
  bmdcChecks: BmdcCheck[];
  supportAccounts: SupportAccount[];
}

export type Action =
  | { type: 'set-lang'; lang: Lang }
  | { type: 'login'; user: AuthUser }
  | { type: 'logout' }
  | { type: 'lock'; reason: 'idle' | 'manual' }
  | { type: 'unlock' }
  | { type: 'set-flag'; flag: 'serverDown' | 'forceErrors' | 'forceLoading' | 'quickLock' | 'forceUpdate'; value: boolean }
  | { type: 'set-maintenance'; mode: MaintenanceMode }
  | { type: 'toast-add'; toast: Toast }
  | { type: 'toast-remove'; id: string }
  | { type: 'camera-online'; id: string; online: boolean }
  | { type: 'staff-save'; staff: Staff; isNew: boolean }
  | { type: 'staff-resend'; id: string }
  | { type: 'staff-deactivate'; id: string; reason: string }
  | { type: 'staff-reactivate'; id: string }
  | { type: 'bed-add'; bed: Bed }
  | { type: 'bed-type'; id: string; bedType: BedType }
  | { type: 'bed-oos'; id: string; outOfService: boolean; reason?: string }
  | { type: 'shift-rules-save'; rule: ShiftRule }
  | { type: 'vitals-save'; hospitalId: string; wardId: string; configs: VitalConfig[] }
  | { type: 'drug-save'; drug: Drug; isNew: boolean; scope: Area }
  | { type: 'drug-remove'; id: string; reason: string }
  | { type: 'emergency-act'; id: string; decision: 'reviewed' | 'escalated'; note?: string }
  | { type: 'hospital-settings-save'; hospital: Hospital }
  | { type: 'onboard-hospital'; hospital: Hospital; admin: Staff; invoice: Invoice }
  | { type: 'ward-add'; ward: Ward }
  | { type: 'ward-rename'; id: string; name: string }
  | { type: 'room-add'; room: Room }
  | { type: 'room-rename'; id: string; name: string }
  | { type: 'bed-rename'; id: string; label: string }
  | { type: 'camera-add'; camera: Camera }
  | { type: 'zones-save'; camId: string; zones: BedZone[] }
  | { type: 'server-sync'; hospitalId: string }
  | { type: 'device-revoke'; id: string; reason: string }
  | { type: 'plan-update'; plan: PlanTier }
  | { type: 'invoice-paid'; id: string }
  | { type: 'bmdc-rerun'; id: string }
  | { type: 'bmdc-override'; id: string; reason: string }
  | { type: 'support-action'; id: string; op: 'unlock' | 'lock' | 'reset2fa'; reason: string }
  | { type: 'apply-platform'; db: PlatformDB }
  | { type: 'empty-lists' }
  | { type: 'reset' };

function makeInitialState(): State {
  const platPrefs = readPlatformPrefs();
  const savedLang = (typeof localStorage !== 'undefined' && localStorage.getItem('mg-admin-lang')) as Lang | null;
  const central = getCentralSession();
  const demo = consumeDemoLaunch('admin') ?? (central && canAccessApp(central.user.role, 'admin') ? getAppLaunchParams(central.user, 'admin') : null);
  let savedSession: State['session'] = 'out';
  let savedUser: AuthUser | null = null;
  try {
    const rawSess = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('mg-admin-session-v1') : null;
    if (rawSess) {
      const parsed = JSON.parse(rawSess) as { session?: State['session']; user?: AuthUser };
      if (parsed.session === 'in' || parsed.session === 'locked' || parsed.session === 'out') {
        savedSession = parsed.session;
      }
      if (parsed.user?.id) savedUser = parsed.user;
    }
  } catch {
    /* ignore corrupt sessionStorage */
  }
  const now = Date.now();
  const base: State = {
    lang: platPrefs.lang ?? (savedLang === 'bn' ? 'bn' : 'en'),
    session: demo ? 'in' : savedSession,
    user: demo
      ? demo.area === 'medguard'
        ? (MEDGUARD_TEAM_USERS.find((u) => u.id === demo.userId) ?? MEDGUARD_TEAM_USERS[0])
        : central && central.user.id === demo.userId && demo.userId !== HOSPITAL_ADMIN_USER.id
          ? {
              id: central.user.id,
              area: 'hospital',
              name: central.user.name,
              email: central.user.email ?? '',
              phone: central.user.phone ?? '',
              roleLabel: 'Hospital admin',
              hospitalId: 'H-1',
            }
          : HOSPITAL_ADMIN_USER
      : (savedUser ?? HOSPITAL_ADMIN_USER),
    lockReason: 'idle',
    quickLock: false,
    serverDown: false,
    forceErrors: false,
    forceLoading: false,
    forceUpdate: false,
    maintenance: {
      mode: 'off',
      start: new Date(now + 2 * 3_600_000).toISOString(),
      end: new Date(now + 3 * 3_600_000).toISOString(),
    },
    toasts: [],
    hospitals: structuredClone(INITIAL_HOSPITALS),
    wards: structuredClone(INITIAL_WARDS),
    rooms: structuredClone(INITIAL_ROOMS),
    beds: structuredClone(INITIAL_BEDS),
    staff: structuredClone(INITIAL_STAFF),
    shiftRules: structuredClone(INITIAL_SHIFT_RULES),
    vitals: structuredClone(INITIAL_VITALS),
    drugs: structuredClone(INITIAL_DRUGS),
    cameras: structuredClone(INITIAL_CAMERAS),
    bedZones: structuredClone(INITIAL_BED_ZONES),
    servers: structuredClone(INITIAL_SERVERS),
    devices: structuredClone(INITIAL_DEVICES),
    emergencyAccess: structuredClone(INITIAL_EMERGENCY_ACCESS),
    audit: structuredClone(INITIAL_AUDIT),
    plans: structuredClone(INITIAL_PLANS),
    invoices: structuredClone(INITIAL_INVOICES),
    bmdcChecks: structuredClone(INITIAL_BMDC_CHECKS),
    supportAccounts: structuredClone(INITIAL_SUPPORT_ACCOUNTS),
  };
  const synced = applyPlatformToAdminSlice(base, readPlatformDB());
  return synced ? { ...base, ...synced } : base;
}

function withAudit(
  state: State,
  scope: Area,
  action: string,
  target: string,
  details?: string,
  hospitalId?: string,
): AuditEntry[] {
  const entry: AuditEntry = {
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    scope,
    hospitalId,
    who: state.user.name,
    action,
    target,
    details,
    at: new Date().toISOString(),
  };
  return [entry, ...state.audit];
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'set-lang':
      if (typeof localStorage !== 'undefined') localStorage.setItem('mg-admin-lang', action.lang);
      return { ...state, lang: action.lang };
    case 'login':
      return {
        ...state,
        session: 'in',
        user: action.user,
        audit: withAudit(
          { ...state, user: action.user },
          action.user.area,
          'Signed in (2FA)',
          action.user.area === 'hospital' ? 'Hospital Admin Console' : 'MedGuard Team Console',
          undefined,
          action.user.hospitalId,
        ),
      };
    case 'logout':
      signOutCentral();
      return { ...state, session: 'out' };
    case 'lock':
      return { ...state, session: 'locked', lockReason: action.reason };
    case 'unlock':
      return { ...state, session: 'in' };
    case 'set-flag':
      return { ...state, [action.flag]: action.value };
    case 'set-maintenance': {
      const now = Date.now();
      return {
        ...state,
        maintenance: {
          mode: action.mode,
          start: new Date(now + (action.mode === 'now' ? 0 : 2 * 3_600_000)).toISOString(),
          end: new Date(now + (action.mode === 'now' ? 45 * 60_000 : 3 * 3_600_000)).toISOString(),
        },
      };
    }
    case 'toast-add':
      return { ...state, toasts: [...state.toasts, action.toast] };
    case 'toast-remove':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };

    case 'camera-online':
      return {
        ...state,
        cameras: state.cameras.map((c) =>
          c.id === action.id
            ? {
                ...c,
                online: action.online,
                lastEvent: action.online ? 'Camera reconnected' : 'Stream offline',
                lastEventAt: new Date().toISOString(),
              }
            : c,
        ),
      };

    case 'staff-save': {
      const exists = state.staff.some((s) => s.id === action.staff.id);
      const nextStaff = exists
        ? state.staff.map((s) => (s.id === action.staff.id ? action.staff : s))
        : [action.staff, ...state.staff];
      return {
        ...state,
        staff: nextStaff,
        audit: withAudit(
          state,
          'hospital',
          action.isNew ? 'Invited staff' : 'Updated staff',
          action.staff.name,
          `${action.staff.role}${action.staff.isSenior ? ' (senior)' : ''}`,
          action.staff.hospitalId,
        ),
      };
    }
    case 'staff-resend': {
      const target = state.staff.find((s) => s.id === action.id);
      if (!target) return state;
      return {
        ...state,
        staff: state.staff.map((s) => (s.id === action.id ? { ...s, invitedAt: new Date().toISOString() } : s)),
        audit: withAudit(state, 'hospital', 'Resent SMS invite', target.name, target.phone, target.hospitalId),
      };
    }
    case 'staff-deactivate': {
      const target = state.staff.find((s) => s.id === action.id);
      if (!target) return state;
      return {
        ...state,
        staff: state.staff.map((s) =>
          s.id === action.id ? { ...s, status: 'deactivated', deactivatedReason: action.reason } : s,
        ),
        audit: withAudit(state, 'hospital', 'Deactivated staff', target.name, action.reason, target.hospitalId),
      };
    }
    case 'staff-reactivate': {
      const target = state.staff.find((s) => s.id === action.id);
      if (!target) return state;
      return {
        ...state,
        staff: state.staff.map((s) =>
          s.id === action.id ? { ...s, status: 'active', deactivatedReason: undefined } : s,
        ),
        audit: withAudit(state, 'hospital', 'Reactivated staff', target.name, undefined, target.hospitalId),
      };
    }

    case 'bed-add':
      return {
        ...state,
        beds: [...state.beds, action.bed],
        audit: withAudit(state, 'hospital', 'Added bed', action.bed.label, action.bed.type, action.bed.hospitalId),
      };
    case 'bed-type': {
      const bed = state.beds.find((b) => b.id === action.id);
      if (!bed) return state;
      return {
        ...state,
        beds: state.beds.map((b) => (b.id === action.id ? { ...b, type: action.bedType } : b)),
        audit: withAudit(state, 'hospital', 'Changed bed type', bed.label, action.bedType, bed.hospitalId),
      };
    }
    case 'bed-oos': {
      const bed = state.beds.find((b) => b.id === action.id);
      if (!bed) return state;
      return {
        ...state,
        beds: state.beds.map((b) =>
          b.id === action.id
            ? { ...b, outOfService: action.outOfService, oosReason: action.outOfService ? action.reason : undefined }
            : b,
        ),
        audit: withAudit(
          state,
          'hospital',
          action.outOfService ? 'Marked bed out of service' : 'Returned bed to service',
          bed.label,
          action.reason,
          bed.hospitalId,
        ),
      };
    }

    case 'shift-rules-save': {
      const exists = state.shiftRules.some((r) => r.hospitalId === action.rule.hospitalId);
      return {
        ...state,
        shiftRules: exists
          ? state.shiftRules.map((r) => (r.hospitalId === action.rule.hospitalId ? action.rule : r))
          : [...state.shiftRules, action.rule],
        audit: withAudit(
          state,
          'hospital',
          'Updated shift rules',
          'Shift pattern & ratios',
          `Min rest ${action.rule.minRestHours} h`,
          action.rule.hospitalId,
        ),
      };
    }

    case 'vitals-save': {
      const ward = state.wards.find((w) => w.id === action.wardId);
      const kept = state.vitals.filter((v) => !(v.hospitalId === action.hospitalId && v.wardId === action.wardId));
      return {
        ...state,
        vitals: [...kept, ...action.configs],
        audit: withAudit(
          state,
          'hospital',
          'Updated vitals setup',
          ward?.name ?? action.wardId,
          `${action.configs.filter((c) => c.enabled).length} vitals active`,
          action.hospitalId,
        ),
      };
    }

    case 'drug-save': {
      const exists = state.drugs.some((d) => d.id === action.drug.id);
      return {
        ...state,
        drugs: exists
          ? state.drugs.map((d) => (d.id === action.drug.id ? action.drug : d))
          : [action.drug, ...state.drugs],
        audit: withAudit(
          state,
          action.scope,
          action.isNew ? 'Added drug' : 'Updated drug',
          `${action.drug.brand} (${action.drug.generic} ${action.drug.strength})`,
          action.drug.form,
          action.drug.hospitalId,
        ),
      };
    }
    case 'drug-remove': {
      const drug = state.drugs.find((d) => d.id === action.id);
      if (!drug) return state;
      return {
        ...state,
        drugs: state.drugs.filter((d) => d.id !== action.id),
        audit: withAudit(state, 'hospital', 'Removed hospital drug', drug.brand, action.reason, drug.hospitalId),
      };
    }

    case 'emergency-act': {
      const ea = state.emergencyAccess.find((e) => e.id === action.id);
      if (!ea) return state;
      return {
        ...state,
        emergencyAccess: state.emergencyAccess.map((e) =>
          e.id === action.id
            ? {
                ...e,
                status: action.decision,
                reviewNote: action.note,
                reviewedBy: state.user.name,
                reviewedAt: new Date().toISOString(),
              }
            : e,
        ),
        audit: withAudit(
          state,
          'hospital',
          action.decision === 'reviewed' ? 'Reviewed emergency access' : 'Escalated emergency access',
          `${ea.patientName} (ID ${ea.patientId})`,
          action.note,
          ea.hospitalId,
        ),
      };
    }

    case 'hospital-settings-save':
      return {
        ...state,
        hospitals: state.hospitals.map((h) => (h.id === action.hospital.id ? action.hospital : h)),
        audit: withAudit(
          state,
          'hospital',
          'Updated hospital settings',
          action.hospital.name,
          'Profile & consent text',
          action.hospital.id,
        ),
      };

    case 'onboard-hospital': {
      const hid = action.hospital.id;
      const defaultServer: ServerInfo = {
        hospitalId: hid,
        cpuLoad: 12,
        memoryLoad: 28,
        storageUsedGb: 18,
        storageTotalGb: 512,
        aiModelVersion: 'v2.4.1-fall',
        lastSyncAt: new Date().toISOString(),
      };
      return {
        ...state,
        hospitals: [action.hospital, ...state.hospitals],
        staff: [action.admin, ...state.staff],
        invoices: [action.invoice, ...state.invoices],
        servers: [defaultServer, ...state.servers],
        supportAccounts: [
          {
            id: `SUP-${Date.now()}`,
            name: action.admin.name,
            email: action.admin.email ?? '',
            phone: action.admin.phone,
            roleLabel: 'Hospital admin',
            hospitalName: action.hospital.name,
            plan: action.hospital.plan,
            status: 'verified',
            twoFactorEnabled: false,
            lastLoginAt: new Date().toISOString(),
          },
          ...state.supportAccounts,
        ],
        audit: withAudit(
          state,
          'medguard',
          'Onboarded hospital',
          action.hospital.name,
          `Plan: ${action.hospital.plan} · Admin: ${action.admin.name}`,
          hid,
        ),
      };
    }

    case 'ward-add':
      return {
        ...state,
        wards: [...state.wards, action.ward],
        audit: withAudit(state, 'medguard', 'Added ward', action.ward.name, undefined, action.ward.hospitalId),
      };
    case 'ward-rename': {
      const w = state.wards.find((x) => x.id === action.id);
      if (!w) return state;
      return {
        ...state,
        wards: state.wards.map((x) => (x.id === action.id ? { ...x, name: action.name } : x)),
        audit: withAudit(state, 'medguard', 'Renamed ward', `${w.name} → ${action.name}`, undefined, w.hospitalId),
      };
    }
    case 'room-add':
      return {
        ...state,
        rooms: [...state.rooms, action.room],
        audit: withAudit(state, 'medguard', 'Added room', action.room.name, undefined, action.room.hospitalId),
      };
    case 'room-rename': {
      const r = state.rooms.find((x) => x.id === action.id);
      if (!r) return state;
      return {
        ...state,
        rooms: state.rooms.map((x) => (x.id === action.id ? { ...x, name: action.name } : x)),
        audit: withAudit(state, 'medguard', 'Renamed room', `${r.name} → ${action.name}`, undefined, r.hospitalId),
      };
    }
    case 'bed-rename': {
      const b = state.beds.find((x) => x.id === action.id);
      if (!b) return state;
      return {
        ...state,
        beds: state.beds.map((x) => (x.id === action.id ? { ...x, label: action.label } : x)),
        audit: withAudit(state, 'medguard', 'Renamed bed', `${b.label} → ${action.label}`, undefined, b.hospitalId),
      };
    }

    case 'camera-add':
      return {
        ...state,
        cameras: [...state.cameras, action.camera],
        audit: withAudit(state, 'medguard', 'Added camera', action.camera.label, undefined, action.camera.hospitalId),
      };

    case 'zones-save': {
      const cam = state.cameras.find((c) => c.id === action.camId);
      const others = state.bedZones.filter((z) => z.camId !== action.camId);
      return {
        ...state,
        bedZones: [...others, ...action.zones],
        audit: withAudit(
          state,
          'medguard',
          'Updated bed-zone mapping',
          cam?.label ?? action.camId,
          `${action.zones.length} zones mapped`,
          cam?.hospitalId,
        ),
      };
    }

    case 'server-sync': {
      const hosp = state.hospitals.find((h) => h.id === action.hospitalId);
      return {
        ...state,
        servers: state.servers.map((s) =>
          s.hospitalId === action.hospitalId ? { ...s, lastSyncAt: new Date().toISOString() } : s,
        ),
        audit: withAudit(state, 'medguard', 'Triggered sync check', hosp?.name ?? action.hospitalId, undefined, action.hospitalId),
      };
    }

    case 'device-revoke': {
      const dev = state.devices.find((d) => d.id === action.id);
      if (!dev) return state;
      return {
        ...state,
        devices: state.devices.map((d) =>
          d.id === action.id ? { ...d, status: 'revoked', revokeReason: action.reason } : d,
        ),
        audit: withAudit(state, 'medguard', 'Revoked device', dev.label, action.reason, dev.hospitalId),
      };
    }

    case 'plan-update':
      return {
        ...state,
        plans: state.plans.map((p) => (p.id === action.plan.id ? action.plan : p)),
        audit: withAudit(
          state,
          'medguard',
          'Updated billing plan',
          action.plan.name,
          `BDT ${action.plan.monthlyBdt} · ${action.plan.maxBeds} beds`,
        ),
      };

    case 'invoice-paid': {
      const inv = state.invoices.find((i) => i.id === action.id);
      if (!inv) return state;
      return {
        ...state,
        invoices: state.invoices.map((i) => (i.id === action.id ? { ...i, status: 'paid' } : i)),
        audit: withAudit(state, 'medguard', 'Marked invoice paid', inv.id, `BDT ${inv.amountBdt}`, inv.hospitalId),
      };
    }

    case 'bmdc-rerun': {
      const item = state.bmdcChecks.find((b) => b.id === action.id);
      if (!item) return state;
      return {
        ...state,
        bmdcChecks: state.bmdcChecks.map((b) =>
          b.id === action.id
            ? { ...b, status: 'passed', failureReason: undefined, checkedAt: new Date().toISOString() }
            : b,
        ),
        audit: withAudit(state, 'medguard', 'Re-ran BMDC check', `${item.doctorName} (${item.bmdcNo})`, 'Passed', item.hospitalId),
      };
    }

    case 'bmdc-override': {
      const item = state.bmdcChecks.find((b) => b.id === action.id);
      if (!item) return state;
      return {
        ...state,
        bmdcChecks: state.bmdcChecks.map((b) =>
          b.id === action.id
            ? {
                ...b,
                status: 'passed',
                failureReason: `Manual override: ${action.reason}`,
                verifiedBy: state.user.name,
                checkedAt: new Date().toISOString(),
              }
            : b,
        ),
        audit: withAudit(state, 'medguard', 'Manual BMDC verification', `${item.doctorName} (${item.bmdcNo})`, action.reason, item.hospitalId),
      };
    }

    case 'support-action': {
      const acc = state.supportAccounts.find((a) => a.id === action.id);
      if (!acc) return state;
      const next: SupportAccount = {
        ...acc,
        status: action.op === 'unlock' ? 'verified' : action.op === 'lock' ? 'locked' : acc.status,
        twoFactorEnabled: action.op === 'reset2fa' ? false : acc.twoFactorEnabled,
      };
      const label = action.op === 'unlock' ? 'Unlocked account' : action.op === 'lock' ? 'Locked account' : 'Reset 2FA';
      return {
        ...state,
        supportAccounts: state.supportAccounts.map((a) => (a.id === action.id ? next : a)),
        audit: withAudit(state, 'medguard', label, `${acc.name} (${acc.phone})`, action.reason),
      };
    }

    case 'empty-lists':
      return {
        ...state,
        staff: [],
        beds: [],
        drugs: [],
        emergencyAccess: [],
        audit: [],
        invoices: [],
        hospitals: [],
        wards: [],
        rooms: [],
        cameras: [],
        bedZones: [],
        devices: [],
        bmdcChecks: [],
      };

    case 'apply-platform': {
      const next = applyPlatformToAdminSlice(state, action.db);
      return next ? { ...state, ...next } : state;
    }

    case 'reset':
      return makeInitialState();

    default:
      return state;
  }
}

interface Ctx extends State {
  dispatch: Dispatch<Action>;
  toast: (text: string) => void;
  activeHospital: Hospital;
  planInfo: (id: PlanId) => PlanTier | undefined;
}

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, undefined, makeInitialState);

  const dispatch: Dispatch<Action> = useCallback(
    (action) => {
      rawDispatch(action);
      const who = state.user.name;
      if (action.type === 'staff-save') publishAdminChangeToPlatform({ type: 'staff-save', staff: action.staff, who });
      else if (action.type === 'staff-deactivate') {
        const s = state.staff.find((x) => x.id === action.id);
        if (s) publishAdminChangeToPlatform({ type: 'staff-deactivate', staff: s, reason: action.reason, who });
      } else if (action.type === 'staff-reactivate') {
        const s = state.staff.find((x) => x.id === action.id);
        if (s) publishAdminChangeToPlatform({ type: 'staff-reactivate', staff: s, who });
      } else if (action.type === 'bed-oos') {
        const bed = state.beds.find((b) => b.id === action.id);
        if (bed) publishAdminChangeToPlatform({ type: 'bed-oos', bed, outOfService: action.outOfService, reason: action.reason, who });
      } else if (action.type === 'shift-rules-save') {
        publishAdminChangeToPlatform({ type: 'shift-rules-save', rule: action.rule, who });
      } else if (action.type === 'vitals-save') {
        publishAdminChangeToPlatform({ type: 'vitals-save', configs: action.configs, who });
      } else if (action.type === 'drug-save') {
        publishAdminChangeToPlatform({ type: 'drug-save', drug: action.drug, who });
      } else if (action.type === 'camera-online') {
        const cam = state.cameras.find((c) => c.id === action.id);
        if (cam) publishAdminChangeToPlatform({ type: 'camera-online', cam, online: action.online, who });
      } else if (action.type === 'emergency-act') {
        publishAdminChangeToPlatform({ type: 'emergency-act', eaId: action.id, decision: action.decision, note: action.note, who });
      }
    },
    [state.user.name, state.staff, state.beds, state.cameras],
  );

  useEffect(() => {
    document.documentElement.lang = state.lang;
    writePlatformPrefs({ lang: state.lang, lastApp: 'admin', lastPersonaName: state.user.name });
  }, [state.lang, state.user.name]);

  useEffect(() => {
    try {
      sessionStorage.setItem('mg-admin-session-v1', JSON.stringify({ session: state.session, user: state.user }));
    } catch {
      /* ignore */
    }
  }, [state.session, state.user]);

  useEffect(() => {
    const unsubDb = subscribePlatformDB((db) => rawDispatch({ type: 'apply-platform', db }));
    const unsubPrefs = subscribePlatformPrefs((prefs) => {
      if (prefs.lang !== state.lang) rawDispatch({ type: 'set-lang', lang: prefs.lang });
    });
    return () => {
      unsubDb();
      unsubPrefs();
    };
  }, [state.lang]);

  const toast = useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    rawDispatch({ type: 'toast-add', toast: { id, text } });
    window.setTimeout(() => rawDispatch({ type: 'toast-remove', id }), 4000);
  }, []);

  const activeHospital =
    state.hospitals.find((h) => h.id === (state.user.hospitalId ?? 'H-1')) ??
    state.hospitals[0] ??
    INITIAL_HOSPITALS[0];

  const planInfo = useCallback((id: PlanId) => state.plans.find((p) => p.id === id), [state.plans]);

  return (
    <StoreContext.Provider value={{ ...state, dispatch, toast, activeHospital, planInfo }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('StoreProvider missing');
  return ctx;
}

const DICTS: Record<Lang, Record<string, string>> = { en, bn };

export function useT() {
  const { lang } = useStore();
  return useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      let text = DICTS[lang][key] ?? DICTS.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replaceAll(`{${k}}`, String(v));
        }
      }
      return text;
    },
    [lang],
  );
}
