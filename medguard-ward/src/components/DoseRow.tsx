import { useLocation, useNavigate } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../state/store'
import { bedNoOf, orderOf, patientById } from '../state/select'
import { doseGroup, medLine } from '../lib/clinical'
import { dur, fmtTime } from '../lib/format'
import type { Dose } from '../mock/types'
import { StatusChip } from './status'
import { BedTag, Button, cx, TYPE } from './ui'

/** Opens a route as a sheet over the current screen (W37 Give dose is `/doses/:doseId`) */
export function useOpenSheet() {
  const nav = useNavigate()
  const loc = useLocation()
  return (path: string) => nav(path, { state: { bg: (loc.state as { bg?: unknown } | null)?.bg ?? loc } })
}

const STRIPE = { overdue: 'border-l-danger-text', now: 'border-l-warning-text', next: 'border-l-transparent', later: 'border-l-transparent' } as const

/**
 * Dose row (W10): time · "Insulin 10 units SC" · bed + name · status chip · Give.
 * Phone: time moves under the drug so the drug name gets the full width. Never animated (README safety rule).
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
  const chip = <StatusChip status={g === 'overdue' ? 'overdue' : g === 'now' ? 'due' : 'next'} label={g === 'overdue' ? t('Overdue {d}', { d: dur(late) }) : undefined} />
  return (
    <li className={cx('flex min-h-18 flex-wrap items-center gap-x-4 gap-y-2 border-l-4 py-3 pr-4 pl-3 lg:pr-6 lg:pl-5', STRIPE[g])}>
      <p className={cx('hidden w-20 shrink-0 sm:block', TYPE.time)}>{fmtTime(dose.due)}</p>
      {/* at large text, Give wraps below instead of pushing the row off screen */}
      <div className="min-w-0 flex-[1_1_180px]">
        {/* zero-width space lets "Levodopa/Carbidopa" break at the slash, not mid-word */}
        <p className={cx(TYPE.item, 'tabular')}>{medLine(o).replaceAll('/', '/​')}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={cx('sm:hidden', TYPE.time)}>{fmtTime(dose.due)}</span>
          {showPatient && (
            <>
              <BedTag no={bedNoOf(s, p)} />
              <span className={TYPE.context}>{p.name}</span>
            </>
          )}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="sm:hidden">{chip}</span>
          {dose.cameraVisitAt && g !== 'next' && (
            <span className={cx('inline-flex items-center gap-1', TYPE.meta)}>
              <Eye className="size-3.5" aria-hidden />
              {t('Visit seen by camera {time}', { time: fmtTime(dose.cameraVisitAt) })}
            </span>
          )}
        </div>
      </div>
      <span className="hidden shrink-0 sm:block">{chip}</span>
      {can('giveDose') && (
        <Button
          variant={g === 'overdue' ? 'primary' : 'secondary'}
          onClick={() => open(`/doses/${dose.id}`)}
          aria-label={t('Give {drug} to {name}', { drug: o.drug, name: p.name })}
          className="ml-auto min-w-24 shrink-0"
        >
          {t('Give')}
        </Button>
      )}
    </li>
  )
}
