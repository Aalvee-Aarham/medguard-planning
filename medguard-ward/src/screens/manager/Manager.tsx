// K. Ward manager on phone: W55 Overview, W56 Bed board, W57 Queue, W58 Approve shift plan (+ swap requests)
import { useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, BedDouble, CalendarDays, CheckCircle2, ClipboardCheck, ListOrdered, Plus, Siren, Users, XCircle } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { approvalRequests, assignedNurseName, nameOf, patientById, ward } from '../../state/select'
import { SHIFT_LABEL, shiftKindAt } from '../../lib/clinical'
import { dur, fmtDate, weekday, ymd } from '../../lib/format'
import { useFakeLoad } from '../../mock/api'
import { uid } from '../../mock/seed'
import type { QueueEntry, ShiftKind, Swap } from '../../mock/types'
import { Button, Card, Input, Note, PageHeader, Screen, SectionTitle, Select, cx } from '../../components/ui'
import { StatusChip } from '../../components/status'
import { ConfirmDialog, Sheet } from '../../components/overlays'
import { EmptyState, Loadable, Skeleton } from '../../components/states'
import { CountUp } from '../../components/art'
import { Reveal, useTilt } from '../../components/fx'

const PRIO = ['emergency', 'urgent', 'routine'] as const
export const rankQueue = (q: QueueEntry[]) => [...q].sort((a, b) => PRIO.indexOf(a.priority) - PRIO.indexOf(b.priority) || a.addedAt.localeCompare(b.addedAt))

function Stat({ label, value, tone, to }: { label: string; value: number; tone: string; to: string }) {
  return (
    <Link to={to} data-reveal className="card-link rounded-card border border-border-subtle bg-surface p-4">
      <p className={cx('text-display font-bold tabular', tone)}>
        <CountUp value={value} />
      </p>
      <p className="text-small font-semibold text-ink-700">{label}</p>
    </Link>
  )
}

// ---- W55 Ward overview ----
export function WardOverview() {
  const t = useT()
  const { s, me, now, can } = useApp()
  const { state, retry } = useFakeLoad('overview')
  const beds = s.beds.filter((b) => b.wardId === s.session.wardId)
  const free = beds.filter((b) => b.status === 'ready').length
  const cleaning = beds.filter((b) => b.status === 'cleaning').length
  const open = s.alerts.filter((a) => !a.closedAt && !a.ackAt && (a.to.includes('manager') || a.escalatedAt || a.tier !== 'normal')).length
  const kind = shiftKindAt(new Date(now))
  const day = new Date(now)
  if (day.getHours() < 8) day.setDate(day.getDate() - 1)
  const onDuty = s.shifts.filter((x) => x.date === ymd(day) && x.kind === kind && x.published).map((x) => s.staff.find((y) => y.id === x.staffId)!).filter(Boolean)
  const urgent = s.queue.filter((q) => q.urgency?.status === 'pending').length
  const swaps = s.swaps.filter((w) => w.status === 'pending').length
  const unpublished = s.shifts.some((x) => !x.published)
  const reqs = approvalRequests(s).length
  return (
    <Screen wide>
      <PageHeader title={t('Ward overview')} sub={`${ward(s).name} · ${t('Hello, {name}', { name: me?.short ?? '' })}`} back={false} />
      <Loadable state={state} retry={retry} skeleton={<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>}>
        <Reveal className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label={t('Free beds')} value={free} tone="text-success-text" to="/manager/beds" />
          <Stat label={t('Open alerts')} value={open} tone={open ? 'text-warning-text' : 'text-ink-900'} to="/alerts" />
          <Stat label={t('Staff on duty')} value={onDuty.length} tone="text-primary-700" to="/manager/shift-plan" />
          <Stat label={t('Waiting in queue')} value={s.queue.length} tone="text-ink-900" to="/manager/queue" />
        </Reveal>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {[
            { to: '/manager/beds', icon: BedDouble, title: 'Bed board', sub: t('{n} being cleaned', { n: cleaning }), badge: cleaning },
            { to: '/manager/shift-plan', icon: CalendarDays, title: 'Shift plan', sub: unpublished ? t('Next week not published · {n} swap requests', { n: swaps }) : t('{n} swap requests', { n: swaps }), badge: swaps + (unpublished ? 1 : 0) },
            { to: '/manager/queue', icon: ListOrdered, title: 'Queue', sub: t('{n} urgency requests to review', { n: urgent }), badge: urgent },
            ...(can('approve') ? [{ to: '/approvals', icon: ClipboardCheck, title: 'Approvals', sub: t('{n} medicine lists waiting', { n: reqs }), badge: reqs }] : []),
          ].map((c) => (
            <Card key={c.to} to={c.to} className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-full bg-primary-50 text-primary-600">
                <c.icon className="size-6" aria-hidden />
              </span>
              <span className="flex-1">
                <span className="block text-h3 font-semibold">{t(c.title)}</span>
                <span className="block text-small text-ink-700">{c.sub}</span>
              </span>
              {c.badge > 0 && <span className="grid h-7 min-w-7 place-items-center rounded-full bg-danger-text px-2 text-small font-bold text-white tabular">{c.badge}</span>}
            </Card>
          ))}
        </div>
        <SectionTitle>{t('On duty now')}</SectionTitle>
        <Card>
          <ul className="flex flex-col gap-2">
            {onDuty.map((x) => (
              <li key={x.id} className="flex items-center gap-2">
                <Users className="size-4 text-primary-600" aria-hidden />
                <span className="flex-1 font-semibold">{x.short}</span>
                <span className="text-small text-ink-700 tabular">{x.beds?.length ? t('Beds {list}', { list: x.beds.join(', ') }) : t('Whole ward')}</span>
              </li>
            ))}
            {!onDuty.length && <li className="text-ink-700">{t('No published shift for now.')}</li>}
          </ul>
          <p className="mt-2 text-caption text-ink-700">{t(SHIFT_LABEL[kind])}</p>
        </Card>
      </Loadable>
    </Screen>
  )
}

