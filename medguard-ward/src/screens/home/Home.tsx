// B. Home by role: W10 nurse, W11 doctor (+ intern variant), W12 senior nurse
import { useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { ArrowRightLeft, Check, ChevronRight, ClipboardCheck, PlayCircle, TriangleAlert, UserPlus } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { approvalRequests, bedNoOf, myAlerts, myPatients, nameOf, patientById, pendingDoses, ward } from '../../state/select'
import { abnormalKeys, doseGroup, groupDoses, medLine, outOfRange, SHIFT_LABEL, shiftKey, shiftKindAt, shiftProgress, vitalDef,type VitalKey } from '../../lib/clinical'
import { roleKey } from '../../lib/perms'
import { fmtDateTime, fmtTime } from '../../lib/format'
import { gsap, useGSAP, MOTION_OK } from '../../lib/motion'
import { useFakeLoad } from '../../mock/api'
import { BedTag, Button, Card, cx, GrowLink, ListRow, Note, Panel, Screen, TYPE } from '../../components/ui'
import { DoseRow } from '../../components/DoseRow'
import { Flag, StatusChip, TONE } from '../../components/status'
import { PatientPhoto } from '../../components/patient'
import { EmptyState, Loadable, Skeleton } from '../../components/states'
import { ackHandover, assignedNurse, myShiftEnd } from '../../state/actions'
import type { Alert, Dose, Handover, Patient } from '../../mock/types'
import { HomeHero, ShiftStrip } from './HomeHero'
import { WardBar, WardMap } from './WardMap'

export function Home() {
  const { me } = useApp()
  if (!me) return null
  const rk = roleKey(me)
  if (rk === 'manager') return <Navigate to="/manager" replace />
  if (rk === 'desk') return <Navigate to="/patients" replace />
  if (rk === 'doctor' || rk === 'intern') return <DoctorHome />
  return <NurseHome senior={rk === 'seniorNurse'} />
}

/** Greeting words for the hero: "Good morning", "Rina", "Morning shift · 6 patients · Neuro Ward B" */
function useGreeting(count: number) {
  const t = useT()
  const { s, me, now } = useApp()
  const h = new Date(now).getHours()
  const end = me ? myShiftEnd(s, me.id, new Date(now)) : null
  return {
    hello: h < 12 ? t('Good morning') : h < 17 ? t('Good afternoon') : t('Good evening'),
    name: me?.short.replace(/^(Nurse|Sister|Dr\.) /, '') ?? '',
    sub: end ? t('{shift} shift · {n} patients · {ward}', { shift: t(SHIFT_LABEL[shiftKindAt(new Date(now))]), n: count, ward: ward(s).name }) : t('You are off shift now.'),
  }
}

/** Panels and cards rise in once (Ward: decorative motion allowed). Never the dose list or the status line. */
function useEnter(scope: React.RefObject<HTMLDivElement | null>, ready: boolean) {
  useGSAP(
    () => {
      if (!ready) return
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.from('[data-enter]', { opacity: 0, y: 16, duration: 0.4, stagger: 0.06, ease: 'power2.out', clearProps: 'all' })
      })
      return () => mm.revert()
    },
    { scope, dependencies: [ready] },
  )
}

function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden>
      <Skeleton className="h-8 w-40" />
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-24" />
      ))}
    </div>
  )
}

const GROUP_TONE = { overdue: 'text-overdue-text', now: 'text-due-text', next: 'text-ink-700' } as const
const GROUP_DOT = { overdue: 'bg-overdue-text', now: 'bg-due-text', next: 'bg-ink-500' } as const

/**
 * Dose checklist: Overdue / Now / Next with photo + bed. Overdue always first. Never animated. Sits inside a Panel.
 * Once the last due dose of the shift is given, an earned "all caught up" note takes the top (static: Give is never delayed).
 */
