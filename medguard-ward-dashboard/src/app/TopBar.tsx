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
  const [dot, chip, word] = serverDown
    ? ['bg-danger-text', 'border-danger-border bg-danger-bg text-danger-text', t('top.offline')]
    : liveOn
      ? ['bg-success-text', 'border-success-border bg-success-bg text-success-text', t('top.live')]
      : ['bg-ink-500', 'border-border-subtle bg-neutral-bg text-neutral-text', t('top.paused')];
  return (
    <span className={`inline-flex h-8 items-center gap-2 rounded-full border px-3 text-sm font-semibold ${chip}`}>
      <span aria-hidden className={`h-2 w-2 rounded-full ${dot} ${liveOn && !serverDown ? 'animate-pulse' : ''}`} />
      {word}
    </span>
  );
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
    <div ref={box} className="relative md:border-l md:border-border-subtle md:pl-4">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('user.menu')}
        title={`${user.name} · ${t(`role.${role}`)}`}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 rounded-control p-1 text-left md:gap-3 md:pr-2 transition-colors duration-150 ease-out hover:bg-page"
      >
        <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-semibold text-surface ring-2 ring-primary-50 md:h-10 md:w-10 md:text-base md:ring-4">
          {initials}
        </span>
        {/* Name shows on wide screens; on narrow ones the initials stay and the name is in the tooltip. */}
        <span className="hidden leading-5 2xl:block">
          <span className="block font-semibold">{user.name}</span>
          <span className="block text-sm text-ink-700">{t(`role.${role}`)}</span>
        </span>
        <ChevronDown size={16} aria-hidden className="hidden text-ink-700 sm:block" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-2 w-56 card-soft py-2 shadow-float">
          <div className="border-b border-border-subtle px-4 pb-2 2xl:hidden">
            <div className="font-semibold">{user.name}</div>
            <div className="text-sm text-ink-700">{t(`role.${role}`)}</div>
          </div>
          <a
            href="/"
            role="menuitem"
            className="flex h-12 w-full items-center gap-3 px-4 text-primary-700 hover:bg-primary-50"
          >
            <Home size={20} strokeWidth={1.75} aria-hidden /> {t('user.portal')}
          </a>
          <button
            type="button"
            role="menuitem"
            onClick={() => { setOpen(false); dispatch({ type: 'lock', reason: 'manual' }); }}
            className="flex h-12 w-full items-center gap-3 px-4 hover:bg-primary-50"
          >
            <Lock size={20} strokeWidth={1.75} aria-hidden /> {t('user.lock')}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => { setOpen(false); dispatch({ type: 'logout' }); toast(t('user.loggedOut')); }}
            className="flex h-12 w-full items-center gap-3 px-4 hover:bg-primary-50"
          >
            <LogOut size={20} strokeWidth={1.75} aria-hidden /> {t('user.logout')}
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
      {/* MedGuard logo on phones (desktop shows it at the top of the rail). */}
      <span role="img" aria-label={t('app.name')} title={t('app.name')} className="skeuo-icon grid h-10 w-10 shrink-0 place-items-center rounded-xl md:hidden">
        <ShieldPlus size={22} strokeWidth={1.75} aria-hidden />
      </span>
      {/* Ward switcher with the hospital underneath. The native select covers the whole block (48 px target). */}
      <label className="relative flex h-12 min-w-0 cursor-pointer items-center gap-2 rounded-xl pl-1 pr-2 md:gap-3 md:pr-3 transition-colors duration-150 ease-out hover:bg-white/60 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary-600">
        <span aria-hidden className="skeuo-icon hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:flex">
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

      <span aria-hidden className="hidden h-8 w-px bg-border-subtle sm:block" />
      <span className="hidden sm:contents"><LiveStatus /></span>
      <WardClock />


      <div className="ml-auto flex shrink-0 items-center gap-1.5 md:gap-4">
        <LangToggle />

        <button
          type="button"
          aria-expanded={alertsOpen}
          aria-controls="alerts-panel"
          onClick={() => dispatch({ type: 'alerts-open', open: !alertsOpen })}
          className={`top-icon group relative inline-flex items-center gap-2 font-semibold max-md:size-11 max-md:justify-center max-md:rounded-2xl md:h-10 md:rounded-xl md:px-4 ${alertsOpen ? 'is-active' : ''}`}
        >
          <Bell size={20} strokeWidth={1.75} aria-hidden className="max-md:size-[22px] max-md:motion-safe:group-hover:animate-[bell-ring_600ms_ease-in-out]" />
          <span className="sr-only md:not-sr-only">{t('top.alerts')}</span>
          <span className={`min-w-6 rounded-full px-2 text-center text-sm tabular-nums max-md:absolute max-md:-right-1 max-md:-top-1 max-md:h-5 max-md:min-w-5 max-md:px-1 max-md:text-xs max-md:leading-5 max-md:font-semibold ${openAlerts ? 'bg-danger-text text-surface badge-pop' : 'bg-neutral-bg text-neutral-text max-md:hidden'}`}>
            {openAlerts}
          </span>
        </button>

        <UserMenu />
      </div>
    </header>
  );
}