function BedTile({ bedId, idx, focus, onKey }: { bedId: string; idx: number; focus: number; onKey: (e: KeyboardEvent, i: number) => void }) {
  const t = useT()
  const { s, now } = useApp()
  const ref = useTilt<HTMLDivElement>(4)
  const b = s.beds.find((x) => x.id === bedId)!
  const p = patientById(s, b.patientId)
  return (
    <div
      ref={ref}
      role="gridcell"
      tabIndex={idx === focus ? 0 : -1}
      data-idx={idx}
      onKeyDown={(e) => onKey(e, idx)}
      aria-label={`${t('Bed {n}', { n: b.number })}: ${t({ occupied: 'Occupied', ready: 'Ready', cleaning: 'Cleaning', out: 'Out of service' }[b.status])}${p ? `, ${p.name}` : ''}`}
      className={cx('tilt flex min-h-32 flex-col gap-2 rounded-card border bg-surface p-3 focus-visible:outline-2', b.status === 'ready' ? 'border-success-border' : b.status === 'cleaning' ? 'border-warning-border' : 'border-border-subtle')}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-h2 font-bold tabular">{b.number}</span>
        <StatusChip status={b.status} />
      </div>
      {p ? (
        <Link to={`/patients/${p.id}`} tabIndex={-1} className="font-semibold hover:underline">
          {p.name}
          <span className="block text-caption font-normal text-ink-700 tabular">{t('Day {n}', { n: Math.max(1, Math.round((now - new Date(p.admittedAt).getTime()) / 86400000)) })} · {assignedNurseName(s, b.number)}</span>
        </Link>
      ) : (
        <span className="text-small text-ink-700">{b.status === 'cleaning' ? t('Being cleaned') : t('Empty')}</span>
      )}
    </div>
  )
}

// ---- W56 Bed board: statuses; Mark ready (manager). Nurses see it read-only as "Beds". Arrow keys move between beds. ----
export function BedBoard() {
  const t = useT()
  const { s, can, write, toast } = useApp()
  const grid = useRef<HTMLDivElement>(null)
  const [focus, setFocus] = useState(0)
  const beds = s.beds.filter((b) => b.wardId === s.session.wardId)
  const manager = can('manager')
  const next = rankQueue(s.queue)[0]
  const onKey = (e: KeyboardEvent, i: number) => {
    const cols = Math.round((grid.current?.clientWidth ?? 600) / 180) || 2
    const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols, Home: -i, End: beds.length - 1 - i }[e.key]
    if (delta == null) return
    e.preventDefault()
    const n = Math.max(0, Math.min(beds.length - 1, i + delta))
    setFocus(n)
    grid.current?.querySelector<HTMLElement>(`[data-idx="${n}"]`)?.focus()
  }
  return (
    <Screen wide>
      <PageHeader title={t('Bed board')} sub={manager ? t('Use arrow keys to move between beds.') : t('Read only. The ward manager marks beds ready.')} back={false} />
      <div ref={grid} role="grid" aria-label={t('Beds')} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {beds.map((b, i) => (
          <div key={b.id} className="flex flex-col gap-2">
            <BedTile bedId={b.id} idx={i} focus={focus} onKey={onKey} />
            {manager && b.status === 'cleaning' && (
              <Button
                variant="secondary"
                icon={CheckCircle2}
                onClick={() => {
                  write('Bed marked ready', (d) => void (d.beds.find((x) => x.id === b.id)!.status = 'ready'), { target: b.id })
                  toast(next ? t('Bed {n} ready. Next in queue: {name}', { n: b.number, name: next.name }) : t('Bed {n} ready', { n: b.number }))
                }}
              >
                {t('Mark ready')}
              </Button>
            )}
          </div>
        ))}
      </div>
    </Screen>
  )
}

