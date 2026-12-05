import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle, Bell, BedDouble, CalendarDays, CheckCircle2, ChevronDown, ClipboardCheck, Footprints, Home, LayoutDashboard, ListOrdered,
  Lock, Mic, RefreshCw, Search, ServerOff, Settings, UserRound, Users, Video, WifiOff, Wrench, type LucideIcon,
} from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../state/store'
import { approvalRequests, goingFalls, myAlerts, nameOf, openAlerts, ward } from '../state/select'
import { ROLE_LABEL, roleKey } from '../lib/perms'
import { shiftProgress } from '../lib/clinical'
import { dur, fmtTime } from '../lib/format'
import { myShiftEnd } from '../state/actions'
import { beep } from '../lib/sound'
import { cx } from '../components/ui'
import { LangToggle } from '../components/LangToggle'
import { Toast } from '../components/overlays'
import { DEV_ON, DevPanel, openDevPanel } from '../dev/DevPanel'
import { FallAlarm } from './FallAlarm'
import { LockOverlay, useAutoLock } from './Gates'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  badge?: number
  center?: boolean
  /** Sidebar group: daily ward work, or tools */
  tools?: boolean
}

function useNav(): { bottom: NavItem[]; side: NavItem[] } {
  const { s, me, can } = useApp()
  const alerts = openAlerts(s, me).length
  const approvals = approvalRequests(s).length
  if (!me) return { bottom: [], side: [] }
  const rk = roleKey(me)
  const alertsItem: NavItem = { to: '/alerts', label: 'Alerts', icon: Bell, badge: alerts }
  const meItem: NavItem = { to: '/me', label: 'Me', icon: UserRound }
  const patients: NavItem = { to: '/patients', label: 'Patients', icon: Users }
  if (rk === 'manager') {
    const bottom = [{ to: '/manager', label: 'Overview', icon: LayoutDashboard }, patients, { to: '/manager/queue', label: 'Queue', icon: ListOrdered }, alertsItem, meItem]
    const side = [
      bottom[0], patients, { to: '/manager/beds', label: 'Beds', icon: BedDouble }, bottom[2], alertsItem,
      ...(can('approve') ? [{ to: '/approvals', label: 'Approvals', icon: ClipboardCheck, badge: approvals }] : []),
      { to: '/manager/shift-plan', label: 'Shifts', icon: CalendarDays, tools: true },
      { to: '/camera', label: 'Camera', icon: Video, tools: true },
    ]
    return { bottom, side }
  }
  if (rk === 'desk') {
    const bottom = [patients, { to: '/manager/queue', label: 'Queue', icon: ListOrdered }, meItem]
    return { bottom, side: bottom.slice(0, 2) }
  }
  const bottom = [{ to: '/home', label: 'Home', icon: Home }, patients, { to: '/command', label: 'Command', icon: Mic, center: true }, alertsItem, meItem]
  const side = [
    bottom[0], patients, { to: '/manager/beds', label: 'Beds', icon: BedDouble }, alertsItem,
    ...(can('approve') ? [{ to: '/approvals', label: 'Approvals', icon: ClipboardCheck, badge: approvals }] : []),
    { ...bottom[2], center: false, tools: true },
    ...(can('camera') ? [{ to: '/camera', label: 'Camera', icon: Video, tools: true }] : []),
    ...(can('nurseShifts') ? [{ to: '/shifts', label: 'My shifts', icon: CalendarDays, tools: true }] : []),
  ]
  return { bottom, side }
}

/** Sync dot + word, always in the top bar (rule 9: offline is visible) */
function SyncStatus() {
  const t = useT()
  const { s, online, connected } = useApp()
  const n = s.pending.length
  const [tone, word] = !online ? ['is-warn', t('Offline')] : !connected ? ['is-warn', t('Server unreachable')] : n ? ['is-warn', t('Syncing')] : ['', t('Synced')]
  return (
    <NavLink to="/sync" className={cx('tb-status', tone)}>
      {word}
      {n > 0 && <span className="tabular">· {n}</span>}
    </NavLink>
  )
}

