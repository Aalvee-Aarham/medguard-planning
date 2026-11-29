// C. Patient profile: W14–W21 tabs under one sticky header, plus W22 Document viewer and W23 Bed camera
import { useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  Activity, ArrowRightLeft, BedDouble, ClipboardList, Eye, FilePlus2, FileText, HeartPulse, Image as ImageIcon, LogOut, Mic,
  NotebookPen, Pause, Pill, Play, Plus, Share2, ShieldAlert, Square, Stethoscope, Video,
} from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { bedById, bedNoOf, cameraFor, nameOf, patientById, staffById } from '../../state/select'
import { resumeOrder, stopOrHold } from '../../state/actions'
import { abnormalKeys, doseGroup, FREQ_LABEL, medLine, outOfRange, VITALS, type VitalKey } from '../../lib/clinical'
import { fmtDate, fmtDateTime, fmtHHMM, fmtTime } from '../../lib/format'
import { useFakeLoad } from '../../mock/api'
import { SIMILAR, uid } from '../../mock/seed'
import type { Doc, DoseStatus, MedOrder } from '../../mock/types'
import { Button, Card, List, ListRow, Note, PageHeader, Screen, SectionTitle, Textarea, cx } from '../../components/ui'
import { AiField, SourceLabel, StatusChip } from '../../components/status'
import { BedChip, PatientHeader } from '../../components/patient'
import { ConfirmDialog } from '../../components/overlays'
import { CameraView, Paper, useSpeech, VitalsChart } from '../../components/media'
import { EmptyState, ListSkeleton, Loadable, NoAccess, PermissionDenied } from '../../components/states'
import { useOpenSheet } from '../../components/DoseRow'
import { Reveal } from '../../components/fx'