export function DoseChecklist({ patients }: { patients: Patient[] }) {
  const t = useT()
  const { s, now } = useApp()
  const [all, setAll] = useState(false)
  const g = groupDoses(pendingDoses(s, patients), now)
  const ids = new Set(patients.map((p) => p.id))
  const { start } = shiftProgress(new Date(now))
  const earned = !g.overdue.length && !g.now.length && s.doses.some((d) => ids.has(d.patientId) && (d.status === 'given' || d.status === 'late') && d.at && new Date(d.at) >= start)
  if (!earned && !g.overdue.length && !g.now.length && !g.next.length) return <EmptyState bare art="pills" text={t('No doses due in the next 12 hours for your beds.')} />
  const group = (key: 'overdue' | 'now' | 'next', label: string, list: Dose[]) =>
    list.length > 0 && (
      <section aria-labelledby={`g-${key}`}>
        <h3 id={`g-${key}`} tabIndex={-1} className={cx('flex scroll-mt-20 items-center gap-2 px-4 pt-4 pb-2 text-small font-semibold lg:px-6', GROUP_TONE[key])}>
          <span className={cx('size-2 rounded-full', GROUP_DOT[key])} aria-hidden />
          {label} <span className="tabular">· {list.length}</span>
        </h3>
        <ul className="divide-y divide-border-subtle border-t border-border-subtle">
          {list.map((d) => (
            <DoseRow key={d.id} dose={d} />
          ))}
        </ul>
      </section>
    )
  const next = all ? g.next : g.next.slice(0, 5)
  return (
    <div>
      {earned && (
        <div role="status" className="flex flex-col items-center gap-2 bg-[radial-gradient(80%_100%_at_50%_0%,var(--color-success-bg),transparent_70%)] px-4 pt-6 pb-5 text-center">
          <span className="grid size-14 place-items-center rounded-full border-2 border-success-border bg-success-bg text-success-text">
            <Check className="size-7" strokeWidth={2.5} aria-hidden />
          </span>
          <p className="text-h3 font-bold">{t('All due doses given')}</p>
          <p className="text-small text-ink-700 tabular">{g.next[0] ? t('Nothing due until {time}', { time: fmtTime(g.next[0].due) }) : t('Nothing more due this shift')}</p>
        </div>
      )}
      {group('overdue', t('Overdue'), g.overdue)}
      {group('now', t('Now'), g.now)}
      {group('next', t('Next'), next)}
      {g.next.length > 5 && (
        <div className="border-t border-border-subtle bg-page px-2 py-1 lg:px-4">
          <Button variant="tertiary" onClick={() => setAll((v) => !v)}>
            {all ? t('Show fewer') : t('Show all {n} next doses', { n: g.next.length })}
          </Button>
        </div>
      )}
    </div>
  )
}

/** My beds as a list: bed number tile, name, what needs doing; red tile when something is urgent */
function BedRows({ patients }: { patients: Patient[] }) {
  const t = useT()
  const { s, me, now } = useApp()
  const alerting = new Set(myAlerts(s, me).filter((a) => !a.closedAt && !a.ackAt && a.tier !== 'normal').map((a) => a.patientId))
  return (
    <ul className="divide-y divide-border-subtle">
      {patients.map((p) => {
        const next = s.doses.filter((d) => d.patientId === p.id && d.status === 'due').sort((a, b) => a.due.localeCompare(b.due))[0]
        const g = next ? doseGroup(next, now) : undefined
        const no = bedNoOf(s, p)
        return (
          <li key={p.id}>
            <GrowLink to={`/patients/${p.id}`} className="flex min-h-18 items-center gap-3 px-4 py-3 transition-colors hover:bg-primary-50 lg:px-6">
              <span className={cx('grid size-10 shrink-0 place-items-center rounded-full font-bold tabular', g === 'overdue' ? 'bg-overdue-bg text-overdue-text' : alerting.has(p.id) ? 'bg-danger-bg text-danger-text' : 'bg-neutral-bg text-ink-900')}>
                <span className="sr-only">{t('Bed {n}', { n: no })}</span>
                <span aria-hidden>{no}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className={cx('block', TYPE.item)}>{p.name}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  {next && g && <Flag status={g === 'overdue' ? 'overdue' : g === 'now' ? 'due' : 'next'} label={g === 'next' || g === 'later' ? t('Next dose {time}', { time: fmtTime(next.due) }) : undefined} />}
                  {p.fallRisk === 'high' && <Flag status="fallHigh" />}
                  {p.newResults && <Flag status="newResult" />}
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-ink-500" aria-hidden />
            </GrowLink>
          </li>
        )
      })}
    </ul>
  )
}