/** Shift bar for wide screens: how much of this person's shift is gone */
function ShiftProgress() {
  const t = useT()
  const { s, me, now } = useApp()
  const end = me ? myShiftEnd(s, me.id, new Date(now)) : null
  if (!end) return <span className="text-small text-ink-700">{t('Off shift')}</span>
  const left = end.getTime() - now
  const { pct } = shiftProgress(new Date(now))
  return (
    <div className="flex w-52 flex-col gap-1">
      <div className="flex justify-between gap-2 text-caption text-ink-700 tabular">
        <span>{t('Shift ends {time}', { time: fmtTime(end) })}</span>
        <span className="font-semibold text-ink-900">{t('{d} left', { d: dur(left) })}</span>
      </div>
      <div role="progressbar" aria-label={t('Shift progress')} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-1.5 overflow-hidden rounded-full bg-border-subtle">
        <div className="h-full rounded-full bg-primary-600" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/** 64 px, always visible: search, shift, then the same right side as the other apps: status, EN/BN, bell, who is acting */
function TopBar() {
  const t = useT()
  const { s, me, now } = useApp()
  const nav = useNavigate()
  const w = ward(s)
  const end = me ? myShiftEnd(s, me.id, new Date(now)) : null
  const alerts = openAlerts(s, me).length
  const left = end ? t('{d} left', { d: dur(end.getTime() - now) }) : t('Off shift')
  return (
    <header className="frost sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border-subtle px-3 md:px-6">
      {/* Phone: the ward and time left (the sidebar shows the ward on tablet and PC) */}
      <div className="flex min-w-0 flex-1 items-center gap-2 text-small md:hidden">
        <span className="truncate font-semibold text-ink-900">{w.name.replace('Neuro Ward ', 'Neuro ')}</span>
        <span className="shrink-0 text-ink-700 tabular">· {left}</span>
      </div>
      <form
        role="search"
        className="hidden max-w-md min-w-0 flex-1 lg:mr-auto lg:block"
        onSubmit={(e) => {
          e.preventDefault()
          const q = new FormData(e.currentTarget).get('q')?.toString().trim()
          nav(q ? `/patients?q=${encodeURIComponent(q)}` : '/patients')
        }}
      >
        <label className="relative block">
          <span className="sr-only">{t('Search by name, bed or ID')}</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-ink-500" aria-hidden />
          <input name="q" type="search" placeholder={t('Search by name, bed or ID')} className="h-10 w-full rounded-control border border-border-subtle bg-page pr-3 pl-10 text-body placeholder:text-ink-500 focus:border-primary-600 focus:bg-surface focus:ring-4 focus:ring-primary-100 focus:outline-none" />
        </label>
      </form>
      <div className="hidden min-w-0 flex-1 md:block lg:hidden" />
      {/* The two-line shift bar does not fit the bar at large text sizes */}
      <span className={cx('hidden shrink-0 text-small whitespace-nowrap text-ink-700 tabular md:inline', s.settings.textSize <= 1.25 && 'xl:hidden')}>{left}</span>
      {s.settings.textSize <= 1.25 && (
        <div className="hidden xl:block">
          <ShiftProgress />
        </div>
      )}
      <SyncStatus />
      <LangToggle className="hidden md:flex" />
      <NavLink to="/alerts" aria-label={alerts ? t('Alerts') + ' · ' + alerts : t('Alerts')} title={t('Alerts')} className="tb-icon-btn hidden md:inline-grid">
        <Bell className="size-5" strokeWidth={1.75} aria-hidden />
        {alerts > 0 && <span className="tb-count">{alerts}</span>}
      </NavLink>
      <UserMenu />
    </header>
  )
}

/** Avatar + name + ▾, the same as the other apps. Holds Profile and settings and Lock (Switch user on shared devices). */
function UserMenu() {
  const t = useT()
  const { s, me, mutate } = useApp()
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => setOpen(false), [loc.pathname])
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', close)
    window.addEventListener('keydown', close)
    return () => {
      window.removeEventListener('mousedown', close)
      window.removeEventListener('keydown', close)
    }
  }, [open])
  if (!me) return null
  const shared = s.device.kind === 'shared'
  const name = me.short.replace(/^(Nurse|Sister) /, '')
  const initials = me.name.replace(/^(Dr\.|Nurse|Sister) /, '').split(' ').map((p) => p[0]).slice(0, 2).join('')
  return (
    <div ref={box} className="relative shrink-0 md:border-l md:border-border-subtle md:pl-3">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('Account menu') + ' · ' + me.short}
        onClick={() => setOpen((o) => !o)}
        className="tb-user"
      >
        <span aria-hidden className="tb-avatar">{initials}</span>
        <span className="tb-user-name hidden max-w-28 truncate lg:block">{name}</span>
        <ChevronDown className="hidden size-4 text-ink-700 sm:block" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="tb-menu">
          <div className="tb-menu-head">
            <p className="truncate font-semibold">{me.short}</p>
            <p className="truncate text-small text-ink-700">{t(ROLE_LABEL[roleKey(me)])}</p>
          </div>
          <NavLink to="/me" role="menuitem" className="tb-menu-item">
            <Settings strokeWidth={1.75} aria-hidden /> {t('Profile and settings')}
          </NavLink>
          <button type="button" role="menuitem" onClick={() => mutate((d) => void (d.session.locked = true))} className="tb-menu-item">
            <Lock strokeWidth={1.75} aria-hidden /> {shared ? t('Switch user') : t('Lock screen')}
          </button>
        </div>
      )}
    </div>
  )
}

