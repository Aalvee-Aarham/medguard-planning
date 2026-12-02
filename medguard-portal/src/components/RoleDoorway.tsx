import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUpRight,
  HeartHandshake,
  LayoutDashboard,
  Lock,
  Pause,
  Play,
  ShieldCheck,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react';
import { APP_PATHS, canAccessApp, getAllowedApps, type CentralSession, type PlatformAppId, type PlatformDB, type PlatformPrefs } from '@medguard/shared';
import { HeroClinicalCanvas } from './HeroClinicalCanvas';

interface AppDoorwayLink {
  id: PlatformAppId;
  icon: LucideIcon;
  titleKey: string;
  roleShortKey: string;
  href: string;
  primary?: boolean;
}

const APP_LINKS: AppDoorwayLink[] = [
  {
    id: 'ward',
    icon: Stethoscope,
    titleKey: 'Ward App',
    roleShortKey: 'Nurses & Doctors',
    href: APP_PATHS.ward,
    primary: true,
  },
  {
    id: 'profile',
    icon: HeartHandshake,
    titleKey: 'Health Profile',
    roleShortKey: 'Patients & Family',
    href: APP_PATHS.profile,
  },
  {
    id: 'dashboard',
    icon: LayoutDashboard,
    titleKey: 'Ward Dashboard',
    roleShortKey: 'Control Room',
    href: APP_PATHS.dashboard,
  },
  {
    id: 'admin',
    icon: ShieldCheck,
    titleKey: 'Admin Console',
    roleShortKey: 'Hospital Admin',
    href: APP_PATHS.admin,
  },
];

interface RoleDoorwayProps {
  prefs: PlatformPrefs;
  db: PlatformDB;
  session: CentralSession | null;
  onOpenApp: (app: PlatformAppId) => void;
  onRequireAuth: (app: PlatformAppId) => void;
  t: (k: string, v?: Record<string, string | number>) => string;
}

