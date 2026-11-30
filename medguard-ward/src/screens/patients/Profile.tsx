// C. Patient profile: W14–W21 tabs under one sticky header, plus W22 Document viewer and W23 Bed camera
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  Activity, ArrowRightLeft, BedDouble, ClipboardList, Eye, FilePlus2, FileText, HeartPulse, History, Image as ImageIcon, LogOut, Mic,
  Maximize2, Minimize2, NotebookPen, Pause, Pill, Pin, Play, Plus, Share2, ShieldAlert, ShieldCheck, Square, Stethoscope, Video,
} from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { bedById, bedNoOf, cameraFor, nameOf, patientById, staffById } from '../../state/select'
import { resumeOrder, stopOrHold } from '../../state/actions'
import { abnormalKeys, doseGroup, FREQ_LABEL, medLine, outOfRange, SHIFT_LABEL, shiftDate, shiftKindAt, stayDay, VITALS, vitalDef, type VitalKey } from '../../lib/clinical'
import { fmtDate, fmtDateTime, fmtHHMM, fmtTime } from '../../lib/format'
import { useFakeLoad } from '../../mock/api'
import { SIMILAR, uid } from '../../mock/seed'
import type { Doc, DoseStatus, MedOrder } from '../../mock/types'
import { Button, Card, Note, PageHeader, Panel, Screen, SectionTitle, Textarea, cx } from '../../components/ui'
import { AiField, SourceLabel, StatusChip } from '../../components/status'
import { PatientHeader } from '../../components/patient'
import { ConfirmDialog } from '../../components/overlays'
import { CameraView, Paper, useSpeech, VitalsChart } from '../../components/media'
import { EmptyState, ListSkeleton, Loadable, NoAccess, PermissionDenied } from '../../components/states'
import { useOpenSheet } from '../../components/DoseRow'
import { BedFloor, FilterChips, Listening, MarChart } from '../../components/record'


const TABS = [
  ['', 'Summary', ClipboardList],
  ['meds', 'Medications', Pill],
  ['vitals', 'Vitals', HeartPulse],
  ['reports', 'Reports', FileText],
  ['timeline', 'Timeline', History],
  ['notes', 'Notes', NotebookPen],
  ['similar', 'Similar cases', Share2],
  ['record', 'Health record', ShieldCheck],
] as const

export function usePatient() {
  const { id } = useParams()
  const { s } = useApp()
  return patientById(s, id)
}

export function PatientLayout() {
  const t = useT()
  const { can } = useApp()
  const p = usePatient()
  const loc = useLocation()
  const tabs = useRef<HTMLDivElement>(null)
  const underline = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    tabs.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [loc.pathname])
  // the underline sits under the open tab and slides to the next one; re-placed when labels change size (language, text size)
  useLayoutEffect(() => {
    const row = tabs.current
    if (!row) return
    const place = () => {
      const tab = row.querySelector<HTMLElement>('[aria-current="page"]')
      if (tab && underline.current) Object.assign(underline.current.style, { width: `${tab.offsetWidth - 16}px`, transform: `translateX(${tab.offsetLeft + 8}px)` })
    }
    place()
    const watch = new ResizeObserver(place)
    row.querySelectorAll('a').forEach((a) => watch.observe(a))
    return () => watch.disconnect()
  })
  // discharged: no more ward actions (Back into the discharge steps must not run them again)
  if (!p || p.status !== 'admitted')
    return (
      <Screen>
        <EmptyState art="people" text={t('This patient is not on this ward. They may have been discharged or moved.')} action={<Button variant="secondary" to="/patients">{t('Back to patients')}</Button>} />
      </Screen>
    )
  const base = `/patients/${p.id}`
  const sub = loc.pathname.slice(base.length).replace(/^\//, '')
  const isTab = TABS.some(([k]) => k === sub)
  return (
    <div>
      <PatientHeader p={p} heading />
      {!can('fullProfile') ? (
        <Screen>
          <NoAccess />
        </Screen>
      ) : (
        <>
          {isTab && (
            <nav aria-label={t('Patient profile')} className="border-b border-border-subtle bg-surface">
              {/* the faded right edge says "scroll for more"; the padding lets the last tab clear it */}
              <div ref={tabs} className="no-scrollbar relative flex gap-1 overflow-x-auto pr-8 pl-2 [mask-image:linear-gradient(to_right,black_calc(100%-32px),transparent)]">
                {TABS.filter(([k]) => k !== 'similar' || can('similar')).map(([k, label, Icon]) => (
                  <NavLink key={k} to={k ? `${base}/${k}` : base} end replace className="flex min-h-12 shrink-0 items-center gap-2 px-3 text-small font-semibold text-ink-700 transition-colors hover:text-primary-700 aria-[current=page]:text-primary-700">
                    <Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
                    {t(label)}
                  </NavLink>
                ))}
                <span ref={underline} aria-hidden className="absolute bottom-0 left-0 h-[3px] rounded-full bg-primary-600 transition-[transform,width] duration-200" />
              </div>
            </nav>
          )}
          <Outlet />
        </>
      )}
    </div>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-border-subtle py-3 last:border-b-0 sm:flex-row sm:items-center sm:gap-4">
      <dt className="w-44 shrink-0 text-small font-semibold text-ink-700">{label}</dt>
      <dd className="text-body font-semibold text-ink-900">{children}</dd>
    </div>
  )
}

