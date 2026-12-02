import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  Activity,
  BedDouble,
  Building2,
  Camera,
  ChevronDown,
  Clock,
  CreditCard,
  FileCheck2,
  FileClock,
  FolderTree,
  HeartPulse,
  Home,
  Hospital,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  LogOut,
  Pill,
  PlusCircle,
  ScanEye,
  Server,
  ServerOff,
  Settings,
  ShieldAlert,
  ShieldPlus,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LangToggle } from '../components/LangToggle';
import { ServerBanner } from '../components/States';
import { openDevPanel } from '../dev/devEvents';
import { useStore, useT } from '../state/store';
import { MaintenanceBanner } from './SystemStates';

interface NavItem {
  to: string;
  labelKey: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: number;
}

function UserMenu() {
  const { user, dispatch, toast } = useStore();
  const t = useT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('');

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative border-l border-border-subtle pl-4">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('user.menu')}
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 items-center gap-2.5 rounded-control px-2 text-left hover:bg-page"
      >
        <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-xs font-semibold text-surface">
          {initials}
        </span>
        <span className="text-sm font-semibold text-ink-900">{user.name}</span>
        <ChevronDown size={16} aria-hidden className="text-ink-700" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-2 w-56 rounded-card border border-border-subtle bg-surface py-1.5 shadow-float">
          <div className="border-b border-border-subtle px-4 py-2">
            <div className="text-sm font-semibold text-ink-900">{user.name}</div>
            <div className="text-xs text-ink-500">{user.email || user.phone}</div>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              dispatch({ type: 'lock', reason: 'manual' });
            }}
            className="flex h-11 w-full items-center gap-2.5 px-4 text-sm text-ink-900 hover:bg-primary-50"
          >
            <Lock size={18} strokeWidth={1.75} aria-hidden /> {t('user.lock')}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              dispatch({ type: 'logout' });
              toast(t('user.loggedOut'));
            }}
            className="flex h-11 w-full items-center gap-2.5 px-4 text-sm text-ink-900 hover:bg-primary-50"
          >
            <LogOut size={18} strokeWidth={1.75} aria-hidden /> {t('user.logout')}
          </button>
        </div>
      )}
    </div>
  );
}

