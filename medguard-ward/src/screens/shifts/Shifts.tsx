// J. Shifts: W51 Start shift, W52 Handover, W53 My shifts, W54 Swap request
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeftRight, CalendarDays, CheckCircle2, Handshake, Minus, Moon, PlayCircle, Send, Sun, Sunset, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { FilterChips, StepTicks } from '../../components/record'
import { CountUp } from '../../components/art'
import { bedNoOf, myAlerts, myPatients, nameOf, pendingDoses, ward } from '../../state/select'
import { groupDoses, nextKind, shiftDate, shiftEnd, shiftKey, shiftKindAt, shiftProgress, SHIFT_HOURS, SHIFT_LABEL } from '../../lib/clinical'
import { dur, fmtDate, fmtDateTime, fmtTime, hm12, weekday, ymd, initials, monthName } from '../../lib/format'
import { uid } from '../../mock/seed'
import { ackHandover } from '../../state/actions'
import type { ShiftKind } from '../../mock/types'
import { Button, Card, List, ListRow, Note, PageHeader, Panel, Screen, SectionTitle, Select, Textarea, cx } from '../../components/ui'
import { StatusChip } from '../../components/status'
import { EmptyState } from '../../components/states'
import { DoseRow } from '../../components/DoseRow'

const hours = (k: ShiftKind) => `${hm12(SHIFT_HOURS[k][0] % 24, 0)} – ${hm12(SHIFT_HOURS[k][1] % 24, 0)}`

