// B. Home by role: W10 nurse, W11 doctor (+ intern variant), W12 senior nurse
import { Link, Navigate } from 'react-router-dom'
import { BedDouble, ClipboardCheck, FileText, Handshake, PlayCircle, Siren, UserPlus } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { approvalRequests, bedNoOf, myAlerts, myPatients, nameOf, patientById, pendingDoses, wardPatients } from '../../state/select'
import { groupDoses, medLine } from '../../lib/clinical'
import { roleKey } from '../../lib/perms'
import { dur, fmtDateTime } from '../../lib/format'
import { useFakeLoad } from '../../mock/api'
import { Button, Card, List, ListRow, Note, Screen, SectionTitle } from '../../components/ui'
import { DoseRow } from '../../components/DoseRow'
import { StatusChip } from '../../components/status'
import { PatientPhoto } from '../../components/patient'
import { EmptyState, Loadable, Skeleton } from '../../components/states'
import { CountUp } from '../../components/art'
import { Reveal } from '../../components/fx'
import { assignedNurse, myShiftEnd } from '../../state/actions'
import type { Dose, Patient } from '../../mock/types'
import { useState } from 'react'

export function Home() {
  const { me } = useApp()
  if (!me) return null
  const rk = roleKey(me)
  if (rk === 'manager') return <Navigate to="/manager" replace />
  if (rk === 'desk') return <Navigate to="/patients" replace />
  if (rk === 'doctor' || rk === 'intern') return <DoctorHome />
  return <NurseHome senior={rk === 'seniorNurse'} />
}

function Greeting() {
  const t = useT()
  const { s, me, now } = useApp()
  const end = me ? myShiftEnd(s, me.id, new Date(now)) : null
  const h = new Date(now).getHours()
  const hello = h < 12 ? t('Good morning') : h < 17 ? t('Good afternoon') : t('Good evening')
  return (
    <div className="mb-2">
      <h1 className="text-display font-bold">
        {hello}, {me?.short.replace(/^(Nurse|Sister|Dr\.) /, '')}
      </h1>
      <p className="text-body text-ink-700 tabular">{end ? t('Shift ends in {d}', { d: dur(end.getTime() - now) }) : t('You are off shift now.')}</p>
    </div>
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

/** Dose checklist: Overdue / Now / Next with photo + bed. Overdue always first. Never animated. */
export function DoseChecklist({ doses }: { doses: Dose[] }) {
  const t = useT()
  const { now } = useApp()
  const [all, setAll] = useState(false)
  const g = groupDoses(doses, now)
  if (!g.overdue.length && !g.now.length && !g.next.length) return <EmptyState art="pills" text={t('No doses due in the next 12 hours for your beds.')} />
  const group = (key: 'overdue' | 'now' | 'next', label: string, list: Dose[]) =>
    list.length > 0 && (
      <section aria-labelledby={`g-${key}`}>
        <h3 id={`g-${key}`} className="mt-4 mb-2 flex items-center gap-2 text-h3 font-semibold">
          {label} <span className="text-ink-700 tabular">({list.length})</span>
        </h3>
        <ul className="flex flex-col gap-2">
          {list.map((d) => (
            <DoseRow key={d.id} dose={d} />
          ))}
        </ul>
      </section>
    )
  const next = all ? g.next : g.next.slice(0, 5)
  return (
    <div>
      {group('overdue', t('Overdue'), g.overdue)}
      {group('now', t('Now'), g.now)}
      {group('next', t('Next'), next)}
      {g.next.length > 5 && (
        <Button variant="tertiary" className="mt-2" onClick={() => setAll((v) => !v)}>
          {all ? t('Show fewer') : t('Show all {n} next doses', { n: g.next.length })}
        </Button>
      )}
    </div>
  )
}

function HandoverCards() {
  const t = useT()
  const { s, me, write, toast } = useApp()
  const list = s.handovers.filter((h) => h.to === me?.id && !h.ackAt)
  return (
    <>
      {list.map((h) => (
        <Card key={h.id} className="flex flex-col gap-3 border-primary-100 bg-primary-50 sm:flex-row sm:items-center">
          <Handshake className="size-6 shrink-0 text-primary-600" aria-hidden />
          <div className="flex-1">
            <p className="font-semibold">{t('Handover from {name}', { name: nameOf(s, h.from) })}</p>
            <p className="text-small text-ink-700 tabular">
              {t('{a} pending doses · {b} new admissions · {c} open alerts', { a: h.pendingDoses, b: h.admissions, c: h.openAlerts })}
            </p>
            {h.note && <p className="mt-1 text-small text-ink-900">“{h.note}”</p>}
          </div>
          <div className="flex gap-2">
            <Button variant="tertiary" to="/shift/handover">
              {t('View')}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                write('Handover acknowledged', (d) => void (d.handovers.find((x) => x.id === h.id)!.ackAt = new Date().toISOString()), { target: h.id })
                toast(t('Handover acknowledged'))
              }}
            >
              {t('Acknowledge')}
            </Button>
          </div>
        </Card>
      ))}
    </>
  )
}

