// G. Alerts: W41 Inbox, W43 Fall outcome, W44 Alert detail. (W42 Fall alarm is the global overlay.)
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Bell, BedDouble, CheckCircle2, ClipboardCheck, Eye, FileText, Footprints, Handshake, HeartPulse, Pill, RefreshCw, Siren, type LucideIcon } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { CountUp } from '../../components/art'
import { bedById, myAlerts, nameOf, orderOf, patientById, myPatients, pendingDoses } from '../../state/select'
import { recordFallOutcome } from '../../state/actions'
import { fmtDateTime, fmtTime } from '../../lib/format'
import { medLine, groupDoses } from '../../lib/clinical'
import { useFakeLoad } from '../../mock/api'
import type { Alert, AlertKind } from '../../mock/types'
import { Button, Card, Note, PageHeader, Radio, Screen, Tabs, Textarea, cx, SideFacts } from '../../components/ui'
import { SourceLabel, StatusChip } from '../../components/status'
import { PatientHeader, PatientFacts } from '../../components/patient'
import { EmptyState, Loadable } from '../../components/states'
import { useOpenSheet } from '../../components/DoseRow'

const ICON: Record<AlertKind, LucideIcon> = { fall: Siren, overdue: Pill, result: FileText, vital: HeartPulse, approval: ClipboardCheck, bed: BedDouble, urgency: Bell, handover: Handshake, shift: Bell, conflict: RefreshCw, stop: Pill }

const isOpen = (a: Alert) => !a.closedAt && !a.ackAt