// ---- W14 Summary ----
export function Summary() {
  const t = useT()
  const { s, can, now } = useApp()
  const p = usePatient()!
  const open = useOpenSheet()
  const { state, retry } = useFakeLoad(`sum-${p.id}`)
  const next = s.doses.filter((d) => d.patientId === p.id && d.status === 'due').sort((a, b) => a.due.localeCompare(b.due))[0]
  const nextOrder = s.orders.find((o) => o.id === next?.orderId)
  const lastVisit = s.doses.filter((d) => d.patientId === p.id && d.cameraVisitAt).map((d) => d.cameraVisitAt!).sort().pop()
  const lastVital = s.vitals.filter((v) => v.patientId === p.id).sort((a, b) => b.at.localeCompare(a.at))[0]
  const days = stayDay(p.admittedAt, now)
  const actions = [
    can('giveDose') && { to: `/patients/${p.id}/vitals/new`, icon: HeartPulse, label: 'Record vitals' },
    { to: `/patients/${p.id}/notes`, icon: NotebookPen, label: 'Notes' },
    (can('order') || can('orderDraft')) && { to: `/patients/${p.id}/orders/new`, icon: Pill, label: can('order') ? 'Order medicine' : 'Draft medicine order' },
    can('admit') && { to: `/patients/${p.id}/reports/add`, icon: FilePlus2, label: 'Add report' },
    can('camera') && { to: `/patients/${p.id}/camera`, icon: Video, label: 'Bed camera' },
    can('transfer') && { to: `/patients/${p.id}/transfer`, icon: ArrowRightLeft, label: 'Bed transfer' },
    can('discharge') && { to: `/patients/${p.id}/discharge`, icon: LogOut, label: 'Discharge' },
  ].filter(Boolean) as { to: string; icon: typeof Pill; label: string }[]
  return (
    <Screen wide>
      <Loadable state={state} retry={retry} skeleton={<ListSkeleton rows={3} />}>
        {p.access === 'emergency' && (
          <Note tone="danger" icon={ShieldAlert} className="mb-3">
            {t('Opened by emergency access. Every view is logged and the patient and caregivers were told.')}
          </Note>
        )}
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start lg:gap-6">
          {/* Phone: one scrolling row under the header, so actions need no scroll down. PC: a panel beside the facts. */}
          <nav aria-labelledby="actions-title" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 lg:order-last lg:flex-col lg:gap-0 lg:overflow-visible lg:rounded-card lg:border lg:border-border-subtle lg:bg-surface lg:p-2">
            <h2 id="actions-title" className="sr-only lg:not-sr-only lg:px-3 lg:pt-2 lg:pb-1 lg:text-small lg:font-semibold lg:text-ink-700">
              {t('Actions')}
            </h2>
            {actions.map((a) => (
              <Link key={a.to} to={a.to} className={cx('flex min-h-12 shrink-0 items-center gap-2 rounded-control border bg-surface px-3 font-semibold whitespace-nowrap transition-colors hover:bg-primary-50 lg:min-h-11 lg:border-0', a.label === 'Discharge' ? 'border-danger-border text-danger-text hover:bg-danger-bg' : 'border-border-subtle text-ink-900')}>
                <a.icon className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
                {t(a.label)}
              </Link>
            ))}
          </nav>
          <div className="flex min-w-0 flex-col gap-3">
            <Card>
              <dl>
                <Fact label={t('Diagnosis')}>{p.diagnosis}</Fact>
                <Fact label={t('Bed priority')}>
                  <StatusChip status={p.priority === 'critical' ? 'critical' : p.priority === 'high' ? 'high' : 'routine'} />
                </Fact>
                <Fact label={t('Fall risk')}>
                  <StatusChip status={p.fallRisk === 'high' ? 'fallHigh' : p.fallRisk === 'medium' ? 'fallMedium' : 'fallLow'} />
                </Fact>
                <Fact label={t('Next dose')}>
                  {next && nextOrder ? (
                    <span className="flex flex-wrap items-center gap-2 tabular">
                      {fmtTime(next.due)} · {medLine(nextOrder)}
                      <StatusChip status={doseGroup(next, now) === 'overdue' ? 'overdue' : doseGroup(next, now) === 'now' ? 'due' : 'next'} />
                      {can('giveDose') && (
                        <Button className="ml-auto" onClick={() => open(`/doses/${next.id}`)}>
                          {t('Give')}
                        </Button>
                      )}
                    </span>
                  ) : (
                    <span className="text-ink-700">{t('No dose scheduled')}</span>
                  )}
                </Fact>
                <Fact label={t('Last visit seen by camera')}>
                  {lastVisit ? (
                    <span className="inline-flex items-center gap-2 tabular">
                      <Eye className="size-5 text-primary-600" aria-hidden />
                      {fmtDateTime(lastVisit)} · {cameraFor(s, p.bedId)}
                    </span>
                  ) : (
                    <span className="text-ink-700">{t('No visit seen yet')}</span>
                  )}
                </Fact>
                <Fact label={t('Attending doctor')}>{staffById(s, p.attending)?.name}</Fact>
                <Fact label={t('Admitted')}>
                  <span className="tabular">
                    {fmtDate(p.admittedAt)} · {t('Day {n}', { n: days })}
                  </span>
                </Fact>
              </dl>
            </Card>
            {lastVital && (
              <Card to={`/patients/${p.id}/vitals`}>
                <p className="text-small font-semibold text-ink-700">
                  {t('Last vitals')} · {fmtDateTime(lastVital.at)}
                </p>
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-body font-semibold tabular">
                  <span className={cx(outOfRange('bpSys', lastVital.bpSys) && 'text-danger-text')}>BP {lastVital.bpSys}/{lastVital.bpDia}</span>
                  <span className={cx(outOfRange('pulse', lastVital.pulse) && 'text-danger-text')}>{t('Pulse')} {lastVital.pulse}</span>
                  <span className={cx(outOfRange('temp', lastVital.temp) && 'text-danger-text')}>{lastVital.temp?.toFixed(1)} °C</span>
                  <span className={cx(outOfRange('spo2', lastVital.spo2) && 'text-danger-text')}>SpO2 {lastVital.spo2}%</span>
                </p>
              </Card>
            )}
          </div>
        </div>
      </Loadable>
    </Screen>
  )
}

