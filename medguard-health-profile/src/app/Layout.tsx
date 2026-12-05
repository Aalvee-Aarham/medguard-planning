import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, BellRing, Check, ChevronDown, CircleHelp, ClipboardList, Home, Lock, Menu, MessageCircle, Pill, Plus, Search, Settings, Share2, ShieldAlert, Sparkles, Stethoscope, Users, Wrench, type LucideIcon } from 'lucide-react'
import { LogoDraw } from '../components/CheckDraw'
import { LangToggle } from '../components/LangToggle'
import { devOn, openDevPanel } from '../dev/DevPanel'
import { useApp } from '../state/store'
import { useT } from '../i18n'
import { Avatar, Button, cx } from '../components/ui'
import { OfflineBanner, StatusChip } from '../components/status'
import { Sheet } from '../components/overlays'
import { age } from '../lib/format'
import { gsap, MOTION_OK } from '../lib/motion'

/** H52 profile switcher: avatar + name always shows whose profile is open */
export function ProfileSwitcher() {
  const { s, profile, mutate, role } = useApp()
  const t = useT()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={t('Profile: {name}. Switch profile', { name: profile.name })}
        className="btn flex min-h-12 min-w-0 items-center gap-2 rounded-full py-1 pr-2 pl-1 hover:bg-primary-50"
      >
        <Avatar name={profile.name} size={36} />
        <span className="truncate font-semibold">{profile.name.split(' ')[0]}</span>
        <ChevronDown className="size-4 shrink-0 text-ink-700" aria-hidden />
      </button>
      {role === 'caregiver-view' && <StatusChip status="viewonly" />}
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t('Whose profile?')}
        footer={
          <Button
            full
            variant="secondary"
            icon={Users}
            onClick={() => {
              setOpen(false)
              nav('/family')
            }}
          >
            {t('Manage family')}
          </Button>
        }
      >
        <ul className="flex flex-col gap-2">
          {s.profiles.map((p) => {
            const on = p.id === s.activeProfileId
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    mutate((d) => {
                      d.activeProfileId = p.id
                    })
                    setOpen(false)
                  }}
                  className={cx('flex min-h-16 w-full items-center gap-3 rounded-card border px-3 text-left', on ? 'border-2 border-primary-600 bg-primary-50' : 'border-border-subtle bg-surface hover:bg-primary-50')}
                >
                  <Avatar name={p.name} size={44} />
                  <span className="flex-1">
                    <span className="block font-semibold">{p.name}</span>
                    <span className="block text-small text-ink-700">
                      {t(p.relation === 'self' ? 'You' : relationLabel(p.relation))} · {age(p.dob)} {t('years')}
                    </span>
                  </span>
                  {on && <Check className="size-6 text-primary-600" aria-label={t('Selected')} />}
                </button>
              </li>
            )
          })}
        </ul>
      </Sheet>
    </>
  )
}

export const relationLabel = (r: string) => ({ mother: 'Mother', father: 'Father', sister: 'Sister', brother: 'Brother', spouse: 'Spouse', child: 'Child', other: 'Family member', self: 'You' })[r] ?? 'Family member'

function TopBar() {
  const { s, online } = useApp()
  const t = useT()
  const unread = s.notifications.filter((n) => !n.read).length
  return (
    <header className="topbar sticky top-0 z-30">
      <div className="flex h-16 items-center gap-2 px-2 lg:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <ProfileSwitcher />
        </div>
        {s.settings.textSize < 1.5 && (
          <span className="text-body font-bold text-primary-700 lg:hidden" aria-hidden>
            MedGuard
          </span>
        )}
        <div className="flex items-center gap-2 sm:gap-3">
          <span className={cx('tb-status hidden sm:inline-flex', !online && 'is-warn')}>{online ? t('Synced') : t('Offline')}</span>
          <LangToggle className="hidden md:flex" />
          <NavLink to="/notifications" aria-label={unread ? t('Notifications, {n} unread', { n: unread }) : t('Notifications')} title={t('Notifications')} className="tb-icon-btn">
            <Bell className="size-5" strokeWidth={1.75} aria-hidden />
            {!!unread && <span className="tb-count">{unread}</span>}
          </NavLink>
          <UserMenu />
        </div>
      </div>
      <OfflineBanner />
      <HighBanner />
    </header>
  )
}

/**
 * Avatar + name + ▾, the same as the other MedGuard apps. Holds what used to be separate top-bar icons and the More menu:
 * Settings, Help, Premium, Share and access, All MedGuard apps, Lock.
 */