function BedTiles({ patients }: { patients: Patient[] }) {
  const t = useT()
  const { s } = useApp()
  return (
    <Reveal as="ul" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {patients.map((p) => (
        <li key={p.id} data-reveal>
          <Link to={`/patients/${p.id}`} className="card-link flex min-h-16 items-center gap-2 rounded-card border border-border-subtle bg-surface p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-600 font-bold text-white tabular">{bedNoOf(s, p)}</span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{p.name}</span>
              {p.fallRisk === 'high' && <span className="text-caption font-semibold text-danger-text">{t('High fall risk')}</span>}
            </span>
          </Link>
        </li>
      ))}
    </Reveal>
  )
}

function NurseHome({ senior }: { senior: boolean }) {
  const t = useT()
  const { s, me, now } = useApp()
  const { state, retry } = useFakeLoad('home')
  const mine = myPatients(s, me)
  const doses = pendingDoses(s, mine)
  const started = me && s.session.shiftStarted[me.id]
  const reqs = approvalRequests(s)
  const all = wardPatients(s)
  const free = s.beds.filter((b) => b.wardId === s.session.wardId && b.status === 'ready').length
  const open = myAlerts(s, me).filter((a) => !a.closedAt && !a.ackAt).length
  const overdue = groupDoses(pendingDoses(s, all), now).overdue.length
  return (
    <Screen wide>
      <Greeting />
      <Loadable state={state} retry={retry} skeleton={<HomeSkeleton />}>
        <div className="flex flex-col gap-3">
          {me && me.beds?.length && !myShiftEnd(s, me.id, new Date(now)) ? (
            <Note tone="info">
              {t('Your shift has ended. Alarms and doses for your beds now go to {name}.', { name: assignedNurse(s, me.beds[0], new Date(now))?.short ?? t('the nurse on duty') })}
            </Note>
          ) : null}
          {!started && (
            <Card className="flex items-center gap-3">
              <PlayCircle className="size-6 shrink-0 text-primary-600" aria-hidden />
              <p className="flex-1 font-semibold">{t('Start your shift to confirm your beds.')}</p>
              <Button variant="secondary" to="/shift/start">
                {t('Start shift')}
              </Button>
            </Card>
          )}
          <HandoverCards />
          {senior && (
            <div className="grid grid-cols-3 gap-2" aria-label={t('Ward now')}>
              {[
                [t('Free beds'), free, 'text-success-text', '/manager/beds'],
                [t('Open alerts'), open, 'text-warning-text', '/alerts'],
                [t('Overdue doses'), overdue, 'text-danger-text', '/patients?f=overdue'],
              ].map(([label, n, tone, to]) => (
                <Link key={label as string} to={to as string} className="card-link rounded-card border border-border-subtle bg-surface p-3">
                  <p className={`text-display font-bold tabular ${tone}`}>
                    <CountUp value={n as number} />
                  </p>
                  <p className="text-small font-semibold text-ink-700">{label}</p>
                </Link>
              ))}
            </div>
          )}
          {senior && reqs.length > 0 && (
            <Card to="/approvals" className="flex items-center gap-3 border-warning-border bg-warning-bg">
              <ClipboardCheck className="size-6 text-warning-text" aria-hidden />
              <p className="flex-1 font-semibold text-warning-text">{t('{n} medicine lists need your approval', { n: reqs.length })}</p>
              <StatusChip status="awaiting" />
            </Card>
          )}
        </div>
        <div className="mt-2 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div>
            <SectionTitle>{senior ? t('Ward doses') : t('My doses')}</SectionTitle>
            <DoseChecklist doses={doses} />
          </div>
          <div>
            <SectionTitle
              action={
                <Button variant="tertiary" icon={UserPlus} to="/admit">
                  {t('Admit')}
                </Button>
              }
            >
              {senior ? t('Ward beds') : t('My beds')}
            </SectionTitle>
            <BedTiles patients={mine} />
          </div>
        </div>
      </Loadable>
    </Screen>
  )
}

