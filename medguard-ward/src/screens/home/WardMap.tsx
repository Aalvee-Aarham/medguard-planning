import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Eye, PersonStanding, Siren, Sparkles } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { assignedNurseName, openAlerts, pendingDoses, wardPatients } from '../../state/select'
import { groupDoses, shiftProgress } from '../../lib/clinical'
import { dur, fmtTime } from '../../lib/format'
import { gsap, useGSAP, MOTION_OK } from '../../lib/motion'
import { cx, GrowLink } from '../../components/ui'
import type { Patient } from '../../mock/types'

type State = 'alert' | 'overdue' | 'now' | 'calm' | 'other' | 'ready' | 'cleaning' | 'out'
const TILE: Record<State, [string, string]> = {
  alert: ['border-danger-text bg-danger-bg', 'text-danger-text'],
  overdue: ['border-danger-text bg-danger-bg', 'text-danger-text'],
  now: ['border-warning-text bg-warning-bg', 'text-warning-text'],
  calm: ['border-border-input bg-surface', 'text-ink-700'],
  other: ['border-border-subtle bg-page', 'text-ink-500'],
  ready: ['border-dashed border-success-text bg-success-bg', 'text-success-text'],
  cleaning: ['border-border-subtle bg-[repeating-linear-gradient(135deg,var(--color-neutral-bg)_0_6px,var(--color-border-subtle)_6px_12px)]', 'text-neutral-text'],
  out: ['border-border-input bg-[repeating-linear-gradient(45deg,var(--color-border-subtle)_0_2px,var(--color-page)_2px_8px)]', 'text-neutral-text'],
}

/**
 * Ward map: beds in two facing rows with the nurse station between them, like an open ward.
 * Each bed shows its most urgent state. Nurse view: other nurses' beds are muted. Beds light up one by one on load.
 * shortcut: layout is by bed order (no floor-plan data yet); swap in real positions when the ward setup has them.
 */
