// M. Me: W61 My profile, W62 Settings (= S1) and the reused settings S2, S7, S8, S9, S10, S14, S15, S16, S17
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell, Building2, CalendarDays, CloudCog, FileText, HelpCircle, Image as ImageIcon, Info, Languages, LifeBuoy, Lock, LogOut,
  Monitor, Paperclip, Search, Shield, Smartphone, Type,
} from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { ward } from '../../state/select'
import { ROLE_LABEL, roleKey } from '../../lib/perms'
import { Avatar, Button, Card, Input, List, ListRow, Note, PageHeader, Radio, Screen, SectionTitle, Select, Textarea, Toggle, cx } from '../../components/ui'
import { ConfirmDialog } from '../../components/overlays'

function Photo({ size = 96 }: { size?: number }) {
  const { s, me } = useApp()
  const src = me && s.session.photos[me.id]
  if (!me) return null
  return src ? <img src={src} alt="" style={{ width: size, height: size }} className="rounded-full object-cover" /> : <Avatar name={me.name} size={size} />
}

/** S17 Log out: warns if actions have not synced */
function LogoutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  const nav = useNavigate()
  const { s, write, mutate } = useApp()
  const n = s.pending.length
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title={t('Log out?')}
      body={n ? <span className="font-semibold text-warning-text">{t('{n} actions have not synced yet. They stay on this device and sync when the server answers, but no one can see them until then.', { n })}</span> : t('You will need your phone number and a code to sign in again.')}
      confirmLabel={t('Log out')}
      destructive={n > 0}
      onConfirm={() => {
        write('Logged out', () => {})
        mutate((d) => Object.assign(d.session, { userId: undefined, locked: false }))
        nav('/login', { replace: true })
      }}
    />
  )
}

