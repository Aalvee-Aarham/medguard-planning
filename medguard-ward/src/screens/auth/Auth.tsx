// A. Sign-in and session: W1–W9
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Building2, Check, Delete, Fingerprint, QrCode, ScanLine, ServerOff, Smartphone, Tablet } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { ward } from '../../state/select'
import { ROLE_LABEL, roleKey } from '../../lib/perms'
import { prefersReduced } from '../../lib/motion'
import { SHIFT_LABEL, shiftKindAt } from '../../lib/clinical'
import { fmtTime } from '../../lib/format'
import type { Staff } from '../../mock/types'
import { Avatar, Button, Card, Input, Note, cx } from '../../components/ui'
import { PermissionDenied } from '../../components/states'

/** W1–W9 frame: the shared MedGuard sky scene (packages/shared/styles/auth-scene.css) with a white card, same as the other apps' logins */
export function AuthLayout() {
  const t = useT()
  const { s, now } = useApp()
  const splash = useLocation().pathname === '/'
  const Title = splash ? 'h1' : 'p'
  return (
    <div className="auth auth-scene relative flex flex-col overflow-hidden" data-splash={splash || undefined}>
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="auth-orb top-[-80px] left-[-80px] h-80 w-80" />
        <div className="auth-orb top-1/3 right-[-60px] h-64 w-64 [animation-duration:18s]" />
        <svg className="auth-wave h-24" viewBox="0 0 1440 110" preserveAspectRatio="none">
          <path d="M0 60 Q180 20 360 60 T720 60 T1080 60 T1440 60 V110 H0Z" />
        </svg>
      </div>
      <main className="relative z-10 flex flex-1 items-center justify-center px-3 py-6 md:px-6 md:pb-20">
        <div className="auth-card w-full max-w-md rounded-dialog border border-border-subtle bg-surface shadow-float">
          <div className="flex flex-col items-center px-6 pt-8 text-center">
            <span className="auth-logo">
              <svg viewBox="0 0 96 96" className="auth-mark" aria-hidden>
                <rect width="96" height="96" rx="22" fill="var(--color-primary-600)" />
                <g fill="none" stroke="var(--color-white)" strokeLinecap="round" strokeLinejoin="round">
                  <path pathLength="1" strokeWidth="5" d="M48 18 26 27v19c0 16 10 27 22 32 12-5 22-16 22-32V27z" />
                  <path pathLength="1" strokeWidth="6" d="M48 37v22M37 48h22" />
                </g>
              </svg>
            </span>
            <Title className={cx('mt-3 font-bold text-ink-900', splash ? 'text-display' : 'text-h3')}>MedGuard Ward</Title>
            <p className="text-small text-ink-500">{ward(s).hospital}</p>
            {!splash && (
              <p className="mt-1 flex items-center justify-center gap-2 text-caption text-ink-500 tabular">
                <span aria-hidden className="auth-live-dot size-1.5 rounded-full bg-success-text" />
                {t('{s} shift', { s: t(SHIFT_LABEL[shiftKindAt(new Date(now))]) })} · {fmtTime(new Date(now))}
              </p>
            )}
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  )
}

/** Content column for the screens before sign-in; each block rises in turn. `tall`: the form sits mid-screen, the rest follows below. */
function AuthScreen({ title, sub, children, back, tall }: { title: string; sub?: ReactNode; children: ReactNode; back?: boolean; tall?: boolean }) {
  const nav = useNavigate()
  const t = useT()
  return (
    <div className={cx('auth-view mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-6 md:py-8', tall && 'auth-tall')}>
      {back && (
        <button type="button" onClick={() => nav(-1)} className="min-h-12 self-start rounded-control px-2 font-semibold text-primary-600 hover:bg-primary-50">
          ← {t('Back')}
        </button>
      )}
      <div>
        <h1 className="text-h1 font-semibold">{title}</h1>
        {sub && <div className="mt-2 text-body text-ink-700">{sub}</div>}
      </div>
      {children}
    </div>
  )
}

