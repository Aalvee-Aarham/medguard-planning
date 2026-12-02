import { CANONICAL_STAFF } from './cast';
import type { PlatformAppId } from './prefs';

export type CentralRole =
  | 'patient'
  | 'nurse'
  | 'doctor'
  | 'manager'
  | 'desk'
  | 'hospital_admin'
  | 'medguard_team';

export interface CentralUser {
  id: string;
  name: string;
  short: string;
  phone?: string;
  email?: string;
  role: CentralRole;
  isSenior?: boolean;
  tier?: 'consultant' | 'mo' | 'intern';
  wards?: string[];
  profileId?: string;
  area?: 'hospital' | 'medguard';
}

export interface CentralSession {
  user: CentralUser;
  signedInAt: string;
}

interface StoredAccount {
  user: CentralUser;
  password: string;
}

const SESSION_KEY = 'medguard_central_session_v1';
const ACCOUNTS_KEY = 'medguard_central_accounts_v1';
const DEFAULT_PASSWORD = 'medguard123';

export const ROLE_APP_ACCESS: Record<CentralRole, PlatformAppId[]> = {
  patient: ['profile'],
  nurse: ['ward'],
  doctor: ['ward'],
  manager: ['dashboard', 'ward'],
  desk: ['dashboard'],
  hospital_admin: ['admin', 'dashboard'],
  medguard_team: ['admin', 'dashboard', 'ward', 'profile'],
};

export const ROLE_LABELS: Record<CentralRole, { en: string; bn: string }> = {
  patient: { en: 'Patient & Family', bn: 'রোগী ও পরিবার' },
  nurse: { en: 'Nurse', bn: 'নার্স' },
  doctor: { en: 'Doctor', bn: 'ডাক্তার' },
  manager: { en: 'Ward Manager', bn: 'ওয়ার্ড ম্যানেজার' },
  desk: { en: 'Admission Desk', bn: 'ভর্তি ডেস্ক' },
  hospital_admin: { en: 'Hospital Admin', bn: 'হাসপাতাল অ্যাডমিন' },
  medguard_team: { en: 'MedGuard AI Team', bn: 'মেডগার্ড এআই টিম' },
};

export function canAccessApp(role: CentralRole, app: PlatformAppId): boolean {
  return ROLE_APP_ACCESS[role]?.includes(app) ?? false;
}

export function getAllowedApps(role: CentralRole): PlatformAppId[] {
  return ROLE_APP_ACCESS[role] ?? [];
}

function buildSeedAccounts(): StoredAccount[] {
  const staffAccounts: StoredAccount[] = CANONICAL_STAFF.map((s) => ({
    user: {
      id: s.id,
      name: s.name,
      short: s.short,
      phone: s.phone,
      email: s.email,
      role: s.role,
      isSenior: s.isSenior,
      tier: s.tier,
      wards: s.wards,
      area: s.role === 'medguard_team' ? 'medguard' : s.role === 'hospital_admin' ? 'hospital' : undefined,
    },
    password: DEFAULT_PASSWORD,
  }));

  const patientAccount: StoredAccount = {
    user: {
      id: 'acc-arif',
      name: 'Arif Hasan',
      short: 'Arif Hasan',
      phone: '01711000000',
      email: 'arif@family.bd',
      role: 'patient',
      profileId: 'p-rahima',
    },
    password: DEFAULT_PASSWORD,
  };

  return [patientAccount, ...staffAccounts];
}

function readAccounts(): StoredAccount[] {
  if (typeof localStorage === 'undefined') return buildSeedAccounts();
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) {
      const seed = buildSeedAccounts();
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as StoredAccount[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : buildSeedAccounts();
  } catch {
    return buildSeedAccounts();
  }
}

function writeAccounts(accounts: StoredAccount[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    /* ignore storage quota errors */
  }
}

export function getCentralSession(): CentralSession | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CentralSession;
    if (parsed?.user?.id && parsed?.user?.role) return parsed;
    return null;
  } catch {
    return null;
  }
}

