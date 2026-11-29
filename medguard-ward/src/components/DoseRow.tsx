import { useLocation, useNavigate } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../state/store'
import { bedNoOf, orderOf, patientById } from '../state/select'
import { doseGroup, medLine } from '../lib/clinical'
import { dur, fmtTime } from '../lib/format'
import type { Dose } from '../mock/types'
import { StatusChip } from './status'
import { PatientPhoto } from './patient'
import { cx } from './ui'

/** Opens a route as a sheet over the current screen (W37 Give dose is `/doses/:doseId`) */
export function useOpenSheet() {
  const nav = useNavigate()
  const loc = useLocation()
  return (path: string) => nav(path, { state: { bg: (loc.state as { bg?: unknown } | null)?.bg ?? loc } })
}

/**
 * Dose row (W10): time · "Insulin 10 units SC" · bed + name · status chip · Give.
 * Never animated (README safety rule).
 */
export function DoseRow({ dose, showPatient = true }: { dose: Dose; showPatient?: boolean }) {
  const t = useT()
  const { s, can, now } = useApp()
  const open = useOpenSheet()
  const p = patientById(s, dose.patientId)
  const o = orderOf(s, dose)
  if (!p || !o) return null
  const g = doseGroup(dose, now)
  const late = now - new Date(dose.due).getTime()
  return (
    <li className={cx('flex items-center gap-3 rounded-card border p-3', g === 'overdue' ? 'border-danger-border bg-danger-bg' : 'border-border-subtle bg-surface')}>
      {showPatient && <PatientPhoto p={p} size={44} />}
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-small font-semibold text-ink-700 tabular">
          {fmtTime(dose.due)}
          {showPatient && (
            <span className="text-ink-900">
              {t('Bed {n}', { n: bedNoOf(s, p) })} · {p.name}
            </span>
          )}
        </p>
        <p className="text-body font-semibold text-ink-900 tabular">{medLine(o)}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <StatusChip status={g === 'overdue' ? 'overdue' : g === 'now' ? 'due' : 'next'} label={g === 'overdue' ? t('Overdue {d}', { d: dur(late) }) : undefined} />
          {dose.cameraVisitAt && g !== 'next' && (
            <span className="inline-flex items-center gap-1 text-caption text-ink-700">
              <Eye className="size-3.5" aria-hidden />
              {t('Visit seen by camera {time}', { time: fmtTime(dose.cameraVisitAt) })}
            </span>
          )}
        </div>
      </div>
      {can('giveDose') && (
        <button
          type="button"
          onClick={() => open(`/doses/${dose.id}`)}
          aria-label={t('Give {drug} to {name}', { drug: o.drug, name: p.name })}
          className="btn min-h-12 shrink-0 rounded-control bg-primary-600 px-4 text-body font-semibold text-white hover:bg-primary-700"
        >
          {t('Give')}
        </button>
      )}
    </li>
  )
}
