import { Bell, Building2, ChevronDown, Clock, Home, Lock, LogOut, ShieldPlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LangToggle } from '../components/LangToggle';
import { WARDS } from '../mock/data';
import { useStore, useT } from '../state/store';
import { formatTime } from '../utils/format';
import { useNow } from '../utils/hooks';

function LiveStatus() {
  const { serverDown, liveOn } = useStore();
  const t = useT();
  // Same chip as the other apps' top bars (tb-status, packages/shared/styles/shell.css)
  const [tone, word] = serverDown ? ['is-bad', t('top.offline')] : liveOn ? ['', t('top.live')] : ['is-idle', t('top.paused')];
  return <span className={`tb-status ${tone}`}>{word}</span>;
}

/** Current time (12-hour, English digits), refreshed every 30 s. */
function WardClock() {
  const now = useNow();
  return (
    <span className="hidden items-center gap-2 text-sm font-semibold text-ink-700 tabular-nums xl:inline-flex">
      <Clock size={16} strokeWidth={1.75} aria-hidden />
      {formatTime(new Date(now).toISOString())}
    </span>
  );
}

/** Avatar + name; opens a small menu with Lock screen and Log out. */
function UserMenu() {
  const { user, role, dispatch, toast } = useStore();
  const t = useT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const initials = user.name.split(' ').map((p) => p[0]).join('');

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('keydown', close);
    };
  }, [open]);

  return (
    <div ref={box} className="relative md:border-l md:border-border-subtle md:pl-3">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('user.menu')}
        title={`${user.name} · ${t(`role.${role}`)}`}
        onClick={() => setOpen((o) => !o)}
        className="tb-user"
      >
        <span aria-hidden className="tb-avatar">{initials}</span>
        {/* Name shows on wide screens; on narrow ones the initials stay and the name is in the tooltip. */}
        <span className="tb-user-name hidden lg:block">{user.name}</span>
        <ChevronDown size={16} aria-hidden className="hidden text-ink-700 sm:block" />
      </button>

      {open && (
        <div role="menu" className="tb-menu">
          <div className="tb-menu-head">
            <div className="font-semibold">{user.name}</div>
            <div className="text-sm text-ink-700">{t(`role.${role}`)}</div>
          </div>
          <a
            href="/"
            role="menuitem"
            className="tb-menu-item"
          >
            <Home strokeWidth={1.75} aria-hidden /> {t('user.portal')}
          </a>
          <button
            type="button"
            role="menuitem"
            onClick={() => { setOpen(false); dispatch({ type: 'lock', reason: 'manual' }); }}
            className="tb-menu-item"
          >
            <Lock strokeWidth={1.75} aria-hidden /> {t('user.lock')}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => { setOpen(false); dispatch({ type: 'logout' }); toast(t('user.loggedOut')); }}
            className="tb-menu-item"
          >
            <LogOut strokeWidth={1.75} aria-hidden /> {t('user.logout')}
          </button>
        </div>
      )}
    </div>
  );
}

export function TopBar() {
  const { ward, wardId, openAlerts, alertsOpen, dispatch } = useStore();
  const t = useT();

  return (
    <header className="topbar flex h-16 items-center gap-2 whitespace-nowrap px-3 md:gap-4 md:px-8 2xl:gap-6">
      {/* MedGuard logo on phones (desktop shows it at the top of the sidebar). */}
      <span role="img" aria-label={t('app.name')} title={t('app.name')} className="skeuo-icon grid h-10 w-10 shrink-0 place-items-center rounded-control md:hidden">
        <ShieldPlus size={22} strokeWidth={1.75} aria-hidden />
      </span>
      {/* Ward switcher with the hospital underneath. The native select covers the whole block (48 px target). */}
      <label className="relative flex h-12 min-w-0 cursor-pointer items-center gap-2 rounded-control pl-1 pr-2 md:gap-3 md:pr-3 transition-colors duration-150 ease-out hover:bg-page focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary-600">
        <span aria-hidden className="skeuo-icon hidden h-10 w-10 shrink-0 items-center justify-center rounded-control sm:flex">
          <Building2 size={20} strokeWidth={1.75} />
        </span>
        <span aria-hidden className="min-w-0 leading-5">
          <span className="flex items-center gap-1 font-semibold text-ink-900 [&>svg]:shrink-0"><span className="truncate">
            {ward.name}</span> <ChevronDown size={16} className="text-ink-700" />
          </span>
          <span className="hidden truncate text-sm text-ink-700 sm:block">{ward.hospital}</span>
        </span>
        <span className="sr-only">{t('top.ward')}</span>
        <select
          value={wardId}
          onChange={(e) => dispatch({ type: 'set-ward', wardId: e.target.value })}
          className="absolute inset-0 cursor-pointer opacity-0 focus:outline-none"
        >
          {WARDS.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </label>

      <WardClock />


      <div className="ml-auto flex shrink-0 items-center gap-2 md:gap-3">
        <span className="hidden sm:contents"><LiveStatus /></span>
        <LangToggle />

        <button
          type="button"
          aria-expanded={alertsOpen}
          aria-controls="alerts-panel"
          aria-label={openAlerts ? `${t('top.alerts')} · ${openAlerts}` : t('top.alerts')}
          title={t('top.alerts')}
          onClick={() => dispatch({ type: 'alerts-open', open: !alertsOpen })}
          className={`tb-icon-btn ${alertsOpen ? 'is-active' : ''}`}
        >
          <Bell size={20} strokeWidth={1.75} aria-hidden />
          {openAlerts > 0 && <span className="tb-count badge-pop">{openAlerts}</span>}
        </button>

        <UserMenu />
      </div>
    </header>
  );
}