const TABS = [
  ['', 'Summary'],
  ['meds', 'Medications'],
  ['vitals', 'Vitals'],
  ['reports', 'Reports'],
  ['timeline', 'Timeline'],
  ['notes', 'Notes'],
  ['similar', 'Similar cases'],
  ['record', 'Health record'],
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
  if (!p)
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
      <PatientHeader p={p} />
      {!can('fullProfile') ? (
        <Screen>
          <NoAccess />
        </Screen>
      ) : (
        <>
          {isTab && (
            <nav aria-label={t('Patient profile')} className="no-scrollbar flex gap-1 overflow-x-auto border-b border-border-subtle bg-surface px-2">
              {TABS.filter(([k]) => k !== 'similar' || can('similar')).map(([k, label]) => (
                <NavLink key={k} to={k ? `${base}/${k}` : base} end replace className="relative flex min-h-12 shrink-0 items-center px-3 text-small font-semibold text-ink-700 hover:text-primary-700 aria-[current=page]:text-primary-700 aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-2 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-[3px] aria-[current=page]:after:rounded-full aria-[current=page]:after:bg-primary-600">
                  {t(label)}
                </NavLink>
              ))}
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
  const days = Math.max(1, Math.round((now - new Date(p.admittedAt).getTime()) / 86400000))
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
    <Screen>
      <Loadable state={state} retry={retry} skeleton={<ListSkeleton rows={3} />}>
        {p.access === 'emergency' && (
          <Note tone="danger" icon={ShieldAlert} className="mb-3">
            {t('Opened by emergency access. Every view is logged and the patient and caregivers were told.')}
          </Note>
        )}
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
          <Card className="mt-3" to={`/patients/${p.id}/vitals`}>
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
        <SectionTitle>{t('Actions')}</SectionTitle>
        <Reveal className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {actions.map((a) => (
            <Link key={a.to} data-reveal to={a.to} className={cx('card-link flex min-h-14 items-center gap-2 rounded-card border bg-surface p-3 font-semibold', a.label === 'Discharge' ? 'border-danger-border text-danger-text' : 'border-border-subtle text-ink-900')}>
              <a.icon className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
              {t(a.label)}
            </Link>
          ))}
        </Reveal>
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
                  <div className="mt-3 grid gap-2 sm:grid-cols-3" role="table" aria-label={t('Day by day record')}>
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
  const docs = s.docs.filter((d) => d.patientId === p.id)
  const groups: [Doc['kind'], string, typeof FileText][] = [
    ['prescription', 'Prescriptions', ClipboardList],
    ['test', 'Tests', Activity],
    ['imaging', 'Imaging', ImageIcon],
    ['discharge', 'Discharge', LogOut],
  ]
  return (
    <Screen>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-h2 font-semibold">{t('Reports this stay')}</h2>
        {can('admit') && (
          <Button icon={FilePlus2} variant="secondary" to={`/patients/${p.id}/reports/add`}>
            {t('Add report')}
          </Button>
        )}
      </div>
      <Loadable state={state} retry={retry}>
        {!docs.length && <EmptyState art="docs" text={t('No reports yet. Photograph a prescription or test report to add one.')} />}
        {groups.map(([k, label, Icon]) => {
          const list = docs.filter((d) => d.kind === k)
          if (!list.length) return null
          return (
            <section key={k}>
              <SectionTitle>{t(label)}</SectionTitle>
              <List>
                {list.map((d) => {
                  const pending = d.fields.some((f) => !f.confirmedBy)
                  return <ListRow key={d.id} icon={Icon} to={`/documents/${d.id}`} title={d.title} sub={`${fmtDateTime(d.createdAt)} · ${t('Added by {name}', { name: nameOf(s, d.createdBy) })}`} right={pending ? <StatusChip status="awaiting" label={t('Check AI read')} /> : <StatusChip status="verified" label={t('Confirmed')} />} />
                })}
              </List>
            </section>
          )
        })}
      </Loadable>
    </Screen>
  )
}

// ---- W18 Timeline ----
export function Timeline() {
  const t = useT()
  const { s } = useApp()
  const p = usePatient()!
  const { state, retry } = useFakeLoad(`tl-${p.id}`)
  const ev: { at: string; icon: typeof Pill; text: string; by?: string; tone?: string }[] = []
  ev.push({ at: p.admittedAt, icon: BedDouble, text: t('Admitted to {bed}', { bed: t('Bed {n}', { n: bedNoOf(s, p) }) }), by: p.createdBy })
  for (const d of s.doses.filter((x) => x.patientId === p.id && x.at && x.status !== 'due')) {
    const o = s.orders.find((x) => x.id === d.orderId)
    const word = { given: 'Given', late: 'Given late', notGiven: 'Not given', held: 'Held', missed: 'Missed', due: '' }[d.status]
    ev.push({ at: d.at!, icon: Pill, text: `${t(word)}: ${o ? medLine(o) : ''}${d.reason ? ` (${t(d.reason)})` : ''}`, by: d.by, tone: d.status === 'given' ? '' : 'text-warning-text' })
  }
  for (const d of s.doses.filter((x) => x.patientId === p.id && x.status === 'missed')) {
    const o = s.orders.find((x) => x.id === d.orderId)
    ev.push({ at: d.due, icon: Pill, text: `${t('Missed')}: ${o ? medLine(o) : ''}`, tone: 'text-danger-text' })
  }
  for (const v of s.vitals.filter((x) => x.patientId === p.id)) ev.push({ at: v.at, icon: HeartPulse, text: `${t('Vitals')}: BP ${v.bpSys}/${v.bpDia}, ${t('Pulse')} ${v.pulse}, SpO2 ${v.spo2}%`, by: v.by, tone: abnormalKeys(v).length ? 'text-danger-text' : '' })
  for (const d of s.docs.filter((x) => x.patientId === p.id)) ev.push({ at: d.createdAt, icon: FileText, text: `${t('Report added')}: ${d.title}`, by: d.createdBy })
  for (const n of s.notes.filter((x) => x.patientId === p.id)) ev.push({ at: n.at, icon: NotebookPen, text: `${t('Note')}: ${n.text.slice(0, 80)}${n.text.length > 80 ? '…' : ''}`, by: n.by })
  for (const o of s.orders.filter((x) => x.patientId === p.id)) {
    ev.push({ at: o.createdAt, icon: Stethoscope, text: `${o.status === 'awaiting' || o.source !== 'doctor' ? t('Sent for approval') : t('Ordered')}: ${medLine(o)}`, by: o.createdBy })
    if (o.decidedAt) ev.push({ at: o.decidedAt, icon: Stethoscope, text: `${t({ active: 'Approved', rejected: 'Rejected', stopped: 'Stopped', held: 'Held', awaiting: '' }[o.status])}: ${medLine(o)}`, by: o.decidedBy })
  }
  for (const a of s.alerts.filter((x) => x.patientId === p.id && x.kind === 'fall')) ev.push({ at: a.at, icon: ShieldAlert, text: `${t(a.title, a.vars)}${a.outcome ? ` · ${t({ none: 'No injury', injury: 'Injury', false: 'False alarm' }[a.outcome])}` : ''}`, by: a.goingBy, tone: 'text-danger-text' })
  ev.sort((a, b) => b.at.localeCompare(a.at))
  return (
    <Screen>
      <h2 className="text-h2 font-semibold">{t('Timeline')}</h2>
      <Loadable state={state} retry={retry}>
        <Reveal as="ul" className="mt-4 border-l-2 border-primary-100 pl-4">
          {ev.map((e, i) => (
            <li key={i} data-reveal className="relative pb-4">
              <span className="absolute top-1 -left-[27px] grid size-5 place-items-center rounded-full bg-primary-50 text-primary-600 ring-4 ring-page">
                <e.icon className="size-3" aria-hidden />
              </span>
              <p className={cx('text-body font-semibold tabular', e.tone)}>{e.text}</p>
              <SourceLabel>
                {fmtDateTime(e.at)}
                {e.by && ` · ${nameOf(s, e.by)}`}
              </SourceLabel>
            </li>
          ))}
        </Reveal>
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
  const label = { doctor: 'Doctor progress note', nursing: 'Nursing note', voice: 'Voice note (transcribed)' }
  return (
    <Screen>
      <h2 className="text-h2 font-semibold">{t('Notes')}</h2>
      {me?.role !== 'manager' && (
        <Card className="mt-3">
          <Textarea label={t('New note')} value={text} onChange={(e) => setText(e.target.value)} rows={3} />
          {sp.denied && <div className="mt-2"><PermissionDenied what="microphone" /></div>}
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
          {notes.map((n) => (
            <li key={n.id} className="rounded-card border border-border-subtle bg-surface p-4">
              <p className="text-caption font-semibold text-primary-700">{t(label[n.kind])}</p>
              <p className="mt-1 text-body">{n.text}</p>
              <SourceLabel className="mt-2">
                {nameOf(s, n.by)} · {fmtDateTime(n.at)}
              </SourceLabel>
            </li>
          ))}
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
    <Screen>
      <h2 className="text-h2 font-semibold">{t('Similar cases')}</h2>
      <Note tone="warning" icon={ShieldAlert} className="mt-3">
        {t('If the patient has new weakness, confusion, chest pain or low SpO2, call the doctor now. Do not wait for similar cases.')}
      </Note>
      <ul className="mt-3 flex flex-col gap-3">
        {SIMILAR.map((c) => (
          <li key={c.id} className="rounded-card border border-border-subtle bg-surface p-4">
            <p className="text-body font-semibold">{c.summary}</p>
            <p className="mt-1 text-small text-ink-700">
              {t('Matches on')}: {c.match}
            </p>
            <details className="mt-2 rounded-control bg-page p-3">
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
  const kinds = { condition: 'Condition', medicine: 'Medicine', test: 'Test', allergy: 'Allergy', visit: 'Visit' }
  return (
    <Screen>
      <h2 className="text-h2 font-semibold">{t('Health record')}</h2>
      <Note tone="info" icon={Eye} className="mt-3">
        {p.access === 'emergency'
          ? t('Read-only. Opened by emergency access: logged, and the patient and caregivers were told.')
          : t('Read-only, from the patient’s own Health Profile. The hospital can view it until discharge.')}
      </Note>
      <Loadable state={state} retry={retry}>
        {p.record.length ? (
          <List className="mt-3">
            {p.record.map((r) => (
              <div key={r.id} className="px-4 py-3">
                <p className="text-caption font-semibold text-primary-700">{t(kinds[r.kind])}</p>
                <p className="text-body font-semibold">{r.title}</p>
                {r.detail && <p className="text-small text-ink-700">{r.detail}</p>}
                <SourceLabel className="mt-1">
                  {r.source} · {fmtDate(r.date)}
                </SourceLabel>
              </div>
            ))}
          </List>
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
          <Paper lines={doc.lines} label={t('Original photo, page 1')} />
          <div className="flex flex-col gap-3">
            <h2 className="text-h3 font-semibold">{t('Extracted data')}</h2>
            {doc.fields.map((f) => (
              <AiField
                key={f.key}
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
  const { s } = useApp()
  const p = usePatient()!
  const bed = bedById(s, p.bedId)
  const cam = s.wards.flatMap((w) => w.cameras).find((c) => c.id === cameraFor(s, p.bedId))
  const events = [
    ...s.doses.filter((d) => d.patientId === p.id && d.cameraVisitAt).map((d) => ({ at: d.cameraVisitAt!, text: t('Visit seen by camera') })),
    ...s.alerts.filter((a) => a.patientId === p.id && a.kind === 'fall').map((a) => ({ at: a.at, text: t('Fall detected') })),
  ].sort((a, b) => b.at.localeCompare(a.at))
  return (
    <Screen wide>
      <PageHeader title={t('Bed camera')} sub={t('Faces are blurred. The camera shows the bed ID only.')} />
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        {cam && <CameraView camera={cam.id} from={cam.from} to={cam.to} focus={bed?.number} />}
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

/** Sidebar "Camera": the ward's cameras (nurses + manager) */
export function WardCameras() {
  const t = useT()
  const { s } = useApp()
  const w = s.wards.find((x) => x.id === s.session.wardId)!
  return (
    <Screen wide>
      <PageHeader title={t('Ward cameras')} sub={t('Faces are blurred. Boxes show bed IDs only.')} back={false} />
      <div className="grid gap-4 lg:grid-cols-2">
        {w.cameras.map((c) => (
          <div key={c.id} className="flex flex-col gap-2">
            <CameraView camera={c.id} from={c.from} to={c.to} />
            <div className="flex flex-wrap gap-2">
              {s.beds
                .filter((b) => b.wardId === w.id && b.number >= c.from && b.number <= c.to && b.patientId)
                .map((b) => (
                  <Link key={b.id} to={`/patients/${b.patientId}/camera`} className="rounded-full">
                    <BedChip no={b.number} size="sm" />
                  </Link>
                ))}
            </div>
          </div>
        ))}
      </div>
    </Screen>
  )
}