/** Success tick on the main button, then carry on. Reduced motion: carry on at once. */
function useDone() {
  const [done, setDone] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const run = (next: () => void) => {
    if (done) return
    if (prefersReduced()) return next()
    setDone(true)
    timer.current = window.setTimeout(next, 500)
  }
  return [done, run] as const
}

const DONE = 'done-btn bg-success-text!'

/** Six boxes drawn over one real input, so SMS autofill, paste and screen readers keep working */
export function PinBoxes({ label, value, onChange, onEnter, mask, hint, error, autoComplete }: { label: string; value: string; onChange: (v: string) => void; onEnter?: () => void; mask?: boolean; hint?: string; error?: string; autoComplete?: string }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-small font-semibold text-ink-700">
        {label}
      </label>
      <div className="group relative flex gap-2">
        <input
          id={id}
          type={mask ? 'password' : 'text'}
          inputMode="numeric"
          autoComplete={autoComplete ?? 'off'}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
          onKeyDown={(e) => e.key === 'Enter' && onEnter?.()}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? id + '-e' : hint ? id + '-h' : undefined}
          className="absolute inset-0 z-10 w-full cursor-text opacity-0"
        />
        {Array.from({ length: 6 }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className={cx(
              'grid min-h-12 min-w-0 flex-1 place-items-center rounded-control border bg-surface text-h2 font-semibold tabular',
              error ? 'border-2 border-danger-text' : 'border-border-input',
              i === Math.min(value.length, 5) && 'group-focus-within:border-2 group-focus-within:border-primary-600 group-focus-within:ring-4 group-focus-within:ring-primary-100',
            )}
          >
            {value[i] && <span className="settle">{mask ? '•' : value[i]}</span>}
          </span>
        ))}
      </div>
      {hint && !error && (
        <p id={id + '-h'} className="text-caption text-ink-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={id + '-e'} className="text-small text-danger-text" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/** Where to go after a successful sign-in or PIN set */
function useAfterSignIn() {
  const nav = useNavigate()
  const { s, mutate } = useApp()
  return (staff: Staff) => {
    mutate((d) => {
      d.session.userId = staff.id
      d.session.locked = false
      d.session.pendingPhone = undefined
      if (d.session.pinMisses) delete d.session.pinMisses[staff.id]
      d.session.recent = [staff.id, ...d.session.recent.filter((x) => x !== staff.id)].slice(0, 8)
      if (!staff.wards.includes(d.session.wardId)) d.session.wardId = staff.wards[0]
    })
    nav(staff.wards.length > 1 && !s.session.recent.includes(staff.id + ':ward') ? '/ward' : '/home', { replace: true })
  }
}

// ---- W1 Splash ----
export function Splash() {
  const t = useT()
  const nav = useNavigate()
  const { s, me, connected } = useApp()
  const [state, setState] = useState<'connecting' | 'offline'>('connecting')
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (!connected) return setState('offline')
      next()
    }, 900)
    return () => window.clearTimeout(id)
  }, [connected])
  function next() {
    nav(!s.settings.langChosen ? '/language' : !s.device.connected ? '/connect' : !me ? '/login' : '/home', { replace: true })
  }
  return (
    <div className="auth-view mx-auto flex w-full max-w-sm flex-col gap-3 px-6 py-6 text-center">
      {state === 'connecting' ? (
        <div role="status" className="auth-status">
          <p className="connecting">
            <span className="auth-dot" aria-hidden />
            {t('Connecting to the hospital server')}
          </p>
          {/* shown by CSS inside the same 900 ms, so nobody waits longer */}
          {connected && (
            <p className="connected font-semibold text-success-text">
              <Check className="size-5" aria-hidden />
              {t('Connected')}
            </p>
          )}
        </div>
      ) : (
        <>
          <Note tone="warning" icon={ServerOff} className="text-left">
            {t("Can't reach the hospital server. If you used this device before, you can keep working from the data saved on it.")}
          </Note>
          <Button full variant="secondary" onClick={() => (connected ? next() : setState('offline'))}>
            {t('Retry')}
          </Button>
          {me && (
            <Button full variant="secondary" onClick={next}>
              {t('Continue offline')}
            </Button>
          )}
        </>
      )}
    </div>
  )
}