export function RoleDoorway({ prefs, db, session, onOpenApp, onRequireAuth, t }: RoleDoorwayProps) {
  const lastLink = prefs.lastApp ? APP_LINKS.find((d) => d.id === prefs.lastApp) : undefined;
  const activeBeds = db.beds.length ? db.beds.filter((b) => b.status === 'occupied').length : 8;

  const [hoveredApp, setHoveredApp] = useState<PlatformAppId | null>(null);
  const [paused, setPaused] = useState(false);
  const [cycleIdx, setCycleIdx] = useState(0);

  useEffect(() => {
    if (paused || hoveredApp) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setCycleIdx((i) => (i + 1) % APP_LINKS.length);
    }, 4200);
    return () => window.clearInterval(id);
  }, [paused, hoveredApp]);

  const activeId = hoveredApp ?? APP_LINKS[cycleIdx].id;
  const allowedApps = session ? getAllowedApps(session.user.role) : null;
  const highlightedApp: PlatformAppId | null = session
    ? prefs.lastApp && canAccessApp(session.user.role, prefs.lastApp)
      ? prefs.lastApp
      : (allowedApps?.[0] ?? null)
    : null;

  return (
    <section
      id="top"
      className="hero-doorway-shell relative overflow-x-clip text-ink-900"
    >
      <div className="hero-doorway relative">
        {/* Transparent clinical safety dial & ECG telemetry canvas floating over the unified parallax backdrop */}
        <HeroClinicalCanvas
          activeApp={activeId}
          paused={paused}
          labels={{
            bedTag: 'BED 7 · VITALS LIVE',
            bedSub: 'BP 120/80 · SPO2 98%',
            guardTag: 'RX ALLERGY GUARD',
            guardSub: 'PENICILLIN PINNED',
            qrTag: 'HOME QR · SHIELD',
            qrSub: '4 APPS SYNCED',
          }}
        />

        {/* Top breathing bar below centered floating frosted glass navbar */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1320px] self-start items-center justify-between gap-2 px-5 pt-22 sm:px-8 sm:pt-26">
          <div className="inline-flex max-w-[calc(100%-52px)] items-center gap-2 rounded-full border border-border-subtle bg-white/85 px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap text-ink-900 shadow-xs backdrop-blur-md sm:px-3.5 sm:text-caption">
            <span className="relative flex size-2 shrink-0" aria-hidden>
              <span className="pulse-halo absolute inline-flex h-full w-full rounded-full bg-success-border opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-success-text" />
            </span>
            <span className="truncate">{t('Shanti Hospital · Dhaka Network')}</span>
            <span className="shrink-0 text-ink-500">·</span>
            <span className="shrink-0 tabular-nums text-primary-700">{t('{n} beds active', { n: activeBeds })}</span>
          </div>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? t('Play sync') : t('Pause sync')}
            title={paused ? t('Play sync') : t('Pause sync')}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-white/85 px-3.5 text-caption font-semibold text-ink-700 shadow-xs backdrop-blur-md transition-colors hover:border-primary-600 hover:text-primary-700"
          >
            {paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
            <span className="hidden sm:inline">{paused ? t('Play sync') : t('Pause sync')}</span>
          </button>
        </div>

        {/* Bottom-Anchored Editorial Lockup (2-line headline above single-row 4 workspace doorways) */}
        <div className="relative z-10 mx-auto w-full max-w-[1320px] px-5 pb-8 sm:px-8 sm:pb-12">
          {/* Returning device fast-path capsule */}
          {lastLink && (
            <a
              href={lastLink.href}
              onClick={() => onOpenApp(lastLink.id)}
              className="stage-enter portal-btn-press mb-5 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-primary-100 bg-white/95 px-4 py-1.5 text-small font-semibold text-ink-900 shadow-sm backdrop-blur-md hover:border-primary-600"
            >
              <span className="text-primary-700">{t('Quick continue on this device')}</span>
              <span className="text-ink-500">·</span>
              <span>{prefs.lastPersonaName ?? t(lastLink.titleKey)}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-600 px-2.5 py-0.5 text-caption font-bold text-white">
                {t('Continue to {app}', { app: t(lastLink.titleKey) })}
                <ArrowUpRight className="size-3.5" aria-hidden />
              </span>
            </a>
          )}

          <div className="flex flex-col items-start gap-6 sm:gap-7">
            {/* Crisp Clinical Two-Tone Display Headline */}
            <h1 className="max-w-[12.2em] text-[clamp(2rem,3.8vw,3.5rem)] leading-[1.06] font-normal tracking-[-0.025em] text-ink-900">
              {t('Connecting bedside safety to')}{' '}
              <span className="font-semibold text-primary-600">{t('human care.')}</span>
            </h1>

            {/* Clean App Doorway Links in a single horizontal row below the headline */}
            <div id="workspaces" className="w-full">
              {/* Frosted glass workspace doorway buttons */}
              <nav aria-label={t('Pick your workspace')} className="flex flex-wrap items-center gap-2.5 whitespace-nowrap">
              {APP_LINKS.map((link) => {
                const Icon = link.icon;
                const allowed = !session || canAccessApp(session.user.role, link.id);
                const isHighlighted = allowed && link.id === highlightedApp;
                return (
                  <a
                    key={link.id}
                    href={allowed ? link.href : '#'}
                    onClick={(e) => {
                      if (!session) {
                        e.preventDefault();
                        onRequireAuth(link.id);
                        return;
                      }
                      if (!allowed) {
                        e.preventDefault();
                        return;
                      }
                      onOpenApp(link.id);
                    }}
                    onMouseEnter={() => setHoveredApp(link.id)}
                    onMouseLeave={() => setHoveredApp(null)}
                    onFocus={() => setHoveredApp(link.id)}
                    onBlur={() => setHoveredApp(null)}
                    aria-disabled={!allowed}
                    title={!allowed ? 'Restricted for your role' : undefined}
                    className={`group portal-btn-press inline-flex min-h-11 items-center gap-2 rounded-lg px-3.5 text-small font-semibold transition-colors ${
                      isHighlighted
                        ? 'bg-primary-600 text-white shadow-md hover:bg-primary-700'
                        : allowed
                          ? 'portal-glass-btn text-ink-900 hover:text-primary-700'
                          : 'portal-glass-btn-locked cursor-not-allowed text-ink-500'
                    }`}
                  >
                    <Icon
                      className={`size-4 transition-colors ${
                        isHighlighted
                          ? 'text-white'
                          : allowed
                            ? 'text-primary-600 group-hover:text-primary-700'
                            : 'text-ink-500'
                      }`}
                      aria-hidden
                    />
                    <span>{t(link.titleKey)}</span>
                    {allowed ? (
                      <ArrowUpRight
                        className={`size-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                          isHighlighted ? 'text-primary-100' : 'text-primary-600 group-hover:text-primary-700'
                        }`}
                        aria-hidden
                      />
                    ) : (
                      <Lock className="size-3.5 text-ink-500" aria-hidden />
                    )}
                  </a>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom Scroll Cue */}
        <div className="mt-8 flex justify-center pt-4 sm:justify-start">
          <a
            href="#how-it-works"
            className="inline-flex min-h-9 items-center gap-2 text-caption font-medium text-ink-700 transition-colors hover:text-primary-700"
          >
            <span>{t('See how all 4 apps connect')}</span>
            <ArrowDown className="size-3.5" aria-hidden />
          </a>
        </div>
        </div>
      </div>
    </section>
  );
}