// ---- W51 Start shift: confirm ward + assigned beds ----
export function StartShift() {
  const t = useT()
  const nav = useNavigate()
  const { s, me, now, mutate, write, toast } = useApp()
  const [seen, setSeen] = useState<string[]>([])
  if (!me) return null
  const kind = shiftKindAt(new Date(now))
  const mine = myPatients(s, me)
  const pct = shiftProgress(new Date(now)).pct
  // ticking beds is a memory aid only: starting never waits for it
  const count = mine.filter((p) => seen.includes(p.id)).length
  return (
    <Screen>
      <PageHeader title={t('Start shift')} />
      <div className="mb-4 flex items-center gap-4 rounded-sheet bg-primary-700 p-4 text-white">
        <div className="min-w-0 flex-1">
          <p className="text-h2 font-semibold">{t('Hello, {name}', { name: me.short })}</p>
          <p className="text-small text-primary-100 tabular">
            {t(SHIFT_LABEL[kind])} · {hours(kind)}
          </p>
          <p className="mt-1 text-small text-primary-100 tabular">{t('{a} of {b} beds checked', { a: count, b: mine.length })}</p>
        </div>
        <span role="img" aria-label={t('Shift {n}% done', { n: pct })} className="grid size-20 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(var(--color-white) ${pct}%, rgba(255,255,255,0.25) 0)` }}>
          <span className="grid size-16 place-items-center rounded-full bg-primary-700 text-h3 font-bold tabular">{pct}%</span>
        </span>
      </div>
      <Card>
        <p className="text-small font-semibold text-ink-700">{t('Ward')}</p>
        <p className="text-h3 font-semibold">{ward(s).name}</p>
        <p className="mt-2 text-small font-semibold text-ink-700">{t('Shift')}</p>
        <p className="text-body font-semibold tabular">
          {t(SHIFT_LABEL[kind])} · {hours(kind)} · {t('ends {time}', { time: hm12(shiftEnd(new Date(now)).getHours(), 0) })}
        </p>
      </Card>
      <SectionTitle>{me.beds?.length ? t('Your beds') : t('Whole ward')}</SectionTitle>
      <ul className="rise grid gap-3 sm:grid-cols-2">
        {mine.map((p) => {
          const first = pendingDoses(s, [p]).sort((a, b) => a.due.localeCompare(b.due))[0]
          const on = seen.includes(p.id)
          return (
            <li key={p.id}>
              <button type="button" aria-pressed={on} onClick={() => setSeen((x) => (on ? x.filter((i) => i !== p.id) : [...x, p.id]))} className={cx('btn flex size-full items-start gap-3 rounded-card border p-3 text-left', on ? 'border-success-text bg-success-bg' : 'border-border-subtle bg-surface')}>
                <span className={cx('grid size-10 shrink-0 place-items-center rounded-control font-bold tabular', on ? 'bg-success-text text-white' : 'bg-primary-50 text-primary-700')}>
                  {on ? <Check className="size-5" strokeWidth={3} aria-hidden /> : bedNoOf(s, p)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {t('Bed {n}', { n: bedNoOf(s, p) })} · {p.name}
                  </span>
                  <span className="block text-small text-ink-700">{p.diagnosis}</span>
                  <span className="mt-1 block text-small tabular">{first ? t('First dose {time}', { time: fmtTime(first.due) }) : t('No dose scheduled')}</span>
                  {p.fallRisk === 'high' && <StatusChip status="fallHigh" className="mt-1" />}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-small text-ink-700">{t('Wrong beds? Ask the senior nurse or ward manager to change your assignment.')}</p>
      <Button
        full
        big
        icon={PlayCircle}
        className="mt-6"
        onClick={() => {
          mutate((d) => void (d.session.shiftStarted[me.id] = shiftKey(new Date(now))))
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
  const incomingDefault = s.shifts.find((x) => x.kind === nextKind(kind) && x.staffId !== me?.id && nurses.some((n) => n.id === x.staffId && n.beds?.some((b) => me?.beds?.includes(b))))?.staffId ?? nurses[0]?.id ?? ''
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
              write('Handover acknowledged', (d) => ackHandover(d, h.id, Date.now()), { target: h.id })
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
            <p className={cx('text-display font-bold tabular', c as string)}>
              <CountUp value={n as number} />
            </p>
            <p className="text-small font-semibold text-ink-700">{l}</p>
          </Card>
        ))}
      </div>
      {pending.length > 0 && (
        <>
          <SectionTitle>{t('Pending doses')}</SectionTitle>
          <ul className="divide-y divide-border-subtle overflow-hidden rounded-card border border-border-subtle">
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
const SHIFT_ICON = { morning: Sun, evening: Sunset, night: Moon } as const
const shiftLen = (k: ShiftKind) => SHIFT_HOURS[k][1] - SHIFT_HOURS[k][0]
const dayOf = (iso: string) => new Date(iso + 'T12:00:00')
const SHIFT_TONE: Record<ShiftKind, string> = { morning: 'border-warning-border bg-warning-bg text-warning-text', evening: 'border-primary-100 bg-primary-50 text-primary-700', night: 'border-primary-700 bg-primary-700 text-white' }
const SHIFT_BAR: Record<ShiftKind, string> = { morning: 'bg-warning-text', evening: 'bg-primary-600', night: 'bg-primary-700' }

export function MyShifts() {
  const t = useT()
  const { s, me, now } = useApp()
  const [view, setView] = useState<'week' | 'month'>('week')
  const [month, setMonth] = useState(0)
  if (!me) return null
  const at = new Date(now)
  // A night shift belongs to the date it started, so at 2 AM "today" is still yesterday's date
  const today = ymd(shiftDate(at))
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = shiftDate(at)
    d.setDate(d.getDate() + i)
    return ymd(d)
  })
  const mine = s.shifts.filter((x) => x.staffId === me.id && x.published)
  const byDate = new Map(mine.map((x) => [x.date, x]))
  const last = mine.reduce((m, x) => (x.date > m ? x.date : m), '')
  const swaps = s.swaps.filter((x) => x.from === me.id)
  const week = days.slice(0, 7)
  const nextWeek = days.slice(7)
  const range = (list: string[]) => `${fmtDate(dayOf(list[0]))} – ${fmtDate(dayOf(list[list.length - 1]))}`
  const todays = byDate.get(today)
  const onNow = !!todays && todays.kind === shiftKindAt(at)
  const progress = shiftProgress(at)
  const weekShifts = week.map((d) => byDate.get(d)).filter((x) => !!x)
  const unpublished = (list: string[]) => list.every((d) => !byDate.has(d)) && (!last || list[0] > last)
  const first = new Date(at.getFullYear(), at.getMonth() + month, 1)
  const monthDays = Array.from({ length: new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate() }, (_, i) => ymd(new Date(first.getFullYear(), first.getMonth(), i + 1)))
  const blanks = (first.getDay() + 6) % 7 // weeks start on Monday
  const hoursOf = (k: ShiftKind) => weekShifts.filter((x) => x.kind === k).reduce((n) => n + shiftLen(k), 0)
  const total = weekShifts.reduce((n, x) => n + shiftLen(x.kind), 0)
  const cell = (d: string) => {
    const sh = byDate.get(d)
    const Icon = sh ? SHIFT_ICON[sh.kind] : Minus
    // "Off" only where there is a published plan; outside it the rota is simply not known
    const word = sh ? t(SHIFT_LABEL[sh.kind]) : d >= today && last && d <= last ? t('Off') : ''
    return (
      <li key={d} aria-current={d === today ? 'date' : undefined} className={cx('flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-control border p-1 text-center', sh ? SHIFT_TONE[sh.kind] : 'border-border-subtle bg-surface text-ink-500', d === today && 'ring-2 ring-primary-600 ring-offset-1')}>
        <span className="text-caption font-semibold tabular">
          {view === 'week' && `${weekday(d + 'T12:00:00')} `}
          {Number(d.slice(8))}
        </span>
        {word && <Icon className="size-4" aria-hidden />}
        {/* a month of seven narrow columns on a phone shows the icon; the key below names it */}
        <span className={cx('max-w-full text-caption font-semibold', view === 'month' && 'max-sm:sr-only')}>{word}</span>
      </li>
    )
  }

  const rows = (list: string[]) => (
    <ul className="divide-y divide-border-subtle">
      {list.map((d) => {
        const sh = byDate.get(d)
        const prev = new Date(dayOf(d))
        prev.setDate(prev.getDate() - 1)
        // Night ends at 8 AM; a morning shift the same day starts at 8 AM
        const noRest = sh?.kind === 'morning' && byDate.get(ymd(prev))?.kind === 'night'
        const Icon = sh ? SHIFT_ICON[sh.kind] : Minus
        const isToday = d === today
        return (
          <li key={d} aria-current={isToday ? 'date' : undefined} className={cx('flex min-h-18 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 lg:px-6', isToday && 'bg-primary-50 shadow-[inset_3px_0_0_var(--color-primary-600)]')}>
            <div className="w-12 shrink-0 text-center">
              <p className={cx('text-small font-semibold', isToday ? 'text-primary-700' : 'text-ink-700')}>{weekday(d + 'T12:00:00')}</p>
              <p className={cx('text-h2 font-bold tabular', isToday ? 'text-primary-700' : 'text-ink-900')}>{Number(d.slice(8))}</p>
            </div>
            <span className={cx('grid size-10 shrink-0 place-items-center rounded-full', sh ? 'bg-primary-50 text-primary-600' : 'bg-neutral-bg text-neutral-text')}>
              <Icon className="size-5" strokeWidth={1.75} aria-hidden />
            </span>
            {sh ? (
              <div className="min-w-0 flex-[1_1_140px]">
                <p className="font-semibold">{t(SHIFT_LABEL[sh.kind])}</p>
                <p className="text-small text-ink-700 tabular">{hours(sh.kind)}</p>
              </div>
            ) : (
              <p className="min-w-0 flex-[1_1_140px] text-body text-ink-700">{last && d > last ? t('Plan not published yet') : t('Day off')}</p>
            )}
            {sh && <span className="text-small text-ink-700 tabular">{shiftLen(sh.kind)}h</span>}
            {isToday && <StatusChip status="next" label={onNow ? t('Today · on shift') : t('Today')} />}
            {noRest && <StatusChip status="due" label={t('No rest after night shift')} />}
          </li>
        )
      })}
    </ul>
  )

  return (
    <Screen wide rise>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-h1 font-semibold">{t('My shifts')}</h1>
            <p className="mt-1 text-body text-ink-700">{ward(s).name}</p>
          </div>
          <Button variant="secondary" icon={ArrowLeftRight} to="/shifts/swap">
            {t('Swap a shift')}
          </Button>
        </div>
        <section aria-label={t('Shift calendar')} className="rounded-card border border-border-subtle bg-surface p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <FilterChips label={t('View')} value={view} onChange={setView} options={[{ value: 'week' as const, label: t('Week') }, { value: 'month' as const, label: t('Month') }]} />
            {view === 'month' && (
              <div className="flex items-center gap-1">
                <Button variant="secondary" icon={ChevronLeft} aria-label={t('Previous month')} onClick={() => setMonth((m) => m - 1)} />
                <p className="min-w-36 text-center font-semibold" aria-live="polite">
                  {monthName(first)}
                </p>
                <Button variant="secondary" icon={ChevronRight} aria-label={t('Next month')} onClick={() => setMonth((m) => m + 1)} />
              </div>
            )}
          </div>
          <ul className={cx('grid gap-1', view === 'week' ? 'grid-cols-[repeat(auto-fit,minmax(calc(72px*var(--ts,1)),1fr))]' : 'grid-cols-7')}>
            {view === 'month' && Array.from({ length: blanks }, (_, i) => <li key={`b${i}`} aria-hidden />)}
            {(view === 'week' ? week : monthDays).map(cell)}
          </ul>
          {total > 0 && (
            <div className="mt-4">
              <p className="text-small font-semibold tabular">{t('{n} hours in the next 7 days', { n: total })}</p>
              <div aria-hidden className="mt-1 flex h-3 gap-0.5 overflow-hidden rounded-full">
                {(['morning', 'evening', 'night'] as const).map((k) => hoursOf(k) > 0 && <span key={k} className={SHIFT_BAR[k]} style={{ flexGrow: hoursOf(k) }} />)}
              </div>
              <ul className="mt-2 flex flex-wrap gap-4 text-caption text-ink-700 tabular">
                {(['morning', 'evening', 'night'] as const).map((k) => (
                  <li key={k} className="flex items-center gap-1.5">
                    <span aria-hidden className={cx('size-3 rounded-full', SHIFT_BAR[k])} />
                    {(() => {
                      const Icon = SHIFT_ICON[k]
                      return <Icon className="size-3.5" aria-hidden />
                    })()}
                    {t(SHIFT_LABEL[k])} {hoursOf(k)}h
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
        <div className="flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 grow-[2] basis-[min(100%,520px)] flex-col gap-6">
            <Panel title={t('This week')} action={<span className="text-small text-ink-700 tabular">{range(week)}</span>}>
              {rows(week)}
            </Panel>
            {unpublished(nextWeek) ? (
              <section aria-label={t('Next week')} className="flex min-h-18 flex-wrap items-center gap-4 rounded-card border border-dashed border-border-input bg-surface px-4 py-3 lg:px-6">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-neutral-bg text-neutral-text">
                  <CalendarDays className="size-5" strokeWidth={1.75} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold tabular">
                    {t('Next week')} · {range(nextWeek)}
                  </span>
                  <span className="block text-small text-ink-700">{t('Plan not published yet')}</span>
                </span>
              </section>
            ) : (
              <Panel title={t('Next week')} action={<span className="text-small text-ink-700 tabular">{range(nextWeek)}</span>}>
                {rows(nextWeek)}
              </Panel>
            )}
          </div>

          <div className="flex min-w-0 grow basis-[min(100%,300px)] flex-col gap-6">
            <Panel title={t('Today')}>
              <div className="flex flex-col gap-4 px-4 py-4 lg:px-6">
                {todays ? (
                  <div>
                    <p className="text-h2 font-bold">{t(SHIFT_LABEL[todays.kind])}</p>
                    <p className="text-body text-ink-700 tabular">
                      {hours(todays.kind)} · {ward(s).name}
                    </p>
                  </div>
                ) : (
                  <p className="text-h2 font-bold">{t('Day off')}</p>
                )}
                {onNow && (
                  <div className="flex flex-col gap-2">
                    <div role="progressbar" aria-label={t('Shift progress')} aria-valuenow={progress.pct} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-border-subtle">
                      <div className="h-full rounded-full bg-primary-600" style={{ width: `${progress.pct}%` }} />
                    </div>
                    <div className="flex justify-between gap-2 text-small text-ink-700 tabular">
                      <span>{t('Started {time}', { time: fmtTime(progress.start) })}</span>
                      <span className="font-semibold text-ink-900">{t('{d} left', { d: dur(progress.end.getTime() - now) })}</span>
                    </div>
                  </div>
                )}
              </div>
            </Panel>
            <Panel title={t('Week in numbers')}>
              <dl className="grid grid-cols-3 gap-3 px-4 py-4 lg:px-6">
                {[
                  [t('Shifts'), weekShifts.length, ''],
                  [t('Hours'), weekShifts.reduce((n, x) => n + shiftLen(x.kind), 0), 'h'],
                  [t('Nights'), weekShifts.filter((x) => x.kind === 'night').length, ''],
                ].map(([label, value, unit]) => (
                  <div key={label} className="flex flex-col-reverse rounded-card border border-border-subtle bg-page p-3">
                    <dt className="text-small text-ink-700">{label}</dt>
                    <dd className="text-h2 font-bold tabular">
                      {value}
                      {unit}
                    </dd>
                  </div>
                ))}
              </dl>
            </Panel>
            {swaps.length > 0 && (
              <Panel title={t('My swap requests')}>
                <div className="divide-y divide-border-subtle">
                  {swaps.map((w) => {
                    const sh = s.shifts.find((x) => x.id === w.shiftId)
                    return <ListRow key={w.id} icon={ArrowLeftRight} title={`${sh ? `${fmtDate(sh.date + 'T12:00:00')} · ${t(SHIFT_LABEL[sh.kind])}` : ''} → ${nameOf(s, w.to)}`} sub={w.decisionReason ?? w.reason} right={<StatusChip status={w.status === 'approved' ? 'approved' : w.status} />} />
                  })}
                </div>
              </Panel>
            )}
          </div>
        </div>
      </div>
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
          <fieldset>
            <legend className="mb-2 text-small font-semibold text-ink-700">{t('1. Pick the shift to swap')}</legend>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2">
              {mine.map((x) => {
                const Icon = SHIFT_ICON[x.kind]
                return (
                  <label key={x.id} className={cx('flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-control border p-2 text-center focus-within:ring-4 focus-within:ring-primary-100', SHIFT_TONE[x.kind], shiftId === x.id && 'ring-2 ring-primary-600 ring-offset-2')}>
                    <input type="radio" name="shift" className="sr-only" checked={shiftId === x.id} onChange={() => (setShiftId(x.id), setTo(''))} />
                    <span className="text-caption font-semibold tabular">{fmtDate(x.date + 'T12:00:00')}</span>
                    <span className="flex items-center gap-1 text-small font-semibold">
                      <Icon className="size-4" aria-hidden />
                      {t(SHIFT_LABEL[x.kind])}
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-small font-semibold text-ink-700">{t('2. Choose a colleague')}</legend>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2">
              {[...colleagues]
                .sort((a, b) => Number(busy.has(a.id)) - Number(busy.has(b.id)))
                .map((c) => (
                  <label key={c.id} className={cx('flex cursor-pointer flex-col items-center gap-1 rounded-card border p-3 text-center focus-within:ring-4 focus-within:ring-primary-100', to === c.id ? 'border-2 border-primary-600 bg-primary-50' : 'border-border-subtle bg-surface')}>
                    <input type="radio" name="colleague" className="sr-only" checked={to === c.id} onChange={() => setTo(c.id)} />
                    <span aria-hidden className="grid size-12 place-items-center rounded-full bg-primary-100 font-semibold text-primary-700">
                      {initials(c.name)}
                    </span>
                    <span className="font-semibold">{c.short}</span>
                    <span className={cx('text-caption font-semibold', busy.has(c.id) ? 'text-warning-text' : 'text-success-text')}>{busy.has(c.id) ? t('already working that day') : t('free that day')}</span>
                  </label>
                ))}
            </div>
          </fieldset>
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
      {s.swaps.some((x) => x.from === me.id) && (
        <section aria-label={t('My swap requests')} className="mt-6">
          <h2 className="mb-2 text-h3 font-semibold">{t('My swap requests')}</h2>
          <ul className="flex flex-col gap-3">
            {s.swaps
              .filter((x) => x.from === me.id)
              .map((w) => (
                <li key={w.id} className="rounded-card border border-border-subtle bg-surface p-4">
                  <p className="font-semibold">→ {nameOf(s, w.to)}</p>
                  <div className="mt-2">
                    <StepTicks label={t('Request status')} steps={['Sent', w.status === 'declined' ? 'Declined' : w.status === 'approved' ? 'Approved' : 'Manager decides']} step={w.status === 'pending' ? 1 : 2} />
                  </div>
                  <p className="text-small text-ink-700">{w.decisionReason ?? w.reason}</p>
                </li>
              ))}
          </ul>
        </section>
      )}
    </Screen>
  )
}