export function WardMap({ mine, all }: { mine: Patient[]; all: boolean }) {
  const t = useT()
  const { s, now, can } = useApp()
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.from('[data-bed]', { opacity: 0, scale: 0.92, duration: 0.35, stagger: 0.04, ease: 'power2.out', clearProps: 'all' })
      })
      return () => mm.revert()
    },
    { scope: ref },
  )
  const mineIds = new Set(mine.map((p) => p.id))
  const beds = s.beds.filter((b) => b.wardId === s.session.wardId).sort((a, b) => a.number - b.number)
  const patients = wardPatients(s)
  // overdue-dose alerts already show as the Overdue state; falls have their own full-screen alarm
  const alertOn = new Map(s.alerts.filter((a) => !a.closedAt && !a.ackAt && a.tier !== 'normal' && a.kind !== 'fall' && a.kind !== 'overdue').map((a) => [a.patientId, a]))

  const tiles = beds.map((b) => {
    const p = patients.find((x) => x.bedId === b.id)
    if (!p) {
      const st: State = b.status === 'ready' ? 'ready' : b.status === 'cleaning' ? 'cleaning' : 'out'
      return { b, p, st, line: t(st === 'ready' ? 'Ready' : st === 'cleaning' ? 'Cleaning' : 'Out of service'), to: st === 'ready' && can('admit') ? '/admit' : undefined }
    }
    const g = groupDoses(pendingDoses(s, [p]), now)
    const a = alertOn.get(p.id)
    const muted = !all && !mineIds.has(p.id)
    const st: State = muted ? 'other' : a ? 'alert' : g.overdue.length ? 'overdue' : g.now.length ? 'now' : 'calm'
    const line = muted
      ? assignedNurseName(s, b.number)
      : st === 'alert'
        ? t(a!.title, a!.vars)
        : st === 'overdue'
          ? t('Overdue {d}', { d: dur(now - new Date(g.overdue[0].due).getTime()) })
          : st === 'now'
            ? t('Due now')
            : g.next[0]
              ? t('Next dose {time}', { time: fmtTime(g.next[0].due) })
              : t('No doses due')
    const seen = s.doses.some((d) => d.patientId === p.id && d.cameraVisitAt && now - new Date(d.cameraVisitAt).getTime() < 30 * 60000)
    return { b, p, st, line, to: `/patients/${p.id}`, seen }
  })

  const legend: [State, string][] = [
    ['alert', t('Alert')],
    ['overdue', t('Overdue')],
    ['now', t('Due now')],
    ['calm', all ? t('Nothing due now') : t('Mine, nothing due now')],
    ...(all ? [] : ([['other', t('Other nurse')]] as [State, string][])),
    ['ready', t('Ready')],
  ]

  return (
    <div ref={ref} className="p-3 lg:p-4">
      <ul className="grid auto-rows-[minmax(64px,auto)] grid-cols-[minmax(0,1fr)_2.25rem_minmax(0,1fr)] gap-2">
        <li aria-hidden className="col-start-2 grid place-items-center rounded-control bg-page bg-[linear-gradient(var(--color-border-subtle),var(--color-border-subtle))] bg-[length:2px_100%] bg-center bg-no-repeat" style={{ gridRow: `1 / span ${Math.ceil(tiles.length / 2)}` }}>
          <span className="rotate-180 rounded-md bg-primary-50 px-0.5 py-2 text-caption font-semibold tracking-wide text-primary-700 [writing-mode:vertical-rl]">{t('Nurse station')}</span>
        </li>
        {tiles.map(({ b, p, st, line, to, seen }, i) => {
          const [box, tone] = TILE[st]
          const body = (
            <>
              <span className={cx('w-7 shrink-0 text-center text-h3 font-bold tabular', st === 'other' ? 'text-ink-500' : st === 'calm' ? 'text-ink-900' : tone)}>{b.number}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={cx('line-clamp-2 text-small font-semibold', st === 'other' ? 'text-ink-500' : 'text-ink-900')}>{p?.name ?? t('Empty bed')}</span>
                <span className={cx('line-clamp-2 text-caption font-semibold', tone)}>{line}</span>
                {/* icons sit under the text so the name gets the full width of a narrow tile */}
                {st !== 'other' && (p?.fallRisk === 'high' || seen || p?.newResults) && (
                  <span className="mt-1 flex gap-1.5">
                    {p?.fallRisk === 'high' && <PersonStanding className="size-4 shrink-0 text-danger-text" aria-label={t('High fall risk')} />}
                    {seen && <Eye className="size-4 shrink-0 text-primary-700" aria-label={t('Visit seen by camera')} />}
                    {p?.newResults && <Sparkles className="size-4 shrink-0 text-primary-600" aria-label={t('New results')} />}
                  </span>
                )}
              </span>
            </>
          )
          const cls = cx('flex h-full items-center gap-2 rounded-control border px-2 py-2', box)
          return (
            <li key={b.id} data-bed style={{ gridColumn: i % 2 ? 3 : 1, gridRow: Math.floor(i / 2) + 1 }}>
              {to ? (
                <GrowLink to={to} aria-label={`${t('Bed {n}', { n: b.number })}, ${p?.name ?? ''} ${line}`} className={cx(cls, 'card-link')}>
                  {body}
                </GrowLink>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </li>
          )
        })}
      </ul>
      <ul aria-label={t('Map key')} className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-caption text-ink-700">
        {legend.map(([k, l]) => (
          <li key={k} className="flex items-center gap-1.5">
            <span aria-hidden className={cx('size-3 rounded-[3px] border', TILE[k][0])} />
            {l}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Senior nurse: the ward in two bars (beds, doses this shift) plus open alerts. Every segment carries its number. */
export function WardBar() {
  const t = useT()
  const { s, me, now } = useApp()
  const beds = s.beds.filter((b) => b.wardId === s.session.wardId)
  const n = (st: string) => beds.filter((b) => b.status === st).length
  const patients = wardPatients(s)
  const ids = new Set(patients.map((p) => p.id))
  const { start, end } = shiftProgress(new Date(now))
  const shift = s.doses.filter((d) => ids.has(d.patientId) && new Date(d.due) >= start && new Date(d.due) <= end)
  const g = groupDoses(shift, now)
  const given = shift.filter((d) => d.status === 'given' || d.status === 'late').length
  const toCome = g.next.length + g.later.length
  // same list as the Alerts badge in the sidebar
  const open = openAlerts(s, me).sort((a, b) => a.at.localeCompare(b.at))

  const Bar = ({ parts, label }: { parts: [number, string][]; label: string }) => (
    <div role="img" aria-label={label} className="flex h-7 gap-[3px]">
      {parts
        .filter(([v]) => v > 0)
        .map(([v, cls], i, arr) => (
          <span key={i} className={cx('min-w-2', i === 0 && 'rounded-l-md', i === arr.length - 1 && 'rounded-r-md', cls)} style={{ flexGrow: v }} />
        ))}
    </div>
  )
  const bedText = t('{a} occupied, {b} ready, {c} cleaning, {d} out of service', { a: n('occupied'), b: n('ready'), c: n('cleaning'), d: n('out') })
  const doseText = t('{a} given, {b} overdue, {c} due now, {d} to come', { a: given, b: g.overdue.length, c: g.now.length, d: toCome })

  return (
    <section aria-labelledby="ward-now" data-enter className="depth grid gap-x-8 gap-y-5 rounded-card border border-border-subtle bg-surface p-4 md:grid-cols-2 lg:p-5">
      <h2 id="ward-now" className="sr-only">
        {t('Ward now')}
      </h2>
      <div className="flex flex-col gap-2">
        <p className="flex items-baseline justify-between gap-2">
          <span className="text-body font-semibold">{t('Beds')}</span>
          <span className="text-small text-ink-700 tabular">{t('{a} of {b} occupied', { a: n('occupied'), b: beds.length })}</span>
        </p>
        <Bar
          label={bedText}
          parts={[
            [n('occupied'), 'bg-primary-600'],
            [n('ready'), 'border-[1.5px] border-dashed border-success-text bg-success-bg'],
            [n('cleaning'), TILE.cleaning[0]],
            [n('out'), TILE.out[0]],
          ]}
        />
        <p className="flex flex-wrap gap-x-4 text-caption text-ink-700 tabular">
          <span>{t('{n} occupied', { n: n('occupied') })}</span>
          <Link to="/manager/beds" className="font-semibold text-success-text underline-offset-2 hover:underline">
            {t('{n} ready', { n: n('ready') })}
          </Link>
          <span>{t('{n} cleaning', { n: n('cleaning') })}</span>
          <span>{t('{n} out', { n: n('out') })}</span>
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <p className="flex items-baseline justify-between gap-2">
          <span className="text-body font-semibold">{t('Doses this shift')}</span>
          <span className="text-small text-ink-700 tabular">{t('{a} of {b} given', { a: given, b: shift.length })}</span>
        </p>
        <Bar
          label={doseText}
          parts={[
            [given, 'bg-success-text'],
            [g.overdue.length, 'bg-danger-text'],
            [g.now.length, 'border-2 border-warning-text bg-surface'],
            [toCome, 'border border-border-subtle bg-neutral-bg'],
          ]}
        />
        <p className="flex flex-wrap gap-x-4 text-caption text-ink-700 tabular">
          <span>{t('{n} given', { n: given })}</span>
          <Link to="/patients?f=overdue" className="font-semibold text-danger-text underline-offset-2 hover:underline">
            {t('{n} overdue', { n: g.overdue.length })}
          </Link>
          <span className="font-semibold text-warning-text">{t('{n} due now', { n: g.now.length })}</span>
          <span>{t('{n} to come', { n: toCome })}</span>
        </p>
      </div>
      {open.length > 0 && (
        <Link to="/alerts" className="flex items-center gap-3 rounded-control border border-warning-border bg-warning-bg px-3 py-2 text-small font-semibold text-warning-text md:col-span-2">
          <Siren className="size-5 shrink-0" aria-hidden />
          <span className="flex-1">{t('{n} open alerts · oldest {d} ago', { n: open.length, d: dur(now - new Date(open[0].at).getTime()) })}</span>
          <ChevronRight className="size-5 shrink-0" aria-hidden />
        </Link>
      )}
    </section>
  )
}
