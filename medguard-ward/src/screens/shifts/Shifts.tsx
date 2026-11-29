// J. Shifts: W51 Start shift, W52 Handover, W53 My shifts, W54 Swap request
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeftRight, CalendarDays, CheckCircle2, Handshake, PlayCircle, Send } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { bedNoOf, myAlerts, myPatients, nameOf, pendingDoses, ward } from '../../state/select'
import { groupDoses, nextKind, shiftEnd, shiftKindAt, SHIFT_HOURS, SHIFT_LABEL } from '../../lib/clinical'
import { fmtDate, fmtDateTime, hm12, weekday, ymd } from '../../lib/format'
import { uid } from '../../mock/seed'
import type { ShiftKind } from '../../mock/types'
import { Button, Card, List, ListRow, Note, PageHeader, Screen, SectionTitle, Select, Textarea, cx } from '../../components/ui'
import { StatusChip } from '../../components/status'
import { EmptyState } from '../../components/states'
import { DoseRow } from '../../components/DoseRow'

const hours = (k: ShiftKind) => `${hm12(SHIFT_HOURS[k][0] % 24, 0)} – ${hm12(SHIFT_HOURS[k][1] % 24, 0)}`

// ---- W51 Start shift: confirm ward + assigned beds ----
export function StartShift() {
  const t = useT()
  const nav = useNavigate()
  const { s, me, now, mutate, write, toast } = useApp()
  if (!me) return null
  const kind = shiftKindAt(new Date(now))
  const mine = myPatients(s, me)
  return (
    <Screen>
      <PageHeader title={t('Start shift')} />
      <Card>
        <p className="text-small font-semibold text-ink-700">{t('Ward')}</p>
        <p className="text-h3 font-semibold">{ward(s).name}</p>
        <p className="mt-2 text-small font-semibold text-ink-700">{t('Shift')}</p>
        <p className="text-body font-semibold tabular">
          {t(SHIFT_LABEL[kind])} · {hours(kind)} · {t('ends {time}', { time: hm12(shiftEnd(new Date(now)).getHours(), 0) })}
        </p>
      </Card>
      <SectionTitle>{me.beds?.length ? t('Your beds') : t('Whole ward')}</SectionTitle>
      <List>
        {mine.map((p) => (
          <ListRow key={p.id} title={`${t('Bed {n}', { n: bedNoOf(s, p) })} · ${p.name}`} sub={p.diagnosis} right={p.fallRisk === 'high' ? <StatusChip status="fallHigh" /> : undefined} />
        ))}
      </List>
      <p className="mt-3 text-small text-ink-700">{t('Wrong beds? Ask the senior nurse or ward manager to change your assignment.')}</p>
      <Button
        full
        big
        icon={PlayCircle}
        className="mt-6"
        onClick={() => {
          mutate((d) => void (d.session.shiftStarted[me.id] = true))
          write('Shift started', () => {}, { target: me.id })
          toast(t('Shift started'))
          nav('/home')
        }}
      >
        {t('Confirm and start')}
      </Button>
    </Screen>
  )
}

