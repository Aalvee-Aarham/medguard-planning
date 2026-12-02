import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { canAccessApp, consumeDemoLaunch, getAppLaunchParams, getCentralSession, readPlatformDB, readPlatformPrefs, subscribePlatformDB, subscribePlatformPrefs, writePlatformPrefs } from '@medguard/shared'
import { applyPlatformToWardState, syncFallsToPlatform } from '../lib/platformBridge'
import { uid } from '../mock/seed'
import type { Staff } from '../mock/types'
import { initial, VERSION, type AppState } from './init'
import { can as canDo, roleKey, type Action } from '../lib/perms'
import { setFormatLang } from '../lib/format'
import { escalateFalls, replayQueue } from './actions'

const KEY = 'medguard-ward-v1'

function snapTextSize(n: number): AppState['settings']['textSize'] {
  if (n >= 1.75) return 2
  if (n >= 1.38) return 1.5
  if (n >= 1.12) return 1.25
  return 1
}

function load(): AppState {
  let saved = initial()
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = { ...initial(), ...JSON.parse(raw) } as AppState
      if (parsed.v === VERSION) {
        const age = Date.now() - new Date(parsed.savedAt).getTime()
        // shortcut: mock data older than 6 h is re-seeded (doses are relative to seed time); device, settings and sign-in are kept
        if (age > 6 * 3600000) {
          const fresh = initial()
          saved = { ...fresh, device: parsed.device, settings: parsed.settings, session: { ...fresh.session, userId: parsed.session.userId, wardId: parsed.session.wardId, pins: { ...fresh.session.pins, ...parsed.session.pins } } }
        } else {
          saved = parsed
        }
        // a closed tab never ran the auto-lock timer: reopened later than that, it opens locked
        if (saved.session.userId && age > (saved.settings.autoLockMin ?? (saved.device.kind === 'shared' ? 2 : 5)) * 60000) saved.session.locked = true
      }
    }
  } catch {
    /* corrupt storage: start fresh */
  }
  const prefs = readPlatformPrefs()
  saved.settings.lang = prefs.lang
  saved.settings.textSize = snapTextSize(prefs.textSize)
  const central = getCentralSession()
  const demo = consumeDemoLaunch('ward') ?? (central && canAccessApp(central.user.role, 'ward') ? getAppLaunchParams(central.user, 'ward') : null)
  if (demo) {
    saved.device.connected = true
    saved.device.code = saved.device.code || 'SHANTI-01'
    saved.settings.langChosen = true
    saved.session.userId = demo.userId
    saved.session.locked = false
    saved.session.pins[demo.userId] = saved.session.pins[demo.userId] ?? '123456'
    if (central && central.user.id === demo.userId && !saved.staff.some((x) => x.id === demo.userId)) {
      const cu = central.user
      const wardRole: 'nurse' | 'doctor' | 'manager' | 'desk' =
        cu.role === 'doctor' ? 'doctor' : cu.role === 'nurse' ? 'nurse' : cu.role === 'desk' ? 'desk' : 'manager'
      saved.staff.push({
        id: cu.id,
        name: cu.name,
        short: cu.short,
        role: wardRole,
        isSenior: cu.isSenior ?? (cu.role === 'medguard_team' || cu.role === 'hospital_admin'),
        tier: wardRole === 'doctor' ? (cu.tier ?? 'consultant') : undefined,
        wards: cu.wards?.length ? cu.wards : ['nb'],
        beds: wardRole === 'nurse' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : undefined,
        phone: cu.phone ?? '',
      })
    }
  }
  applyPlatformToWardState(saved, readPlatformDB())
  return saved
}

interface Ctx {
  s: AppState
  mutate: (fn: (d: AppState) => void) => void
  /** Every write: applies locally, audits, and queues for sync when the server can't be reached */
  write: (label: string, fn: (d: AppState) => void, opts?: { target?: string; kind?: 'dose' }) => void
  reset: () => void
  /** device has a network */
  online: boolean
  /** hospital server answers (online and not down) */
  connected: boolean
  justSynced: boolean
  me?: Staff
  can: (a: Action) => boolean
  toast: (msg: string) => void
  toastMsg: string | null
  now: number
}