/** The most urgent open alert for this person (falls have their own full-screen alarm) */
function topAlert(alerts: Alert[]) {
  return alerts
    .filter((a) => !a.closedAt && !a.ackAt && a.kind !== 'fall' && a.tier !== 'normal')
    .sort((a, b) => (a.tier === b.tier ? b.at.localeCompare(a.at) : a.tier === 'critical' ? -1 : 1))[0]
}

/** Status line, state 1: the urgent alert takes the slot. Solid colour, never animated. */
function UrgentAlert({ a }: { a: Alert }) {
  const t = useT()
  const { me, write } = useApp()
  const to = a.kind === 'overdue' && a.doseId ? `/doses/${a.doseId}/overdue` : `/alerts/${a.id}`
  return (
    <section aria-labelledby="urgent-title" className="depth flex flex-wrap items-center gap-3 rounded-card border border-danger-border bg-danger-bg p-3 lg:p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-danger-text text-white">
        <TriangleAlert className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <div className="min-w-0 flex-[1_1_200px]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h2 id="urgent-title" className="text-h3 font-semibold">
            {t(a.title, a.vars)}
          </h2>
          <StatusChip status={a.tier} />
        </div>
        <p className="text-small text-danger-text tabular">
          {a.body ? `${t(a.body, a.vars)} · ` : ''}
          {fmtDateTime(a.at)}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => write('Alert acknowledged', (d) => void Object.assign(d.alerts.find((x) => x.id === a.id)!, { ackBy: me!.id, ackAt: new Date().toISOString() }), { target: a.id })}
          className="btn inline-flex min-h-12 items-center rounded-control border border-danger-border bg-surface px-4 text-body font-semibold text-danger-text hover:bg-danger-bg lg:min-h-10"
        >
          {t('Acknowledge')}
        </button>
        <Button variant="destructive" to={to}>
          {t('Open')}
        </Button>
      </div>
    </section>
  )
}

const SLOT = 'glass depth flex flex-wrap items-center gap-3 rounded-card border p-3 lg:p-4'

/** Status line, state 2 */
function StartShiftCard({ beds }: { beds: number }) {
  const t = useT()
  return (
    <section aria-labelledby="start-title" className={SLOT}>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-600">
        <PlayCircle className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <div className="min-w-0 flex-[1_1_160px]">
        <h2 id="start-title" className="text-h3 font-semibold">
          {t('Start your shift')}
        </h2>
        <p className="text-small text-ink-700">{t('Confirm your {n} beds first', { n: beds })}</p>
      </div>
      <Button to="/shift/start">{t('Start shift')}</Button>
    </section>
  )
}

/** Status line, state 3 */
function HandoverCard({ h }: { h: Handover }) {
  const t = useT()
  const { s, write, toast } = useApp()
  return (
    <section aria-labelledby="handover-title" className={SLOT}>
      <span className="hidden size-10 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-600 sm:grid">
        <ArrowRightLeft className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <div className="min-w-0 flex-[1_1_200px]">
        <h2 id="handover-title" className="text-h3 font-semibold">
          {t('Handover from {name}', { name: nameOf(s, h.from) })}
        </h2>
        <p className="text-small text-ink-700 tabular">{t('{a} pending doses · {b} new admissions · {c} open alerts', { a: h.pendingDoses, b: h.admissions, c: h.openAlerts })}</p>
        {h.note && <p className="mt-1 line-clamp-2 text-small text-ink-900">“{h.note}”</p>}
      </div>
      <div className="flex gap-2">
        <Button variant="tertiary" to="/shift/handover">
          {t('View')}
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            write('Handover acknowledged', (d) => ackHandover(d, h.id, Date.now()), { target: h.id })
            toast(t('Handover acknowledged'))
          }}
        >
          {t('Acknowledge')}
        </Button>
      </div>
    </section>
  )
}

/** Status line, state 4: lights out. Nothing needs this person right now. */
function Quiet({ text }: { text: string }) {
  const t = useT()
  return (
    <p role="status" className="flex items-center gap-3 px-1 text-body">
      <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-success-text ring-4 ring-success-bg" />
      <span>
        <strong className="font-semibold">{t('All quiet.')}</strong> <span className="text-ink-700">{text}</span>
      </span>
    </p>
  )
}

