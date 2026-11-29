import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  AlertTriangle, Bell, BedDouble, CalendarDays, CheckCircle2, ClipboardCheck, Footprints, Home, LayoutDashboard, ListOrdered,
  Mic, RefreshCw, ServerOff, UserRound, Users, Video, WifiOff, type LucideIcon,
} from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../state/store'
import { approvalRequests, goingFalls, myAlerts, nameOf, openAlerts, ward } from '../state/select'
import { roleKey } from '../lib/perms'
import { dur } from '../lib/format'
import { myShiftEnd } from '../state/actions'
import { beep } from '../lib/sound'
import { Avatar, cx } from '../components/ui'
import { Toast } from '../components/overlays'
import { DevPanel } from '../dev/DevPanel'
import { FallAlarm } from './FallAlarm'
import { LockOverlay, useAutoLock } from './Gates'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  badge?: number
  center?: boolean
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
    const side = [bottom[0], patients, bottom[2], { to: '/manager/shift-plan', label: 'Shifts', icon: CalendarDays }, { to: '/manager/beds', label: 'Beds', icon: BedDouble }, { to: '/camera', label: 'Camera', icon: Video }, ...(can('approve') ? [{ to: '/approvals', label: 'Approvals', icon: ClipboardCheck, badge: approvals }] : []), alertsItem, meItem]
    return { bottom, side }
  }
  if (rk === 'desk') {
    const bottom = [patients, { to: '/manager/queue', label: 'Queue', icon: ListOrdered }, meItem]
    return { bottom, side: bottom }
  }
  const bottom = [{ to: '/home', label: 'Home', icon: Home }, patients, { to: '/command', label: 'Command', icon: Mic, center: true }, alertsItem, meItem]
  const side = [
    bottom[0], patients, bottom[2], alertsItem,
    ...(can('approve') ? [{ to: '/approvals', label: 'Approvals', icon: ClipboardCheck, badge: approvals }] : []),
    { to: '/manager/beds', label: 'Beds', icon: BedDouble },
    ...(can('camera') ? [{ to: '/camera', label: 'Camera', icon: Video }] : []),
    ...(can('nurseShifts') ? [{ to: '/shifts', label: 'My shifts', icon: CalendarDays }] : []),
    meItem,
  ]
  return { bottom, side }
}

/** Sync dot + word, always in the top bar (rule 9: offline is visible) */
function SyncStatus() {
  const t = useT()
  const { s, online, connected } = useApp()
  const n = s.pending.length
  const [dot, word] = !online ? ['bg-warning-text', t('Offline')] : !connected ? ['bg-warning-text', t('Server unreachable')] : n ? ['bg-warning-text', t('Syncing')] : ['bg-success-text', t('Synced')]
  return (
    <NavLink to="/sync" className="flex min-h-10 items-center gap-1.5 rounded-control px-2 text-small font-semibold text-ink-700 hover:bg-primary-50">
      <span className={cx('size-2.5 rounded-full', dot)} aria-hidden />
      {word}
      {n > 0 && <span className="tabular">· {n}</span>}
    </NavLink>
  )
}

/** 56 px, always visible: ward, shift time left, sync, who is acting (shared devices never hide it) */
function TopBar() {
  const t = useT()
  const { s, me, now, mutate } = useApp()
  const w = ward(s)
  const end = me ? myShiftEnd(s, me.id, new Date(now)) : null
  const shared = s.device.kind === 'shared'
  return (
    <header className="frost sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border-subtle px-3 shadow-bar md:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2 text-small">
        <span className="truncate font-semibold text-ink-900">{w.name.replace('Neuro Ward ', 'Neuro ')}</span>
        <span className="hidden text-ink-700 sm:inline tabular">· {end ? t('{d} left', { d: dur(end.getTime() - now) }) : t('Off shift')}</span>
      </div>
      <SyncStatus />
      {me && (
        <button
          type="button"
          onClick={() => (shared ? mutate((d) => void (d.session.locked = true)) : undefined)}
          aria-label={shared ? t('Switch user. Signed in as {name}', { name: me.short }) : me.short}
          className="flex min-h-10 items-center gap-2 rounded-full py-1 pr-3 pl-1 hover:bg-primary-50"
        >
          <Avatar name={me.name} size={32} />
          <span className="max-w-28 truncate text-small font-semibold">{me.short.replace(/^(Nurse|Sister) /, '')}</span>
        </button>
      )}
    </header>
  )
}

function Banners() {
  const t = useT()
  const { s, me, online, connected, justSynced } = useApp()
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
    <div className="sticky top-14 z-20 flex flex-col">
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
      {high && (
        <NavLink to={high.kind === 'overdue' && high.doseId ? `/doses/${high.doseId}/overdue` : `/alerts/${high.id}`} className="flex min-h-12 items-center gap-2 border-b border-warning-border bg-warning-bg px-4 py-2 text-body font-semibold text-warning-text">
          <AlertTriangle className="size-5 shrink-0" aria-hidden />
          <span className="flex-1">{t(high.title, high.vars)}</span>
          <span className="underline">{t('Open')}</span>
        </NavLink>
      )}
    </div>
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

function Sidebar({ items }: { items: NavItem[] }) {
  const t = useT()
  const { s, me } = useApp()
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-border-subtle bg-surface md:flex">
      <div className="flex h-14 items-center gap-2 border-b border-border-subtle px-4">
        <img src="/icon.svg" alt="" className="size-8" />
        <span className="text-h3 font-bold text-primary-700">MedGuard</span>
      </div>
      <nav aria-label={t('Main')} className="flex-1 overflow-y-auto py-2">
        <ul>
          {items.map((it) => (
            <li key={it.to}>
              <NavLink to={it.to} end={it.to === '/manager'} className="relative flex min-h-12 items-center gap-3 px-4 text-body font-semibold text-ink-700 hover:bg-primary-50 aria-[current=page]:bg-primary-50 aria-[current=page]:text-primary-700 aria-[current=page]:before:absolute aria-[current=page]:before:inset-y-0 aria-[current=page]:before:left-0 aria-[current=page]:before:w-[3px] aria-[current=page]:before:bg-primary-600">
                <it.icon className="size-6" strokeWidth={1.75} aria-hidden />
                <span className="flex-1">{t(it.label)}</span>
                {!!it.badge && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-danger-text px-1.5 text-caption font-bold text-white tabular">{it.badge}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {me && <p className="border-t border-border-subtle px-4 py-3 text-caption text-ink-700">{ward(s).hospital}</p>}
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
      <Sidebar items={side} />
      <TopBar />
      <Banners />
      {/* Kept mounted under the lock overlay so unsaved input survives (W7) */}
      <main className="pb-[calc(64px+env(safe-area-inset-bottom))] md:pb-0" inert={s.session.locked || undefined} aria-hidden={s.session.locked || undefined}>
        <div key={loc.pathname.split('/').slice(0, 3).join('/')} className="page-in">
          <Outlet />
        </div>
      </main>
      <BottomNav items={bottom} />
      <Toast />
      <LockOverlay />
      <FallAlarm />
      <DevPanel />
    </div>
  )
}
