import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Construction, Download } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../state/store'
import type { Action } from '../lib/perms'
import { FullMessage, NoAccess } from '../components/states'
import { Button, Screen } from '../components/ui'
import { Unlock } from '../screens/auth/Auth'

/** Signed-in routes: language → device → login, in that order */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { s, me } = useApp()
  const loc = useLocation()
  if (!s.settings.langChosen) return <Navigate to="/language" replace />
  if (!s.device.connected) return <Navigate to="/connect" replace />
  if (!me) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return <>{children}</>
}

/** Role gate: one can() check per screen (PLAN.md section 8). Shows who to ask instead of the screen. */
export function Gate({ a, children }: { a: Action | Action[]; children: ReactNode }) {
  const { can } = useApp()
  const ok = (Array.isArray(a) ? a : [a]).some(can)
  if (ok) return <>{children}</>
  return (
    <Screen>
      <NoAccess />
    </Screen>
  )
}

/** Auto-lock after inactivity: 2 min shared, 5 min personal (S7 can change it) */
export function useAutoLock() {
  const { s, me, mutate } = useApp()
  const min = s.settings.autoLockMin ?? (s.device.kind === 'shared' ? 2 : 5)
  const locked = s.session.locked
  useEffect(() => {
    if (!me || locked) return
    let timer = window.setTimeout(lock, min * 60000)
    function lock() {
      mutate((d) => void (d.session.locked = true))
    }
    const reset = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(lock, min * 60000)
    }
    const ev = ['pointerdown', 'keydown', 'scroll', 'touchstart']
    ev.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    return () => {
      window.clearTimeout(timer)
      ev.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [me, locked, min, mutate])
}

/** W7 as an overlay: the screen underneath stays mounted, so unsaved input is kept */
export function LockOverlay() {
  const { s, mutate } = useApp()
  const nav = useNavigate()
  if (!s.session.locked) return null
  return createPortal(
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-page">
      <Unlock
        onDone={(changed) => {
          mutate((d) => void (d.session.locked = false))
          if (changed) nav('/home')
        }}
      />
    </div>,
    document.body,
  )
}

/** Forced update and maintenance (states list): block the app until resolved */
export function SystemGate({ children }: { children: ReactNode }) {
  const t = useT()
  const { s, mutate } = useApp()
  if (s.dev.forcedUpdate)
    return (
      <FullMessage
        icon={Download}
        title={t('Update needed')}
        body={t('A safety fix is ready. Update the app to keep using it. Your saved actions stay on this device.')}
        action={
          <Button icon={Download} onClick={() => mutate((d) => void (d.dev.forcedUpdate = false))}>
            {t('Update now')}
          </Button>
        }
      />
    )
  if (s.dev.maintenance) {
    const end = new Date(Date.now() + 45 * 60000)
    return (
      <FullMessage
        icon={Construction}
        tone="warning"
        title={t('Planned maintenance')}
        body={t('The hospital server is being updated until {time}. Dose and vital records made now are saved on this device and sync after.', { time: end.toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' }) })}
        action={
          <Button variant="secondary" onClick={() => mutate((d) => void Object.assign(d.dev, { maintenance: false, serverDown: true }))}>
            {t('Continue offline')}
          </Button>
        }
      />
    )
  }
  return <>{children}</>
}
