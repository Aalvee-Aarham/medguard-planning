// C. W13 Patient list: a full-width table, most urgent first. Opening a row shows the full profile.
import { useEffect, useState } from 'react'
import { Outlet, useMatch, useSearchParams } from 'react-router-dom'
import { ChevronRight, Search, UserPlus, Users } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { bedNoOf, byUrgency, myAlerts, myPatients, orderOf, ward, wardPatients } from '../../state/select'
import { doseGroup, medLine } from '../../lib/clinical'
import { dur, fmtTime } from '../../lib/format'
import { useFakeLoad } from '../../mock/api'
import type { Patient } from '../../mock/types'
import { Button, cx, Screen, TYPE, GrowLink } from '../../components/ui'
import { Flag } from '../../components/status'
import { EmptyState, Loadable } from '../../components/states'

const FILTERS = [
  ['all', 'All'],
  ['mine', 'Mine'],
  ['overdue', 'Overdue'],
  ['fall', 'High fall risk'],
  ['results', 'New results'],
  ['awaiting', 'Awaiting approval'],
] as const

// Bed · patient · next dose · status · chevron. Phones stack the row instead of scrolling sideways.
const COLS = 'md:grid md:grid-cols-[48px_minmax(0,1fr)_minmax(0,240px)_minmax(0,220px)_20px] md:gap-4'

export function PatientsShell() {
  const detail = useMatch('/patients/:id/*')
  return detail ? <Outlet /> : <PatientList />
}

function BedTile({ no, tone }: { no: number; tone?: 'overdue' | 'alert' }) {
  const t = useT()
  return (
    <span className={cx('grid size-10 shrink-0 place-items-center rounded-full font-bold tabular', tone === 'overdue' ? 'bg-overdue-bg text-overdue-text' : tone === 'alert' ? 'bg-danger-bg text-danger-text' : 'bg-neutral-bg text-ink-900')}>
      <span className="sr-only">{t('Bed {n}', { n: no })}</span>
      <span aria-hidden>{no}</span>
    </span>
  )
}

function PatientRow({ p, mine }: { p: Patient; mine: boolean }) {
  const t = useT()
  const { s, me, can, now } = useApp()
  const no = bedNoOf(s, p)
  if (!can('fullProfile'))
    // Admission desk: name + bed only (section 8)
    return (
      <li className="flex min-h-16 items-center gap-4 px-4 py-3 lg:px-6">
        <BedTile no={no} />
        <span className="font-semibold">{p.name}</span>
      </li>
    )
  const next = s.doses.filter((d) => d.patientId === p.id && d.status === 'due').sort((a, b) => a.due.localeCompare(b.due))[0]
  const o = orderOf(s, next)
  const g = next ? doseGroup(next, now) : undefined
  const alert = myAlerts(s, me).some((a) => a.patientId === p.id && !a.closedAt && !a.ackAt && a.tier !== 'normal')
  const awaiting = s.orders.some((x) => x.patientId === p.id && x.status === 'awaiting')
  return (
    <li>
      <GrowLink to={`/patients/${p.id}`} className={cx('flex min-h-18 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 transition-colors hover:bg-primary-50 lg:px-6', COLS)}>
        <BedTile no={no} tone={g === 'overdue' ? 'overdue' : alert ? 'alert' : undefined} />
        <span className="min-w-0 flex-[1_1_160px]">
          <span className={cx('flex flex-wrap items-center gap-2', TYPE.item)}>
            {p.name}
            {mine && <span className="rounded-control bg-primary-50 px-2 text-caption font-semibold text-primary-700">{t('Mine')}</span>}
          </span>
          <span className={cx('block tabular', TYPE.info)}>
            {t('ID')} {p.id} · {p.age} {p.sex === 'F' ? t('F') : t('M')}
          </span>
        </span>
        <span className="min-w-0 basis-full pl-14 md:basis-auto md:pl-0">
          {next && o ? (
            <>
              <span className={cx('block text-small font-semibold tabular', g === 'overdue' ? 'text-overdue-text' : 'text-ink-700')}>{fmtTime(next.due)}</span>
              <span className={cx('block tabular', TYPE.context)}>{medLine(o)}</span>
            </>
          ) : (
            <span className="text-ink-500">—</span>
          )}
        </span>
        {/* Flags only, no pills: the dose state first */}
        <span className="flex min-w-0 basis-full flex-col items-start gap-1 pl-14 max-md:empty:hidden md:basis-auto md:pl-0">
          {g === 'overdue' && <Flag status="overdue" label={t('Overdue {d}', { d: dur(now - new Date(next!.due).getTime()) })} />}
          {g === 'now' && <Flag status="due" />}
          {(p.fallRisk === 'high' || awaiting || p.newResults) && (
            <span className="flex flex-wrap gap-x-3 gap-y-1">
              {p.fallRisk === 'high' && <Flag status="fallHigh" />}
              {awaiting && <Flag status="awaiting" />}
              {p.newResults && <Flag status="newResult" />}
            </span>
          )}
        </span>
        <ChevronRight className="hidden size-5 justify-self-end text-ink-500 md:block" aria-hidden />
      </GrowLink>
    </li>
  )
}