// ---- W61 My profile (read-only, managed by admin) ----
export function MyProfile() {
  const t = useT()
  const { s, me } = useApp()
  const [out, setOut] = useState(false)
  if (!me) return null
  return (
    <Screen>
      <div className="flex flex-col items-center gap-2 py-4 text-center">
        <Photo />
        <h1 className="text-h1 font-semibold">{me.name}</h1>
        <p className="text-body text-ink-700">
          {t(ROLE_LABEL[roleKey(me)])}
          {me.tier && me.tier !== 'intern' && ` · ${me.tier === 'consultant' ? t('Consultant') : t('Medical officer')}`}
        </p>
      </div>
      <Card>
        <dl className="flex flex-col gap-3">
          <div>
            <dt className="text-small font-semibold text-ink-700">{t('Wards')}</dt>
            <dd className="font-semibold">{me.wards.map((w) => s.wards.find((x) => x.id === w)?.name).join(', ')}</dd>
          </div>
          {me.beds?.length ? (
            <div>
              <dt className="text-small font-semibold text-ink-700">{t('Beds')}</dt>
              <dd className="font-semibold tabular">{me.beds.join(', ')}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-small font-semibold text-ink-700">{t('Phone')}</dt>
            <dd className="font-semibold tabular">{me.phone}</dd>
          </div>
          <div>
            <dt className="text-small font-semibold text-ink-700">{t('This device')}</dt>
            <dd className="font-semibold">{s.device.kind === 'shared' ? t('Shared') : t('Personal')} · {s.device.code}</dd>
          </div>
        </dl>
        <p className="mt-3 text-caption text-ink-700">{t('Name, phone, role and wards are managed by your hospital admin.')}</p>
      </Card>
      <List className="mt-4">
        {me.wards.length > 1 && <ListRow icon={Building2} to="/ward" title={t('Switch ward')} sub={ward(s).name} />}
        {roleKey(me) === 'staffNurse' || roleKey(me) === 'seniorNurse' ? <ListRow icon={CalendarDays} to="/shifts" title={t('My shifts')} /> : null}
        <ListRow icon={CloudCog} to="/sync" title={t('Sync status')} sub={s.pending.length ? t('{n} actions waiting', { n: s.pending.length }) : t('All synced')} />
        <ListRow icon={Shield} to="/settings" title={t('Settings')} />
        <ListRow icon={LogOut} onClick={() => setOut(true)} title={t('Log out')} danger />
      </List>
      <LogoutDialog open={out} onClose={() => setOut(false)} />
    </Screen>
  )
}

// ---- W62 = S1 Settings home ----
export function SettingsHome() {
  const t = useT()
  const [out, setOut] = useState(false)
  return (
    <Screen>
      <PageHeader title={t('Settings')} />
      <SectionTitle>{t('Account')}</SectionTitle>
      <List>
        <ListRow icon={ImageIcon} to="/settings/photo" title={t('Photo')} />
        <ListRow icon={Lock} to="/settings/security" title={t('Security')} sub={t('Fingerprint, auto-lock, PIN, devices')} />
      </List>
      <SectionTitle>{t('App')}</SectionTitle>
      <List>
        <ListRow icon={Languages} to="/settings/language" title={t('Language')} />
        <ListRow icon={Type} to="/settings/text-size" title={t('Text size')} />
        <ListRow icon={Bell} to="/settings/notifications" title={t('Notifications')} />
      </List>
      <SectionTitle>{t('Support')}</SectionTitle>
      <List>
        <ListRow icon={HelpCircle} to="/help" title={t('Help and FAQ')} />
        <ListRow icon={LifeBuoy} to="/help/contact" title={t('Contact support')} />
        <ListRow icon={Info} to="/about" title={t('About and legal')} />
        <ListRow icon={LogOut} onClick={() => setOut(true)} title={t('Log out')} danger />
      </List>
      <LogoutDialog open={out} onClose={() => setOut(false)} />
    </Screen>
  )
}

// ---- S2 Edit personal info: photo only in the Ward app ----
export function PhotoSettings() {
  const t = useT()
  const { me, mutate, write, toast } = useApp()
  const input = useRef<HTMLInputElement>(null)
  if (!me) return null
  const pick = (f?: File) => {
    if (!f) return
    const img = new Image()
    img.onload = () => {
      // shrink to 160 px so it fits in local storage
      const c = document.createElement('canvas')
      c.width = c.height = 160
      const k = Math.max(160 / img.width, 160 / img.height)
      c.getContext('2d')!.drawImage(img, (160 - img.width * k) / 2, (160 - img.height * k) / 2, img.width * k, img.height * k)
      mutate((d) => void (d.session.photos[me.id] = c.toDataURL('image/jpeg', 0.8)))
      write('Changed photo', () => {})
      toast(t('Photo saved'))
      URL.revokeObjectURL(img.src)
    }
    img.src = URL.createObjectURL(f)
  }
  return (
    <Screen>
      <PageHeader title={t('Photo')} sub={t('Colleagues see it on shared devices when switching user.')} />
      <div className="flex flex-col items-center gap-4">
        <Photo size={128} />
        <Button icon={ImageIcon} onClick={() => input.current?.click()}>
          {t('Choose photo')}
        </Button>
        <Button variant="tertiary" onClick={() => mutate((d) => void delete d.session.photos[me.id])}>
          {t('Remove photo')}
        </Button>
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      </div>
    </Screen>
  )
}

// ---- S7 Security ----
export function Security() {
  const t = useT()
  const { s, me, mutate, write, toast } = useApp()
  const [cur, setCur] = useState('')
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  if (!me) return null
  const shared = s.device.kind === 'shared'
  return (
    <Screen>
      <PageHeader title={t('Security')} />
      <Card>
        {!shared && <Toggle label={t('Unlock with fingerprint')} checked={s.settings.biometric} onChange={(v) => mutate((d) => void (d.settings.biometric = v))} desc={t('On your own phone only')} />}
        <Select label={t('Auto-lock after')} value={String(s.settings.autoLockMin ?? (shared ? 2 : 5))} onChange={(e) => mutate((d) => void (d.settings.autoLockMin = Number(e.target.value)))}>
          {[1, 2, 5, 10].filter((m) => !shared || m <= 5).map((m) => (
            <option key={m} value={m}>
              {t('{n} min', { n: m })}
            </option>
          ))}
        </Select>
        <p className="mt-1 text-caption text-ink-700">{shared ? t('Shared devices lock within 5 min at most.') : t('Default is 5 min on personal phones.')}</p>
      </Card>
      <SectionTitle>{t('Change PIN')}</SectionTitle>
      <Card className="flex flex-col gap-3">
        <Input label={t('Current PIN')} type="password" inputMode="numeric" maxLength={6} value={cur} onChange={(e) => (setCur(e.target.value.replace(/\D/g, '')), setErr(''))} />
        <Input label={t('New PIN')} type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => (setPin(e.target.value.replace(/\D/g, '')), setErr(''))} error={err} />
        <Button
          disabled={cur.length !== 6 || pin.length !== 6}
          onClick={() => {
            if (s.session.pins[me.id] !== cur) return setErr(t('Current PIN is wrong.'))
            if (/^(\d)\1{5}$/.test(pin) || '0123456789'.includes(pin)) return setErr(t('Too easy to guess. Avoid repeated or sequential digits.'))
            mutate((d) => void (d.session.pins[me.id] = pin))
            write('Changed PIN', () => {})
            setCur('')
            setPin('')
            toast(t('PIN changed'))
          }}
        >
          {t('Change PIN')}
        </Button>
      </Card>
      <SectionTitle>{t('Signed-in devices')}</SectionTitle>
      <List>
        <ListRow icon={shared ? Monitor : Smartphone} title={`${t('This device')} · ${s.device.code}`} sub={shared ? t('Shared') : t('Personal')} />
        <ListRow icon={Smartphone} title={t('Personal phone')} sub={t('Last used yesterday')} right={<Button variant="tertiary" onClick={() => toast(t('Logged out of that device'))}>{t('Log out')}</Button>} />
      </List>
    </Screen>
  )
}

// ---- S8 Language ----
export function SettingsLanguage() {
  const t = useT()
  const { s, mutate } = useApp()
  return (
    <Screen>
      <PageHeader title={t('Language')} />
      <Radio name="lang" legend={t('App language')} value={s.settings.lang} onChange={(v) => mutate((d) => void (d.settings.lang = v as 'en' | 'bn'))} options={[{ value: 'bn', label: 'বাংলা' }, { value: 'en', label: 'English' }]} />
      <Note tone="info" className="mt-4">{t('Drug names stay as written on the prescription. Doses, vitals and times use English digits.')}</Note>
    </Screen>
  )
}

// ---- S9 Text size: preview at each size ----
export function TextSize() {
  const t = useT()
  const { s, mutate } = useApp()
  const sizes = [
    [1, 'Default'],
    [1.15, 'Large'],
    [1.3, 'Larger'],
    [1.5, 'Largest'],
  ] as const
  return (
    <Screen>
      <PageHeader title={t('Text size')} />
      <div className="flex flex-col gap-2" role="radiogroup" aria-label={t('Text size')}>
        {sizes.map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={s.settings.textSize === v} onClick={() => mutate((d) => void (d.settings.textSize = v))} className={cx('rounded-card border bg-surface p-4 text-left', s.settings.textSize === v ? 'border-2 border-primary-600 bg-primary-50' : 'border-border-subtle')}>
            <span className="block text-small font-semibold text-ink-700">{t(l)}</span>
            <span className="block font-semibold tabular" style={{ fontSize: 16 * v }}>
              Insulin 10 units SC · 8:00 AM
            </span>
          </button>
        ))}
      </div>
    </Screen>
  )
}

