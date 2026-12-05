import { useEffect, useState } from 'react'
import { AlertTriangle, ShieldCheck } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../state/store'
import { bedNoOf, orderOf, staffById } from '../state/select'
import { doseGroup, groupDoses, medLine, outOfRange, stayDay, VITALS } from '../lib/clinical'
import { Flag, StatusChip } from './status'
import type { Patient } from '../mock/types'
import { cx } from './ui'
import { fmtTime, initials } from '../lib/format'

/** Mock photo: initials on a tinted circle. Camera views never show photos or names (rule 4). */
export function PatientPhoto({ p, size = 48 }: { p: Pick<Patient, 'name' | 'sex'>; size?: number }) {
  return (
    <span aria-hidden style={{ width: size, height: size, fontSize: size * 0.36 }} className={cx('grid shrink-0 place-items-center rounded-full font-semibold', p.sex === 'F' ? 'bg-primary-100 text-primary-700' : 'bg-neutral-bg text-neutral-text')}>
      {initials(p.name)}
    </span>
  )
}

export function BedChip({ no, size = 'lg' }: { no: number; size?: 'lg' | 'sm' }) {
  const t = useT()
  return (
    <span className={cx('inline-flex shrink-0 items-center rounded-full bg-primary-600 font-bold text-white tabular', size === 'lg' ? 'min-h-10 px-4 text-h3' : 'min-h-7 px-2.5 text-small')}>
      {t('Bed {n}', { n: no })}
    </span>
  )
}

/** Rule 5: allergies always pinned. Red with the list, neutral "No known allergies", never blank. */
export function AllergyStrip({ p, className }: { p: Pick<Patient, 'allergies'>; className?: string }) {
  const t = useT()
  if (!p.allergies)
    return (
      <div role="note" className={cx('flex items-center gap-2 border-y border-warning-border bg-warning-bg px-4 py-2 text-body font-semibold text-warning-text', className)}>
        <AlertTriangle className="size-5 shrink-0" strokeWidth={2} aria-hidden />
        {t('Allergies not recorded yet. Ask before giving any medicine.')}
      </div>
    )
  if (!p.allergies.length)
    return (
      <div role="note" className={cx('flex items-center gap-2 border-y border-border-subtle bg-neutral-bg px-4 py-2 text-body font-semibold text-neutral-text', className)}>
        <ShieldCheck className="size-5 shrink-0" strokeWidth={2} aria-hidden />
        {t('No known allergies')}
      </div>
    )
  return (
    <div role="note" className={cx('flex items-start gap-2 border-y border-danger-border bg-danger-bg px-4 py-2 text-body font-semibold text-danger-text', className)}>
      <AlertTriangle className="mt-0.5 size-5 shrink-0" strokeWidth={2} aria-hidden />
      <span>
        {t('Allergies')}: {p.allergies.map((a) => a.name).join(', ')}
      </span>
    </div>
  )
}

/** True once the page is scrolled; the two thresholds are far apart so shrinking the header cannot flip it back */
function useScrolled(on: boolean) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    if (!on) return
    const check = () => setScrolled((was) => window.scrollY > (was ? 16 : 120))
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [on])
  return scrolled
}

/**
 * Rule 4: identity on every patient screen. Photo, full name, age/sex, large bed chip, patient ID.
 * Sticky under the 56 px top bar; the allergy strip sits directly below.
 * On the profile (`heading`) it is larger, shows the dose state, day of stay and attending doctor, and shrinks on scroll.
 */