export function PatientList() {
  const t = useT()
  const { s, me, can, now } = useApp()
  const [params, setParams] = useSearchParams()
  const urlQ = params.get('q')
  const [q, setQ] = useState(urlQ ?? '')
  // a new search from the top bar; filters drop ?q= but keep what was typed
  useEffect(() => {
    if (urlQ !== null) setQ(urlQ)
  }, [urlQ])
  const f = (params.get('f') ?? 'all') as (typeof FILTERS)[number][0]
  const sort = params.get('sort') === 'bed' ? 'bed' : 'urgent'
  const setParam = (key: string, value?: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('q')
    setParams(next, { replace: true })
  }
  const { state, retry } = useFakeLoad('patients')
  const full = can('fullProfile')
  const all = wardPatients(s)
  const mineIds = new Set(myPatients(s, me).map((p) => p.id))
  // "Mine" only means something when it is part of the ward (a senior nurse's is the whole ward)
  const tagMine = mineIds.size < all.length
  const filtered = all.filter((p) => {
    if (q && !`${p.name} ${p.id} ${bedNoOf(s, p)}`.toLowerCase().includes(q.toLowerCase())) return false
    if (f === 'mine') return mineIds.has(p.id)
    if (f === 'overdue') return s.doses.some((d) => d.patientId === p.id && d.status === 'due' && doseGroup(d, now) === 'overdue')
    if (f === 'fall') return p.fallRisk === 'high'
    if (f === 'results') return !!p.newResults
    if (f === 'awaiting') return s.orders.some((o) => o.patientId === p.id && o.status === 'awaiting')
    return true
  })
  const list = sort === 'bed' || !full ? filtered : byUrgency(s, me, filtered, now)
  return (
    <Screen wide rise>
      <div className="flex flex-col gap-6">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-h1 font-semibold">{t('Patients')}</h1>
            <p className="mt-1 text-body text-ink-700">
              {ward(s).name}
              {full && ` · ${sort === 'urgent' ? t('Most urgent first') : t('By bed number')}`}
            </p>
          </div>
          {can('admit') && (
            <Button icon={UserPlus} to="/admit" className="shrink-0 max-sm:px-3">
              {/* phone: icon only, the name stays for screen readers */}
              <span className="max-sm:sr-only">{t('Admit patient')}</span>
            </Button>
          )}
        </div>
        {/* The top bar search starts at 1024 px; below that the page keeps its own */}
        <label className="relative block lg:hidden">
          <span className="sr-only">{t('Search by name, bed or ID')}</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-ink-500" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search by name, bed or ID')} className="h-12 w-full rounded-control border border-border-input bg-surface pr-3 pl-10 text-body focus:border-2 focus:border-primary-600 focus:outline-none focus:ring-4 focus:ring-primary-100" />
        </label>
        <section aria-label={t('Patient list')} className="overflow-hidden rounded-card border border-border-subtle bg-surface">
          <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-4 py-3 lg:px-6">
            <div role="group" aria-label={t('Filters')} className="no-scrollbar flex max-w-full min-w-0 gap-1 overflow-x-auto rounded-control bg-neutral-bg p-1 md:flex-wrap">
              {FILTERS.map(([k, label]) => (
                <button key={k} type="button" aria-pressed={f === k} onClick={() => setParam('f', k === 'all' ? undefined : k)} className={cx('min-h-10 shrink-0 rounded-control px-3 text-small font-semibold whitespace-nowrap transition-colors', f === k ? 'bg-surface text-ink-900 shadow-bar' : 'text-ink-700 hover:text-ink-900')}>
                  {t(label)}
                </button>
              ))}
            </div>
            {full && (
              <label className="flex items-center gap-2 text-small font-semibold text-ink-700">
                {t('Sort')}
                <select value={sort} onChange={(e) => setParam('sort', e.target.value === 'bed' ? 'bed' : undefined)} className="min-h-10 rounded-control border border-border-input bg-surface px-3 text-small font-semibold text-ink-900">
                  <option value="urgent">{t('Most urgent first')}</option>
                  <option value="bed">{t('Bed number')}</option>
                </select>
              </label>
            )}
          </div>
          {q && (
            <div className="flex flex-wrap items-center gap-2 border-b border-primary-100 bg-primary-50 px-4 py-1 text-small text-primary-700 lg:px-6">
              {t('Results for “{q}”', { q })}
              <button type="button" onClick={() => (setQ(''), setParam('q'))} className="min-h-10 font-semibold underline">
                {t('Clear search')}
              </button>
            </div>
          )}
          <Loadable state={state} retry={retry}>
            {list.length ? (
              <>
                {full && (
                  <div aria-hidden className={cx('hidden min-h-10 items-center border-b border-border-subtle bg-page px-6 text-small font-semibold text-ink-700', COLS)}>
                    <span className="whitespace-nowrap">{t('Bed')}</span>
                    <span>{t('Patient')}</span>
                    <span>{t('Next dose')}</span>
                    <span>{t('Status')}</span>
                    <span />
                  </div>
                )}
                <ul className="divide-y divide-border-subtle">
                  {list.map((p) => (
                    <PatientRow key={p.id} p={p} mine={tagMine && mineIds.has(p.id)} />
                  ))}
                </ul>
              </>
            ) : (
              <EmptyState
                bare
                art="people"
                text={f === 'all' && !q ? t('No patients in this ward yet.') : t('No patients match this filter.')}
                action={
                  <button type="button" className="min-h-12 font-semibold text-primary-600" onClick={() => (setQ(''), setParams({}))}>
                    <Users className="mr-1 inline size-5" aria-hidden />
                    {t('Show all patients')}
                  </button>
                }
              />
            )}
          </Loadable>
          <p className="border-t border-border-subtle bg-page px-4 py-3 text-small text-ink-700 lg:px-6">
            {t('Showing {n} patients', { n: list.length })}
            {full && ` · ${t('Open a row to see the full profile')}`}
          </p>
        </section>
      </div>
    </Screen>
  )
}