// ---- S10 Notification settings: critical alerts locked on ----
export function NotifSettings() {
  const t = useT()
  const { s, mutate } = useApp()
  const rows: [string, string][] = [
    ['overdue', 'Overdue doses'],
    ['results', 'Critical results and out-of-range vitals'],
    ['approvals', 'Medicines awaiting approval'],
    ['handover', 'Handover to acknowledge'],
    ['shifts', 'Shift plan and swap requests'],
    ['beds', 'Bed freed and urgency requests'],
    ['conflicts', 'Sync conflicts'],
  ]
  return (
    <Screen>
      <PageHeader title={t('Notifications')} />
      <Card>
        <Toggle label={t('Fall alarms')} checked locked desc={t('Critical. Always on: full screen, sound and vibration.')} />
        <Toggle label={t('Alarm sound')} checked={s.settings.sound} onChange={(v) => mutate((d) => void (d.settings.sound = v))} desc={t('With sound off, vibration and the full-screen alarm still alert you.')} />
      </Card>
      <SectionTitle>{t('Other alerts')}</SectionTitle>
      <Card>
        {rows.map(([k, l]) => (
          <Toggle key={k} label={t(l)} checked={s.settings.notif[k] ?? true} onChange={(v) => mutate((d) => void (d.settings.notif[k] = v))} desc={k === 'overdue' || k === 'results' ? t('High: banner and one sound') : t('Normal: inbox only')} />
        ))}
      </Card>
    </Screen>
  )
}