function NurseHome({ senior }: { senior: boolean }) {
  const t = useT()
  const { s, me, now } = useApp()
  const { state, retry } = useFakeLoad('home')
  const body = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<'map' | 'list'>('map')
  const mine = myPatients(s, me)
  const started = me && s.session.shiftStarted[me.id] === shiftKey(new Date(now))
  const reqs = approvalRequests(s)
  const urgent = topAlert(myAlerts(s, me))
  const handover = s.handovers.find((h) => h.to === me?.id && !h.ackAt)
  const nextDose = groupDoses(pendingDoses(s, mine), now).next[0]
  const greet = useGreeting(mine.length)
  useEnter(body, state === 'ok')
  return (
    <>
      <HomeHero {...greet}>
        {/* Status line, most important first (dark cockpit). Start shift stays under an urgent alert: Home is the only way to it. Handover and all quiet wait for both. */}
        {/* Side by side when there is room, stacked on phones; a card on its own takes the full width */}
        <div className="flex flex-wrap gap-3 *:grow *:basis-80">
          {urgent && <UrgentAlert a={urgent} />}
          {!started ? (
            <StartShiftCard beds={mine.length} />
          ) : urgent ? null : handover ? (
            <HandoverCard h={handover} />
          ) : (
            <Quiet text={nextDose ? t('No open alerts on your beds. Next dose {time}, Bed {n}.', { time: fmtTime(nextDose.due), n: bedNoOf(s, patientById(s, nextDose.patientId)) }) : t('No open alerts on your beds.')} />
          )}
        </div>
        <ShiftStrip patients={mine} />
      </HomeHero>
      <Screen wide className="lg:pt-6">
        <Loadable state={state} retry={retry} skeleton={<HomeSkeleton />}>
          <div ref={body} className="flex flex-col gap-4 lg:gap-6">
            {me && me.beds?.length && !myShiftEnd(s, me.id, new Date(now)) ? (
              <Note tone="info">
                {t('Your shift has ended. Alarms and doses for your beds now go to {name}.', { name: assignedNurse(s, me.beds[0], new Date(now))?.short ?? t('the nurse on duty') })}
              </Note>
            ) : null}
            {/* Senior only: ward-wide picture shown nowhere else */}
            {senior && <WardBar />}
            {senior && reqs.length > 0 && (
              <Card to="/approvals" className="depth flex flex-wrap items-center gap-3 border-approval-border bg-approval-bg">
                <ClipboardCheck className="size-6 text-approval-text" aria-hidden />
                <p className="min-w-48 flex-1 font-semibold text-approval-text">{t('{n} medicine lists need your approval', { n: reqs.length })}</p>
                <StatusChip status="awaiting" />
              </Card>
            )}
            <div className="flex flex-wrap items-start gap-6">
              <Panel className="depth min-w-0 grow-[2] basis-[min(100%,520px)]" title={senior ? t('Ward doses') : t('My doses')}>
                <DoseChecklist patients={mine} />
              </Panel>
              <div data-enter className="min-w-0 grow basis-[min(100%,340px)]">
                <Panel
                  className="depth"
                  title={senior ? t('Ward beds') : t('My beds')}
                  action={
                    <div className="flex items-center gap-1">
                      <div role="group" aria-label={t('View')} className="flex rounded-control bg-neutral-bg p-0.5">
                        {(['map', 'list'] as const).map((v) => (
                          <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cx('min-h-9 rounded-md px-3 text-small', view === v ? 'border border-border-subtle bg-surface font-semibold text-ink-900' : 'text-ink-700')}>
                            {v === 'map' ? t('Map') : t('List')}
                          </button>
                        ))}
                      </div>
                      <Button variant="tertiary" icon={UserPlus} to="/admit">
                        {t('Admit')}
                      </Button>
                    </div>
                  }
                >
                  {view === 'map' ? <WardMap mine={mine} all={senior} /> : <BedRows patients={mine} />}
                </Panel>
              </div>
            </div>
          </div>
        </Loadable>
      </Screen>
    </>
  )
}

