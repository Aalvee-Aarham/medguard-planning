// M. Me: W61 My profile, W62 Settings (= S1) and the reused settings S2, S7, S8, S9, S10, S14, S15, S16, S17
import { useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, NavLink, Outlet } from 'react-router-dom'
import { Bell, Building2, CalendarDays, Camera, CloudCog, FileText, HelpCircle, Image as ImageIcon, Info, Languages, LifeBuoy, Lock, LogOut, Monitor, Paperclip, Search, Shield, Smartphone, Type, CloudOff } from 'lucide-react'
import { signOutCentral } from '@medguard/shared'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { PinBoxes } from '../auth/Auth'
import { StatusChip } from '../../components/status'
import { AllergyStrip } from '../../components/patient'
import { FilterChips } from '../../components/record'
import { fmtDateTime } from '../../lib/format'
import { ward } from '../../state/select'
import { ROLE_LABEL, roleKey } from '../../lib/perms'
import { Avatar, BedTag, Button, Card, List, ListRow, Note, PageHeader, Radio, Screen, SectionTitle, Textarea, Toggle, cx } from '../../components/ui'
import { ConfirmDialog } from '../../components/overlays'
import { Reveal } from '../../components/fx'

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
        signOutCentral()
        write('Logged out', () => {})
        mutate((d) => Object.assign(d.session, { userId: undefined, locked: false }))
        nav('/login', { replace: true })
      }}
    >
      {n > 0 && (
        <ul aria-label={t('Not synced yet')} className="mt-3 max-h-48 divide-y divide-border-subtle overflow-y-auto rounded-card border border-warning-border bg-warning-bg">
          {s.pending.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-3 py-2 text-small">
              <CloudOff className="size-4 shrink-0 text-warning-text" aria-hidden />
              <span className="min-w-0 flex-1 font-semibold">{t(p.label)}</span>
              <span className="text-ink-700 tabular">{fmtDateTime(p.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </ConfirmDialog>
  )
}

// ---- W61 My profile (read-only except the photo, managed by admin) ----
export function MyProfile() {
  const t = useT()
  const { s, me } = useApp()
  const [out, setOut] = useState(false)
  if (!me) return null
  const details: [string, ReactNode][] = [
    ['Wards', me.wards.map((w) => s.wards.find((x) => x.id === w)?.name).join(', ')],
    ...(me.beds?.length ? [['Beds', <span className="flex flex-wrap gap-2">{me.beds.map((n) => <BedTag key={n} no={n} />)}</span>] as [string, ReactNode]] : []),
    ['Phone', me.phone],
    ['This device', [s.device.kind === 'shared' ? t('Shared') : t('Personal'), s.device.code].filter(Boolean).join(' · ')],
  ]
  return (
    <>
      <Reveal>
        <div className="hero-aurora relative overflow-hidden border-b border-border-subtle">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -top-32 right-[8%] size-[360px]">
              <span className="blob blob-c" />
            </div>
            <div className="hero-grid absolute inset-0" />
          </div>
          <div data-reveal className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-4 py-6 text-center md:flex-row md:px-6 md:text-left lg:px-8 lg:py-8">
            <Link to="/settings/photo" aria-label={t('Choose photo')} className="btn relative shrink-0 rounded-full">
              <span className="depth block rounded-full ring-4 ring-surface">
                <Photo />
              </span>
              <span className="absolute -right-1 -bottom-1 grid size-10 place-items-center rounded-full border border-border-subtle bg-surface text-primary-600">
                <Camera className="size-5" strokeWidth={1.75} aria-hidden />
              </span>
            </Link>
            <div className="min-w-0">
              <h1 className="text-display font-bold tracking-tight">{me.name}</h1>
              <p className="text-body text-ink-700">
                {t(ROLE_LABEL[roleKey(me)])}
                {me.tier && me.tier !== 'intern' && ` · ${me.tier === 'consultant' ? t('Consultant') : t('Medical officer')}`}
                {` · ${ward(s).name}`}
              </p>
            </div>
          </div>
        </div>
        <Screen className="!pb-0">
          <div data-reveal>
            <Card className="depth">
              {/* two columns, one when large text leaves no room for two */}
              <dl className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,max(calc(8rem*var(--ts)),calc(50%_-_8px))),1fr))] gap-4 lg:px-2">
                {details.map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-small text-ink-700">{t(k)}</dt>
                    <dd className="mt-1 font-semibold tabular">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 flex items-start gap-2 border-t border-border-subtle pt-3 text-small text-ink-700">
                <Lock className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />
                {t('Name, phone, role and wards are managed by your hospital admin.')}
              </p>
            </Card>
          </div>
          <div data-reveal className="mt-4">
            <List className="depth">
              {me.wards.length > 1 && <ListRow icon={Building2} to="/ward" title={t('Switch ward')} sub={ward(s).name} />}
              {roleKey(me) === 'staffNurse' || roleKey(me) === 'seniorNurse' ? <ListRow icon={CalendarDays} to="/shifts" title={t('My shifts')} /> : null}
              <ListRow icon={CloudCog} to="/sync" title={t('Sync status')} sub={s.pending.length ? t('{n} actions waiting', { n: s.pending.length }) : t('All synced')} />
              <ListRow icon={Shield} to="/settings" title={t('Settings')} />
            </List>
            <div className="mt-4">
              <Button full variant="secondary" onClick={() => { window.location.href = '/' }}>
                {t('All MedGuard apps')}
              </Button>
            </div>
          </div>
        </Screen>
      </Reveal>
      {/* Log out sits apart and never animates */}
      <Screen className="!pt-4">
        <List className="depth">
          <ListRow icon={LogOut} iconTone="danger" onClick={() => setOut(true)} title={t('Log out')} danger />
        </List>
      </Screen>
      <LogoutDialog open={out} onClose={() => setOut(false)} />
    </>
  )
}