// ---- W2 Language ----
export function Language() {
  const nav = useNavigate()
  const { s, mutate } = useApp()
  const pick = (lang: 'bn' | 'en') => {
    mutate((d) => Object.assign(d.settings, { lang, langChosen: true }))
    nav(s.device.connected ? '/login' : '/connect')
  }
  return (
    <AuthScreen title="ভাষা বেছে নিন · Choose language" sub="পরে সেটিংসে বদলানো যাবে · You can change this later in Settings">
      <button type="button" onClick={() => pick('bn')} lang="bn" className="btn min-h-16 rounded-card border-2 border-primary-600 bg-surface text-h2 font-semibold text-primary-700 hover:bg-primary-50">
        বাংলা
      </button>
      <button type="button" onClick={() => pick('en')} lang="en" className="btn min-h-16 rounded-card border-2 border-primary-600 bg-surface text-h2 font-semibold text-primary-700 hover:bg-primary-50">
        English
      </button>
    </AuthScreen>
  )
}

/** QR viewfinder with "Simulate scan" (PLAN.md section 3: no real camera in this build) */
export function QrViewfinder({ label, onScan, scanLine }: { label: string; onScan: () => void; scanLine?: boolean }) {
  const t = useT()
  const { s } = useApp()
  if (s.dev.denyPermission) return <PermissionDenied what="camera" />
  return (
    <div className="flex flex-col gap-3">
      <div className="relative grid aspect-square w-full max-w-xs place-items-center self-center overflow-hidden rounded-card bg-ink-900" role="img" aria-label={t('Camera viewfinder')}>
        <div className="absolute inset-[18%] rounded-card border-4 border-dashed border-white/80" />
        <ScanLine className="size-12 text-white/80" aria-hidden />
        {scanLine && <span aria-hidden className="scan-line" />}
        <p className="absolute bottom-3 px-4 text-center text-small text-white">{label}</p>
      </div>
      <Button variant="secondary" icon={QrCode} onClick={onScan}>
        {t('Simulate scan')}
      </Button>
    </div>
  )
}

// ---- W3 Connect device ----
export function Connect() {
  const t = useT()
  const nav = useNavigate()
  const { s, mutate, write } = useApp()
  const [code, setCode] = useState('')
  const [kind, setKind] = useState<'personal' | 'shared'>('shared')
  const [err, setErr] = useState('')
  const [done, run] = useDone()
  const register = (c: string) => {
    if (!/^shanti/i.test(c.trim())) return setErr(t('Hospital code not found. Check the code on the setup card, for example SHANTI-01.'))
    run(() => {
      mutate((d) => Object.assign(d.device, { connected: true, code: c.trim().toUpperCase(), kind }))
      write('Device registered', () => {}, { target: c })
      nav('/login')
    })
  }
  return (
    <AuthScreen title={t('Connect this device')} sub={t('Scan the setup QR from your hospital admin, or type the hospital code.')}>
      <QrViewfinder scanLine label={t('Point at the hospital setup QR')} onScan={() => register('SHANTI-01')} />
      <Input label={t('Hospital code')} value={code} onChange={(e) => (setCode(e.target.value), setErr(''))} placeholder="SHANTI-01" error={err} autoCapitalize="characters" />
      {(done || /^shanti-\d+$/i.test(code.trim())) && (
        <Note tone="success" icon={Check}>
          <p className="font-semibold">{t('Hospital found: {name}', { name: ward(s).hospital })}</p>
        </Note>
      )}
      <fieldset>
        <legend className="mb-2 text-small font-semibold text-ink-700">{t('Who uses this device?')}</legend>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ['personal', Smartphone, 'Personal', 'My own phone. Fingerprint unlock, locks after 5 min.'],
              ['shared', Tablet, 'Shared', 'Ward tablet or nurse-station PC. Quick switch user, locks after 2 min.'],
            ] as const
          ).map(([value, Icon, label, desc]) => (
            <label key={value} className={cx('flex cursor-pointer flex-col items-center gap-2 rounded-card border p-3 text-center focus-within:ring-4 focus-within:ring-primary-100', kind === value ? 'border-2 border-primary-600 bg-primary-50' : 'border-border-input bg-surface')}>
              <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} className="sr-only" />
              <span className="grid size-12 place-items-center rounded-full bg-primary-100 text-primary-700">
                <Icon className="size-6" strokeWidth={1.75} aria-hidden />
              </span>
              <span className="font-semibold">{t(label)}</span>
              <span className="text-caption text-ink-700">{t(desc)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Button full icon={done ? Check : Building2} className={done ? DONE : undefined} onClick={() => register(code)} disabled={!done && !code.trim()}>
        {done ? t('Registered') : t('Register device')}
      </Button>
    </AuthScreen>
  )
}