export function PatientHeader({ p, sticky = true, bedNo, heading }: { p: Patient | (Pick<Patient, 'id' | 'name' | 'age' | 'sex' | 'allergies'> & { bedId?: string }); sticky?: boolean; bedNo?: number; heading?: boolean }) {
  const t = useT()
  const { s, now } = useApp()
  const no = bedNo ?? bedNoOf(s, p as Patient)
  const small = useScrolled(!!heading && sticky)
  const big = !!heading && !small
  const stay = heading && 'admittedAt' in p ? p : undefined
  const due = stay ? groupDoses(s.doses.filter((d) => d.patientId === p.id && d.status === 'due'), now) : undefined
  const state = due?.overdue.length ? 'overdue' : due?.now.length ? 'due' : undefined
  const doctor = stay ? staffById(s, stay.attending)?.name : undefined
  return (
    <div className={cx('z-20 bg-surface shadow-bar', sticky && 'sticky top-16')}>
      <div data-hero={heading || undefined} className={cx('flex items-center gap-3 bg-surface px-4', big ? 'py-3 lg:gap-4 lg:px-6' : heading ? 'py-2' : 'py-3')}>
        <span className={cx('rounded-full', heading && 'ring-2 ring-offset-2', state === 'overdue' ? 'ring-danger-text' : state === 'due' ? 'ring-warning-text' : 'ring-primary-100')}>
          <PatientPhoto p={p} size={big ? 56 : heading ? 36 : 48} />
        </span>
        <div className="min-w-0 flex-1">
          {/* The patient's name is the page heading on the profile; elsewhere (sheets, panels) it is plain text */}
          {/* Phone: the dose state shares the age/ID line. Wider: it sits beside the name. */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {heading ? <h1 className={cx('basis-full font-semibold text-ink-900 md:basis-auto', big ? 'text-h2 lg:text-h1' : 'text-h3')}>{p.name}</h1> : <p className="basis-full text-h3 font-semibold text-ink-900">{p.name}</p>}
            <p className="text-small text-ink-700 tabular md:order-last md:basis-full">
              {p.age} {p.sex === 'F' ? t('F') : t('M')} · {t('ID')} {p.id}
              {big && stay && ` · ${t('Day {n}', { n: stayDay(stay.admittedAt, now) })}`}
              {big && doctor && <span className="hidden md:inline"> · {doctor}</span>}
            </p>
            {state && <StatusChip status={state} />}
          </div>
        </div>
        {no > 0 && <BedChip no={no} />}
      </div>
      <AllergyStrip p={p} />
    </div>
  )
}

/** Side panel on wide screens: who this is, what is next and the latest vitals, so nobody has to leave the form to check */
export function PatientFacts({ p, meds }: { p: Patient; meds?: boolean }) {
  const t = useT()
  const { s, now } = useApp()
  const next = s.doses.filter((d) => d.patientId === p.id && d.status === 'due').sort((a, b) => a.due.localeCompare(b.due))[0]
  const order = orderOf(s, next)
  const group = next ? doseGroup(next, now) : undefined
  const last = s.vitals.filter((v) => v.patientId === p.id).sort((a, b) => b.at.localeCompare(a.at))[0]
  const active = s.orders.filter((o) => o.patientId === p.id && o.status === 'active')
  const label = 'text-small font-semibold text-ink-700'
  return (
    <>
      <div className="flex flex-col gap-3 rounded-card border border-border-subtle bg-surface p-4">
        <div>
          <p className={label}>{t('Diagnosis')}</p>
          <p className="font-semibold">{p.diagnosis}</p>
        </div>
        {p.fallRisk === 'high' && <Flag status="fallHigh" />}
        {next && order && (
          <div>
            <p className={label}>{t('Next dose')}</p>
            <p className="font-semibold tabular">
              {fmtTime(next.due)} · {medLine(order)}
            </p>
            {(group === 'overdue' || group === 'now') && <Flag status={group === 'overdue' ? 'overdue' : 'due'} />}
          </div>
        )}
      </div>
      {meds && active.length > 0 && (
        <div className="rounded-card border border-border-subtle bg-surface p-4">
          <p className={label}>{t('Active medicines')}</p>
          <ul className="mt-1 flex flex-col gap-1 tabular">
            {active.map((o) => (
              <li key={o.id}>{medLine(o)}</li>
            ))}
          </ul>
        </div>
      )}
      {last && (
        <div className="rounded-card border border-border-subtle bg-surface p-4">
          <p className={label}>
            {t('Last vitals')} · <span className="tabular">{fmtTime(last.at)}</span>
          </p>
          <dl className="mt-1 divide-y divide-border-subtle">
            {VITALS.filter((d) => last[d.key] != null).map((d) => {
              const value = last[d.key]!
              const out = outOfRange(d.key, value)
              return (
                <div key={d.key} className="flex items-baseline justify-between gap-3 py-1.5">
                  <dt className="text-small text-ink-700">
                    {t(d.label)}
                    <span className="block text-caption text-ink-500 tabular">
                      {t('Normal range')}: {d.lo}–{d.hi}
                    </span>
                  </dt>
                  <dd className={cx('text-right font-semibold tabular', out && 'text-danger-text')}>
                    {out && <AlertTriangle className="mr-1 inline size-4" aria-hidden />}
                    {value} {d.unit}
                    {out && <span className="block text-caption">{value < d.lo ? t('Below') : t('Above')}</span>}
                  </dd>
                </div>
              )
            })}
          </dl>
        </div>
      )}
    </>
  )
}