// ---- W62 = S1 Settings home ----
export function SettingsHome() {
  const t = useT()
  const [out, setOut] = useState(false)
  return (
    <Screen rise>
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

/** Settings on a wide screen: the menu stays on the left, the chosen setting opens on the right. Narrow screens: one page at a time. */
export function SettingsShell() {
  const t = useT()
  const [out, setOut] = useState(false)
  const atIndex = useLocation().pathname === '/settings'
  const items = [
    ['/settings/photo', ImageIcon, 'Photo'],
    ['/settings/security', Lock, 'Security'],
    ['/settings/language', Languages, 'Language'],
    ['/settings/text-size', Type, 'Text size'],
    ['/settings/notifications', Bell, 'Notifications'],
    ['/help', HelpCircle, 'Help and FAQ'],
    ['/help/contact', LifeBuoy, 'Contact support'],
    ['/about', Info, 'About and legal'],
  ] as const
  const row = 'flex min-h-12 w-full items-center gap-3 rounded-control px-3 text-left font-semibold'
  return (
    <div className="@container">
      <div className="mx-auto flex max-w-[1180px] items-start">
        <nav aria-label={t('Settings')} className="sticky top-20 ml-6 hidden w-64 shrink-0 flex-col gap-1 rounded-card border border-border-subtle bg-surface p-2 @4xl:mt-8 @4xl:flex">
          {items.map(([to, Icon, label]) => (
            <NavLink key={to} to={to} end className={({ isActive }) => cx(row, isActive || (atIndex && to === '/settings/photo') ? 'bg-primary-50 text-primary-700' : 'text-ink-900 hover:bg-primary-50')}>
              <Icon className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
              {t(label)}
            </NavLink>
          ))}
          <button type="button" onClick={() => setOut(true)} className={cx(row, 'text-danger-text hover:bg-danger-bg')}>
            <LogOut className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
            {t('Log out')}
          </button>
        </nav>
        <div className="min-w-0 flex-1">
          <Outlet />
        </div>
      </div>
      <LogoutDialog open={out} onClose={() => setOut(false)} />
    </div>
  )
}

/** /settings itself: the menu page on a narrow screen; beside the menu, the first setting */
export function SettingsIndex() {
  return (
    <>
      <div className="@4xl:hidden">
        <SettingsHome />
      </div>
      <div className="hidden @4xl:block">
        <PhotoSettings />
      </div>
    </>
  )
}

// ---- S2 Edit personal info: photo only in the Ward app ----
export function PhotoSettings() {
  const t = useT()
  const { me, mutate, write, toast } = useApp()
  const input = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<string>()
  const [zoom, setZoom] = useState(1)
  if (!me) return null
  const pick = (f?: File) => {
    if (!f) return
    setZoom(1)
    setDraft(URL.createObjectURL(f))
  }
  const cancel = () => {
    if (draft) URL.revokeObjectURL(draft)
    setDraft(undefined)
    if (input.current) input.current.value = ''
  }
  const save = () => {
    const img = new Image()
    img.onload = () => {
      // shrink to 160 px so it fits in local storage; the zoom crops towards the middle, as the circle shows
      const c = document.createElement('canvas')
      c.width = c.height = 160
      const k = Math.max(160 / img.width, 160 / img.height) * zoom
      c.getContext('2d')!.drawImage(img, (160 - img.width * k) / 2, (160 - img.height * k) / 2, img.width * k, img.height * k)
      mutate((d) => void (d.session.photos[me.id] = c.toDataURL('image/jpeg', 0.8)))
      write('Changed photo', () => {})
      toast(t('Photo saved'))
      cancel()
    }
    img.src = draft!
  }
  return (
    <Screen>
      <PageHeader title={t('Photo')} sub={t('Colleagues see it on shared devices when switching user.')} />
      <div className="grid items-start gap-6 md:grid-cols-2">
        <div className="flex flex-col items-center gap-4">
          {draft ? (
            <>
              <div className="size-56 overflow-hidden rounded-full ring-4 ring-primary-100">
                <img src={draft} alt={t('New photo')} className="size-full object-cover" style={{ transform: `scale(${zoom})` }} />
              </div>
              <label className="flex w-56 flex-col text-small font-semibold">
                {t('Zoom')}
                <input type="range" min={1} max={3} step={0.1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="min-h-10 accent-primary-600" />
              </label>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={cancel}>
                  {t('Cancel')}
                </Button>
                <Button onClick={save}>{t('Save photo')}</Button>
              </div>
            </>
          ) : (
            <>
              <Photo size={192} />
              <Button icon={ImageIcon} onClick={() => input.current?.click()}>
                {t('Choose photo')}
              </Button>
              <Button variant="tertiary" onClick={() => mutate((d) => void delete d.session.photos[me.id])}>
                {t('Remove photo')}
              </Button>
            </>
          )}
          <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        <section aria-label={t('How colleagues see you')} className="rounded-card border border-border-subtle bg-surface p-4">
          <h2 className="text-small font-semibold text-ink-700">{t('How colleagues see you')}</h2>
          <div className="mx-auto mt-3 flex w-40 flex-col items-center gap-2 rounded-card border border-primary-600 bg-primary-50 p-4 text-center">
            <Photo size={64} />
            <p className="font-semibold">{me.short}</p>
            <p className="text-caption text-ink-700">{t(ROLE_LABEL[roleKey(me)])}</p>
          </div>
        </section>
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
        <p className="mb-2 text-small font-semibold text-ink-700">{t('Auto-lock after')}</p>
        <FilterChips label={t('Auto-lock after')} value={String(s.settings.autoLockMin ?? (shared ? 2 : 5))} onChange={(v) => mutate((d) => void (d.settings.autoLockMin = Number(v)))} options={[1, 2, 5, 10].filter((m) => !shared || m <= 5).map((m) => ({ value: String(m), label: t('{n} min', { n: m }) }))} />
        <p className="mt-1 text-caption text-ink-700">{shared ? t('Shared devices lock within 5 min at most.') : t('Default is 5 min on personal phones.')}</p>
      </Card>
      <SectionTitle>{t('Change PIN')}</SectionTitle>
      <Card className="flex flex-col gap-3">
        <PinBoxes label={t('Current PIN')} mask value={cur} onChange={(v) => (setCur(v), setErr(''))} />
        <PinBoxes label={t('New PIN')} mask value={pin} onChange={(v) => (setPin(v), setErr(''))} error={err} />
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
      <ul className="grid gap-3 sm:grid-cols-2">
        {[
          { Icon: shared ? Monitor : Smartphone, title: `${t('This device')} · ${s.device.code}`, sub: shared ? t('Shared') : t('Personal'), here: true },
          { Icon: Smartphone, title: t('Personal phone'), sub: t('Last used yesterday'), here: false },
        ].map((x) => (
          <li key={x.title} className={cx('flex flex-col items-center gap-2 rounded-card border p-4 text-center', x.here ? 'border-primary-600 bg-primary-50' : 'border-border-subtle bg-surface')}>
            <span className="grid size-14 place-items-center rounded-full bg-primary-100 text-primary-700">
              <x.Icon className="size-7" strokeWidth={1.75} aria-hidden />
            </span>
            <p className="font-semibold">{x.title}</p>
            <p className="text-small text-ink-700">{x.sub}</p>
            {!x.here && (
              <Button variant="secondary" onClick={() => toast(t('Logged out of that device'))}>
                {t('Log out')}
              </Button>
            )}
          </li>
        ))}
      </ul>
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
  const index = Math.max(0, sizes.findIndex(([v]) => v === s.settings.textSize))
  return (
    <Screen>
      <PageHeader title={t('Text size')} />
      <Card>
        <label className="flex flex-col gap-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="text-small font-semibold text-ink-700">{t('Text size')}</span>
            <span className="font-semibold">{t(sizes[index][1])}</span>
          </span>
          <span className="flex items-center gap-3">
            <span aria-hidden style={{ fontSize: 14 }}>A</span>
            <input type="range" min={0} max={sizes.length - 1} step={1} value={index} aria-valuetext={t(sizes[index][1])} onChange={(e) => mutate((d) => void (d.settings.textSize = sizes[Number(e.target.value)][0]))} className="min-h-12 flex-1 accent-primary-600" />
            <span aria-hidden className="font-bold" style={{ fontSize: 24 }}>A</span>
          </span>
        </label>
      </Card>
      {/* the real allergy strip and a dose row, at the size just chosen */}
      <h2 className="mt-6 mb-2 text-small font-semibold text-ink-700">{t('Preview')}</h2>
      <div className="overflow-hidden rounded-card border border-border-subtle bg-surface">
        <AllergyStrip p={{ allergies: [{ name: 'Penicillin' }] }} />
        <div className="flex flex-wrap items-center gap-3 p-4">
          <p className="min-w-0 flex-1">
            <span className="block text-h3 font-semibold tabular">Insulin 10 units SC</span>
            <span className="block text-body text-ink-700 tabular">{t('Bed {n}', { n: 7 })} · 8:00 AM</span>
          </p>
          <StatusChip status="due" />
        </div>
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
    <Screen rise>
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
    <Screen rise>
      <PageHeader title={t('About and legal')} />
      <Card className="flex items-center gap-3">
        <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="size-12" />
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