const normPhone = (p: string) => p.replace(/\D/g, '').replace(/^880/, '0')

// ---- W4 Login ----
export function Login() {
  const t = useT()
  const nav = useNavigate()
  const { s, mutate } = useApp()
  const [phone, setPhone] = useState(s.session.pendingPhone ?? '')
  const [err, setErr] = useState('')
  const submit = () => {
    const n = normPhone(phone)
    if (!/^01\d{9}$/.test(n)) return setErr(t('Enter an 11-digit mobile number starting with 01.'))
    if (!s.staff.some((x) => x.phone === n)) return setErr(t('This number is not invited. Ask your hospital admin.'))
    mutate((d) => void (d.session.pendingPhone = n))
    nav('/login/otp')
  }
  return (
    <AuthScreen tall title={t('Sign in')} sub={t('For invited hospital staff only.')}>
      <Input label={t('Mobile number')} type="tel" inputMode="numeric" autoComplete="tel" value={phone} onChange={(e) => (setPhone(e.target.value), setErr(''))} error={err} placeholder="01XXXXXXXXX" onKeyDown={(e) => e.key === 'Enter' && submit()} />
      <Button full onClick={submit}>
        {t('Send code')}
      </Button>
      <Card className="mt-2">
        <p className="text-small font-semibold text-ink-700">{t('Demo numbers')}</p>
        <ul className="mt-2 grid gap-1 text-small tabular">
          {s.staff.map((x) => (
            <li key={x.id}>
              <button type="button" className="min-h-10 w-full rounded-control px-2 text-left hover:bg-primary-50" onClick={() => setPhone(x.phone)}>
                {x.phone} · {x.short} · {t(ROLE_LABEL[roleKey(x)])}
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </AuthScreen>
  )
}

// ---- W5 OTP (also the reset step of W9) ----
export function Otp() {
  const t = useT()
  const nav = useNavigate()
  const loc = useLocation()
  const { s } = useApp()
  const after = useAfterSignIn()
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [wait, setWait] = useState(30)
  const [done, run] = useDone()
  useEffect(() => {
    if (wait <= 0) return
    const id = window.setTimeout(() => setWait((w) => w - 1), 1000)
    return () => window.clearTimeout(id)
  }, [wait])
  if (!s.session.pendingPhone) return <Login />
  const submit = () => {
    if (code !== '123456') return setErr(t('Wrong code. Check the SMS and try again.'))
    const staff = s.staff.find((x) => x.phone === s.session.pendingPhone)
    // Set a PIN only on first sign-in or a Forgot PIN reset; otherwise the existing PIN stays
    run(() => (staff && s.session.pins[staff.id] && !(loc.state as { reset?: boolean } | null)?.reset ? after(staff) : nav('/login/pin', { state: loc.state })))
  }
  return (
    <AuthScreen back title={t('Enter the code')} sub={t('We sent a 6-digit code to {phone}.', { phone: s.session.pendingPhone })}>
      <PinBoxes label={t('Code')} autoComplete="one-time-code" value={code} onChange={(v) => (setCode(v), setErr(''))} error={err} hint={t('Demo code: 123456')} onEnter={submit} />
      <Button full icon={done ? Check : undefined} className={done ? DONE : undefined} onClick={submit} disabled={code.length !== 6}>
        {done ? t('Verified') : t('Verify')}
      </Button>
      <Button full variant="tertiary" disabled={wait > 0} onClick={() => setWait(30)}>
        {wait > 0 ? t('Resend code in {s} s', { s: wait }) : t('Resend code')}
      </Button>
    </AuthScreen>
  )
}

// ---- W6 Set PIN ----
export function SetPin() {
  const t = useT()
  const { s, mutate } = useApp()
  const after = useAfterSignIn()
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')
  const [err, setErr] = useState('')
  const [done, run] = useDone()
  const staff = s.staff.find((x) => x.phone === s.session.pendingPhone)
  if (!staff) return <Login />
  const submit = () => {
    if (!/^\d{6}$/.test(pin)) return setErr(t('The PIN must be 6 digits.'))
    if (/^(\d)\1{5}$/.test(pin) || '0123456789'.includes(pin)) return setErr(t('Too easy to guess. Avoid repeated or sequential digits.'))
    if (pin !== pin2) return setErr(t('The two PINs do not match.'))
    run(() => {
      mutate((d) => void (d.session.pins[staff.id] = pin))
      after(staff)
    })
  }
  return (
    <AuthScreen title={t('Set your PIN')} sub={t('{name}, you will use this 6-digit PIN to unlock and to switch user on shared devices.', { name: staff.short })}>
      <PinBoxes mask label={t('New PIN')} value={pin} onChange={(v) => (setPin(v), setErr(''))} />
      <PinBoxes mask label={t('Confirm PIN')} value={pin2} onChange={(v) => (setPin2(v), setErr(''))} error={err} onEnter={submit} />
      <Button full icon={done ? Check : undefined} className={done ? DONE : undefined} onClick={submit}>
        {done ? t('Saved') : t('Save PIN')}
      </Button>
    </AuthScreen>
  )
}

// ---- W7 Quick unlock / switch user ----
const PIN_TRIES = 3
/** `overlay`: the shared MedGuard lock card over a frosted cover; the blur and tint keep patient details unreadable (packages/shared/styles/lock.css). */
export function Unlock({ onDone, overlay }: { onDone: (changedUser: boolean) => void; overlay?: boolean }) {
  const t = useT()
  const nav = useNavigate()
  const { s, me, mutate, write } = useApp()
  const shared = s.device.kind === 'shared'
  const [who, setWho] = useState<Staff | undefined>(shared ? undefined : me)
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const [misses, setMisses] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const timer = useRef(0)
  const recent = s.session.recent.map((id) => s.staff.find((x) => x.id === id)).filter((x): x is Staff => !!x)
  const ok = (st: Staff) => {
    const changed = st.id !== me?.id
    mutate((d) => {
      d.session.userId = st.id
      if (d.session.pinMisses) delete d.session.pinMisses[st.id]
      d.session.recent = [st.id, ...d.session.recent.filter((x) => x !== st.id)]
      if (!st.wards.includes(d.session.wardId)) d.session.wardId = st.wards[0]
    })
    write(changed ? 'Switched user' : 'Unlocked', () => {}, { target: st.id })
    setPin('')
    setWho(shared ? undefined : st)
    onDone(changed)
  }
  // Fade out only for the same person: a new user must never glimpse the previous user's screen
  const succeed = (st: Staff) => {
    if (leaving) return
    if (!overlay || st.id !== me?.id || prefersReduced()) return ok(st)
    setLeaving(true)
    timer.current = window.setTimeout(() => ok(st), 280)
  }
  const press = (k: string) => {
    if (!who || leaving || !s.session.pins[who.id]) return
    setErr('')
    if (k === 'del') return setPin(pin.slice(0, -1))
    const next = (pin + k).slice(0, 6)
    setPin(next)
    if (next.length < 6) return
    if (s.session.pins[who.id] === next) return succeed(who)
    setPin('')
    setMisses(misses + 1)
    // kept on the device, so "Not you?", locking again or a reload never resets the count
    const n = (s.session.pinMisses?.[who.id] ?? 0) + 1
    mutate((d) => {
      d.session.pinMisses = { ...d.session.pinMisses, [who.id]: n }
      // the 3rd wrong PIN clears it: only a phone code (OTP) and a new PIN get this person back in
      if (n >= PIN_TRIES) {
        delete d.session.pins[who.id]
        delete d.session.pinMisses[who.id]
      }
    })
    if (n >= PIN_TRIES) write('PIN blocked after wrong attempts', () => {}, { target: who.id })
    else setErr(t('Wrong PIN. Attempts left: {n}', { n: PIN_TRIES - n }))
  }
  const blocked = !!who && !s.session.pins[who.id]
  const pick = (st?: Staff) => {
    setWho(st)
    setPin('')
    setErr('')
    setMisses(0)
  }

  // Station PCs type the PIN on a real keyboard
  const root = useRef<HTMLDivElement>(null)
  const pressRef = useRef(press)
  pressRef.current = press
  // Focus stays inside the lock: not in a field underneath, and the first Tab lands here. Again after a staff pick.
  useEffect(() => {
    root.current?.focus({ preventScroll: true })
  }, [who?.id])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const k = /^\d$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'del' : ''
      // leave typing alone in anything opened above the lock (Dev panel)
      const dialog = (e.target as HTMLElement).closest?.('[role="dialog"]')
      if (!k || (dialog && !dialog.contains(root.current))) return
      e.preventDefault()
      pressRef.current(k)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.clearTimeout(timer.current)
    }
  }, [])

  const key = 'btn lock-key'
  return (
    // inline outline: the global :focus-visible ring beats utility classes, and this wrapper needs none
    <div ref={root} tabIndex={-1} style={{ outline: 'none' }} className={cx(overlay ? 'lock-cover' : 'w-full', leaving && 'lock-leave')}>
      <div className={cx('auth-view', overlay ? 'lock-card' : 'mx-auto flex w-full max-w-lg flex-col items-center justify-center gap-4 px-4 py-6 text-center')}>
        <div>
          <h1 className="text-h1 font-semibold">{shared && !who ? t('Who is using this device?') : t('Locked')}</h1>
          <p className="mt-1 text-body text-ink-700">{shared ? t('Shared device. Tap your photo, then enter your PIN. Unsaved work is kept.') : t('Unlock to continue. Unsaved work is kept.')}</p>
        </div>
        {shared && !who && (
          // flex-wrap so a part-filled last row sits centred, not stranded on the left
          <ul className="flex w-full flex-wrap justify-center gap-3">
            {recent.map((st) => (
              <li key={st.id} className="flex w-[calc((100%-1.5rem)/3)]">
                <button type="button" onClick={() => pick(st)} className="btn flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-card border border-border-subtle bg-surface p-2 text-center leading-tight hover:border-primary-600">
                  <Avatar name={st.name} size={56} />
                  <span className="text-small font-semibold">{st.short}</span>
                  <span className="text-caption text-ink-700">{t(ROLE_LABEL[roleKey(st)])}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {who && (
          <div className="flex items-center gap-3 text-left">
            <Avatar name={who.name} size={56} />
            <div>
              <p className="text-h3 font-semibold">{who.short}</p>
              <p className="text-small text-ink-700">{t(ROLE_LABEL[roleKey(who)])}</p>
            </div>
            {shared && (
              <Button variant="tertiary" onClick={() => pick()}>
                {t('Not you?')}
              </Button>
            )}
          </div>
        )}
        {who && !blocked && (
          <div key={misses} className={cx('lock-dots', misses > 0 && err && 'is-error')} aria-hidden>
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} className={cx('lock-dot', i < pin.length && 'is-on')} />
            ))}
          </div>
        )}
        {who && (
          <div>
            <p className="sr-only" role="status">
              {t('{n} of 6 digits entered', { n: pin.length })}
            </p>
            <p className="min-h-5 text-small font-semibold text-danger-text" role="alert">
              {blocked ? t('Too many wrong PINs. Verify with your phone number, then set a new PIN.') : err}
            </p>
          </div>
        )}
        {who && !blocked && (
          <div className="lock-pad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => (
              <button key={k} type="button" className={key} onClick={() => press(k)}>
                {k}
              </button>
            ))}
            {!shared && s.settings.biometric ? (
              <button type="button" className={cx(key, 'is-quiet')} onClick={() => succeed(who)} aria-label={t('Unlock with fingerprint')}>
                <Fingerprint className="size-7" strokeWidth={1.75} aria-hidden />
              </button>
            ) : (
              <span />
            )}
            <button type="button" className={key} onClick={() => press('0')}>
              0
            </button>
            <button type="button" className={cx(key, 'is-quiet')} onClick={() => press('del')} aria-label={t('Delete digit')}>
              <Delete className="size-6" strokeWidth={1.75} aria-hidden />
            </button>
          </div>
        )}
        {who && !blocked && <p className="text-caption text-ink-700">{t('Demo PIN: 123456')}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          {who && (
            <Button variant={blocked ? 'primary' : 'tertiary'} onClick={() => (mutate((d) => Object.assign(d.session, { locked: false, userId: undefined, pendingPhone: who.phone })), nav('/forgot-pin'))}>
              {t('Forgot PIN?')}
            </Button>
          )}
          <Button
            variant="tertiary"
            onClick={() => {
              mutate((d) => Object.assign(d.session, { locked: false, userId: undefined }))
              nav('/login')
            }}
          >
            {t('Sign in with phone number')}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function UnlockPage() {
  const nav = useNavigate()
  const { me } = useApp()
  useEffect(() => {
    if (!me) nav('/login', { replace: true })
  }, [me, nav])
  return <Unlock onDone={() => nav('/home', { replace: true })} />
}

// ---- W8 Choose ward ----
export function ChooseWard() {
  const t = useT()
  const nav = useNavigate()
  const { s, me, mutate } = useApp()
  if (!me) return null
  return (
    <AuthScreen title={t('Choose ward')} sub={t('You work in more than one ward. You can switch later from Me.')}>
      {me.wards.map((id) => {
        const w = s.wards.find((x) => x.id === id)!
        const occ = s.beds.filter((b) => b.wardId === id && b.status === 'occupied').length
        return (
          <button
            key={id}
            type="button"
            onClick={() => {
              mutate((d) => void (d.session.wardId = id))
              nav('/home', { replace: true })
            }}
            className={cx('btn flex min-h-16 items-center gap-3 rounded-card border bg-surface p-4 text-left hover:border-primary-600', s.session.wardId === id ? 'border-2 border-primary-600' : 'border-border-subtle')}
          >
            <Building2 className="size-6 text-primary-600" aria-hidden />
            <span className="flex-1">
              <span className="block text-h3 font-semibold">{w.name}</span>
              <span className="block text-small text-ink-700 tabular">{t('{n} patients', { n: occ })}</span>
            </span>
          </button>
        )
      })}
    </AuthScreen>
  )
}

// ---- W9 Forgot PIN: OTP reset ----
export function ForgotPin() {
  const t = useT()
  const nav = useNavigate()
  const { s, mutate } = useApp()
  const [phone, setPhone] = useState(s.session.pendingPhone ?? '')
  const [err, setErr] = useState('')
  const send = () => {
    const n = normPhone(phone)
    if (!s.staff.some((x) => x.phone === n)) return setErr(t('This number is not invited. Ask your hospital admin.'))
    mutate((d) => Object.assign(d.session, { pendingPhone: n, userId: undefined, locked: false }))
    nav('/login/otp', { state: { reset: true } })
  }
  return (
    <AuthScreen back title={t('Reset your PIN')} sub={t('We will send a code to your registered mobile number. Then you set a new PIN.')}>
      <Input label={t('Mobile number')} type="tel" inputMode="numeric" value={phone} onChange={(e) => (setPhone(e.target.value), setErr(''))} error={err} />
      <Button full onClick={send}>
        {t('Send code')}
      </Button>
    </AuthScreen>
  )
}
