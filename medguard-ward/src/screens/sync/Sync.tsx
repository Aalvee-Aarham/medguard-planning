// L. Sync: W59 Sync status, W60 Resolve conflict. Conflicts are never overwritten silently.
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2, CloudOff, RefreshCw, ServerOff, WifiOff } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { nameOf, orderOf, patientById } from '../../state/select'
import { medLine } from '../../lib/clinical'
import { fmtDateTime } from '../../lib/format'
import type { ConflictVersion } from '../../mock/types'
import { Button, Card, List, ListRow, Note, PageHeader, Screen, SectionTitle, Textarea, cx, SideFacts } from '../../components/ui'
import { StatusChip } from '../../components/status'
import { PatientHeader } from '../../components/patient'
import { EmptyState } from '../../components/states'

export function SyncStatus() {
  const t = useT()
  const { s, me, online, connected } = useApp()
  const open = s.conflicts.filter((c) => !c.resolved)
  const done = s.conflicts.filter((c) => c.resolved)
  return (
    <Screen
      rise
      aside={
        <SideFacts
          title={t('This device')}
          rows={[
            [t('Hospital code'), s.device.code ?? '—'],
            [t('Use'), s.device.kind === 'shared' ? t('Shared') : t('Personal')],
            [t('Signed in'), me?.name],
          ]}
        >
          <p className="mt-2 text-small text-ink-700">{t('Keep working. Every action is saved on this device and sent when the server answers again.')}</p>
        </SideFacts>
      }
    >
      <PageHeader title={t('Sync status')} />
      <Card className="flex items-center gap-3">
        {connected ? <CheckCircle2 className="size-8 text-success-text" aria-hidden /> : online ? <ServerOff className="size-8 text-warning-text" aria-hidden /> : <WifiOff className="size-8 text-warning-text" aria-hidden />}
        <div className="flex-1">
          <p className="text-h3 font-semibold">{connected ? t('Connected to the hospital server') : online ? t('Hospital server unreachable') : t('Offline')}</p>
          <p className="text-small text-ink-700">{t('Last synced {time}', { time: fmtDateTime(s.lastSynced) })}</p>
        </div>
        <StatusChip status={s.pending.length ? 'waiting' : 'synced'} />
      </Card>
      {!connected && <Note tone="info" className="mt-3">{t('Keep working. Every action is saved on this device and sent when the server answers again.')}</Note>}

      <SectionTitle>{t('Actions waiting ({n})', { n: s.pending.length })}</SectionTitle>
      {s.pending.length ? (
        <List>
          {s.pending.map((p) => (
            <ListRow key={p.id} icon={CloudOff} iconTone="warning" title={t(p.label)} sub={`${nameOf(s, p.by)} · ${fmtDateTime(p.at)}`} />
          ))}
        </List>
      ) : (
        <p className="text-body text-ink-700">{t('Nothing waiting. Everything on this device is on the server.')}</p>
      )}

      <SectionTitle>{t('Conflicts')}</SectionTitle>
      {open.length ? (
        <List>
          {open.map((c) => {
            const d = s.doses.find((x) => x.id === c.doseId)
            const p = patientById(s, d?.patientId)
            return <ListRow key={c.id} icon={RefreshCw} iconTone="warning" to={`/sync/conflicts/${c.id}`} title={t('Dose marked by two people')} sub={`${p?.name ?? ''} · ${orderOf(s, d) ? medLine(orderOf(s, d)!) : ''}`} right={<StatusChip status="pending" label={t('Resolve')} />} />
          })}
        </List>
      ) : (
        <p className="text-body text-ink-700">{t('No conflicts.')}</p>
      )}
      {done.length > 0 && (
        <List className="mt-3">
          {done.map((c) => (
            <ListRow key={c.id} icon={CheckCircle2} iconTone="success" title={t('Resolved by {name}', { name: nameOf(s, c.resolved!.by) })} sub={`${fmtDateTime(c.resolved!.at)} · ${c.resolved!.reason}`} />
          ))}
        </List>
      )}
    </Screen>
  )
}