function Banners() {
  const t = useT()
  const { s, me, online, connected, justSynced } = useApp()
  const loc = useLocation()
  const n = s.pending.length
  const conflict = s.conflicts.find((c) => !c.resolved)
  const going = goingFalls(s, me)
  // High tier: banner under the top bar with one action; stays until someone acts; sound once
  const high = myAlerts(s, me).find((a) => a.tier === 'high' && !a.ackAt && !a.closedAt)
  const heard = useRef(new Set<string>())
  useEffect(() => {
    if (high && !heard.current.has(high.id)) {
      heard.current.add(high.id)
      if (s.settings.sound && new Date(high.at).getTime() > Date.now() - 60000) beep(660, 200, 0.15)
    }
  }, [high, s.settings.sound])

  return (
    <section aria-label={t('Notices')} className="sticky top-16 z-20 flex flex-col">
      {!online && (
        <NavLink to="/sync" role="status" className="flex min-h-12 items-center gap-2 border-b border-warning-border bg-warning-bg px-4 py-2 text-body font-semibold text-warning-text">
          <WifiOff className="size-5 shrink-0" aria-hidden />
          {n ? t('Offline. {n} actions waiting to sync', { n }) : t('Offline. Changes are saved on this device.')}
        </NavLink>
      )}
      {online && !connected && (
        <NavLink to="/sync" role="status" className="flex min-h-12 items-center gap-2 border-b border-warning-border bg-warning-bg px-4 py-2 text-body font-semibold text-warning-text">
          <ServerOff className="size-5 shrink-0" aria-hidden />
          {t('Hospital server unreachable. Working from data on this device.')} {n > 0 && t('{n} actions waiting.', { n })}
        </NavLink>
      )}
      {connected && justSynced && (
        <div role="status" className="flex min-h-12 items-center gap-2 border-b border-success-border bg-success-bg px-4 py-2 text-body font-semibold text-success-text">
          <CheckCircle2 className="size-5" aria-hidden />
          {t('All synced')}
        </div>
      )}
      {conflict && (
        <NavLink to={`/sync/conflicts/${conflict.id}`} className="flex min-h-12 items-center gap-2 border-b border-warning-border bg-warning-bg px-4 py-2 text-body font-semibold text-warning-text">
          <RefreshCw className="size-5 shrink-0" aria-hidden />
          <span className="flex-1">{t('Sync conflict: a dose was marked by two people.')}</span>
          <span className="underline">{t('Resolve')}</span>
        </NavLink>
      )}
      {going.map((a) => (
        <NavLink key={a.id} to={a.goingBy === me?.id ? `/alerts/${a.id}/outcome` : `/alerts/${a.id}`} className="flex min-h-12 items-center gap-2 border-b border-danger-border bg-danger-bg px-4 py-2 text-body font-semibold text-danger-text">
          <Footprints className="size-5 shrink-0" aria-hidden />
          <span className="flex-1">
            {t(a.title, a.vars)}: {a.goingBy === me?.id ? t('you are going') : t('{name} is going', { name: nameOf(s, a.goingBy) })}
          </span>
          {a.goingBy === me?.id && <span className="underline">{t('Record outcome')}</span>}
        </NavLink>
      ))}
      {/* Home already shows the most urgent alert as a card; a banner too would say it twice */}
      {high && loc.pathname !== '/home' && (
        <NavLink to={high.kind === 'overdue' && high.doseId ? `/doses/${high.doseId}/overdue` : `/alerts/${high.id}`} className="flex min-h-12 items-center gap-2 border-b border-warning-border bg-warning-bg px-4 py-2 text-body font-semibold text-warning-text">
          <AlertTriangle className="size-5 shrink-0" aria-hidden />
          <span className="flex-1">{t(high.title, high.vars)}</span>
          <span className="underline">{t('Open')}</span>
        </NavLink>
      )}
    </section>
  )
}

function NavBadge({ n }: { n?: number }) {
  if (!n) return null
  return <span className="absolute -top-1 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-danger-text px-1 text-caption font-bold text-white tabular">{n}</span>
}