const AppCtx = createContext<Ctx | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<AppState>(load)
  const [netOnline, setNetOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  const [justSynced, setJustSynced] = useState(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [now, setNow] = useState(Date.now())
  const toastTimer = useRef<number | undefined>(undefined)
  const sRef = useRef(s)
  sRef.current = s

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify({ ...s, savedAt: new Date().toISOString() }))
  }, [s])

  useEffect(() => {
    const on = () => setNetOnline(true)
    const off = () => setNetOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    const tick = window.setInterval(() => setNow(Date.now()), 15000)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
      window.clearInterval(tick)
    }
  }, [])

  const mutate = useCallback((fn: (d: AppState) => void) => {
    setS((prev) => {
      const draft = structuredClone(prev)
      fn(draft)
      return draft
    })
  }, [])

  // Fall escalation runs app-wide, whatever screen is open (W42: 60 s, then everyone)
  useEffect(() => {
    const id = window.setInterval(() => {
      const cur = sRef.current
      if (cur.alerts.some((a) => a.kind === 'fall' && !a.goingBy && !a.closedAt && !a.escalatedAt && Date.now() - new Date(a.at).getTime() >= 60000))
        mutate((d) => escalateFalls(d, Date.now()))
    }, 1000)
    return () => window.clearInterval(id)
  }, [mutate])

  const online = netOnline && !s.dev.offline
  const connected = online && !s.dev.serverDown

  // Back in touch with the server: replay the queue, show "All synced" for 3 s
  const wasConnected = useRef(connected)
  useEffect(() => {
    if (connected && !wasConnected.current) {
      mutate((d) => replayQueue(d, Date.now()))
      setJustSynced(true)
      const t = window.setTimeout(() => setJustSynced(false), 3000)
      wasConnected.current = connected
      return () => window.clearTimeout(t)
    }
    wasConnected.current = connected
  }, [connected, mutate])

  const me = s.staff.find((x) => x.id === s.session.userId)

  useEffect(() => {
    document.documentElement.lang = s.settings.lang
    document.documentElement.style.setProperty('--ts', String(s.settings.textSize))
    setFormatLang(s.settings.lang)
    writePlatformPrefs({ lang: s.settings.lang, textSize: s.settings.textSize, lastApp: 'ward', lastPersonaName: me?.short })
  }, [s.settings.lang, s.settings.textSize, me?.short])

  useEffect(() => {
    const unsubDb = subscribePlatformDB((db) => {
      setS((prev) => {
        const draft = structuredClone(prev)
        return applyPlatformToWardState(draft, db) ? draft : prev
      })
    })
    const unsubPrefs = subscribePlatformPrefs((prefs) => {
      setS((prev) => {
        const nextTs = snapTextSize(prefs.textSize)
        if (prev.settings.lang === prefs.lang && prev.settings.textSize === nextTs) return prev
        return { ...prev, settings: { ...prev.settings, lang: prefs.lang, textSize: nextTs } }
      })
    })
    return () => {
      unsubDb()
      unsubPrefs()
    }
  }, [])

  const fallSyncSig = s.alerts
    .filter((a) => a.kind === 'fall')
    .map((a) => `${a.id}:${a.escalatedAt ?? ''}:${a.goingBy ?? ''}:${a.closedAt ?? ''}:${a.outcome ?? ''}`)
    .join('|')
  useEffect(() => {
    if (fallSyncSig) syncFallsToPlatform(sRef.current)
  }, [fallSyncSig])

  const write = useCallback(
    (label: string, fn: (d: AppState) => void, opts?: { target?: string; kind?: 'dose' }) => {
      mutate((d) => {
        fn(d)
        const by = d.session.userId ?? 'system'
        const at = new Date().toISOString()
        d.audit.unshift({ id: uid('au'), action: label, target: opts?.target ?? '', by, at })
        if (d.audit.length > 500) d.audit.length = 500
        if (!connected) d.pending.push({ id: uid('p'), label, at, by, kind: opts?.kind, target: opts?.target })
      })
    },
    [mutate, connected],
  )

  const reset = useCallback(() => {
    setS((prev) => {
      const fresh = initial()
      return { ...fresh, device: prev.device, settings: prev.settings, session: { ...fresh.session, userId: prev.session.userId } }
    })
  }, [])

  const toast = useCallback((msg: string) => {
    window.clearTimeout(toastTimer.current)
    setToastMsg(msg)
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 4000)
  }, [])

  const can = useCallback((a: Action) => canDo(me, a), [me])

  const value = useMemo<Ctx>(
    () => ({ s, mutate, write, reset, online, connected, justSynced, me, can, toast, toastMsg, now }),
    [s, mutate, write, reset, online, connected, justSynced, me, can, toast, toastMsg, now],
  )
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp() {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp outside AppProvider')
  return c
}

export { roleKey }
export type { AppState, AdmitDraft, DischargeDraft, DraftLine, Dev } from './init'
