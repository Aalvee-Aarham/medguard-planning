import type { Area, AuthUser } from './types';

export const MOCK_OTP = '123456';
export const MOCK_AUTH_CODE = '000000';
export const IDLE_LOCK_MS = 10 * 60_000;
export const QUICK_LOCK_MS = 30_000;

export const HOSPITAL_ADMIN_USER: AuthUser = {
  id: 'USR-H1',
  area: 'hospital',
  name: 'Farhana Haque',
  email: 'farhana@shantihospital.org',
  phone: '01711000010',
  roleLabel: 'Hospital admin',
  hospitalId: 'H-1',
};

export const MEDGUARD_TEAM_USERS: AuthUser[] = [
  {
    id: 'USR-M1',
    area: 'medguard',
    name: 'Sabbir Ahmed',
    email: 'sabbir@medguard.ai',
    phone: '01711000020',
    roleLabel: 'MedGuard support',
  },
  {
    id: 'USR-M2',
    area: 'medguard',
    name: 'Tania Islam',
    email: 'tania@medguard.ai',
    phone: '01711000021',
    roleLabel: 'MedGuard ops',
  },
];

export function normaliseIdentifier(raw: string): string {
  const s = raw.trim();
  if (s.includes('@')) return s.toLowerCase();
  const digits = s.replace(/\D/g, '');
  if (digits.startsWith('880')) return digits.slice(2);
  if (digits.startsWith('88') && digits.length === 13) return digits.slice(2);
  return digits;
}

export function isValidIdentifier(raw: string): boolean {
  const clean = normaliseIdentifier(raw);
  if (clean.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
  return /^01\d{9}$/.test(clean);
}

export function findUserForLogin(raw: string, area: Area): AuthUser | null {
  const clean = normaliseIdentifier(raw);
  const pool = area === 'hospital' ? [HOSPITAL_ADMIN_USER] : MEDGUARD_TEAM_USERS;
  return pool.find((u) => u.email.toLowerCase() === clean || u.phone === clean) ?? null;
}

export function maskIdentifier(raw: string): string {
  const clean = normaliseIdentifier(raw);
  if (clean.includes('@')) {
    const [local, domain] = clean.split('@');
    return `${local.slice(0, 2)}***@${domain}`;
  }
  return `+88 ${clean.slice(0, 3)}••••${clean.slice(-3)}`;
}