function BottomNav({ items }: { items: NavItem[] }) {
  const t = useT()
  return (
    <nav aria-label={t('Main')} className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-surface md:hidden">
      <ul className="flex h-16 items-stretch">
        {items.map((it) => (
          <li key={it.to} className="flex-1">
            <NavLink to={it.to} end={it.to === '/manager'} className="group flex h-full flex-col items-center justify-center gap-0.5 text-caption font-semibold text-ink-700 aria-[current=page]:text-primary-700">
              <span className={cx('relative grid place-items-center rounded-full transition-colors group-aria-[current=page]:bg-primary-100', it.center ? 'size-11 bg-primary-600 text-white group-aria-[current=page]:bg-primary-700 group-aria-[current=page]:text-white' : 'h-8 w-14')}>
                <it.icon className="size-6" strokeWidth={1.75} aria-hidden />
                <NavBadge n={it.badge} />
              </span>
              {t(it.label)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function SideLink({ item }: { item: NavItem }) {
  const t = useT()
  return (
    <NavLink to={item.to} end={item.to === '/manager'} className="side-link">
      <item.icon strokeWidth={1.75} aria-hidden />
      <span className="flex-1">{t(item.label)}</span>
      {!!item.badge && <span className="grid min-h-5 min-w-5 place-items-center rounded-full bg-danger-text px-1 text-caption font-semibold text-white tabular">{item.badge}</span>}
    </NavLink>
  )
}

/** Tablet and PC menu, the same as the other apps: brand, ward picker, Ward and Tools groups, All MedGuard apps + Dev at the bottom */
function Sidebar({ items }: { items: NavItem[] }) {
  const t = useT()
  const { s, me } = useApp()
  const w = ward(s)
  const groups: [string, NavItem[]][] = [
    [t('Ward'), items.filter((it) => !it.tools)],
    [t('Tools'), items.filter((it) => it.tools)],
  ]
  const wardText = (
    <span className="min-w-0 flex-1">
      <span className="block truncate font-semibold text-ink-900">{w.name}</span>
      <span className="block truncate text-small text-ink-700">{w.hospital}</span>
    </span>
  )
  const box = 'flex min-h-14 items-center gap-2 rounded-card bg-page px-3 py-2'
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-border-subtle bg-surface md:flex">
      <div className="side-brand">
        <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="size-9 shrink-0" />
        <div className="min-w-0">
          <span className="side-brand-name">MedGuard</span>
          <span className="side-brand-app truncate">{t('Ward App')}</span>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="px-3 pt-4 pb-1">
        {(me?.wards.length ?? 0) > 1 ? (
          <Link to="/ward" aria-label={t('Change ward')} className={cx(box, 'transition-colors hover:bg-primary-50')}>
            {wardText}
            <ChevronDown className="size-5 shrink-0 text-ink-700" strokeWidth={1.75} aria-hidden />
          </Link>
        ) : (
          <div className={box}>{wardText}</div>
        )}
        </div>
        <nav aria-label={t('Main')} className="py-3">
          {groups.map(
            ([label, list]) =>
              list.length > 0 && (
                <div key={label} role="group" aria-label={label} className="mb-3">
                  <p className="side-group" aria-hidden>
                    {label}
                  </p>
                  <ul className="flex flex-col gap-0.5">
                    {list.map((it) => (
                      <li key={it.to}>
                        <SideLink item={it} />
                      </li>
                    ))}
                  </ul>
                </div>
              ),
          )}
        </nav>
      </div>
      <div className="side-foot">
        <a href="/" className="side-foot-link">
          <Home className="size-4" aria-hidden /> {t('All MedGuard apps')}
        </a>
        {DEV_ON && (
          <button type="button" onClick={openDevPanel} className="side-dev-btn">
            <Wrench className="size-4" aria-hidden /> Dev panel
          </button>
        )}
      </div>
    </aside>
  )
}

export function Shell() {
  const { bottom, side } = useNav()
  const { s } = useApp()
  const loc = useLocation()
  useAutoLock()
  // block body: Chromium's scrollTo now returns a Promise, which React rejects as an effect cleanup
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc.pathname])
  return (
    <div className="min-h-dvh bg-page md:pl-[248px]">
      {/* Kept mounted under the lock overlay so unsaved input survives (W7); inert so Tab can't reach it either */}
      <div className="contents" inert={s.session.locked || undefined} aria-hidden={s.session.locked || undefined}>
        <Sidebar items={side} />
        <TopBar />
        <Banners />
        <main className="pb-[calc(64px+env(safe-area-inset-bottom))] md:pb-0">
          <div key={loc.pathname.split('/').slice(0, 3).join('/')} className="page-in">
            <Outlet />
          </div>
        </main>
        <BottomNav items={bottom} />
      </div>
      <Toast />
      <LockOverlay />
      <FallAlarm />
      <DevPanel />
    </div>
  )
}