// ---- S14 Help and FAQ ----
const FAQ: [string, string][] = [
  ['How do I give a dose?', 'On Home, tap Give next to the dose, check the patient’s name, bed and allergy strip, then tap Given. Two taps.'],
  ['What does “Visit seen by camera” mean?', 'The ward camera saw someone at the bed. It does not prove the dose was given. Only you can mark Given.'],
  ['What happens when I am offline?', 'Keep working. Every action is saved on this device and sent when the hospital server answers. The banner shows how many are waiting.'],
  ['Why can’t I approve medicines?', 'Only a doctor or the senior nurse approves AI-read medicines. Send them for approval instead.'],
  ['A fall alarm went off. What do I do?', 'Tap I am going. If no one responds in 60 seconds, all nurses, the ward manager and the duty doctor are alerted. Record the outcome after.'],
  ['How do I switch user on a shared tablet?', 'Tap your name at the top. Pick your photo and enter your PIN. Unsaved work stays on the screen.'],
]
export function Help() {
  const t = useT()
  const [q, setQ] = useState('')
  const list = FAQ.filter(([a, b]) => `${t(a)} ${t(b)}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <Screen>
      <PageHeader title={t('Help and FAQ')} />
      <label className="relative block">
        <span className="sr-only">{t('Search help')}</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-ink-500" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search help')} className="h-12 w-full rounded-control border border-border-input bg-surface pr-3 pl-10 text-body focus:border-2 focus:border-primary-600 focus:outline-none focus:ring-4 focus:ring-primary-100" />
      </label>
      <div className="mt-4 flex flex-col gap-2">
        {list.map(([a, b]) => (
          <details key={a} className="rounded-card border border-border-subtle bg-surface p-4">
            <summary className="min-h-8 cursor-pointer font-semibold">{t(a)}</summary>
            <p className="mt-2 text-body text-ink-700">{t(b)}</p>
          </details>
        ))}
        {!list.length && <p className="text-body text-ink-700">{t('No answers match. Contact support instead.')}</p>}
      </div>
      <Button variant="secondary" className="mt-4" to="/help/contact">
        {t('Contact support')}
      </Button>
    </Screen>
  )
}

// ---- S15 Contact support ----
export function ContactSupport() {
  const t = useT()
  const nav = useNavigate()
  const { toast } = useApp()
  const [text, setText] = useState('')
  const [file, setFile] = useState('')
  const input = useRef<HTMLInputElement>(null)
  return (
    <Screen>
      <PageHeader title={t('Contact support')} />
      <Textarea label={t('What went wrong?')} rows={5} value={text} onChange={(e) => setText(e.target.value)} hint={t('Do not include patient names. The screen and time are attached for you.')} />
      <Button variant="secondary" icon={Paperclip} className="mt-3" onClick={() => input.current?.click()}>
        {file || t('Attach a screenshot')}
      </Button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => setFile(e.target.files?.[0]?.name ?? '')} />
      <Button
        full
        className="mt-6"
        disabled={!text.trim()}
        onClick={() => {
          toast(t('Sent. The MedGuard team will reply in this app.'))
          nav(-1)
        }}
      >
        {t('Send')}
      </Button>
    </Screen>
  )
}

// ---- S16 About and legal ----
export function About() {
  const t = useT()
  return (
    <Screen>
      <PageHeader title={t('About and legal')} />
      <Card className="flex items-center gap-3">
        <img src="/icon.svg" alt="" className="size-12" />
        <div>
          <p className="text-h3 font-semibold">MedGuard Ward</p>
          <p className="text-small text-ink-700 tabular">{t('Version {v}', { v: '0.1.0 (mock data)' })}</p>
        </div>
      </Card>
      <List className="mt-4">
        <ListRow icon={FileText} title={t('Terms of use')} sub={t('Agreed by your hospital for all staff.')} />
        <ListRow icon={Shield} title={t('Privacy policy')} sub={t('Video and health data stay on the hospital’s own server.')} />
        <ListRow icon={Info} title={t('Open-source licences')} sub="React, React Router, Lucide, Recharts, GSAP, Tailwind CSS" />
      </List>
    </Screen>
  )
}