// ---- W41 Alerts inbox: tier filter, open / acknowledged ----
export function AlertsInbox() {
  const t = useT()
  const { s, me, now } = useApp()
  const go = useNavigate()
  const [tab, setTab] = useState<'open' | 'done'>('open')
  const [tier, setTier] = useState<'all' | Alert['tier']>('all')
  const { state, retry } = useFakeLoad('alerts')
  const all = myAlerts(s, me)
  const openCount = (tier: Alert['tier']) => all.filter((a) => isOpen(a) && a.tier === tier).length
  const list = all.filter((a) => (tab === 'open' ? isOpen(a) : !isOpen(a)) && (tier === 'all' || a.tier === tier)).sort((a, b) => (tab === 'open' ? ['critical', 'high', 'normal'].indexOf(a.tier) - ['critical', 'high', 'normal'].indexOf(b.tier) : 0) || b.at.localeCompare(a.at))
  return (
    <Screen
      aside={
        <SideFacts
          title={t('Open now')}
          rows={[
            [t('Critical'), <CountUp value={openCount('critical')} />],
            [t('High'), <CountUp value={openCount('high')} />],
            [t('Normal'), <CountUp value={openCount('normal')} />],
            [t('Overdue doses on my patients'), <CountUp value={groupDoses(pendingDoses(s, myPatients(s, me)), now).overdue.length} />],
          ]}
        />
      }
    >
      <PageHeader title={t('Alerts')} back={false} />
      <Tabs label={t('Alert status')} value={tab} onChange={setTab} tabs={[{ value: 'open', label: `${t('Open alerts')} (${all.filter(isOpen).length})` }, { value: 'done', label: t('Acknowledged') }]} />
      <div role="group" aria-label={t('Tier')} className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
        {(['all', 'critical', 'high', 'normal'] as const).map((k) => (
          <button key={k} type="button" aria-pressed={tier === k} onClick={() => setTier(k)} className={cx('min-h-10 shrink-0 rounded-full border px-4 text-small font-semibold', tier === k ? 'border-primary-600 bg-primary-100 text-primary-700' : 'border-border-input bg-surface text-ink-700')}>
            {t({ all: 'All', critical: 'Critical', high: 'High', normal: 'Normal' }[k])}
          </button>
        ))}
      </div>
      <Loadable state={state} retry={retry}>
        {list.length ? (
          <ul className="mt-4 flex flex-col gap-2">
            {list.map((a) => {
              const Icon = ICON[a.kind]
              return (
                <li key={a.id}>
                  <button type="button" onClick={() => go(`/alerts/${a.id}`)} className={cx('card-link flex w-full items-start gap-3 rounded-card border bg-surface p-4 text-left', a.tier === 'critical' && isOpen(a) ? 'border-danger-border' : 'border-border-subtle')}>
                    <span className={cx('grid size-10 shrink-0 place-items-center rounded-full', a.tier === 'critical' ? 'bg-danger-bg text-danger-text' : a.tier === 'high' ? 'bg-warning-bg text-warning-text' : 'bg-primary-50 text-primary-600')}>
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{t(a.title, a.vars)}</span>
                      {a.body && <span className="block text-small text-ink-700">{t(a.body, a.vars)}</span>}
                      <SourceLabel className="mt-1">
                        {fmtDateTime(a.at)}
                        {a.ackBy && ` · ${a.kind === 'fall' ? t('{name} responded', { name: nameOf(s, a.goingBy ?? a.ackBy) }) : t('Acknowledged by {name}', { name: nameOf(s, a.ackBy) })}`}
                      </SourceLabel>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <StatusChip status={a.tier} />
                      {a.escalatedAt && <StatusChip status="escalated" />}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="mt-4">
            <EmptyState art="bell" text={tab === 'open' ? t('No open alerts. Critical alarms take over the screen when they happen.') : t('No acknowledged alerts yet.')} />
          </div>
        )}
      </Loadable>
    </Screen>
  )
}

// ---- W44 Alert detail ----
export function AlertDetail() {
  const t = useT()
  const { id } = useParams()
  const navTo = useNavigate()
  const open = useOpenSheet()
  const { s, me, write, toast } = useApp()
  const a = s.alerts.find((x) => x.id === id)
  if (!a)
    return (
      <Screen>
        <EmptyState art="bell" text={t('This alert was not found.')} />
      </Screen>
    )
  const p = patientById(s, a.patientId)
  const dose = s.doses.find((d) => d.id === a.doseId)
  const o = orderOf(s, dose)
  // opening a result later must not rewrite who acknowledged it first
  const ack = () => {
    if (a.ackAt) return
    write('Alert acknowledged', (d) => void Object.assign(d.alerts.find((x) => x.id === a.id)!, { ackBy: me!.id, ackAt: new Date().toISOString() }), { target: a.id })
    toast(t('Acknowledged'))
  }
  const conflict = s.conflicts.find((c) => c.doseId === a.doseId && !c.resolved)
  const action: Record<AlertKind, [string, () => void] | null> = {
    fall: !a.closedAt ? [t('Record outcome'), () => navTo(`/alerts/${a.id}/outcome`)] : null,
    overdue: dose?.status === 'due' ? [t('Give now'), () => open(`/doses/${dose.id}`)] : null,
    result: p ? [t('Open reports'), () => (ack(), navTo(`/patients/${p.id}/reports`))] : null,
    vital: p ? [t('Open vitals'), () => (ack(), navTo(`/patients/${p.id}/vitals`))] : null,
    approval: [t('Open approval queue'), () => navTo('/approvals')],
    bed: [t('Open bed board'), () => (ack(), navTo('/manager/beds'))],
    urgency: [t('Open queue'), () => (ack(), navTo('/manager/queue'))],
    handover: [t('Open handover'), () => navTo('/shift/handover')],
    shift: [t('Open my shifts'), () => (ack(), navTo('/shifts'))],
    conflict: conflict ? [t('Resolve conflict'), () => navTo(`/sync/conflicts/${conflict.id}`)] : null,
    stop: p ? [t('Open medications'), () => (ack(), navTo(`/patients/${p.id}/meds`))] : null,
  }
  const act = action[a.kind]
  return (
    <div>
      {p && <PatientHeader p={p} />}
      <Screen aside={p && <PatientFacts p={p} meds />} asideClass="top-52">
        <PageHeader title={t(a.title, a.vars)} sub={fmtDateTime(a.at)} action={<StatusChip status={a.tier} />} />
        {a.body && <p className="text-body">{t(a.body, a.vars)}</p>}
        {dose && o && (
          <Card className="mt-3">
            <p className="text-h3 font-semibold tabular">{medLine(o)}</p>
            <p className="text-body text-ink-700 tabular">
              {t('Due {time}', { time: fmtTime(dose.due) })} · <StatusChip status={dose.status === 'due' ? 'overdue' : dose.status} />
            </p>
          </Card>
        )}
        <div className="mt-4 flex flex-col gap-2">
          {act && (
            <Button big={a.kind === 'fall' || a.kind === 'overdue'} full onClick={act[1]}>
              {act[0]}
            </Button>
          )}
          {a.kind !== 'fall' && isOpen(a) && (
            <Button full variant="secondary" icon={CheckCircle2} onClick={ack}>
              {t('Acknowledge')}
            </Button>
          )}
          {a.kind === 'overdue' && dose?.status === 'due' && (
            <Button full variant="tertiary" to={`/doses/${dose.id}/overdue`}>
              {t('Give a reason instead')}
            </Button>
          )}
        </div>
        <Card className="mt-6">
          <h2 className="text-h3 font-semibold">{t('What has happened')}</h2>
          <ol className="mt-3">
            {(
              [
                { at: a.at, icon: Bell, tone: 'bg-danger-bg text-danger-text', title: t('Raised'), note: a.kind === 'fall' ? t('Detected by camera, sent to {name}', { name: a.to.filter((x) => x.startsWith('s-')).map((x) => nameOf(s, x)).join(', ') || t('assigned nurse') }) : '' },
                a.escalatedAt && { at: a.escalatedAt, icon: Siren, tone: 'bg-danger-bg text-danger-text', title: t('Escalated'), note: t('Escalated to all nurses, ward manager and duty doctor') },
                a.kind === 'fall'
                  ? { at: a.goingAt, icon: Footprints, tone: 'bg-primary-50 text-primary-700', title: a.goingAt ? t('{name} is going', { name: nameOf(s, a.goingBy) }) : t('Someone going'), note: '' }
                  : { at: a.ackAt, icon: Eye, tone: 'bg-primary-50 text-primary-700', title: t('Acknowledged'), note: a.ackBy ? nameOf(s, a.ackBy) : '' },
                { at: a.closedAt, icon: CheckCircle2, tone: 'bg-success-bg text-success-text', title: t('Done'), note: a.kind === 'fall' && a.closedAt ? t({ none: 'No injury', injury: 'Injury: doctor notified', false: 'False alarm' }[a.outcome ?? 'none']) : '' },
              ].filter(Boolean) as { at?: string; icon: LucideIcon; tone: string; title: string; note: string }[]
            ).map((e, i, list) => (
              <li key={e.title} className="relative flex gap-3 pb-4 last:pb-0">
                {i < list.length - 1 && <span aria-hidden className="absolute top-9 bottom-0 left-4 w-0.5 bg-border-subtle" />}
                <span className={cx('grid size-9 shrink-0 place-items-center rounded-full', e.at ? e.tone : 'border border-dashed border-border-input text-ink-500')}>
                  <e.icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className={cx('font-semibold', !e.at && 'text-ink-500')}>{e.title}</p>
                  <p className="text-small text-ink-700 tabular">
                    {e.at ? fmtTime(e.at) : t('Not yet')}
                    {e.note && ` · ${e.note}`}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          {a.outcomeNote && <p className="mt-3 text-small">“{a.outcomeNote}”</p>}
          {a.bedId && <p className="mt-2 text-small text-ink-700">{t('Bed {n}', { n: bedById(s, a.bedId)?.number ?? '' })}</p>}
        </Card>
      </Screen>
    </div>
  )
}

// ---- W43 Fall outcome → incident log ----
export function FallOutcome() {
  const t = useT()
  const { id } = useParams()
  const [q] = useSearchParams()
  const nav = useNavigate()
  const { s, me, write, toast } = useApp()
  const a = s.alerts.find((x) => x.id === id && x.kind === 'fall')
  const [outcome, setOutcome] = useState<'none' | 'injury' | 'false' | ''>(q.get('o') === 'false' ? 'false' : '')
  const [note, setNote] = useState('')
  if (!a)
    return (
      <Screen>
        <EmptyState art="bell" text={t('This fall alert was not found.')} />
      </Screen>
    )
  const p = patientById(s, a.patientId)
  if (a.closedAt)
    return (
      <div>
        {p && <PatientHeader p={p} />}
        <Screen>
          <PageHeader title={t('Fall outcome')} />
          <Note tone="success" icon={CheckCircle2}>
            {t('Recorded by {name}, {time}: {outcome}', { name: nameOf(s, a.goingBy), time: fmtDateTime(a.closedAt), outcome: t({ none: 'No injury', injury: 'Injury: doctor notified', false: 'False alarm' }[a.outcome ?? 'none']) })}
          </Note>
        </Screen>
      </div>
    )
  return (
    <div>
      {p && <PatientHeader p={p} />}
      <Screen aside={p && <PatientFacts p={p} />} asideClass="top-52">
        <PageHeader title={t('Fall outcome')} sub={`${t(a.title, a.vars)} · ${fmtTime(a.at)}`} />
        <Radio
          name="outcome"
          legend={t('What happened?')}
          value={outcome}
          onChange={(v) => setOutcome(v as typeof outcome)}
          options={[
            { value: 'none', label: t('No injury') },
            { value: 'injury', label: t('Injury'), desc: t('The attending and duty doctor are notified now') },
            { value: 'false', label: t('False alarm'), desc: t('No fall happened') },
          ]}
        />
        <Textarea className="mt-4" label={t('Notes')} value={note} onChange={(e) => setNote(e.target.value)} hint={outcome === 'injury' ? t('Required. Describe the injury.') : t('Optional. Goes to the incident log.')} />
        <Button
          full
          className="mt-6"
          variant={outcome === 'injury' ? 'destructive' : 'primary'}
          disabled={!outcome || (outcome === 'injury' && !note.trim())}
          onClick={() => {
            write('Fall outcome recorded', (d) => recordFallOutcome(d, a.id, outcome as 'none' | 'injury' | 'false', note.trim(), me!.id, Date.now()), { target: a.id })
            toast(outcome === 'injury' ? t('Saved to incident log. Doctor notified.') : t('Saved to incident log'))
            nav('/alerts', { replace: true })
          }}
        >
          {outcome === 'injury' ? t('Save and notify doctor') : t('Save outcome')}
        </Button>
      </Screen>
    </div>
  )
}
