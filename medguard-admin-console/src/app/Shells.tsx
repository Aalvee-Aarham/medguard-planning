import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  BedDouble,
  Bell,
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
  /** Section label key the link sits under */
  group: string;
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
    <div ref={box} className="relative border-l border-border-subtle pl-3">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('user.menu')}
        onClick={() => setOpen((o) => !o)}
        className="tb-user"
      >
        <span aria-hidden className="tb-avatar">{initials}</span>
        <span className="tb-user-name hidden lg:block">{user.name}</span>
        <ChevronDown size={16} aria-hidden className="text-ink-700" />
      </button>

      {open && (
        <div role="menu" className="tb-menu">
          <div className="tb-menu-head">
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
            className="tb-menu-item"
          >
            <Lock strokeWidth={1.75} aria-hidden /> {t('user.lock')}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              dispatch({ type: 'logout' });
              toast(t('user.loggedOut'));
            }}
            className="tb-menu-item"
          >
            <LogOut strokeWidth={1.75} aria-hidden /> {t('user.logout')}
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
  bell,
}: {
  orgName: string;
  areaLabel: string;
  items: NavItem[];
  /** Top-bar bell: where the things waiting for this person live, and how many */
  bell: { to: string; count: number };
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
        <div className="side-brand">
          <span aria-hidden className="side-brand-logo">
            <ShieldPlus size={20} strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <span className="side-brand-name">MedGuard</span>
            <span className="side-brand-app truncate">{t('app.console')}</span>
          </div>
        </div>

        <nav aria-label={t('nav.label')} className="flex-1 overflow-y-auto py-3">
          {[...new Set(items.map((i) => i.group))].map((group) => (
          <div key={group} className="mb-3">
          <p className="side-group">{t(group)}</p>
          <ul aria-label={t(group)} className="space-y-0.5">
            {items.filter((i) => i.group === group).map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} className="side-link">
                    <Icon strokeWidth={1.75} aria-hidden />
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
          </div>
          ))}
        </nav>

        <div className="side-foot">
          <a href="/" className="side-foot-link">
            <Home size={16} aria-hidden /> {t('nav.portal')}
          </a>
          {import.meta.env.DEV && (
            <button
              type="button"
              data-dev-toggle
              onClick={openDevPanel}
              className="side-dev-btn"
            >
              <Wrench size={16} aria-hidden /> Dev panel
            </button>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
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

            <div className="flex items-center gap-3">
              <span className={`tb-status ${serverDown ? 'is-bad' : ''}`}>{serverDown ? t('top.offline') : t('top.online')}</span>
              <LangToggle />
              <NavLink
                to={bell.to}
                aria-label={bell.count ? `${t('top.notifications')} · ${bell.count}` : t('top.notifications')}
                title={t('top.notifications')}
                className="tb-icon-btn"
              >
                <Bell size={20} strokeWidth={1.75} aria-hidden />
                {bell.count > 0 && <span className="tb-count">{bell.count}</span>}
              </NavLink>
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
    { to: '/hospital', labelKey: 'nav.overview', icon: LayoutDashboard, end: true, group: 'nav.group.hospital' },
    { to: '/hospital/staff', labelKey: 'nav.staff', icon: Users, group: 'nav.group.people' },
    { to: '/hospital/beds', labelKey: 'nav.beds', icon: BedDouble, group: 'nav.group.hospital' },
    { to: '/hospital/shift-rules', labelKey: 'nav.shiftRules', icon: Clock, group: 'nav.group.people' },
    { to: '/hospital/vitals', labelKey: 'nav.vitals', icon: HeartPulse, group: 'nav.group.clinical' },
    { to: '/hospital/formulary', labelKey: 'nav.formulary', icon: Pill, group: 'nav.group.clinical' },
    { to: '/hospital/emergency-access', labelKey: 'nav.emergency', icon: ShieldAlert, badge: pendingEmergency, group: 'nav.group.review' },
    { to: '/hospital/audit', labelKey: 'nav.audit', icon: FileClock, group: 'nav.group.review' },
    { to: '/hospital/subscription', labelKey: 'nav.subscription', icon: CreditCard, group: 'nav.group.account' },
    { to: '/hospital/settings', labelKey: 'nav.settings', icon: Settings, group: 'nav.group.account' },
  ];

  return (
    <ConsoleShell
      orgName={activeHospital.name}
      areaLabel={t('area.hospital')}
      items={items}
      bell={{ to: '/hospital/emergency-access', count: pendingEmergency }}
    />
  );
}

export function MedguardShell() {
  const { hospitals, cameras, bmdcChecks } = useStore();
  const t = useT();
  const defaultHospitalId = hospitals[0]?.id ?? 'H-1';
  const defaultCameraId = cameras.find((c) => c.id === 'CAM-02')?.id ?? cameras[0]?.id ?? 'CAM-02';
  const bmdcIssues = bmdcChecks.filter((b) => b.status !== 'passed').length;

  const items: NavItem[] = [
    { to: '/medguard', labelKey: 'nav.hospitals', icon: Hospital, end: true, group: 'nav.group.hospitals' },
    { to: '/medguard/onboard', labelKey: 'nav.onboard', icon: PlusCircle, group: 'nav.group.hospitals' },
    { to: `/medguard/hospitals/${defaultHospitalId}/structure`, labelKey: 'nav.structure', icon: FolderTree, group: 'nav.group.hospitals' },
    { to: `/medguard/hospitals/${defaultHospitalId}/cameras`, labelKey: 'nav.cameras', icon: Camera, group: 'nav.group.devices' },
    { to: `/medguard/cameras/${defaultCameraId}/mapping`, labelKey: 'nav.mapping', icon: ScanEye, group: 'nav.group.devices' },
    { to: `/medguard/hospitals/${defaultHospitalId}/infra`, labelKey: 'nav.servers', icon: Server, group: 'nav.group.devices' },
    { to: '/medguard/billing', labelKey: 'nav.billing', icon: CreditCard, group: 'nav.group.business' },
    { to: '/medguard/formulary', labelKey: 'nav.baseFormulary', icon: Pill, group: 'nav.group.business' },
    { to: '/medguard/bmdc', labelKey: 'nav.bmdc', icon: FileCheck2, badge: bmdcIssues, group: 'nav.group.business' },
    { to: '/medguard/support', labelKey: 'nav.support', icon: LifeBuoy, group: 'nav.group.team' },
    { to: '/medguard/audit', labelKey: 'nav.teamAudit', icon: FileClock, group: 'nav.group.team' },
  ];

  return <ConsoleShell orgName="MedGuard AI" areaLabel={t('area.medguard')} items={items} bell={{ to: '/medguard/bmdc', count: bmdcIssues }} />;
}