function DoctorHome() {
  const t = useT()
  const { s, me } = useApp()
  const { state, retry } = useFakeLoad('home')
  if (!me) return null
  const intern = me.tier === 'intern'
  const mine = myPatients(s, me)
  const ids = new Set(mine.map((p) => p.id))
  const reqs = approvalRequests(s)
  const results = mine.filter((p) => p.newResults)
  const alerts = myAlerts(s, me).filter((a) => !a.closedAt && (!a.patientId || ids.has(a.patientId) || a.to.includes(me.id)))
  const drafts = s.orders.filter((o) => o.source === 'intern' && o.createdBy === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return (
    <Screen wide>
      <Greeting />
      <Loadable state={state} retry={retry} skeleton={<HomeSkeleton />}>
        <div className="grid gap-6 lg:grid-cols-2">
          <section>
            {intern ? (
              <>
                <SectionTitle>{t('My drafts')}</SectionTitle>
                {drafts.length ? (
                  <List>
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
                  </List>
                ) : (
                  <EmptyState art="pills" text={t('No drafts yet. Medicine orders you type wait here for approval.')} />
                )}
              </>
            ) : (
              <>
                <SectionTitle>{t('Needs your approval')}</SectionTitle>
                {reqs.length ? (
                  <List>
                    {reqs.map((r) => {
                      const p = patientById(s, r.patientId)
                      return (
                        <ListRow
                          key={r.id}
                          icon={ClipboardCheck}
                          iconTone="warning"
                          to={`/approvals/${r.id}`}
                          title={`${t('Bed {n}', { n: bedNoOf(s, p) })} · ${p?.name ?? ''}`}
                          sub={`${t('{n} medicines', { n: r.lines.length })} · ${r.source === 'ai' ? t('AI read') : r.source === 'intern' ? t('Intern draft') : t('Nurse entered')} · ${fmtDateTime(r.createdAt)}`}
                        />
                      )
                    })}
                  </List>
                ) : (
                  <EmptyState art="docs" text={t('Nothing waiting for your approval.')} />
                )}
              </>
            )}

            <SectionTitle>{t('New results')}</SectionTitle>
            {results.length ? (
              <List>
                {results.map((p) => (
                  <ListRow key={p.id} icon={FileText} to={`/patients/${p.id}/reports`} title={`${t('Bed {n}', { n: bedNoOf(s, p) })} · ${p.name}`} sub={s.docs.find((d) => d.patientId === p.id)?.title} right={<StatusChip status="newResult" />} />
                ))}
              </List>
            ) : (
              <p className="text-body text-ink-700">{t('No new results.')}</p>
            )}

            {intern && (
              <>
                <SectionTitle>{t('Doses due on my patients')}</SectionTitle>
                <DoseChecklist doses={pendingDoses(s, mine)} />
              </>
            )}
          </section>

          <section>
            <SectionTitle>{t('Alerts on my patients')}</SectionTitle>
            {alerts.length ? (
              <List>
                {alerts.map((a) => (
                  <ListRow key={a.id} icon={a.kind === 'fall' ? Siren : FileText} iconTone={a.tier === 'normal' ? 'primary' : a.tier === 'high' ? 'warning' : 'danger'} to={`/alerts/${a.id}`} title={t(a.title, a.vars)} sub={fmtDateTime(a.at)} right={<StatusChip status={a.tier} />} />
                ))}
              </List>
            ) : (
              <p className="text-body text-ink-700">{t('No open alerts on your patients.')}</p>
            )}

            <SectionTitle>{t('My patients')}</SectionTitle>
            <Reveal as="ul" className="flex flex-col gap-2">
              {mine.map((p) => (
                <li key={p.id} data-reveal>
                  <Link to={`/patients/${p.id}`} className="card-link flex items-center gap-3 rounded-card border border-border-subtle bg-surface p-3">
                    <PatientPhoto p={p} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{p.name}</span>
                      <span className="block truncate text-small text-ink-700">{p.diagnosis}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-primary-700 tabular">
                      <BedDouble className="size-4" aria-hidden />
                      {bedNoOf(s, p)}
                    </span>
                  </Link>
                </li>
              ))}
            </Reveal>
          </section>
        </div>
      </Loadable>
    </Screen>
  )
}
