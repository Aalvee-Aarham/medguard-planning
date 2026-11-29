import { AlertTriangle, ShieldCheck } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../state/store'
import { bedNoOf } from '../state/select'
import type { Patient } from '../mock/types'
import { cx } from './ui'
import { initials } from '../lib/format'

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

/**
 * Rule 4: identity on every patient screen. Photo 48 px, full name (H3), age/sex, large bed chip, patient ID.
 * Sticky under the 56 px top bar; the allergy strip sits directly below.
 */
export function PatientHeader({ p, sticky = true, bedNo }: { p: Patient | (Pick<Patient, 'id' | 'name' | 'age' | 'sex' | 'allergies'> & { bedId?: string }); sticky?: boolean; bedNo?: number }) {
  const t = useT()
  const { s } = useApp()
  const no = bedNo ?? bedNoOf(s, p as Patient)
  return (
    <div className={cx('z-20 bg-surface shadow-bar', sticky && 'sticky top-14')}>
      <div className="flex items-center gap-3 px-4 py-3">
        <PatientPhoto p={p} />
        <div className="min-w-0 flex-1">
          <p className="text-h3 font-semibold text-ink-900">{p.name}</p>
          <p className="text-small text-ink-700 tabular">
            {p.age} {p.sex === 'F' ? t('F') : t('M')} · {t('ID')} {p.id}
          </p>
        </div>
        {no > 0 && <BedChip no={no} />}
      </div>
      <AllergyStrip p={p} />
    </div>
  )
}