function writeCentralSession(session: CentralSession | null): void {
  if (typeof localStorage === 'undefined') return;
  try {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
    window.dispatchEvent(new CustomEvent('medguard-central-auth', { detail: session }));
  } catch {
    /* ignore */
  }
}

export function signInCentral(
  identifier: string,
  password: string,
): { ok: true; session: CentralSession } | { ok: false; error: string } {
  const cleanId = identifier.trim().toLowerCase();
  if (!cleanId) return { ok: false, error: 'Please enter your phone number or email.' };
  if (!password) return { ok: false, error: 'Please enter your password.' };

  const accounts = readAccounts();
  const match = accounts.find(
    (a) => a.user.phone?.toLowerCase() === cleanId || a.user.email?.toLowerCase() === cleanId,
  );
  if (!match) {
    return { ok: false, error: 'No account found with that phone or email.' };
  }
  if (match.password !== password) {
    return { ok: false, error: 'Incorrect password.' };
  }

  const session: CentralSession = {
    user: match.user,
    signedInAt: new Date().toISOString(),
  };
  writeCentralSession(session);
  return { ok: true, session };
}

export function signUpCentral(input: {
  name: string;
  identifier: string;
  password: string;
  role: CentralRole;
}): { ok: true; session: CentralSession } | { ok: false; error: string } {
  const name = input.name.trim();
  const cleanId = input.identifier.trim().toLowerCase();
  if (!name) return { ok: false, error: 'Please enter your full name.' };
  if (!cleanId) return { ok: false, error: 'Please enter a phone number or email.' };
  if (input.password.length < 4) return { ok: false, error: 'Password must be at least 4 characters.' };

  const accounts = readAccounts();
  const exists = accounts.some(
    (a) => a.user.phone?.toLowerCase() === cleanId || a.user.email?.toLowerCase() === cleanId,
  );
  if (exists) {
    return { ok: false, error: 'An account with this phone or email already exists.' };
  }

  const isEmail = cleanId.includes('@');
  const newUser: CentralUser = {
    id: `usr-${Date.now().toString(36)}`,
    name,
    short: name.split(' ')[0] || name,
    ...(isEmail ? { email: cleanId } : { phone: cleanId }),
    role: input.role,
    wards: input.role === 'nurse' || input.role === 'doctor' || input.role === 'manager' ? ['nb'] : undefined,
    area: input.role === 'medguard_team' ? 'medguard' : input.role === 'hospital_admin' ? 'hospital' : undefined,
    profileId: input.role === 'patient' ? 'p-rahima' : undefined,
  };

  writeAccounts([...accounts, { user: newUser, password: input.password }]);
  const session: CentralSession = {
    user: newUser,
    signedInAt: new Date().toISOString(),
  };
  writeCentralSession(session);
  return { ok: true, session };
}

export function signOutCentral(): void {
  writeCentralSession(null);
}

export function subscribeCentralSession(cb: (session: CentralSession | null) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onCustom = (e: Event) => {
    const ce = e as CustomEvent<CentralSession | null>;
    cb(ce.detail ?? getCentralSession());
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === SESSION_KEY) cb(getCentralSession());
  };
  window.addEventListener('medguard-central-auth', onCustom);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener('medguard-central-auth', onCustom);
    window.removeEventListener('storage', onStorage);
  };
}

export function getAppLaunchParams(user: CentralUser, app: PlatformAppId) {
  let mappedRole: string | undefined;
  if (app === 'ward') {
    mappedRole = user.role === 'doctor' ? 'doctor' : user.isSenior ? 'seniorNurse' : 'staffNurse';
  } else if (app === 'dashboard') {
    mappedRole = user.role === 'desk' ? 'desk' : user.role === 'hospital_admin' ? 'manager-senior' : 'manager';
  }
  return {
    app,
    userId: user.id,
    role: mappedRole,
    area: user.area ?? (user.role === 'medguard_team' ? ('medguard' as const) : ('hospital' as const)),
    profileId: user.profileId ?? 'p-rahima',
  };
}