function Version({ title, v, other, chosen, onChoose }: { title: string; v: ConflictVersion; other: ConflictVersion; chosen: boolean; onChoose: () => void }) {
  const t = useT()
  const { s } = useApp()
  // what differs between the two records is marked
  const differs = (a: unknown, b: unknown) => cx(a !== b && 'rounded border border-dashed border-warning-border bg-warning-bg px-1')
  return (
    <button type="button" role="radio" aria-checked={chosen} onClick={onChoose} className={cx('flex flex-col gap-2 rounded-card border bg-surface p-4 text-left', chosen ? 'border-2 border-primary-600 bg-primary-50' : 'border-border-subtle')}>
      <p className="text-small font-semibold text-ink-700">{title}</p>
      <span className={cx('self-start', differs(v.status, other.status))}>
        <StatusChip status={v.status} />
      </span>
      <p className={cx('self-start text-body font-semibold', differs(v.by, other.by))}>{nameOf(s, v.by)}</p>
      <p className={cx('self-start text-small text-ink-700 tabular', differs(fmtDateTime(v.at), fmtDateTime(other.at)))}>{fmtDateTime(v.at)}</p>
      <span className="mt-auto text-small font-semibold text-primary-700">{chosen ? t('This one will stay') : t('Choose this record')}</span>
    </button>
  )
}

export function ResolveConflict() {
  const t = useT()
  const { id } = useParams()
  const nav = useNavigate()
  const { s, me, write, toast } = useApp()
  const [choice, setChoice] = useState<'local' | 'server' | ''>('')
  const [reason, setReason] = useState('')
  const c = s.conflicts.find((x) => x.id === id)
  const dose = s.doses.find((x) => x.id === c?.doseId)
  const o = orderOf(s, dose)
  const p = patientById(s, dose?.patientId)
  if (!c || !dose || !o || !p)
    return (
      <Screen>
        <EmptyState art="docs" text={t('This conflict was not found.')} />
      </Screen>
    )
  return (
    <div>
      <PatientHeader p={p} />
      <Screen>
        <PageHeader title={t('Resolve conflict')} sub={t('The same dose was recorded twice. Choose which record stands. Nothing changes until you do.')} />
        <Card className="mb-4">
          <p className="text-h3 font-semibold tabular">{medLine(o)}</p>
          <p className="text-small text-ink-700 tabular">{t('Due {time}', { time: fmtDateTime(dose.due) })}</p>
        </Card>
        {c.resolved ? (
          <Note tone="success" icon={CheckCircle2}>
            {t('Resolved by {name}, {time}: {reason}', { name: nameOf(s, c.resolved.by), time: fmtDateTime(c.resolved.at), reason: c.resolved.reason })}
          </Note>
        ) : (
          <>
            <ul className="mb-3 flex flex-col gap-1 text-body">
              {[c.local, c.server].map((v, i) => (
                <li key={i}>
                  {t('{name} recorded “{status}” at {time}.', { name: nameOf(s, v.by), status: t({ given: 'Given', late: 'Given late', notGiven: 'Not given', held: 'Held', missed: 'Missed', due: 'Due now' }[v.status]), time: fmtDateTime(v.at) })}
                </li>
              ))}
            </ul>
            <div role="radiogroup" aria-label={t('Versions')} className="grid grid-cols-2 gap-3">
              <Version title={t('On this device')} v={c.local} other={c.server} chosen={choice === 'local'} onChoose={() => setChoice('local')} />
              <Version title={t('On the server')} v={c.server} other={c.local} chosen={choice === 'server'} onChoose={() => setChoice('server')} />
            </div>
            <Note tone="warning" className="mt-4">{t('Check with both people before choosing. Only one dose should be recorded.')}</Note>
            <Textarea className="mt-4" label={t('Reason')} value={reason} onChange={(e) => setReason(e.target.value)} hint={t('Required')} />
            <Button
              full
              className="mt-6"
              disabled={!choice || !reason.trim()}
              onClick={() => {
                const v = choice === 'local' ? c.local : c.server
                write('Sync conflict resolved', (d) => {
                  Object.assign(d.doses.find((x) => x.id === dose.id)!, { status: v.status, by: v.by, at: v.at })
                  d.conflicts.find((x) => x.id === c.id)!.resolved = { choice: choice as 'local' | 'server', reason: reason.trim(), by: me!.id, at: new Date().toISOString() }
                  for (const a of d.alerts) if (a.kind === 'conflict' && a.doseId === dose.id) a.closedAt = new Date().toISOString()
                }, { target: c.id })
                toast(t('Conflict resolved'))
                nav('/sync', { replace: true })
              }}
            >
              {t('Keep this record')}
            </Button>
          </>
        )}
      </Screen>
    </div>
  )
}