// ---- W52 Handover: auto summary; outgoing reviews, incoming acknowledges ----
export function Handover() {
  const t = useT()
  const nav = useNavigate()
  const { s, me, now, write, toast } = useApp()
  const [note, setNote] = useState('')
  const kind = shiftKindAt(new Date(now))
  const nurses = s.staff.filter((x) => x.role === 'nurse' && x.id !== me?.id)
  const incomingDefault = s.shifts.find((x) => x.kind === nextKind(kind) && x.staffId !== me?.id && nurses.some((n) => n.id === x.staffId && n.beds?.some((b) => me?.beds?.includes(b))))?.staffId ?? 's-joba'
  const [to, setTo] = useState(incomingDefault)
  if (!me) return null
  const incoming = s.handovers.filter((h) => h.to === me.id).sort((a, b) => b.at.localeCompare(a.at))
  const sent = s.handovers.filter((h) => h.from === me.id).sort((a, b) => b.at.localeCompare(a.at))[0]
  const mine = myPatients(s, me)
  const doses = pendingDoses(s, mine)
  const g = groupDoses(doses, now)
  const pending = [...g.overdue, ...g.now, ...g.next]
  const shiftStart = shiftEnd(new Date(now)).getTime() - (SHIFT_HOURS[kind][1] - SHIFT_HOURS[kind][0]) * 3600000
  const admissions = mine.filter((p) => new Date(p.admittedAt).getTime() >= shiftStart)
  const open = myAlerts(s, me).filter((a) => !a.closedAt && !a.ackAt)
  return (
    <Screen wide>
      <PageHeader title={t('Handover')} />
      {incoming.filter((h) => !h.ackAt).map((h) => (
        <Card key={h.id} className="mb-4 border-primary-100 bg-primary-50">
          <div className="flex items-center gap-2">
            <Handshake className="size-6 text-primary-600" aria-hidden />
            <h2 className="text-h3 font-semibold">{t('Handover from {name}', { name: nameOf(s, h.from) })}</h2>
          </div>
          <p className="mt-2 text-body tabular">{t('{a} pending doses · {b} new admissions · {c} open alerts', { a: h.pendingDoses, b: h.admissions, c: h.openAlerts })}</p>
          {h.note && <p className="mt-2 rounded-control bg-surface p-3 text-body">“{h.note}”</p>}
          <p className="mt-2 text-caption text-ink-700">{fmtDateTime(h.at)}</p>
          <Button
            className="mt-3"
            onClick={() => {
              write('Handover acknowledged', (d) => void (d.handovers.find((x) => x.id === h.id)!.ackAt = new Date().toISOString()), { target: h.id })
              toast(t('Handover acknowledged'))
            }}
          >
            {t('Acknowledge')}
          </Button>
        </Card>
      ))}

      <h2 className="text-h2 font-semibold">{t('Your handover to the next shift')}</h2>
      <p className="mt-1 text-body text-ink-700">{t('Made automatically from your beds. Review it, add a note, then send.')}</p>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          [t('Pending doses'), pending.length, g.overdue.length ? 'text-danger-text' : ''],
          [t('New admissions'), admissions.length, ''],
          [t('Open alerts'), open.length, open.length ? 'text-warning-text' : ''],
        ].map(([l, n, c]) => (
          <Card key={l as string}>
            <p className={cx('text-display font-bold tabular', c as string)}>{n}</p>
            <p className="text-small font-semibold text-ink-700">{l}</p>
          </Card>
        ))}
      </div>
      {pending.length > 0 && (
        <>
          <SectionTitle>{t('Pending doses')}</SectionTitle>
          <ul className="flex flex-col gap-2">
            {pending.slice(0, 6).map((d) => (
              <DoseRow key={d.id} dose={d} />
            ))}
          </ul>
        </>
      )}
      {open.length > 0 && (
        <>
          <SectionTitle>{t('Open alerts')}</SectionTitle>
          <List>
            {open.map((a) => (
              <ListRow key={a.id} to={`/alerts/${a.id}`} title={t(a.title, a.vars)} sub={fmtDateTime(a.at)} right={<StatusChip status={a.tier} />} />
            ))}
          </List>
        </>
      )}
      {sent && !sent.ackAt && Date.now() - new Date(sent.at).getTime() < 12 * 3600000 ? (
        <Note tone="info" icon={Send} className="mt-6">
          {t('Sent to {name} at {time}. Waiting for them to acknowledge.', { name: nameOf(s, sent.to), time: fmtDateTime(sent.at) })}
        </Note>
      ) : sent?.ackAt && Date.now() - new Date(sent.at).getTime() < 12 * 3600000 ? (
        <Note tone="success" icon={CheckCircle2} className="mt-6">
          {t('{name} acknowledged your handover at {time}.', { name: nameOf(s, sent.to), time: fmtDateTime(sent.ackAt) })}
        </Note>
      ) : (
        <Card className="mt-6 flex flex-col gap-3">
          <Select label={t('Incoming nurse')} value={to} onChange={(e) => setTo(e.target.value)}>
            {nurses.map((n) => (
              <option key={n.id} value={n.id}>
                {n.short}
              </option>
            ))}
          </Select>
          <Textarea label={t('Note for the incoming nurse')} value={note} onChange={(e) => setNote(e.target.value)} hint={t('Anything the summary does not show: a worried family, a patient who tries to get up alone.')} />
          <Button
            icon={Send}
            onClick={() => {
              write('Handover sent', (d) => {
                d.handovers.push({ id: uid('h'), from: me.id, to, at: new Date().toISOString(), note: note.trim(), pendingDoses: pending.length, admissions: admissions.length, openAlerts: open.length })
                d.alerts.unshift({ id: uid('a'), tier: 'normal', kind: 'handover', title: 'Handover to acknowledge', body: 'From {name}.', vars: { name: me.short }, at: new Date().toISOString(), to: [to] })
              }, { target: to })
              toast(t('Handover sent to {name}', { name: nameOf(s, to) }))
              nav('/home')
            }}
          >
            {t('Send handover')}
          </Button>
        </Card>
      )}
    </Screen>
  )
}