/** Small trend of the vital that matters most: the latest abnormal one, else systolic BP. Normal range shaded. */
function Trend({ p }: { p: Patient }) {
  const t = useT()
  const { s } = useApp()
  const vs = s.vitals.filter((v) => v.patientId === p.id).sort((a, b) => a.at.localeCompare(b.at))
  const latest = vs[vs.length - 1]
  const key: VitalKey = (latest && abnormalKeys(latest)[0]) || 'bpSys'
  const def = vitalDef(key)
  const pts = vs.map((v) => v[key]).filter((x): x is number => x != null).slice(-8)
  if (pts.length < 2) return <p className={TYPE.meta}>{t('Not enough vitals for a trend yet')}</p>
  const lo = Math.min(def.lo, ...pts)
  const hi = Math.max(def.hi, ...pts)
  const pad = (hi - lo) * 0.15
  const y = (v: number) => 40 - ((v - (lo - pad)) / (hi - lo + 2 * pad)) * 40
  const last = pts[pts.length - 1]
  const out = outOfRange(key, last)
  return (
    <div>
      <p className="flex items-baseline justify-between gap-2 text-caption">
        <span className="text-ink-700">{t('{vital} · last {n} readings', { vital: t(def.label), n: pts.length })}</span>
        <span className={cx('font-bold tabular', out ? 'text-danger-text' : 'text-ink-900')}>
          {last} {def.unit}
        </span>
      </p>
      <p className="text-caption text-ink-700 tabular">
        {t('Normal range')}: {def.lo}–{def.hi} {def.unit}
      </p>
      <div className="draw relative mt-1 h-12">
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
          <rect x="0" y={y(def.hi)} width="100" height={y(def.lo) - y(def.hi)} fill="var(--color-primary-50)" />
          <polyline points={pts.map((v, i) => `${(i / (pts.length - 1)) * 100},${y(v)}`).join(' ')} fill="none" stroke="var(--color-primary-600)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span aria-hidden className={cx('absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface', out ? 'bg-danger-text' : 'bg-primary-600')} style={{ left: '100%', top: `${(y(last) / 40) * 100}%` }} />
      </div>
    </div>
  )
}

/** Doctor rounds: one card per patient, what needs the doctor first */
function RoundsCard({ p, reqs, alert, overdue }: { p: Patient; reqs: ReturnType<typeof approvalRequests>; alert?: Alert; overdue: number }) {
  const t = useT()
  const { s, can } = useApp()
  const lines = reqs.reduce((n, r) => n + r.lines.length, 0)
  return (
    <li data-enter className="depth flex flex-col gap-3 rounded-card border border-border-subtle bg-surface p-4">
      <div className="flex items-start gap-3">
        <PatientPhoto p={p} size={44} />
        <span className="min-w-0 flex-1">
          <span className={cx('block', TYPE.item)}>{p.name}</span>
          <span className={cx('block truncate', TYPE.info)}>{p.diagnosis}</span>
        </span>
        <BedTag no={bedNoOf(s, p)} />
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {lines > 0 && <li className={cx('rounded-full border px-2 py-0.5 text-caption font-semibold', TONE.approval)}>{t('{n} medicines to approve', { n: lines })}</li>}
        {alert && <li className={cx('rounded-full border px-2 py-0.5 text-caption font-semibold', alert.tier === 'critical' ? TONE.danger : TONE.warning)}>{t(alert.title, alert.vars)}</li>}
        {overdue > 0 && (
          <li>
            <StatusChip status="overdue" />
          </li>
        )}
        {p.newResults && (
          <li>
            <StatusChip status="newResult" />
          </li>
        )}
        {!lines && !alert && !overdue && !p.newResults && <li className={cx('rounded-full border px-2 py-0.5 text-caption font-semibold', TONE.success)}>{t('Nothing new')}</li>}
      </ul>
      <Trend p={p} />
      <div className="mt-auto flex flex-wrap gap-2">
        {lines > 0 && can('approve') && (
          <Button className="grow whitespace-nowrap" to={`/approvals/${reqs[0].id}`}>
            {t('Review')}
          </Button>
        )}
        <Button variant="secondary" className="grow whitespace-nowrap" to={`/patients/${p.id}`}>
          {t('Open patient')}
        </Button>
      </div>
    </li>
  )
}

