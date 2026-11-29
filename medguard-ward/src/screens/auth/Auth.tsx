// A. Sign-in and session: W1–W9
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Building2, Fingerprint, Loader2, QrCode, ScanLine, ServerOff, Smartphone, Tablet } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { ward } from '../../state/select'
import { ROLE_LABEL, roleKey } from '../../lib/perms'
import { gsap, MOTION_OK, useGSAP } from '../../lib/motion'
import type { Staff } from '../../mock/types'
import { Avatar, Button, Card, Input, Note, Radio, cx } from '../../components/ui'
import { PermissionDenied } from '../../components/states'
import { KineticTitle, ParticleField } from '../../components/fx'

/** Centred column for the screens before sign-in */
function AuthScreen({ title, sub, children, back }: { title: string; sub?: ReactNode; children: ReactNode; back?: boolean }) {
  const nav = useNavigate()
  const t = useT()
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-page">
      <ParticleField className="opacity-70" />
      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-8 pb-8">
        {back && (
          <button type="button" onClick={() => nav(-1)} className="mb-4 min-h-12 self-start rounded-control px-2 font-semibold text-primary-600 hover:bg-primary-50">
            ← {t('Back')}
          </button>
        )}
        <img src="/icon.svg" alt="" className="mb-6 size-12" />
        <h1 className="text-h1 font-semibold">{title}</h1>
        {sub && <div className="mt-2 text-body text-ink-700">{sub}</div>}
        <div className="mt-6 flex flex-1 flex-col gap-4">{children}</div>
      </div>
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
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.from('[data-depth]', { y: (_i, el) => 24 * Number((el as HTMLElement).dataset.depth), opacity: 0, duration: 0.25, stagger: 0.06 })
      })
      return () => mm.revert()
    },
    { scope: ref },
  )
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
    <div ref={ref} className="relative flex min-h-dvh flex-col items-center justify-center gap-6 overflow-hidden bg-page px-6 text-center">
      <ParticleField />
      <span data-depth="0.5" className="relative grid size-24 place-items-center rounded-full bg-primary-50 shadow-float">
        <img src="/icon.svg" alt="" className="size-14" />
      </span>
      <div data-depth="1" className="relative">
        <KineticTitle text="MedGuard Ward" className="text-display font-bold text-primary-700" />
        <p className="mt-1 text-body text-ink-700">{ward(s).hospital}</p>
      </div>
      {state === 'connecting' ? (
        <p data-depth="1.5" role="status" className="relative flex items-center gap-2 text-body text-ink-700">
          <Loader2 className="size-5 animate-spin" aria-hidden />
          {t('Connecting to the hospital server')}
        </p>
      ) : (
        <div className="relative flex w-full max-w-sm flex-col gap-3">
          <Note tone="warning" icon={ServerOff}>
            {t("Can't reach the hospital server. If you used this device before, you can keep working from the data saved on it.")}
          </Note>
          <Button full onClick={() => (connected ? next() : setState('offline'))}>
            {t('Retry')}
          </Button>
          {me && (
            <Button full variant="secondary" onClick={next}>
              {t('Continue offline')}
            </Button>
          )}
        </div>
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
export function QrViewfinder({ label, onScan }: { label: string; onScan: () => void }) {
  const t = useT()
  const { s } = useApp()
  if (s.dev.denyPermission) return <PermissionDenied what="camera" />
  return (
    <div className="flex flex-col gap-3">
      <div className="relative grid aspect-square w-full max-w-xs place-items-center self-center overflow-hidden rounded-card bg-ink-900" role="img" aria-label={t('Camera viewfinder')}>
        <div className="absolute inset-[18%] rounded-card border-4 border-dashed border-white/80" />
        <ScanLine className="size-12 text-white/80" aria-hidden />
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
  const { mutate, write } = useApp()
  const [code, setCode] = useState('')
  const [kind, setKind] = useState<'personal' | 'shared'>('shared')
  const [err, setErr] = useState('')
  const register = (c: string) => {
    if (!/^shanti/i.test(c.trim())) return setErr(t('Hospital code not found. Check the code on the setup card, for example SHANTI-01.'))
    mutate((d) => Object.assign(d.device, { connected: true, code: c.trim().toUpperCase(), kind }))
    write('Device registered', () => {}, { target: c })
    nav('/login')
  }
  return (
    <AuthScreen title={t('Connect this device')} sub={t('Scan the setup QR from your hospital admin, or type the hospital code.')}>
      <QrViewfinder label={t('Point at the hospital setup QR')} onScan={() => register('SHANTI-01')} />
      <Input label={t('Hospital code')} value={code} onChange={(e) => (setCode(e.target.value), setErr(''))} placeholder="SHANTI-01" error={err} autoCapitalize="characters" />
      <Radio
        name="kind"
        legend={t('Who uses this device?')}
        value={kind}
        onChange={(v) => setKind(v as 'personal' | 'shared')}
        options={[
          { value: 'personal', label: <span className="inline-flex items-center gap-2"><Smartphone className="size-5" aria-hidden />{t('Personal')}</span>, desc: t('My own phone. Fingerprint unlock, locks after 5 min.') },
          { value: 'shared', label: <span className="inline-flex items-center gap-2"><Tablet className="size-5" aria-hidden />{t('Shared')}</span>, desc: t('Ward tablet or nurse-station PC. Quick switch user, locks after 2 min.') },
        ]}
      />
      <Button full icon={Building2} onClick={() => register(code)} disabled={!code.trim()}>
        {t('Register device')}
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
    <AuthScreen title={t('Sign in')} sub={t('For invited hospital staff only.')}>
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
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [wait, setWait] = useState(30)
  useEffect(() => {
    if (wait <= 0) return
    const id = window.setTimeout(() => setWait((w) => w - 1), 1000)
    return () => window.clearTimeout(id)
  }, [wait])
  if (!s.session.pendingPhone) return <Login />
  const submit = () => {
    if (code !== '123456') return setErr(t('Wrong code. Check the SMS and try again.'))
    nav('/login/pin', { state: loc.state })
  }
  return (
    <AuthScreen back title={t('Enter the code')} sub={t('We sent a 6-digit code to {phone}.', { phone: s.session.pendingPhone })}>
      <Input label={t('Code')} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => (setCode(e.target.value.replace(/\D/g, '')), setErr(''))} error={err} hint={t('Demo code: 123456')} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      <Button full onClick={submit} disabled={code.length !== 6}>
        {t('Verify')}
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
  const staff = s.staff.find((x) => x.phone === s.session.pendingPhone)
  if (!staff) return <Login />
  const submit = () => {
    if (!/^\d{6}$/.test(pin)) return setErr(t('The PIN must be 6 digits.'))
    if (/^(\d)\1{5}$/.test(pin) || '0123456789'.includes(pin)) return setErr(t('Too easy to guess. Avoid repeated or sequential digits.'))
    if (pin !== pin2) return setErr(t('The two PINs do not match.'))
    mutate((d) => void (d.session.pins[staff.id] = pin))
    after(staff)
  }
  return (
    <AuthScreen title={t('Set your PIN')} sub={t('{name}, you will use this 6-digit PIN to unlock and to switch user on shared devices.', { name: staff.short })}>
      <Input label={t('New PIN')} type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => (setPin(e.target.value.replace(/\D/g, '')), setErr(''))} />
      <Input label={t('Confirm PIN')} type="password" inputMode="numeric" maxLength={6} value={pin2} onChange={(e) => (setPin2(e.target.value.replace(/\D/g, '')), setErr(''))} error={err} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      <Button full onClick={submit}>
        {t('Save PIN')}
      </Button>
    </AuthScreen>
  )
}

// ---- W7 Quick unlock / switch user ----
export function Unlock({ onDone }: { onDone: (changedUser: boolean) => void }) {
  const t = useT()
  const nav = useNavigate()
  const { s, me, mutate, write } = useApp()
  const shared = s.device.kind === 'shared'
  const [who, setWho] = useState<Staff | undefined>(shared ? undefined : me)
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const recent = s.session.recent.map((id) => s.staff.find((x) => x.id === id)).filter((x): x is Staff => !!x)
  const ok = (st: Staff) => {
    const changed = st.id !== me?.id
    mutate((d) => {
      d.session.userId = st.id
      d.session.recent = [st.id, ...d.session.recent.filter((x) => x !== st.id)]
      if (!st.wards.includes(d.session.wardId)) d.session.wardId = st.wards[0]
    })
    write(changed ? 'Switched user' : 'Unlocked', () => {}, { target: st.id })
    setPin('')
    setWho(shared ? undefined : st)
    onDone(changed)
  }
  const tryPin = () => {
    if (!who) return
    if (s.session.pins[who.id] !== pin) return setErr(t('Wrong PIN. Try again.'))
    ok(who)
  }
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 pt-10 pb-8">
      <img src="/icon.svg" alt="" className="mb-4 size-10" />
      <h1 className="text-h1 font-semibold">{shared && !who ? t('Who is using this device?') : t('Locked')}</h1>
      <p className="mt-1 text-body text-ink-700">{shared ? t('Shared device. Tap your photo, then enter your PIN. Unsaved work is kept.') : t('Unlock to continue. Unsaved work is kept.')}</p>
      {shared && !who && (
        <ul className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {recent.map((st) => (
            <li key={st.id}>
              <button type="button" onClick={() => (setWho(st), setErr(''))} className="btn flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-card border border-border-subtle bg-surface p-2 hover:border-primary-600">
                <Avatar name={st.name} size={56} />
                <span className="text-small font-semibold">{st.short}</span>
                <span className="text-caption text-ink-700">{t(ROLE_LABEL[roleKey(st)])}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {who && (
        <div className="mt-6 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Avatar name={who.name} size={56} />
            <div className="flex-1">
              <p className="text-h3 font-semibold">{who.short}</p>
              <p className="text-small text-ink-700">{t(ROLE_LABEL[roleKey(who)])}</p>
            </div>
            {shared && (
              <Button variant="tertiary" onClick={() => (setWho(undefined), setPin(''))}>
                {t('Not you?')}
              </Button>
            )}
          </div>
          {!shared && s.settings.biometric && (
            <Button big full variant="secondary" icon={Fingerprint} onClick={() => ok(who)}>
              {t('Unlock with fingerprint')}
            </Button>
          )}
          <Input label={t('PIN')} type="password" inputMode="numeric" maxLength={6} autoFocus value={pin} onChange={(e) => (setPin(e.target.value.replace(/\D/g, '')), setErr(''))} error={err} hint={t('Demo PIN: 123456')} onKeyDown={(e) => e.key === 'Enter' && tryPin()} />
          <Button full onClick={tryPin} disabled={pin.length !== 6}>
            {t('Unlock')}
          </Button>
          <Button full variant="tertiary" onClick={() => (mutate((d) => Object.assign(d.session, { locked: false, pendingPhone: who.phone })), nav('/forgot-pin'))}>
            {t('Forgot PIN?')}
          </Button>
        </div>
      )}
      <Button
        className="mt-6"
        variant="tertiary"
        onClick={() => {
          mutate((d) => Object.assign(d.session, { locked: false, userId: undefined }))
          nav('/login')
        }}
      >
        {t('Sign in with phone number')}
      </Button>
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