// ---- W57 Queue: ranked waiting list; add patient; review urgency requests ----
export function Queue() {
  const t = useT()
  const { s, me, can, write, toast, now } = useApp()
  const { state, retry } = useFakeLoad('queue')
  const [add, setAdd] = useState(false)
  const [nw, setNw] = useState({ name: '', age: '', sex: 'F' as 'F' | 'M', reason: '', priority: 'routine' as QueueEntry['priority'] })
  const [decline, setDecline] = useState<QueueEntry | null>(null)
  const [prio, setPrio] = useState<{ q: QueueEntry; to: QueueEntry['priority'] } | null>(null)
  const list = rankQueue(s.queue)
  const setPriority = can('queuePriority')
  return (
    <Screen>
      <PageHeader
        title={t('Queue')}
        sub={t('{ward} · ranked by priority, then time waiting', { ward: ward(s).name })}
        back={false}
        action={can('queueAdd') && <Button icon={Plus} onClick={() => setAdd(true)}>{t('Add')}</Button>}
      />
      <Loadable state={state} retry={retry}>
        {!list.length ? (
          <EmptyState art="people" text={t('No one is waiting for a bed.')} />
        ) : (
          <ol className="flex flex-col gap-3">
            {list.map((q, i) => (
              <li key={q.id} className="rounded-card border border-border-subtle bg-surface p-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-50 text-h3 font-bold text-primary-700 tabular">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-h3 font-semibold">{q.name}</p>
                    <p className="text-small text-ink-700 tabular">
                      {q.age} {q.sex === 'F' ? t('F') : t('M')} · {q.reason}
                    </p>
                    <p className="text-small text-ink-700 tabular">
                      {t('Waiting {d}', { d: dur(now - new Date(q.addedAt).getTime()) })} · {t('Added by {name}', { name: nameOf(s, q.addedBy) })}
                    </p>
                  </div>
                  <StatusChip status={q.priority} />
                </div>
                {q.urgency && (
                  <div className={cx('mt-3 rounded-control border p-3', q.urgency.status === 'pending' ? 'border-warning-border bg-warning-bg' : 'border-border-subtle bg-page')}>
                    <p className="flex items-center gap-2 font-semibold">
                      <Siren className="size-4" aria-hidden />
                      {t('Urgency request from the patient’s app')}
                      <StatusChip status={q.urgency.status === 'raised' ? 'approved' : q.urgency.status} className="ml-auto" />
                    </p>
                    <p className="mt-1 text-body">“{q.urgency.reason}”</p>
                    {q.urgency.decisionReason && <p className="mt-1 text-small text-ink-700">{t('Reason')}: {q.urgency.decisionReason}</p>}
                    {q.urgency.status === 'pending' && setPriority && (
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <Button variant="secondary" icon={XCircle} onClick={() => setDecline(q)}>
                          {t('Decline')}
                        </Button>
                        <Button icon={ArrowUp} onClick={() => setPrio({ q, to: q.priority === 'routine' ? 'urgent' : 'emergency' })}>
                          {t('Raise priority')}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
                {setPriority && (
                  <Select className="mt-3" label={t('Priority')} value={q.priority} onChange={(e) => setPrio({ q, to: e.target.value as QueueEntry['priority'] })}>
                    {PRIO.map((p) => (
                      <option key={p} value={p}>
                        {t({ emergency: 'Emergency', urgent: 'Urgent', routine: 'Routine' }[p])}
                      </option>
                    ))}
                  </Select>
                )}
              </li>
            ))}
          </ol>
        )}
      </Loadable>
      <Sheet
        open={add}
        onClose={() => setAdd(false)}
        title={t('Add to queue')}
        footer={
          <Button
            full
            disabled={!nw.name.trim() || !nw.age || !nw.reason.trim()}
            onClick={() => {
              write('Added to queue', (d) => void d.queue.push({ id: uid('q'), name: nw.name.trim(), age: Number(nw.age), sex: nw.sex, reason: nw.reason.trim(), priority: nw.priority, addedAt: new Date().toISOString(), addedBy: me!.id }), { target: nw.name })
              toast(t('Added to the queue'))
              setAdd(false)
              setNw({ name: '', age: '', sex: 'F', reason: '', priority: 'routine' })
            }}
          >
            {t('Add to queue')}
          </Button>
        }
      >
        <div className="flex flex-col gap-3">
          <Note tone="info">{t('Scan the patient’s QR at the desk, or type their details.')}</Note>
          <Input label={t('Full name')} value={nw.name} onChange={(e) => setNw({ ...nw, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label={t('Age')} inputMode="numeric" value={nw.age} onChange={(e) => setNw({ ...nw, age: e.target.value.replace(/\D/g, '') })} />
            <Select label={t('Sex')} value={nw.sex} onChange={(e) => setNw({ ...nw, sex: e.target.value as 'F' | 'M' })}>
              <option value="F">{t('Female')}</option>
              <option value="M">{t('Male')}</option>
            </Select>
          </div>
          <Input label={t('Reason')} value={nw.reason} onChange={(e) => setNw({ ...nw, reason: e.target.value })} />
          {setPriority && (
            <Select label={t('Priority')} value={nw.priority} onChange={(e) => setNw({ ...nw, priority: e.target.value as QueueEntry['priority'] })}>
              {PRIO.map((p) => (
                <option key={p} value={p}>
                  {t({ emergency: 'Emergency', urgent: 'Urgent', routine: 'Routine' }[p])}
                </option>
              ))}
            </Select>
          )}
        </div>
      </Sheet>
      <ConfirmDialog
        open={!!decline}
        onClose={() => setDecline(null)}
        title={t('Decline the urgency request?')}
        body={t('The patient and caregivers see your reason in their app.')}
        confirmLabel={t('Decline')}
        reason={t('Reason')}
        reasonRequired
        onConfirm={(r) => {
          if (!decline) return
          write('Urgency request declined', (d) => void Object.assign(d.queue.find((x) => x.id === decline.id)!.urgency!, { status: 'declined', decisionReason: r }), { target: decline.id })
          for (const a of s.alerts.filter((a) => a.kind === 'urgency' && !a.closedAt)) write('Alert closed', (d) => void (d.alerts.find((x) => x.id === a.id)!.closedAt = new Date().toISOString()))
          toast(t('Declined. The patient is told.'))
        }}
      />
      {/* Override queue = dangerous: confirm + reason */}
      <ConfirmDialog
        open={!!prio}
        onClose={() => setPrio(null)}
        title={prio ? t('Change priority to {p}?', { p: t({ emergency: 'Emergency', urgent: 'Urgent', routine: 'Routine' }[prio.to]) }) : ''}
        body={t('This changes the order of the queue. It is logged with your name.')}
        confirmLabel={t('Change priority')}
        reason={t('Reason')}
        reasonRequired
        onConfirm={(r) => {
          if (!prio) return
          write('Queue priority changed', (d) => {
            const q = d.queue.find((x) => x.id === prio.q.id)!
            q.priority = prio.to
            if (q.urgency?.status === 'pending') Object.assign(q.urgency, { status: 'raised', decisionReason: r })
            for (const a of d.alerts) if (a.kind === 'urgency' && !a.closedAt && a.vars?.name === q.name) a.closedAt = new Date().toISOString()
          }, { target: prio.q.id })
          toast(t('Priority changed'))
        }}
      />
    </Screen>
  )
}

// ---- W58 Approve shift plan: review + publish · swap requests ----
export function ShiftPlan() {
  const t = useT()
  const { s, me, write, toast } = useApp()
  const [publish, setPublish] = useState(false)
  const [decline, setDecline] = useState<Swap | null>(null)
  const draft = s.shifts.filter((x) => !x.published)
  const dates = [...new Set(draft.map((x) => x.date))].sort()
  const kinds: ShiftKind[] = ['morning', 'evening', 'night']
  const gaps = dates.flatMap((d) => kinds.filter((k) => !draft.some((x) => x.date === d && x.kind === k)).map((k) => `${fmtDate(d + 'T12:00:00')} ${t(SHIFT_LABEL[k])}`))
  const swaps = s.swaps.filter((w) => w.status === 'pending')
  return (
    <Screen wide>
      <PageHeader title={t('Shift plan')} back={false} />
      <SectionTitle>{t('Swap requests')}</SectionTitle>
      {swaps.length ? (
        <ul className="flex flex-col gap-2">
          {swaps.map((w) => {
            const sh = s.shifts.find((x) => x.id === w.shiftId)
            return (
              <li key={w.id} className="rounded-card border border-border-subtle bg-surface p-4">
                <p className="font-semibold">
                  {nameOf(s, w.from)} → {nameOf(s, w.to)}
                </p>
                <p className="text-small text-ink-700 tabular">{sh && `${fmtDate(sh.date + 'T12:00:00')} · ${t(SHIFT_LABEL[sh.kind])}`}</p>
                <p className="mt-1 text-body">“{w.reason}”</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button variant="secondary" icon={XCircle} onClick={() => setDecline(w)}>
                    {t('Decline')}
                  </Button>
                  <Button
                    icon={CheckCircle2}
                    onClick={() => {
                      write('Swap approved', (d) => {
                        Object.assign(d.swaps.find((x) => x.id === w.id)!, { status: 'approved', decidedBy: me!.id })
                        d.shifts.find((x) => x.id === w.shiftId)!.staffId = w.to
                        d.alerts.unshift({ id: uid('a'), tier: 'normal', kind: 'shift', title: 'Swap approved', body: 'Check My shifts.', at: new Date().toISOString(), to: [w.from, w.to] })
                      }, { target: w.id })
                      toast(t('Swap approved'))
                    }}
                  >
                    {t('Approve')}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-body text-ink-700">{t('No swap requests waiting.')}</p>
      )}

      <SectionTitle>{t('Next week (proposed)')}</SectionTitle>
      {!dates.length ? (
        <Note tone="success" icon={CheckCircle2}>{t('All shifts are published.')}</Note>
      ) : (
        <>
          {gaps.length > 0 && <Note tone="warning" className="mb-3">{t('No nurse on: {list}', { list: gaps.join(', ') })}</Note>}
          <div className="overflow-x-auto rounded-card border border-border-subtle bg-surface">
            <table className="w-full min-w-[560px] text-left text-small">
              <thead className="bg-page text-ink-700">
                <tr>
                  <th className="px-3 py-2 font-semibold">{t('Day')}</th>
                  {kinds.map((k) => (
                    <th key={k} className="px-3 py-2 font-semibold">
                      {t(SHIFT_LABEL[k])}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dates.map((d) => (
                  <tr key={d} className="border-t border-border-subtle">
                    <td className="px-3 py-2 font-semibold tabular">
                      {weekday(d + 'T12:00:00')} {Number(d.slice(8))}
                    </td>
                    {kinds.map((k) => {
                      const who = draft.filter((x) => x.date === d && x.kind === k).map((x) => nameOf(s, x.staffId).replace(/^(Nurse|Sister) /, ''))
                      return (
                        <td key={k} className={cx('px-3 py-2', !who.length && 'bg-warning-bg font-semibold text-warning-text')}>
                          {who.join(', ') || t('Gap')}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button full className="mt-4" onClick={() => setPublish(true)}>
            {t('Publish plan')}
          </Button>
        </>
      )}
      <ConfirmDialog
        open={publish}
        onClose={() => setPublish(false)}
        title={t('Publish next week’s plan?')}
        body={gaps.length ? t('There are {n} gaps. Nurses see the plan in My shifts as soon as it is published.', { n: gaps.length }) : t('Nurses see the plan in My shifts as soon as it is published.')}
        confirmLabel={t('Publish plan')}
        onConfirm={() => {
          write('Shift plan published', (d) => {
            for (const x of d.shifts) x.published = true
            d.alerts.unshift({ id: uid('a'), tier: 'normal', kind: 'shift', title: 'Shift plan published', body: 'Check My shifts.', at: new Date().toISOString(), to: ['staffNurse', 'seniorNurse'] })
          })
          toast(t('Plan published. Nurses are told.'))
        }}
      />
      <ConfirmDialog
        open={!!decline}
        onClose={() => setDecline(null)}
        title={t('Decline this swap?')}
        body={t('Both nurses see your reason.')}
        confirmLabel={t('Decline')}
        reason={t('Reason')}
        reasonRequired
        onConfirm={(r) => {
          if (!decline) return
          write('Swap declined', (d) => void Object.assign(d.swaps.find((x) => x.id === decline.id)!, { status: 'declined', decidedBy: me!.id, decisionReason: r }), { target: decline.id })
          toast(t('Swap declined'))
        }}
      />
    </Screen>
  )
}