function UserMenu() {
  const t = useT()
  const { s, mutate } = useApp()
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => setOpen(false), [loc.pathname])
  useEffect(() => {
    if (!open) return
    const off = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', off)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', off)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  const name = s.account.name
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('')
  const items: { to: string; icon: LucideIcon; label: string }[] = [
    { to: '/settings', icon: Settings, label: 'Settings' },
    { to: '/help', icon: CircleHelp, label: 'Help' },
    { to: '/premium', icon: Sparkles, label: 'Premium' },
    { to: '/share/access', icon: Share2, label: 'Share and access' },
  ]
  return (
    <div ref={box} className="relative shrink-0 sm:border-l sm:border-border-subtle sm:pl-3">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={t('Account menu') + ' · ' + name} onClick={() => setOpen((o) => !o)} className="tb-user">
        <span aria-hidden className="tb-avatar">{initials}</span>
        <span className="tb-user-name hidden max-w-32 truncate lg:block">{name}</span>
        <ChevronDown className="hidden size-4 text-ink-700 sm:block" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="tb-menu">
          <div className="tb-menu-head">
            <p className="truncate font-semibold">{name}</p>
            <p className="truncate text-small text-ink-700">{s.account.phone ?? s.account.email}</p>
          </div>
          {items.map((it) => (
            <NavLink key={it.to} to={it.to} role="menuitem" className="tb-menu-item">
              <it.icon strokeWidth={1.75} aria-hidden /> {t(it.label)}
            </NavLink>
          ))}
          <a href="/" role="menuitem" className="tb-menu-item lg:hidden">
            <Home strokeWidth={1.75} aria-hidden /> {t('All MedGuard apps')}
          </a>
          <button type="button" role="menuitem" onClick={() => mutate((d) => void (d.session.locked = true))} className="tb-menu-item">
            <Lock strokeWidth={1.75} aria-hidden /> {t('Lock screen')}
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * High tier (theme prompt, alerts): banner under the top bar, tint + icon, one action.
 * Stays until someone acts. Sound once + vibrate when it first appears. Never a full-screen takeover.
 */
function HighBanner() {
  const { s, mutate } = useApp()
  const t = useT()
  const nav = useNavigate()
  const n = s.notifications.find((x) => x.tier === 'high' && !x.read && Date.now() - new Date(x.at).getTime() < 86400000)
  const seen = useRef<string | null>(null)
  useEffect(() => {
    if (!n || seen.current === n.id) return
    seen.current = n.id
    try {
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(200)
      const ctx = new AudioContext()
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = 880
      g.gain.setValueAtTime(0.08, ctx.currentTime)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4)
      o.connect(g).connect(ctx.destination)
      o.start()
      o.stop(ctx.currentTime + 0.4)
    } catch {
      /* audio blocked until the user interacts: the visual banner still shows */
    }
  }, [n])
  if (!n) return null
  const danger = n.kind === 'emergency'
  const Icon = danger ? ShieldAlert : BellRing
  return (
    <div role="alert" className={cx('flex items-center gap-3 border-b px-4 py-2', danger ? 'border-danger-border bg-danger-bg text-danger-text' : 'border-warning-border bg-warning-bg text-warning-text')}>
      <Icon className="size-5 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 text-small font-semibold">{n.title}</p>
      <button
        type="button"
        onClick={() => {
          mutate((d) => void (d.notifications.find((x) => x.id === n.id)!.read = true))
          if (n.link) nav(n.link)
        }}
        className={cx('btn min-h-12 shrink-0 rounded-control border bg-surface px-3 text-small font-semibold', danger ? 'border-danger-text' : 'border-warning-text')}
      >
        {t('Open')}
      </button>
    </div>
  )
}

function BottomNav() {
  const t = useT()
  const { s } = useApp()
  const items = [
    { to: '/home', icon: Home, label: 'Home' },
    { to: '/record', icon: ClipboardList, label: 'Record' },
    { to: '/upload', icon: Plus, label: 'Upload', raised: true },
    { to: '/ai', icon: MessageCircle, label: 'Ask AI' },
    { to: '/menu', icon: Menu, label: 'Menu' },
  ]
  return (
    <nav aria-label={t('Main')} style={{ '--ts': Math.min(s.settings.textSize, 1.25) } as React.CSSProperties} className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-surface shadow-bar lg:hidden">
      <ul className="flex h-16 items-stretch">
        {items.map(({ to, icon: Icon, label, raised }) => (
          <li key={to} className="flex-1">
            <NavLink to={to} className="group flex h-full flex-col items-center justify-center gap-0.5 text-caption font-semibold">
              {({ isActive }) =>
                raised ? (
                  <>
                    <span className="btn -mt-6 grid size-14 place-items-center rounded-full bg-primary-600 text-white shadow-float group-hover:bg-primary-700">
                      <Icon className="size-7" strokeWidth={2} aria-hidden />
                    </span>
                    <span className={isActive ? 'text-primary-700' : 'text-ink-700'}>{t(label)}</span>
                  </>
                ) : (
                  <>
                    <span className={cx('grid h-8 w-14 place-items-center rounded-full transition-colors', isActive ? 'bg-primary-100 text-primary-700' : 'text-ink-700')}>
                      <Icon className="size-6" strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className={isActive ? 'text-primary-700' : 'text-ink-700'}>{t(label)}</span>
                  </>
                )
              }
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/**
 * Desktop sidebar (1024 px and up; phones keep the bottom nav), the same as Admin Console, Ward app and Ward Dashboard:
 * 248 px, white, labelled links; active page = primary-50 background, primary-700 text and a 3 px blue bar on the left.
 * Upload sits at the top as the main action. Settings, Help, Premium, Share and access and Notifications live in the top bar.
 */
function Sidebar() {
  const { s } = useApp()
  const t = useT()
  const groups: { label: string; items: { to: string; icon: LucideIcon; label: string }[] }[] = [
    {
      label: 'My health',
      items: [
        ...(s.account.type === 'doctor' ? [{ to: '/doctor', icon: Stethoscope, label: 'Doctor home' }] : []),
        { to: '/home', icon: Home, label: 'Home' },
        { to: '/record', icon: ClipboardList, label: 'My Record' },
        { to: '/medicines', icon: Pill, label: 'Medicines' },
      ],
    },
    {
      label: 'Tools',
      items: [
        { to: '/ai', icon: MessageCircle, label: 'Ask AI' },
        { to: '/similar', icon: Search, label: 'Similar cases' },
      ],
    },
    { label: 'People', items: [{ to: '/family', icon: Users, label: 'Family' }] },
  ]
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-border-subtle bg-surface lg:flex">
      <div className="side-brand">
        <LogoDraw size={36} />
        <div className="min-w-0">
          <span className="side-brand-name">MedGuard</span>
          <span className="side-brand-app truncate">{t('Health Profile')}</span>
        </div>
      </div>
      <div className="p-4">
        <NavLink to="/upload" className="btn flex min-h-12 lg:min-h-10 w-full items-center justify-center gap-2 rounded-control bg-primary-600 px-4 font-semibold text-white hover:bg-primary-700">
          <Plus className="size-5" strokeWidth={2} aria-hidden />
          {t('Upload')}
        </NavLink>
      </div>
      <nav aria-label={t('Main')} className="flex-1 overflow-y-auto pb-3">
        {groups.map((g) => (
          <div key={g.label} role="group" aria-label={t(g.label)} className="mb-3">
            <p className="side-group" aria-hidden>
              {t(g.label)}
            </p>
            <ul className="flex flex-col gap-0.5">
              {g.items.map(({ to, icon: Icon, label }) => (
                <li key={to}>
                  <NavLink to={to} className="side-link">
                    <Icon strokeWidth={1.75} aria-hidden />
                    <span className="truncate">{t(label)}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="side-foot">
        <a href="/" className="side-foot-link">
          <Home className="size-4" aria-hidden /> {t('All MedGuard apps')}
        </a>
        {devOn() && (
          <button type="button" onClick={openDevPanel} className="side-dev-btn">
            <Wrench className="size-4" aria-hidden /> Dev panel
          </button>
        )}
      </div>
    </aside>
  )
}

/**
 * Signed-in shell. Phone and tablet: top bar + bottom nav. Desktop (1024 px and up): left sidebar,
 * top bar keeps the profile switcher, content up to 1200 px. Page change: a 200 ms fade-up.
 */
export function AppLayout() {
  const loc = useLocation()
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    const mm = gsap.matchMedia()
    mm.add(MOTION_OK, () => {
      gsap.fromTo(ref.current, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.2, clearProps: 'all' })
    })
    return () => mm.revert()
  }, [loc.pathname])
  return (
    <div className="min-h-dvh bg-page">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-control focus:bg-surface focus:p-3">
        Skip to content
      </a>
      <Sidebar />
      <div className="pb-24 lg:pb-8 lg:pl-[248px]">
        <TopBar />
        <main id="main" ref={ref} className="mx-auto w-full max-w-[1440px]">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}

/** Onboarding and auth: the shared MedGuard sky scene (packages/shared/styles/auth-scene.css) with a white card, same as the other apps' logins. */
export function BareLayout() {
  return (
    <div className="auth-scene relative flex min-h-dvh flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="auth-orb top-[-80px] left-[-80px] h-80 w-80" />
        <div className="auth-orb top-1/3 right-[-60px] h-64 w-64 [animation-duration:18s]" />
        <svg className="auth-wave h-24" viewBox="0 0 1440 110" preserveAspectRatio="none">
          <path d="M0 60 Q180 20 360 60 T720 60 T1080 60 T1440 60 V110 H0Z" />
        </svg>
      </div>
      <div className="relative z-10 flex flex-1 items-center justify-center px-3 py-6 md:px-6 md:pb-20">
        <div className="auth-card w-full max-w-[480px] rounded-dialog border border-border-subtle bg-surface shadow-float">
          <OfflineBanner />
          <main id="main">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}

/** Full-width shell for the 3D Welcome screen */
export function WideLayout() {
  return (
    <div className="min-h-dvh bg-page">
      <OfflineBanner />
      <main id="main">
        <Outlet />
      </main>
    </div>
  )
}