// ---- W53 My shifts: calendar of upcoming shifts ----
export function MyShifts() {
  const t = useT()
  const { s, me, now } = useApp()
  if (!me) return null
  const today = ymd(new Date(now))
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now)
    d.setDate(d.getDate() + i)
    return ymd(d)
  })
  const mine = s.shifts.filter((x) => x.staffId === me.id && x.published)
  const swaps = s.swaps.filter((x) => x.from === me.id)
  return (
    <Screen>
      <PageHeader
        title={t('My shifts')}
        back={false}
        action={
          <Button variant="secondary" icon={ArrowLeftRight} to="/shifts/swap">
            {t('Swap')}
          </Button>
        }
      />
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {days.map((d) => {
          const sh = mine.find((x) => x.date === d)
          return (
            <li key={d} className={cx('flex items-center gap-3 rounded-card border bg-surface p-3', d === today ? 'border-2 border-primary-600' : 'border-border-subtle')}>
              <div className="w-14 shrink-0 text-center">
                <p className="text-caption font-semibold text-ink-700">{weekday(d + 'T12:00:00')}</p>
                <p className="text-h2 font-bold tabular">{Number(d.slice(8))}</p>
              </div>
              {sh ? (
                <div className="flex-1">
                  <p className="font-semibold">{t(SHIFT_LABEL[sh.kind])}</p>
                  <p className="text-small text-ink-700 tabular">{hours(sh.kind)}</p>
                </div>
              ) : (
                <p className="flex-1 text-body text-ink-700">{mine.length && d > mine[mine.length - 1].date ? t('Plan not published yet') : t('Day off')}</p>
              )}
              {d === today && <StatusChip status="now" label={t('Today')} />}
            </li>
          )
        })}
      </ul>
      {swaps.length > 0 && (
        <>
          <SectionTitle>{t('My swap requests')}</SectionTitle>
          <List>
            {swaps.map((w) => {
              const sh = s.shifts.find((x) => x.id === w.shiftId)
              return <ListRow key={w.id} icon={ArrowLeftRight} title={`${sh ? `${fmtDate(sh.date + 'T12:00:00')} · ${t(SHIFT_LABEL[sh.kind])}` : ''} → ${nameOf(s, w.to)}`} sub={w.decisionReason ?? w.reason} right={<StatusChip status={w.status === 'approved' ? 'approved' : w.status} />} />
            })}
          </List>
        </>
      )}
    </Screen>
  )
}

// ---- W54 Swap request: pick shift + colleague; manager approves ----
export function SwapRequest() {
  const t = useT()
  const nav = useNavigate()
  const { s, me, now, write, toast } = useApp()
  const today = ymd(new Date(now))
  const mine = s.shifts.filter((x) => x.staffId === me?.id && x.published && x.date > today)
  const [shiftId, setShiftId] = useState(mine[0]?.id ?? '')
  const [to, setTo] = useState('')
  const [reason, setReason] = useState('')
  if (!me) return null
  const colleagues = s.staff.filter((x) => x.role === 'nurse' && x.id !== me.id)
  const sh = s.shifts.find((x) => x.id === shiftId)
  const busy = sh ? new Set(s.shifts.filter((x) => x.date === sh.date).map((x) => x.staffId)) : new Set<string>()
  return (
    <Screen>
      <PageHeader title={t('Swap request')} sub={t('The ward manager approves swaps.')} />
      {!mine.length ? (
        <EmptyState art="docs" text={t('No upcoming shifts to swap.')} />
      ) : (
        <div className="flex flex-col gap-4">
          <Select label={t('Shift')} value={shiftId} onChange={(e) => setShiftId(e.target.value)}>
            {mine.map((x) => (
              <option key={x.id} value={x.id}>
                {fmtDate(x.date + 'T12:00:00')} · {t(SHIFT_LABEL[x.kind])} · {hours(x.kind)}
              </option>
            ))}
          </Select>
          <Select label={t('Colleague')} value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">{t('Choose a colleague')}</option>
            {colleagues.map((c) => (
              <option key={c.id} value={c.id}>
                {c.short} {busy.has(c.id) ? `(${t('already working that day')})` : `(${t('free that day')})`}
              </option>
            ))}
          </Select>
          <Textarea label={t('Reason')} value={reason} onChange={(e) => setReason(e.target.value)} />
          <Button
            full
            icon={CalendarDays}
            disabled={!shiftId || !to || !reason.trim()}
            onClick={() => {
              write('Swap requested', (d) => {
                d.swaps.push({ id: uid('sw'), from: me.id, to, shiftId, reason: reason.trim(), status: 'pending', at: new Date().toISOString() })
                d.alerts.unshift({ id: uid('a'), tier: 'normal', kind: 'shift', title: 'Swap request from {name}', body: 'Review in the shift plan.', vars: { name: me.short }, at: new Date().toISOString(), to: ['manager'] })
              }, { target: shiftId })
              toast(t('Swap request sent to the ward manager'))
              nav('/shifts')
            }}
          >
            {t('Send request')}
          </Button>
        </div>
      )}
    </Screen>
  )
}
