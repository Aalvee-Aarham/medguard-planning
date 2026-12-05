import {
  AlarmClock, AlertTriangle, Ban, BedDouble, Brush, CalendarClock, Check, CheckCircle2, Clock, Eye, Hourglass, Info, Pause, PersonStanding, ShieldCheck,
  Siren, Sparkles, Square, UserRound, WifiOff, Wrench, XCircle, type LucideIcon,
} from 'lucide-react'
import { useT } from '../i18n'
import { cx } from './ui'
import { fmtDateTime } from '../lib/format'

type Tone = 'danger' | 'warning' | 'info' | 'success' | 'neutral' | 'check' | 'overdue' | 'due' | 'approval'
export const TONE: Record<Tone, string> = {
  danger: 'bg-danger-bg text-danger-text border-danger-border',
  warning: 'bg-warning-bg text-warning-text border-warning-border',
  info: 'bg-primary-50 text-primary-600 border-primary-100',
  success: 'bg-success-bg text-success-text border-success-border',
  neutral: 'bg-neutral-bg text-neutral-text border-border-subtle',
  check: 'bg-check-bg text-check-text border-warning-border border-dashed',
  overdue: 'bg-danger-bg text-danger-text border-danger-border',
  due: 'bg-warning-bg text-warning-text border-warning-border',
  approval: 'bg-warning-bg text-warning-text border-warning-border',
}

// Status = colour + icon + word (rule 7). Overdue, due now and fall risk look alike to red–green colour-blind eyes,
// so each has its own icon shape: alarm clock, plain clock, standing figure.
const STATUS: Record<string, [Tone, LucideIcon, string]> = {
  overdue: ['overdue', AlarmClock, 'Overdue'],
  due: ['due', Clock, 'Due now'],
  now: ['due', Clock, 'Due now'],
  next: ['neutral', CalendarClock, 'Next'],
  later: ['neutral', CalendarClock, 'Later'],
  given: ['success', Check, 'Given'],
  late: ['warning', Clock, 'Given late'],
  missed: ['danger', XCircle, 'Missed'],
  notGiven: ['warning', Ban, 'Not given'],
  held: ['neutral', Pause, 'Held'],
  awaiting: ['approval', Hourglass, 'Awaiting approval'],
  offline: ['warning', WifiOff, 'Offline'],
  verified: ['success', ShieldCheck, 'Verified'],
  active: ['success', CheckCircle2, 'Active'],
  approved: ['success', CheckCircle2, 'Approved'],
  stopped: ['neutral', Square, 'Stopped'],
  rejected: ['danger', XCircle, 'Rejected'],
  occupied: ['info', BedDouble, 'Occupied'],
  ready: ['success', CheckCircle2, 'Ready'],
  cleaning: ['warning', Brush, 'Cleaning'],
  out: ['neutral', Wrench, 'Out of service'],
  critical: ['danger', Siren, 'Critical'],
  high: ['warning', AlertTriangle, 'High'],
  normal: ['info', Info, 'Normal'],
  fallHigh: ['danger', PersonStanding, 'High fall risk'],
  fallMedium: ['danger', PersonStanding, 'Medium fall risk'],
  fallLow: ['neutral', UserRound, 'Low fall risk'],
  emergency: ['danger', Siren, 'Emergency'],
  urgent: ['warning', AlertTriangle, 'Urgent'],
  routine: ['neutral', Clock, 'Routine'],
  pending: ['warning', Hourglass, 'Pending'],
  declined: ['neutral', XCircle, 'Declined'],
  newResult: ['info', Sparkles, 'New results'],
  open: ['warning', AlertTriangle, 'Open'],
  acknowledged: ['success', Check, 'Acknowledged'],
  escalated: ['danger', Siren, 'Escalated'],
  synced: ['success', CheckCircle2, 'Synced'],
  waiting: ['warning', Hourglass, 'Waiting to sync'],
  camera: ['info', Eye, 'Visit seen by camera'],
}

/** The most urgent status also reads heavier, so it stands out even without colour */
const STRONG = new Set(['overdue'])

