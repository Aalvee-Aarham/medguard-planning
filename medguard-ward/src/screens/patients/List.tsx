// C. W13 Patient list. On PC (≥1024 px) the list stays on the left and the profile opens on the right.
import { useState } from 'react'
import { Link, Outlet, useMatch, useSearchParams } from 'react-router-dom'
import { Search, Users } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { bedNoOf, myPatients, orderOf, wardPatients } from '../../state/select'
import { doseGroup, medLine } from '../../lib/clinical'
import { fmtTime } from '../../lib/format'
import { useFakeLoad } from '../../mock/api'
import type { Patient } from '../../mock/types'
import { cx, Screen } from '../../components/ui'
import { StatusChip } from '../../components/status'
import { PatientPhoto } from '../../components/patient'
import { EmptyState, Loadable } from '../../components/states'
import { useTilt } from '../../components/fx'

const FILTERS = [
  ['all', 'All'],
  ['mine', 'Mine'],
  ['overdue', 'Overdue'],
  ['fall', 'High fall risk'],
  ['results', 'New results'],
  ['awaiting', 'Awaiting approval'],
] as const

export function PatientsShell() {
  const detail = useMatch('/patients/:id/*')
  return (
    <div className="lg:grid lg:grid-cols-[380px_1fr]">
      <aside className={cx('lg:sticky lg:top-14 lg:block lg:h-[calc(100dvh-56px)] lg:overflow-y-auto lg:border-r lg:border-border-subtle lg:bg-surface', detail ? 'hidden' : 'block')}>
        <PatientList compact={!!detail} />
      </aside>
      <section className={cx('min-w-0', !detail && 'hidden lg:block')}>
        <Outlet />
      </section>
    </div>
  )
}

/** Right pane on PC before a patient is picked */
export function PatientsIndex() {
  const t = useT()
  return (
    <Screen>
      <EmptyState art="people" text={t('Choose a patient from the list to open their profile.')} />
    </Screen>
  )
}

function PatientRow({ p, active }: { p: Patient; active: boolean }) {
  const t = useT()
  const { s, can, now } = useApp()
  const ref = useTilt<HTMLAnchorElement>(3)
  const full = can('fullProfile')
  const next = s.doses.filter((d) => d.patientId === p.id && d.status === 'due').sort((a, b) => a.due.localeCompare(b.due))[0]
  const o = orderOf(s, next)
  const overdue = next && doseGroup(next, now) === 'overdue'
  const awaiting = s.orders.some((x) => x.patientId === p.id && x.status === 'awaiting')
  if (!full)
    // Admission desk: name + bed only (section 8)
    return (
      <li className="flex min-h-14 items-center gap-3 rounded-card border border-border-subtle bg-surface px-4 py-3">
        <span className="grid size-10 place-items-center rounded-full bg-primary-600 font-bold text-white tabular">{bedNoOf(s, p)}</span>
        <span className="font-semibold">{p.name}</span>
      </li>
    )
  return (
    <li>
      <Link ref={ref} to={`/patients/${p.id}`} aria-current={active ? 'page' : undefined} className={cx('tilt flex gap-3 rounded-card border bg-surface p-3', active ? 'border-2 border-primary-600 bg-primary-50' : 'border-border-subtle')}>
        <PatientPhoto p={p} size={48} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <p className="min-w-0 flex-1 text-body font-semibold">{p.name}</p>
            <span className="rounded-full bg-primary-600 px-2.5 py-0.5 text-small font-bold text-white tabular">{t('Bed {n}', { n: bedNoOf(s, p) })}</span>
          </div>
          <p className="text-small text-ink-700 tabular">
            {t('ID')} {p.id} · {p.age} {p.sex === 'F' ? t('F') : t('M')}
          </p>
          {next && o && (
            <p className={cx('mt-1 text-small tabular', overdue ? 'font-semibold text-danger-text' : 'text-ink-900')}>
              {t('Next dose')}: {fmtTime(next.due)} · {medLine(o)}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-1">
            {overdue && <StatusChip status="overdue" />}
            {p.fallRisk === 'high' && <StatusChip status="fallHigh" />}
            {p.newResults && <StatusChip status="newResult" />}
            {awaiting && <StatusChip status="awaiting" />}
          </div>
        </div>
      </Link>
    </li>
  )
}

export function PatientList({ compact }: { compact?: boolean }) {
  const t = useT()
  const { s, me, now } = useApp()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const f = (params.get('f') ?? 'all') as (typeof FILTERS)[number][0]
  const active = useMatch('/patients/:id/*')?.params.id
  const { state, retry } = useFakeLoad('patients')
  const mineIds = new Set(myPatients(s, me).map((p) => p.id))
  const list = wardPatients(s).filter((p) => {
    if (q && !`${p.name} ${p.id} ${bedNoOf(s, p)}`.toLowerCase().includes(q.toLowerCase())) return false
    if (f === 'mine') return mineIds.has(p.id)
    if (f === 'overdue') return s.doses.some((d) => d.patientId === p.id && d.status === 'due' && doseGroup(d, now) === 'overdue')
    if (f === 'fall') return p.fallRisk === 'high'
    if (f === 'results') return !!p.newResults
    if (f === 'awaiting') return s.orders.some((o) => o.patientId === p.id && o.status === 'awaiting')
    return true
  })
  return (
    <div className={cx('px-4 pt-4 pb-8', !compact && 'mx-auto max-w-3xl md:px-6 lg:max-w-none lg:px-4')}>
      <h1 className="text-h1 font-semibold">{t('Patients')}</h1>
      <label className="relative mt-3 block">
        <span className="sr-only">{t('Search by name, bed or ID')}</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-ink-500" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search by name, bed or ID')} className="h-12 w-full rounded-control border border-border-input bg-surface pr-3 pl-10 text-body focus:border-2 focus:border-primary-600 focus:outline-none focus:ring-4 focus:ring-primary-100" />
      </label>
      <div role="group" aria-label={t('Filters')} className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map(([k, label]) => (
          <button key={k} type="button" aria-pressed={f === k} onClick={() => setParams(k === 'all' ? {} : { f: k }, { replace: true })} className={cx('min-h-10 shrink-0 rounded-full border px-4 text-small font-semibold transition-colors', f === k ? 'border-primary-600 bg-primary-100 text-primary-700' : 'border-border-input bg-surface text-ink-700 hover:bg-primary-50')}>
            {t(label)}
          </button>
        ))}
      </div>
      <div className="mt-4">
        <Loadable state={state} retry={retry}>
          {list.length ? (
            <ul className="flex flex-col gap-2">
              {list.map((p) => (
                <PatientRow key={p.id} p={p} active={p.id === active} />
              ))}
            </ul>
          ) : (
            <EmptyState art="people" text={f === 'all' && !q ? t('No patients in this ward yet.') : t('No patients match this filter.')} action={<button type="button" className="min-h-12 font-semibold text-primary-600" onClick={() => (setQ(''), setParams({}))}><Users className="mr-1 inline size-5" aria-hidden />{t('Show all patients')}</button>} />
          )}
        </Loadable>
      </div>
    </div>
  )
}