function ConsoleShell({
  orgName,
  areaLabel,
  items,
}: {
  orgName: string;
  areaLabel: string;
  items: NavItem[];
}) {
  const { serverDown } = useStore();
  const t = useT();
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(mainRef.current, { opacity: 0, y: 6, duration: 0.18, ease: 'power2.out', clearProps: 'opacity,transform' });
      });
      return () => mm.revert();
    },
    { dependencies: [pathname], scope: mainRef },
  );

  return (
    <div className="flex min-h-screen bg-page text-ink-900">
      <a href="#main-content" className="skip-link visually-hidden">
        {t('skip.main')}
      </a>

      {/* 248 px flat white sidebar (PLAN.md §4 & UI Theme Prompt §1, §6) */}
      <aside className="sticky top-0 flex h-screen w-[248px] shrink-0 flex-col border-r border-border-subtle bg-surface">
        <div className="flex h-16 items-center gap-3 border-b border-border-subtle px-5">
          <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-control bg-primary-600 text-surface">
            <ShieldPlus size={20} strokeWidth={1.75} />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-bold text-ink-900">{t('app.name')}</div>
            <div className="truncate text-xs font-semibold text-ink-500">{t('app.console')}</div>
          </div>
        </div>

        <nav aria-label={t('nav.label')} className="flex-1 overflow-y-auto py-3">
          <ul className="space-y-0.5">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex h-11 items-center gap-3 border-l-[3px] px-4 text-sm font-semibold transition-colors ${
                        isActive
                          ? 'border-primary-600 bg-primary-50 text-primary-700'
                          : 'border-transparent text-ink-700 hover:bg-page hover:text-ink-900'
                      }`
                    }
                  >
                    <Icon size={20} strokeWidth={1.75} aria-hidden className="shrink-0" />
                    <span className="truncate">{t(item.labelKey)}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="ml-auto rounded-full bg-warning-bg px-2 py-0.5 text-xs font-bold tabular-nums text-warning-text ring-1 ring-warning-border">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-border-subtle p-3 space-y-2">
          <a
            href="/"
            className="flex h-10 w-full items-center justify-center gap-2 rounded-control border border-border-subtle bg-surface px-3 text-sm font-semibold text-primary-700 hover:bg-primary-50"
          >
            <Home size={16} aria-hidden /> {t('nav.portal')}
          </a>
          {import.meta.env.DEV && (
            <button
              type="button"
              data-dev-toggle
              onClick={openDevPanel}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-control bg-ink-900 px-3 text-sm font-semibold text-surface hover:opacity-90"
            >
              <Wrench size={16} aria-hidden /> Dev panel
            </button>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-30">
          <header className="topbar flex h-16 items-center justify-between gap-4 border-b border-border-subtle px-8">
            <div className="flex min-w-0 items-center gap-3 text-sm">
              <span className="flex items-center gap-2 font-semibold text-ink-900">
                <Building2 size={18} strokeWidth={1.75} aria-hidden className="text-primary-600" />
                <span className="truncate">{orgName}</span>
              </span>
              <span aria-hidden className="text-ink-500">·</span>
              <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-700">
                {areaLabel}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                  serverDown
                    ? 'border-danger-border bg-danger-bg text-danger-text'
                    : 'border-success-border bg-success-bg text-success-text'
                }`}
              >
                {serverDown ? <ServerOff size={14} aria-hidden /> : <Activity size={14} aria-hidden />}
                {serverDown ? t('top.offline') : t('top.online')}
              </span>
              <LangToggle />
              <UserMenu />
            </div>
          </header>
          <ServerBanner />
          <MaintenanceBanner />
        </div>

        <main id="main-content" ref={mainRef} className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function HospitalShell() {
  const { activeHospital, emergencyAccess } = useStore();
  const t = useT();
  const pendingEmergency = emergencyAccess.filter(
    (e) => e.hospitalId === activeHospital.id && e.status === 'pending',
  ).length;

  const items: NavItem[] = [
    { to: '/hospital', labelKey: 'nav.overview', icon: LayoutDashboard, end: true },
    { to: '/hospital/staff', labelKey: 'nav.staff', icon: Users },
    { to: '/hospital/beds', labelKey: 'nav.beds', icon: BedDouble },
    { to: '/hospital/shift-rules', labelKey: 'nav.shiftRules', icon: Clock },
    { to: '/hospital/vitals', labelKey: 'nav.vitals', icon: HeartPulse },
    { to: '/hospital/formulary', labelKey: 'nav.formulary', icon: Pill },
    { to: '/hospital/emergency-access', labelKey: 'nav.emergency', icon: ShieldAlert, badge: pendingEmergency },
    { to: '/hospital/audit', labelKey: 'nav.audit', icon: FileClock },
    { to: '/hospital/subscription', labelKey: 'nav.subscription', icon: CreditCard },
    { to: '/hospital/settings', labelKey: 'nav.settings', icon: Settings },
  ];

  return <ConsoleShell orgName={activeHospital.name} areaLabel={t('area.hospital')} items={items} />;
}

export function MedguardShell() {
  const { hospitals, cameras, bmdcChecks } = useStore();
  const t = useT();
  const defaultHospitalId = hospitals[0]?.id ?? 'H-1';
  const defaultCameraId = cameras.find((c) => c.id === 'CAM-02')?.id ?? cameras[0]?.id ?? 'CAM-02';
  const bmdcIssues = bmdcChecks.filter((b) => b.status !== 'passed').length;

  const items: NavItem[] = [
    { to: '/medguard', labelKey: 'nav.hospitals', icon: Hospital, end: true },
    { to: '/medguard/onboard', labelKey: 'nav.onboard', icon: PlusCircle },
    { to: `/medguard/hospitals/${defaultHospitalId}/structure`, labelKey: 'nav.structure', icon: FolderTree },
    { to: `/medguard/hospitals/${defaultHospitalId}/cameras`, labelKey: 'nav.cameras', icon: Camera },
    { to: `/medguard/cameras/${defaultCameraId}/mapping`, labelKey: 'nav.mapping', icon: ScanEye },
    { to: `/medguard/hospitals/${defaultHospitalId}/infra`, labelKey: 'nav.servers', icon: Server },
    { to: '/medguard/billing', labelKey: 'nav.billing', icon: CreditCard },
    { to: '/medguard/formulary', labelKey: 'nav.baseFormulary', icon: Pill },
    { to: '/medguard/bmdc', labelKey: 'nav.bmdc', icon: FileCheck2, badge: bmdcIssues },
    { to: '/medguard/support', labelKey: 'nav.support', icon: LifeBuoy },
    { to: '/medguard/audit', labelKey: 'nav.teamAudit', icon: FileClock },
  ];

  return <ConsoleShell orgName="MedGuard AI" areaLabel={t('area.medguard')} items={items} />;
}