export function StatusChip({ status, label, className }: { status: keyof typeof STATUS | string; label?: string; className?: string }) {
  const t = useT()
  const [tone, Icon, word] = STATUS[status] ?? STATUS.normal
  return (
    // soft pill, no outline; only the dashed "check" tone keeps a border because the dash carries meaning
    <span className={cx('inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-small', tone === 'check' && 'border', STRONG.has(status) ? 'font-bold' : 'font-semibold', TONE[tone], className)}>
      <Icon className="size-4" strokeWidth={STRONG.has(status) ? 2.5 : 2} aria-hidden />
      {label ?? t(word)}
    </span>
  )
}

const FLAG_TEXT: Record<Tone, string> = {
  danger: 'text-danger-text',
  warning: 'text-warning-text',
  info: 'text-primary-700',
  success: 'text-success-text',
  neutral: 'text-neutral-text',
  check: 'text-check-text',
  overdue: 'text-danger-text',
  due: 'text-warning-text',
  approval: 'text-warning-text',
}

/** Secondary flag: icon + word in the status colour, no pill, so the one StatusChip in a row stays the loudest thing */
export function Flag({ status, label }: { status: keyof typeof STATUS | string; label?: string }) {
  const t = useT()
  const [tone, Icon, word] = STATUS[status] ?? STATUS.normal
  return (
    <span className={cx('inline-flex items-center gap-1 text-small', STRONG.has(status) ? 'font-bold' : 'font-semibold', FLAG_TEXT[tone])}>
      <Icon className="size-4 shrink-0" strokeWidth={STRONG.has(status) ? 2.5 : 2} aria-hidden />
      {label ?? t(word)}
    </span>
  )
}

/** Rule 2: every data point shows its source. Caption size with an icon. */
export function SourceLabel({ children, icon: Icon = Info, className }: { children: React.ReactNode; icon?: LucideIcon; className?: string }) {
  return (
    <p className={cx('flex items-center gap-1 text-caption text-ink-700', className)}>
      <Icon className="size-3.5 shrink-0" strokeWidth={2} aria-hidden />
      {children}
    </p>
  )
}

/**
 * AI-read field: amber "AI read: check this" until a person confirms, then "Confirmed by Nurse Rina, 8:05 AM".
 * Low confidence (< 0.75): amber background, dashed border, warning icon.
 */
export function AiField({ label, value, confidence, confirmedBy, confirmedAt, onConfirm, onEdit, children }: { label: string; value: React.ReactNode; confidence: number; confirmedBy?: string; confirmedAt?: string; onConfirm?: () => void; onEdit?: () => void; children?: React.ReactNode }) {
  const t = useT()
  const low = confidence < 0.75 && !confirmedBy
  return (
    <div className={cx('rounded-card border p-3', low ? 'border-2 border-dashed border-warning-border bg-check-bg' : 'border-border-subtle bg-surface')}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-small font-semibold text-ink-700">{t(label)}</p>
          <p className="text-body font-semibold text-ink-900 tabular">{value}</p>
        </div>
        {low && <AlertTriangle className="mt-1 size-5 shrink-0 text-check-text" strokeWidth={1.75} aria-label={t('Low confidence')} />}
      </div>
      {children}
      {confirmedBy ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <SourceLabel icon={CheckCircle2} className="text-success-text">
            {t('Confirmed by {name}, {time}', { name: confirmedBy, time: confirmedAt ? fmtDateTime(confirmedAt) : '' })}
          </SourceLabel>
          {onEdit && (
            <button type="button" onClick={onEdit} className="ml-auto min-h-10 rounded-control px-3 text-small font-semibold text-primary-600 hover:bg-primary-50">
              {t('Edit')}
            </button>
          )}
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className={cx('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-caption font-semibold', TONE.check)}>
            <Sparkles className="size-3.5" aria-hidden />
            {low ? t('AI read: low confidence, check this') : t('AI read: check this')}
          </span>
          <div className="ml-auto flex gap-2">
            {onEdit && (
              <button type="button" onClick={onEdit} className="min-h-10 rounded-control px-3 text-small font-semibold text-primary-600 hover:bg-primary-50">
                {t('Edit')}
              </button>
            )}
            {onConfirm && (
              <button type="button" onClick={onConfirm} className="min-h-10 rounded-control border border-primary-600 px-3 text-small font-semibold text-primary-600 hover:bg-primary-50">
                {t('Confirm')}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
