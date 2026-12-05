import { APP_PATHS, canAccessApp, getAllowedApps, type CentralSession, type PlatformAppId, type PlatformPrefs } from '@medguard/shared';

export type T = (k: string, v?: Record<string, string | number>) => string;

export interface AppLink {
  id: PlatformAppId;
  titleKey: string;
  audienceKey: string;
  bodyKey: string;
  openKey: string;
  shotAltKey: string;
  href: string;
}

/** The four apps, in the order a patient meets them. Screenshots live in public/shots/<id>.webp (1440 x 1800). */
export const APP_LINKS: AppLink[] = [
  {
    id: 'profile',
    titleKey: 'Health Profile',
    audienceKey: 'Patients, Families & Chamber Doctors',
    bodyKey: 'Keep prescriptions and test trends in one place, show your QR at admission, and get dose reminders.',
    openKey: 'Open Health Profile',
    shotAltKey: 'Health Profile home: next dose, documents to review and a body map',
    href: APP_PATHS.profile,
  },
  {
    id: 'ward',
    titleKey: 'Ward App',
    audienceKey: 'Nurses & Ward Doctors',
    bodyKey: 'Give doses in 2 taps, answer fall alarms, speak Bangla vitals, and admit patients.',
    openKey: 'Open Ward App',
    shotAltKey: 'Ward App home: an overdue dose alert and the doses due this shift',
    href: APP_PATHS.ward,
  },
  {
    id: 'dashboard',
    titleKey: 'Ward Dashboard',
    audienceKey: 'Ward Managers & Admission Desk',
    bodyKey: 'Watch live bed status, answer urgency requests, view ward cameras, and plan nurse shifts.',
    openKey: 'Open Dashboard',
    shotAltKey: 'Ward Dashboard overview: beds occupied, the admission queue and open alerts',
    href: APP_PATHS.dashboard,
  },
  {
    id: 'admin',
    titleKey: 'Admin Console',
    audienceKey: 'Hospital Admin & MedGuard Team',
    bodyKey: 'Manage staff permissions, ward beds, vitals limits, drug formulary, camera zones, and audit logs.',
    openKey: 'Open Admin Console',
    shotAltKey: 'Admin Console overview: wards, beds, staff and an emergency-access review',
    href: APP_PATHS.admin,
  },
];

export const appTitleKey = (id: PlatformAppId) => APP_LINKS.find((l) => l.id === id)?.titleKey ?? id;

/** The app the main button should continue to: the last one used (if still allowed) or the first allowed. */
export function continueTarget(session: CentralSession | null, prefs: PlatformPrefs): AppLink | undefined {
  const id = session
    ? prefs.lastApp && canAccessApp(session.user.role, prefs.lastApp)
      ? prefs.lastApp
      : getAllowedApps(session.user.role)[0]
    : prefs.lastApp;
  return id ? APP_LINKS.find((l) => l.id === id) : undefined;
}