// ---- W15 Medications (+ W36 Stop or hold dialog) ----
const DAY = 86400000
export function Meds() {
  const t = useT()
  const { s, can, write, toast, now, me } = useApp()
  const p = usePatient()!
  const open = useOpenSheet()
  const [dlg, setDlg] = useState<{ o: MedOrder; kind: 'stopped' | 'held' } | null>(null)
  const [prn, setPrn] = useState<MedOrder | null>(null)
  const { state, retry } = useFakeLoad(`meds-${p.id}`)
  const orders = s.orders.filter((o) => o.patientId === p.id && o.status !== 'rejected')
  const rank = { awaiting: 0, active: 1, held: 2, stopped: 3, rejected: 4 }
  orders.sort((a, b) => rank[a.status] - rank[b.status])
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const days = [start.getTime() - DAY, start.getTime(), start.getTime() + DAY]
  const dayLabel = [t('Yesterday'), t('Today'), t('Tomorrow')]
  const cell: Record<DoseStatus, string> = { given: 'given', late: 'late', missed: 'missed', held: 'held', notGiven: 'notGiven', due: 'due' }
  return (
    <Screen wide>
      <Loadable state={state} retry={retry}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-h2 font-semibold">{t('Medications')}</h2>
          {(can('order') || can('orderDraft')) && (
            <Button icon={Plus} to={`/patients/${p.id}/orders/new`} variant="secondary">
              {can('order') ? t('Order medicine') : t('Draft medicine order')}
            </Button>
          )}
        </div>
        {!orders.length && <EmptyState art="pills" text={t('No medicines yet. Approved orders appear here.')} />}
        <MarChart orders={orders} doses={s.doses.filter((d) => d.patientId === p.id)} onGive={can('giveDose') ? (id) => open(`/doses/${id}`) : undefined} />
        <ul className="mt-3 flex flex-col gap-3">
          {orders.map((o) => {
            const ds = s.doses.filter((d) => d.orderId === o.id)
            return (
              <li key={o.id} className={cx('rounded-card border bg-surface p-4', o.status === 'awaiting' ? 'border-2 border-dashed border-warning-border' : 'border-border-subtle')}>
                <div className="flex flex-wrap items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-h3 font-semibold tabular">
                      {medLine(o)} {o.brand && <span className="text-body font-normal text-ink-700">({o.brand})</span>}
                    </p>
                    <p className="text-small text-ink-700 tabular">
                      {t(FREQ_LABEL[o.freq])}
                      {o.times.length > 0 && ` · ${o.times.map(fmtHHMM).join(', ')}`}
                      {o.days && ` · ${t('{n} days', { n: o.days })}`}
                    </p>
                    {o.instructions && <p className="mt-1 text-small">{o.instructions}</p>}
                  </div>
                  <StatusChip status={o.status} />
                </div>
                <SourceLabel className="mt-2">
                  {o.status === 'awaiting'
                    ? t('{src} by {name}, {time}. Not on the dose list until approved.', { src: o.source === 'ai' ? t('AI read, sent') : o.source === 'intern' ? t('Drafted') : t('Entered'), name: nameOf(s, o.createdBy), time: fmtDateTime(o.createdAt) })
                    : o.decidedBy
                      ? `${o.status === 'stopped' ? t('Stopped by {name}', { name: nameOf(s, o.decidedBy) }) : o.status === 'held' ? t('Held by {name}', { name: nameOf(s, o.decidedBy) }) : t('Approved by {name}', { name: nameOf(s, o.decidedBy) })}, ${fmtDateTime(o.decidedAt!)}${o.reason ? ` · ${o.reason}` : ''}`
                      : t('Ordered by {name}', { name: nameOf(s, o.createdBy) })}
                </SourceLabel>
                {o.status !== 'awaiting' && o.freq !== 'prn' && (
                  <details className="mt-2">
                    <summary className="flex min-h-10 cursor-pointer items-center text-small font-semibold text-primary-600">{t('Day by day record')}</summary>
                  <div className="mt-1 grid gap-2 sm:grid-cols-3" role="table" aria-label={t('Day by day record')}>
                    {days.map((d0, i) => {
                      const list = ds.filter((d) => new Date(d.due).getTime() >= d0 && new Date(d.due).getTime() < d0 + DAY).sort((a, b) => a.due.localeCompare(b.due))
                      return (
                        <div key={d0} role="row" className="rounded-control bg-page p-2">
                          <p className="text-caption font-semibold text-ink-700">{dayLabel[i]}</p>
                          {list.length ? (
                            <ul className="mt-1 flex flex-col gap-1">
                              {list.map((d) => {
                                const st = d.status === 'due' ? (doseGroup(d, now) === 'overdue' ? 'overdue' : doseGroup(d, now) === 'now' ? 'due' : 'next') : cell[d.status]
                                return (
                                  <li key={d.id} className="flex items-center gap-2 text-small tabular">
                                    <span className="w-16 shrink-0">{fmtTime(d.due)}</span>
                                    {d.status === 'due' && can('giveDose') ? (
                                      <button type="button" onClick={() => open(`/doses/${d.id}`)} className="rounded-full">
                                        <StatusChip status={st} />
                                      </button>
                                    ) : (
                                      <StatusChip status={st} />
                                    )}
                                  </li>
                                )
                              })}
                            </ul>
                          ) : (
                            <p className="mt-1 text-small text-ink-500">—</p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                  </details>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {o.status === 'awaiting' && can('approve') && o.requestId && (
                    <Button variant="secondary" to={`/approvals/${o.requestId}`}>
                      {t('Review and approve')}
                    </Button>
                  )}
                  {o.status === 'active' && o.freq === 'prn' && can('giveDose') && (
                    <Button variant="secondary" onClick={() => setPrn(o)}>
                      {t('Give as needed')}
                    </Button>
                  )}
                  {can('stopHold') && o.status === 'active' && (
                    <>
                      <Button variant="secondary" icon={Pause} onClick={() => setDlg({ o, kind: 'held' })}>
                        {t('Hold')}
                      </Button>
                      <Button variant="destructive" icon={Square} onClick={() => setDlg({ o, kind: 'stopped' })}>
                        {t('Stop')}
                      </Button>
                    </>
                  )}
                  {can('stopHold') && o.status === 'held' && (
                    <Button variant="secondary" icon={Play} onClick={() => (write(`Resumed ${o.drug}`, (d) => resumeOrder(d, o.id, me!.id, Date.now()), { target: o.id }), toast(t('Medicine resumed')))}>
                      {t('Resume')}
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </Loadable>
      {/* W36 Stop or hold: reason required, nurse notified */}
      <ConfirmDialog
        open={!!dlg}
        onClose={() => setDlg(null)}
        title={dlg ? t(dlg.kind === 'stopped' ? 'Stop {drug}?' : 'Hold {drug}?', { drug: dlg.o.drug }) : ''}
        body={dlg ? (dlg.kind === 'stopped' ? t('All future doses are removed from the dose list. The assigned nurse is told.') : t('Upcoming doses are marked Held until you resume. The assigned nurse is told.')) : ''}
        confirmLabel={dlg?.kind === 'stopped' ? t('Stop medicine') : t('Hold medicine')}
        destructive={dlg?.kind === 'stopped'}
        reason={t('Reason')}
        reasonRequired
        reasonOptions={dlg?.kind === 'stopped' ? ['Side effect', 'Changing medicine', 'Course finished', 'Not needed any more'] : ['Waiting for a test result', 'Nil by mouth', 'Side effect', 'Doctor to review']}
        onConfirm={(reason) => {
          if (!dlg) return
          write(`${dlg.kind === 'stopped' ? 'Stopped' : 'Held'} ${dlg.o.drug}`, (d) => stopOrHold(d, dlg.o.id, dlg.kind, me!.id, Date.now(), reason), { target: dlg.o.id })
          toast(dlg.kind === 'stopped' ? t('Medicine stopped. Nurse notified.') : t('Medicine held. Nurse notified.'))
        }}
      />
      <ConfirmDialog
        open={!!prn}
        onClose={() => setPrn(null)}
        title={prn ? t('Give {drug} now?', { drug: prn.drug }) : ''}
        body={prn ? `${medLine(prn)}. ${prn.instructions ?? ''}` : ''}
        confirmLabel={t('Given')}
        reason={t('Reason given')}
        reasonRequired
        onConfirm={(reason) => {
          if (!prn) return
          const at = new Date().toISOString()
          write(`Gave as-needed ${prn.drug}`, (d) => void d.doses.push({ id: uid('d'), orderId: prn.id, patientId: p.id, due: at, status: 'given', by: me!.id, at, reason }), { target: prn.id, kind: 'dose' })
          toast(t('Dose saved'))
        }}
      >
        <PatientHeader p={p} sticky={false} />
      </ConfirmDialog>
    </Screen>
  )
}

// ---- W16 Vitals ----
const CHARTS: { keys: VitalKey[]; label: string }[] = [
  { keys: ['bpSys', 'bpDia'], label: 'Blood pressure (mmHg)' },
  { keys: ['pulse'], label: 'Pulse (bpm)' },
  { keys: ['temp'], label: 'Temperature (°C)' },
  { keys: ['spo2'], label: 'SpO2 (%)' },
  { keys: ['sugar'], label: 'Blood sugar (mmol/L)' },
  { keys: ['rr'], label: 'Respiratory rate (/min)' },
]
export function Vitals() {
  const t = useT()
  const { s, can } = useApp()
  const p = usePatient()!
  const { state, retry } = useFakeLoad(`vit-${p.id}`)
  const list = s.vitals.filter((v) => v.patientId === p.id).sort((a, b) => b.at.localeCompare(a.at))
  return (
    <Screen wide>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-h2 font-semibold">{t('Vitals')}</h2>
        {can('giveDose') && (
          <Button icon={Plus} to={`/patients/${p.id}/vitals/new`}>
            {t('Add vitals')}
          </Button>
        )}
      </div>
      <Loadable state={state} retry={retry}>
        {!list.length ? (
          <EmptyState art="docs" text={t('No vitals recorded this stay.')} />
        ) : (
          <>
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              {CHARTS.map((c) => (
                <Card key={c.label}>
                  <h3 className="text-h3 font-semibold">{t(c.label)}</h3>
                  <p className="text-small text-ink-700 tabular">
                    {t('Normal range')}: {c.keys.map((k) => `${vitalDef(k).lo}–${vitalDef(k).hi}`).join(' / ')} {vitalDef(c.keys[0]).unit}
                  </p>
                  <VitalsChart vitals={list.slice(0, 12)} keys={c.keys} />
                </Card>
              ))}
            </div>
            <SectionTitle>{t('All readings')}</SectionTitle>
            <div className="overflow-x-auto rounded-card border border-border-subtle bg-surface">
              <table className="w-full min-w-[640px] text-left text-small tabular">
                <thead className="bg-page text-ink-700">
                  <tr>
                    <th className="px-3 py-2 font-semibold">{t('Time')}</th>
                    <th className="px-3 py-2 font-semibold">BP</th>
                    {VITALS.slice(2).map((v) => (
                      <th key={v.key} className="px-3 py-2 font-semibold">
                        {t(v.label)}
                      </th>
                    ))}
                    <th className="px-3 py-2 font-semibold">{t('By')}</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((v) => {
                    const bad = abnormalKeys(v)
                    const c = (k: VitalKey) => cx('px-3 py-2', bad.includes(k) && 'font-semibold text-danger-text')
                    return (
                      <tr key={v.id} className="border-t border-border-subtle">
                        <td className="px-3 py-2">{fmtDateTime(v.at)}</td>
                        <td className={cx('px-3 py-2', (bad.includes('bpSys') || bad.includes('bpDia')) && 'font-semibold text-danger-text')}>
                          {v.bpSys}/{v.bpDia}
                        </td>
                        <td className={c('pulse')}>{v.pulse}</td>
                        <td className={c('temp')}>{v.temp?.toFixed(1)}</td>
                        <td className={c('spo2')}>{v.spo2}</td>
                        <td className={c('rr')}>{v.rr}</td>
                        <td className={c('sugar')}>{v.sugar?.toFixed(1)}</td>
                        <td className="px-3 py-2">
                          {nameOf(s, v.by)}
                          {v.source === 'voice' && (
                            <span className="ml-1 inline-flex items-center gap-0.5 text-ink-700">
                              <Mic className="size-3.5" aria-label={t('Voice')} />
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Loadable>
    </Screen>
  )
}

// ---- W17 Reports ----
export function Reports() {
  const t = useT()
  const { s, can } = useApp()
  const p = usePatient()!
  const { state, retry } = useFakeLoad(`rep-${p.id}`)
  const [kind, setKind] = useState<Doc['kind'] | 'all'>('all')
  const unchecked = (d: Doc) => d.fields.some((x) => !x.confirmedBy)
  // "Check AI read" first, then newest
  const docs = s.docs.filter((d) => d.patientId === p.id).sort((a, b) => Number(unchecked(b)) - Number(unchecked(a)) || b.createdAt.localeCompare(a.createdAt))
  const kinds: Record<Doc['kind'], [string, string, typeof FileText]> = {
    prescription: ['Prescriptions', 'bg-primary-50 text-primary-700', ClipboardList],
    test: ['Tests', 'bg-success-bg text-success-text', Activity],
    imaging: ['Imaging', 'bg-neutral-bg text-neutral-text', ImageIcon],
    discharge: ['Discharge', 'bg-warning-bg text-warning-text', LogOut],
  }
  const present = (Object.keys(kinds) as Doc['kind'][]).filter((k) => docs.some((d) => d.kind === k))
  const list = docs.filter((d) => kind === 'all' || d.kind === kind)
  return (
    <Screen wide rise>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-h2 font-semibold">{t('Reports this stay')}</h2>
        {can('admit') && (
          <Button icon={FilePlus2} variant="secondary" to={`/patients/${p.id}/reports/add`}>
            {t('Add report')}
          </Button>
        )}
      </div>
      <Loadable state={state} retry={retry}>
        {!docs.length ? (
          <EmptyState art="docs" text={t('No reports yet. Photograph a prescription or test report to add one.')} />
        ) : (
          <>
            <div className="mt-3">
              <FilterChips label={t('Type')} value={kind} onChange={setKind} options={[{ value: 'all' as const, label: t('All'), count: docs.length }, ...present.map((k) => ({ value: k, label: t(kinds[k][0]), count: docs.filter((d) => d.kind === k).length }))]} />
            </div>
            <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-4">
              {list.map((d) => {
                const [label, tone, Icon] = kinds[d.kind]
                return (
                  <li key={d.id}>
                    <Link to={`/documents/${d.id}`} className="card-link depth flex h-full flex-col overflow-hidden rounded-card border border-border-subtle bg-surface">
                      {/* thumbnail of the original */}
                      <span aria-hidden className="paper block h-28 overflow-hidden border-b border-border-subtle px-4 py-2 text-caption leading-7 text-ink-700">
                        {d.lines.slice(0, 4).map((line, i) => (
                          <span key={i} className="block truncate">
                            {line}
                          </span>
                        ))}
                      </span>
                      <span className="flex flex-1 flex-col gap-2 p-4">
                        <span className="flex items-center gap-3">
                          <span className={cx('grid size-10 shrink-0 place-items-center rounded-control', tone)}>
                            <Icon className="size-5" aria-hidden />
                          </span>
                          <span className="min-w-0">
                            <span className="block font-semibold">{d.title}</span>
                            <span className="block text-caption text-ink-700">{t(label)}</span>
                          </span>
                        </span>
                        <span className="text-small text-ink-700 tabular">
                          {fmtDateTime(d.createdAt)} · {t('Added by {name}', { name: nameOf(s, d.createdBy) })}
                        </span>
                        <span className="mt-auto">{unchecked(d) ? <StatusChip status="awaiting" label={t('Check AI read')} /> : <StatusChip status="verified" label={t('Confirmed')} />}</span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </Loadable>
    </Screen>
  )
}

// ---- W18 Timeline: grouped by day and shift, filtered by type ----
type EventKind = 'meds' | 'vitals' | 'notes' | 'reports' | 'alerts' | 'stay'
const EVENT: Record<EventKind, [string, string, string]> = {
  meds: ['Medicines', 'bg-success-bg text-success-text', 'bg-success-text'],
  vitals: ['Vitals', 'bg-primary-50 text-primary-700', 'bg-primary-600'],
  notes: ['Notes', 'bg-neutral-bg text-neutral-text', 'bg-ink-500'],
  reports: ['Reports', 'bg-approval-bg text-approval-text', 'bg-approval-text'],
  alerts: ['Alerts', 'bg-danger-bg text-danger-text', 'bg-danger-text'],
  stay: ['Stay', 'bg-primary-50 text-primary-700', 'bg-primary-700'],
}

export function Timeline() {
  const t = useT()
  const { s, now } = useApp()
  const p = usePatient()!
  const { state, retry } = useFakeLoad(`tl-${p.id}`)
  const [kind, setKind] = useState<EventKind | 'all'>('all')
  const ev: { at: string; kind: EventKind; icon: typeof Pill; text: string; more?: string; by?: string; tone?: string }[] = []
  ev.push({ at: p.admittedAt, kind: 'stay', icon: BedDouble, text: t('Admitted to {bed}', { bed: t('Bed {n}', { n: bedNoOf(s, p) }) }), by: p.createdBy })
  for (const d of s.doses.filter((x) => x.patientId === p.id && x.at && x.status !== 'due')) {
    const o = s.orders.find((x) => x.id === d.orderId)
    const word = { given: 'Given', late: 'Given late', notGiven: 'Not given', held: 'Held', missed: 'Missed', due: '' }[d.status]
    ev.push({ at: d.at!, kind: 'meds', icon: Pill, text: `${t(word)}: ${o ? medLine(o) : ''}${d.reason ? ` (${t(d.reason)})` : ''}`, by: d.by, tone: d.status === 'given' ? '' : 'text-warning-text' })
  }
  for (const d of s.doses.filter((x) => x.patientId === p.id && x.status === 'missed')) {
    const o = s.orders.find((x) => x.id === d.orderId)
    ev.push({ at: d.due, kind: 'meds', icon: Pill, text: `${t('Missed')}: ${o ? medLine(o) : ''}`, tone: 'text-danger-text' })
  }
  for (const v of s.vitals.filter((x) => x.patientId === p.id)) ev.push({ at: v.at, kind: 'vitals', icon: HeartPulse, text: `${t('Vitals')}: BP ${v.bpSys}/${v.bpDia}, ${t('Pulse')} ${v.pulse}, SpO2 ${v.spo2}%`, by: v.by, tone: abnormalKeys(v).length ? 'text-danger-text' : '' })
  for (const d of s.docs.filter((x) => x.patientId === p.id)) ev.push({ at: d.createdAt, kind: 'reports', icon: FileText, text: `${t('Report added')}: ${d.title}`, by: d.createdBy })
  for (const n of s.notes.filter((x) => x.patientId === p.id)) ev.push({ at: n.at, kind: 'notes', icon: NotebookPen, text: `${t('Note')}: ${n.text.slice(0, 80)}${n.text.length > 80 ? '…' : ''}`, more: n.text.length > 80 ? n.text : undefined, by: n.by })
  for (const o of s.orders.filter((x) => x.patientId === p.id)) {
    ev.push({ at: o.createdAt, kind: 'meds', icon: Stethoscope, text: `${o.status === 'awaiting' || o.source !== 'doctor' ? t('Sent for approval') : t('Ordered')}: ${medLine(o)}`, by: o.createdBy })
    if (o.decidedAt) ev.push({ at: o.decidedAt, kind: 'meds', icon: Stethoscope, text: `${t({ active: 'Approved', rejected: 'Rejected', stopped: 'Stopped', held: 'Held', awaiting: '' }[o.status])}: ${medLine(o)}`, by: o.decidedBy })
  }
  for (const a of s.alerts.filter((x) => x.patientId === p.id && x.kind === 'fall')) ev.push({ at: a.at, kind: 'alerts', icon: ShieldAlert, text: `${t(a.title, a.vars)}${a.outcome ? ` · ${t({ none: 'No injury', injury: 'Injury', false: 'False alarm' }[a.outcome])}` : ''}`, by: a.goingBy, tone: 'text-danger-text' })
  ev.sort((a, b) => b.at.localeCompare(a.at))
  const shown = ev.filter((e) => kind === 'all' || e.kind === kind)
  const groups: { key: string; day: Date; shift: ReturnType<typeof shiftKindAt>; list: typeof ev }[] = []
  for (const e of shown) {
    const at = new Date(e.at)
    const day = shiftDate(at)
    const shift = shiftKindAt(at)
    const key = `${day.toDateString()}-${shift}`
    const last = groups[groups.length - 1]
    if (last?.key === key) last.list.push(e)
    else groups.push({ key, day, shift, list: [e] })
  }
  const first = new Date(ev[ev.length - 1].at).getTime()
  const span = Math.max(1, new Date(ev[0].at).getTime() - first)
  const today = shiftDate(new Date(now)).toDateString()
  return (
    <Screen>
      <h2 className="text-h2 font-semibold">{t('Timeline')}</h2>
      <Loadable state={state} retry={retry}>
        {/* the whole stay at a glance; the list below says what each mark is */}
        <div aria-hidden className="mt-3 rounded-card border border-border-subtle bg-surface px-4 py-3">
          <div className="relative h-6">
            <span className="absolute inset-x-0 top-1/2 h-0.5 bg-border-subtle" />
            {shown.map((e, i) => (
              <span key={i} className={cx('absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface', EVENT[e.kind][2])} style={{ left: `${((new Date(e.at).getTime() - first) / span) * 100}%` }} />
            ))}
          </div>
          <p className="flex justify-between text-caption text-ink-500 tabular">
            <span>{fmtDate(new Date(first).toISOString())}</span>
            <span>{fmtDate(ev[0].at)}</span>
          </p>
        </div>
        <div className="mt-3">
          <FilterChips label={t('Type')} value={kind} onChange={setKind} options={[{ value: 'all' as const, label: t('All') }, ...(['meds', 'vitals', 'notes', 'reports', 'alerts'] as const).filter((k) => ev.some((e) => e.kind === k)).map((k) => ({ value: k, label: t(EVENT[k][0]) }))]} />
        </div>
        {groups.map((g) => (
          <section key={g.key} className="mt-6">
            <h3 className="mb-3 text-small font-semibold text-ink-700">
              {g.day.toDateString() === today ? t('Today') : fmtDate(g.day.toISOString())} · {t('{shift} shift', { shift: t(SHIFT_LABEL[g.shift]) })}
            </h3>
            <ul className="ml-4 border-l-2 border-primary-100">
              {g.list.map((e, i) => (
                <li key={i} className="relative flex gap-3 pb-3 pl-8">
                  <span className={cx('absolute top-0 -left-[17px] grid size-8 place-items-center rounded-full ring-4 ring-page', EVENT[e.kind][1])}>
                    <e.icon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1 rounded-card border border-border-subtle bg-surface px-3 py-2">
                    {e.more ? (
                      <details>
                        <summary className={cx('cursor-pointer text-body font-semibold tabular', e.tone)}>{e.text}</summary>
                        <p className="mt-2 text-body">{e.more}</p>
                      </details>
                    ) : (
                      <p className={cx('text-body font-semibold tabular', e.tone)}>{e.text}</p>
                    )}
                    <SourceLabel>
                      {fmtDateTime(e.at)}
                      {e.by && ` · ${nameOf(s, e.by)}`}
                    </SourceLabel>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </Loadable>
    </Screen>
  )
}

// ---- W19 Notes ----
export function Notes() {
  const t = useT()
  const { s, me, write, toast } = useApp()
  const p = usePatient()!
  const [text, setText] = useState('')
  const [voice, setVoice] = useState(false)
  const sp = useSpeech((x) => (setText((v) => (v ? `${v} ${x}` : x)), setVoice(true)))
  const { state, retry } = useFakeLoad(`notes-${p.id}`)
  const notes = s.notes.filter((n) => n.patientId === p.id).sort((a, b) => b.at.localeCompare(a.at))
  const kind = me?.role === 'doctor' ? 'doctor' : voice ? 'voice' : 'nursing'
  const look = {
    doctor: ['Doctor progress note', 'border-l-primary-700', 'bg-primary-100 text-primary-700', Stethoscope],
    nursing: ['Nursing note', 'border-l-success-text', 'bg-success-bg text-success-text', NotebookPen],
    voice: ['Voice note (transcribed)', 'border-l-approval-text', 'bg-approval-bg text-approval-text', Mic],
  } as const
  // pinned: the newest handover note that names this bed
  const bed = new RegExp(`\\bBed ${bedNoOf(s, p)}\\b`, 'i')
  const handover = s.handovers.filter((h) => h.note && bed.test(h.note)).sort((a, b) => b.at.localeCompare(a.at))[0]
  return (
    <Screen rise>
      <h2 className="text-h2 font-semibold">{t('Notes')}</h2>
      {handover && (
        <Note tone="warning" icon={Pin} className="mt-3">
          <p className="font-semibold">{t('Handover note naming Bed {n}', { n: bedNoOf(s, p) })}</p>
          <p>{handover.note}</p>
          <p className="text-caption">
            {nameOf(s, handover.from)} · {fmtDateTime(handover.at)}
          </p>
        </Note>
      )}
      {me?.role !== 'manager' && (
        <Card className="depth mt-3">
          <div role="group" aria-label={t('Start a note about')} className="mb-3 flex flex-wrap gap-2">
            {['Swallowing', 'Mobility', 'Pain', 'Sleep', 'Family'].map((topic) => (
              <button key={topic} type="button" onClick={() => setText((v) => `${v}${v && !v.endsWith('\n') ? '\n' : ''}${t(topic)}: `)} className="btn min-h-10 rounded-full border border-border-input bg-surface px-3 text-small font-semibold text-ink-700 hover:bg-primary-50">
                + {t(topic)}
              </button>
            ))}
          </div>
          <Textarea label={t('New note')} value={text} onChange={(e) => setText(e.target.value)} rows={3} />
          {sp.denied && <div className="mt-2"><PermissionDenied what="microphone" /></div>}
          {sp.listening && <div className="mt-3"><Listening /></div>}
          <div className="mt-3 flex flex-wrap gap-2">
            {sp.supported && (
              <Button variant="secondary" icon={Mic} onClick={sp.listening ? sp.stop : sp.start} aria-pressed={sp.listening}>
                {sp.listening ? t('Listening… tap to stop') : t('Dictate')}
              </Button>
            )}
            <Button
              className="ml-auto"
              disabled={!text.trim()}
              onClick={() => {
                write('Added note', (d) => void d.notes.push({ id: uid('n'), patientId: p.id, kind, text: text.trim(), by: me!.id, at: new Date().toISOString() }), { target: p.id })
                setText('')
                setVoice(false)
                toast(t('Note saved'))
              }}
            >
              {t('Save note')}
            </Button>
          </div>
          {voice && <p className="mt-2 text-caption text-ink-700">{t('Check the transcription before saving.')}</p>}
        </Card>
      )}
      <Loadable state={state} retry={retry}>
        <ul className="mt-4 flex flex-col gap-3">
          {notes.map((n) => {
            const [label, edge, tone, Icon] = look[n.kind]
            return (
              <li key={n.id} className={cx('flex gap-3 rounded-card border border-l-4 border-border-subtle bg-surface p-4', edge)}>
                <span className={cx('grid size-10 shrink-0 place-items-center rounded-control', tone)}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-caption font-semibold text-ink-700">{t(label)}</p>
                  <p className="mt-1 text-body whitespace-pre-line">{n.text}</p>
                  <SourceLabel className="mt-2">
                    {nameOf(s, n.by)} · {fmtDateTime(n.at)}
                  </SourceLabel>
                </div>
              </li>
            )
          })}
        </ul>
        {!notes.length && <EmptyState art="chat" text={t('No notes yet this stay.')} />}
      </Loadable>
    </Screen>
  )
}

// ---- W20 Similar cases ----
export function Similar() {
  const t = useT()
  const { s, mutate, write, toast } = useApp()
  const p = usePatient()!
  if (!s.session.similarOk)
    return (
      <Screen>
        <Card>
          <h2 className="text-h2 font-semibold">{t('Before you look at similar cases')}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-body">
            <li>{t('These are published cases that look like this patient. They are not a diagnosis or a treatment plan.')}</li>
            <li>{t('Outcomes are hidden until you open them, so they do not set expectations.')}</li>
            <li>{t('Discuss anything useful with the attending doctor.')}</li>
          </ul>
          <Button className="mt-4" onClick={() => mutate((d) => void (d.session.similarOk = true))}>
            {t('I understand, show cases')}
          </Button>
        </Card>
      </Screen>
    )
  return (
    <Screen wide>
      <h2 className="text-h2 font-semibold">{t('Similar cases')}</h2>
      <Note tone="warning" icon={ShieldAlert} className="mt-3">
        {t('If the patient has new weakness, confusion, chest pain or low SpO2, call the doctor now. Do not wait for similar cases.')}
      </Note>
      <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
        {SIMILAR.map((c) => (
          <li key={c.id} className="depth flex flex-col rounded-card border border-border-subtle bg-surface p-4">
            <p className="text-body font-semibold">{c.summary}</p>
            <p className="mt-3 text-caption font-semibold text-ink-700">{t('Matches on')}</p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {c.match.split(', ').map((m) => (
                <li key={m} className="rounded-full bg-primary-50 px-3 py-1 text-small font-semibold text-primary-700">
                  {m}
                </li>
              ))}
            </ul>
            <details className="mt-auto rounded-control bg-page p-3 pt-3">
              <summary className="min-h-10 cursor-pointer font-semibold text-primary-600">{t('Show outcome')}</summary>
              <p className="mt-2 text-body">{c.outcome}</p>
            </details>
            <SourceLabel className="mt-2">{t('From PMC-Patients, published case report')}</SourceLabel>
          </li>
        ))}
      </ul>
      <Button
        className="mt-4"
        variant="secondary"
        icon={Share2}
        onClick={() => {
          write('Shared similar cases with doctor', () => {}, { target: p.id })
          toast(t('Shared with {name}', { name: nameOf(s, p.attending) }))
        }}
      >
        {t('Share with attending doctor')}
      </Button>
    </Screen>
  )
}

// ---- W21 Health record (patient's own Health Profile, read-only) ----
export function HealthRecord() {
  const t = useT()
  const p = usePatient()!
  const { state, retry } = useFakeLoad(`hr-${p.id}`)
  const kinds = {
    condition: ['Condition', 'bg-primary-50 text-primary-700', HeartPulse],
    allergy: ['Allergy', 'bg-danger-bg text-danger-text', ShieldAlert],
    medicine: ['Medicine', 'bg-success-bg text-success-text', Pill],
    test: ['Test', 'bg-approval-bg text-approval-text', Activity],
    visit: ['Visit', 'bg-neutral-bg text-neutral-text', Stethoscope],
  } as const
  const record = [...p.record].sort((a, b) => b.date.localeCompare(a.date))
  const years = [...new Set(record.map((r) => r.date.slice(0, 4)))]
  return (
    <Screen rise>
      <h2 className="text-h2 font-semibold">{t('Health record')}</h2>
      <Note tone="info" icon={Eye} className="mt-3">
        {p.access === 'emergency'
          ? t('Read-only. Opened by emergency access: logged, and the patient and caregivers were told.')
          : t('Read-only, from the patient’s own Health Profile. The hospital can view it until discharge.')}
      </Note>
      <Loadable state={state} retry={retry}>
        {record.length ? (
          <>
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {(['condition', 'allergy', 'medicine'] as const).map((k) => (
                <li key={k} className={cx('rounded-card p-3', kinds[k][1])}>
                  <p className="text-display font-bold tabular">
                    {record.filter((r) => r.kind === k).length}
                  </p>
                  <p className="text-small font-semibold">{t(kinds[k][0])}</p>
                </li>
              ))}
            </ul>
            {years.map((year) => (
              <section key={year} className="mt-6">
                <h3 className="mb-3 text-h3 font-semibold tabular">{year}</h3>
                <ul className="ml-4 border-l-2 border-primary-100">
                  {record
                    .filter((r) => r.date.startsWith(year))
                    .map((r) => {
                      const [label, tone, Icon] = kinds[r.kind]
                      return (
                        <li key={r.id} className="relative pb-3 pl-8">
                          <span className={cx('absolute top-0 -left-[17px] grid size-8 place-items-center rounded-full ring-4 ring-page', tone)}>
                            <Icon className="size-4" aria-hidden />
                          </span>
                          <div className="rounded-card border border-border-subtle bg-surface px-3 py-2">
                            <p className="text-caption font-semibold text-ink-700">{t(label)}</p>
                            <p className="text-body font-semibold">{r.title}</p>
                            {r.detail && <p className="text-small text-ink-700">{r.detail}</p>}
                            <p className="mt-2 flex flex-wrap items-center gap-2 text-caption text-ink-700">
                              <span className="rounded-full bg-neutral-bg px-2 py-0.5 font-semibold text-neutral-text">{r.source}</span>
                              <span className="tabular">{fmtDate(r.date)}</span>
                            </p>
                          </div>
                        </li>
                      )
                    })}
                </ul>
              </section>
            ))}
          </>
        ) : (
          <EmptyState art="docs" text={t('This patient has no Health Profile history yet. The hospital created their profile at admission.')} />
        )}
      </Loadable>
    </Screen>
  )
}

// ---- W22 Document viewer: original beside extracted data, who confirmed, when ----
export function DocumentViewer() {
  const t = useT()
  const { docId } = useParams()
  const { s, me, write, toast } = useApp()
  const nav = useNavigate()
  const doc = s.docs.find((d) => d.id === docId)
  const p = patientById(s, doc?.patientId)
  const [line, setLine] = useState<number>()
  if (!doc || !p)
    return (
      <Screen>
        <EmptyState art="docs" text={t('This document was not found.')} />
      </Screen>
    )
  return (
    <div>
      <PatientHeader p={p} />
      <Screen wide>
        <PageHeader title={doc.title} sub={`${fmtDateTime(doc.createdAt)} · ${t('Added by {name}', { name: nameOf(s, doc.createdBy) })} · ${t('{n} pages', { n: doc.pages })}`} back />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="lg:sticky lg:top-52 lg:self-start">
            <Paper lines={doc.lines} label={t('Original photo, page 1')} hi={line} pickable={doc.fields.flatMap((f) => (f.line != null ? [f.line] : []))} onPick={setLine} />
            <p className="mt-2 text-caption text-ink-700">{t('Tap a value or an underlined line to see where it was read from.')}</p>
          </div>
          <div className="flex flex-col gap-3">
            <h2 className="text-h3 font-semibold">{t('Extracted data')}</h2>
            {doc.fields.map((f) => (
              <div key={f.key} onClick={() => setLine(f.line)} onFocus={() => setLine(f.line)} className={cx('rounded-card', f.line != null && 'cursor-pointer', f.line != null && line === f.line && 'ring-2 ring-primary-600 ring-offset-2')}>
              {f.line != null && (
                <button type="button" className="sr-only focus:not-sr-only">
                  {t('Show on the original: {label}', { label: t(f.label) })}
                </button>
              )}
              <AiField
                label={f.label}
                value={f.value}
                confidence={f.confidence}
                confirmedBy={f.confirmedBy && nameOf(s, f.confirmedBy)}
                confirmedAt={f.confirmedAt}
                onConfirm={
                  me?.role !== 'manager'
                    ? () => {
                        write('Confirmed AI-read field', (d) => {
                          const x = d.docs.find((y) => y.id === doc.id)!.fields.find((y) => y.key === f.key)!
                          Object.assign(x, { confirmedBy: me!.id, confirmedAt: new Date().toISOString() })
                        }, { target: doc.id })
                        toast(t('Field confirmed'))
                      }
                    : undefined
                }
              />
              </div>
            ))}
            {doc.kind === 'prescription' && s.orders.some((o) => o.docId === doc.id && o.status === 'awaiting') && (
              <Note tone="warning">{t('Medicines from this prescription are waiting for a doctor or senior nurse to approve. They are not on the dose list yet.')}</Note>
            )}
            <Button variant="tertiary" onClick={() => nav(`/patients/${p.id}/reports`)}>
              {t('All reports')}
            </Button>
          </div>
        </div>
      </Screen>
    </div>
  )
}

// ---- W23 Bed camera ----
export function BedCamera() {
  const t = useT()
  const { s, now } = useApp()
  const p = usePatient()!
  const bed = bedById(s, p.bedId)
  const cam = s.wards.flatMap((w) => w.cameras).find((c) => c.id === cameraFor(s, p.bedId))
  const events = [
    ...s.doses.filter((d) => d.patientId === p.id && d.cameraVisitAt).map((d) => ({ at: d.cameraVisitAt!, text: t('Visit seen by camera'), fall: false })),
    ...s.alerts.filter((a) => a.patientId === p.id && a.kind === 'fall').map((a) => ({ at: a.at, text: t('Fall detected'), fall: true })),
  ].sort((a, b) => b.at.localeCompare(a.at))
  return (
    <Screen wide>
      <PageHeader title={t('Bed camera')} sub={t('Faces are blurred. The camera shows the bed ID only.')} />
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="flex min-w-0 flex-col gap-3">
          {cam && <CameraView camera={cam.id} from={cam.from} to={cam.to} focus={bed?.number} />}
          <div className="rounded-card border border-border-subtle bg-surface px-4 py-3">
            <p className="text-small font-semibold">{t('Events, last 24 hours')}</p>
            <div aria-hidden className="relative mt-1 h-6">
              <span className="absolute inset-x-0 top-1/2 h-0.5 bg-border-subtle" />
              {events
                .filter((e) => now - new Date(e.at).getTime() < 86400000)
                .map((e, i) => (
                  <span key={i} className={cx('absolute top-1/2 h-4 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full', e.fall ? 'bg-danger-text' : 'bg-primary-600')} style={{ left: `${100 - ((now - new Date(e.at).getTime()) / 86400000) * 100}%` }} />
                ))}
            </div>
            <p aria-hidden className="flex justify-between text-caption text-ink-500">
              <span>{t('24 hours ago')}</span>
              <span>{t('Now')}</span>
            </p>
          </div>
        </div>
        <Card>
          <h2 className="text-h3 font-semibold">{t('Recent events')}</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {events.slice(0, 10).map((e, i) => (
              <li key={i} className="flex items-center gap-2 text-body tabular">
                <Eye className="size-4 text-primary-600" aria-hidden />
                <span className="flex-1">{e.text}</span>
                <span className="text-small text-ink-700">{fmtDateTime(e.at)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-caption text-ink-700">{t('A visit seen by camera is not proof that a dose was given. Only the nurse marks Given.')}</p>
        </Card>
      </div>
    </Screen>
  )
}

/** Sidebar "Camera": the ward's cameras (nurses + manager). Names appear only in the bed list, never on the feed. */
export function WardCameras() {
  const t = useT()
  const { s, me } = useApp()
  const [onlyMine, setOnlyMine] = useState(false)
  const [big, setBig] = useState<string>()
  const w = s.wards.find((x) => x.id === s.session.wardId)!
  const myBeds = me?.beds ?? []
  const cams = w.cameras.filter((c) => (!onlyMine || myBeds.some((n) => n >= c.from && n <= c.to)) && (!big || c.id === big))
  const beds = s.beds.filter((b) => b.wardId === w.id && (!onlyMine || myBeds.includes(b.number))).sort((a, b) => a.number - b.number)
  const pill = (on: boolean) => cx('min-h-10 rounded-control px-3 text-small font-semibold transition-colors', on ? 'bg-surface text-ink-900 shadow-bar' : 'text-ink-700 hover:text-ink-900')
  return (
    <Screen wide rise>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-h1 font-semibold">{t('Ward cameras')}</h1>
            <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-success-border bg-success-bg px-3 py-1 text-small font-semibold text-success-text">
              <ShieldCheck className="size-4 shrink-0" aria-hidden />
              {t('Faces are blurred. Boxes show bed IDs only.')}
            </p>
          </div>
          {myBeds.length > 0 && (
            <div role="group" aria-label={t('Show')} className="flex gap-1 rounded-control bg-neutral-bg p-1">
              <button type="button" aria-pressed={!onlyMine} onClick={() => setOnlyMine(false)} className={pill(!onlyMine)}>
                {t('All beds')}
              </button>
              <button type="button" aria-pressed={onlyMine} onClick={() => setOnlyMine(true)} className={pill(onlyMine)}>
                {t('My beds')}
              </button>
            </div>
          )}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {cams.map((c) => (
            <div key={c.id} className={cx('flex min-w-0 flex-col gap-3', big && 'lg:col-span-2')}>
              <CameraView camera={c.id} from={c.from} to={c.to} mine={myBeds} />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p>
                  <span className="font-semibold">{c.id}</span> <span className="text-ink-700 tabular">· {t('Beds {from}–{to}', { from: c.from, to: c.to })}</span>
                </p>
                <Button variant="secondary" icon={big ? Minimize2 : Maximize2} onClick={() => setBig(big ? undefined : c.id)}>
                  {big ? t('Show all cameras') : t('Expand')}
                </Button>
              </div>
            </div>
          ))}
        </div>
        <Panel
          title={t('Beds on camera')}
          action={
            <div className="flex flex-wrap gap-4 text-small text-ink-700">
              {myBeds.length > 0 && (
                <span className="flex items-center gap-2">
                  <span className="size-3 rounded border-2 border-primary-600 bg-primary-50" aria-hidden />
                  {t('My bed')}
                </span>
              )}
              <span className="flex items-center gap-2">
                <span className="size-3 rounded border-2 border-dashed border-border-input" aria-hidden />
                {t('Empty')}
              </span>
            </div>
          }
        >
          <div className="px-4 py-4 lg:px-6">
            <BedFloor
              beds={beds}
              tile={(b) => {
                const p = patientById(s, b.patientId)
                if (!p) return { name: t('Empty'), tone: 'empty' }
                return { name: p.name, note: p.fallRisk === 'high' ? <StatusChip status="fallHigh" /> : undefined, tone: myBeds.includes(b.number) ? 'mine' : 'calm', to: `/patients/${p.id}/camera` }
              }}
            />
          </div>
        </Panel>
      </div>
    </Screen>
  )
}