function DoctorHome() {
  const t = useT()
  const { s, me, now } = useApp()
  const { state, retry } = useFakeLoad('home')
  const body = useRef<HTMLDivElement>(null)
  const mine = myPatients(s, me)
  const greet = useGreeting(mine.length)
  useEnter(body, state === 'ok')
  if (!me) return null
  const intern = me.tier === 'intern'
  const ids = new Set(mine.map((p) => p.id))
  const reqs = approvalRequests(s)
  const alerts = myAlerts(s, me).filter((a) => !a.closedAt && (!a.patientId || ids.has(a.patientId) || a.to.includes(me.id)))
  const urgent = topAlert(alerts)
  const drafts = s.orders.filter((o) => o.source === 'intern' && o.createdBy === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const rounds = mine
    .map((p) => {
      const r = reqs.filter((x) => x.patientId === p.id)
      const a = alerts.find((x) => x.patientId === p.id && !x.ackAt)
      const overdue = groupDoses(pendingDoses(s, [p]), now).overdue.length
      return { p, r, a, overdue, score: r.length * 4 + (a ? 3 : 0) + (p.newResults ? 2 : 0) + (overdue ? 1 : 0) }
    })
    .sort((x, y) => y.score - x.score || bedNoOf(s, x.p) - bedNoOf(s, y.p))
  return (
    <>
      <HomeHero {...greet}>{urgent ? <UrgentAlert a={urgent} /> : <Quiet text={t('No open alerts on your patients.')} />}</HomeHero>
      <Screen wide className="lg:pt-6">
        <Loadable state={state} retry={retry} skeleton={<HomeSkeleton />}>
          <div ref={body} className="flex flex-col gap-6">
            {!intern && reqs.length > 0 && (
              <Card to="/approvals" className="depth flex flex-wrap items-center gap-3 border-approval-border bg-approval-bg">
                <ClipboardCheck className="size-6 text-approval-text" aria-hidden />
                <p className="min-w-48 flex-1 font-semibold text-approval-text">{t('{n} medicine lists need your approval', { n: reqs.length })}</p>
                <StatusChip status="awaiting" />
              </Card>
            )}
            <section aria-labelledby="rounds-title">
              <h2 id="rounds-title" className="mb-3 text-h2 font-semibold">
                {t('Rounds')} <span className="font-normal text-ink-700">· {t('{n} patients', { n: mine.length })}</span>
              </h2>
              {rounds.length ? (
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {rounds.map((x) => (
                    <RoundsCard key={x.p.id} p={x.p} reqs={x.r} alert={x.a} overdue={x.overdue} />
                  ))}
                </ul>
              ) : (
                <EmptyState art="people" text={t('No patients under your care in this ward.')} />
              )}
            </section>
            {intern && (
              <div className="flex flex-wrap items-start gap-6">
                <Panel className="depth min-w-0 grow basis-[min(100%,420px)]" title={t('My drafts')}>
                  {drafts.length ? (
                    <div className="divide-y divide-border-subtle">
                      {drafts.map((o) => {
                        const p = patientById(s, o.patientId)
                        return (
                          <ListRow
                            key={o.id}
                            title={<span className="tabular">{medLine(o)}</span>}
                            sub={`${t('Bed {n}', { n: bedNoOf(s, p) })} · ${p?.name ?? ''}${o.decidedBy ? ` · ${o.status === 'rejected' ? t('Rejected by {name}', { name: nameOf(s, o.decidedBy) }) : t('Approved by {name}', { name: nameOf(s, o.decidedBy) })}` : ''}${o.reason ? `: ${o.reason}` : ''}`}
                            right={<StatusChip status={o.status === 'active' ? 'approved' : o.status} />}
                          />
                        )
                      })}
                    </div>
                  ) : (
                    <EmptyState bare art="pills" text={t('No drafts yet. Medicine orders you type wait here for approval.')} />
                  )}
                </Panel>
                <Panel className="depth min-w-0 grow basis-[min(100%,420px)]" title={t('Doses due on my patients')}>
                  <DoseChecklist patients={mine} />
                </Panel>
              </div>
            )}
          </div>
        </Loadable>
      </Screen>
    </>
  )
}
