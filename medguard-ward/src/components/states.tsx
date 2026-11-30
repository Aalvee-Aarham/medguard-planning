import type { ReactNode } from 'react'
import { AlertCircle, Lock, MicOff, RefreshCw, type LucideIcon } from 'lucide-react'
import { useT } from '../i18n'
import { Button, cx } from './ui'
import { EmptyArt } from './art'
import type { LoadState } from '../mock/api'

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx('skeleton rounded-card', className)} />
}

/** Skeleton of a typical list screen: never a blank screen */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  const t = useT()
  return (
    <div role="status" aria-label={t('Loading')} className="flex flex-col gap-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-card border border-border-subtle bg-surface p-4">
          <Skeleton className="size-12 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/3 rounded-control" />
            <Skeleton className="h-3 w-1/3 rounded-control" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Why it is empty and the one action to fill it */
export function EmptyState({ text, action, art = 'docs', bare }: { text: string; action?: ReactNode; art?: 'docs' | 'pills' | 'chat' | 'people' | 'bell' | 'search'; bare?: boolean }) {
  return (
    <div className={cx('flex flex-col items-center gap-4 bg-surface px-4 py-8 text-center', !bare && 'rounded-card border border-border-subtle')}>
      <EmptyArt kind={art} />
      <p className="max-w-xs text-body text-ink-700">{text}</p>
      {action}
    </div>
  )
}

/** What went wrong, Retry, and what was saved */
export function ErrorState({ onRetry, what, saved }: { onRetry: () => void; what?: string; saved?: string }) {
  const t = useT()
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card border border-danger-border bg-danger-bg px-4 py-8 text-center">
      <AlertCircle className="size-8 text-danger-text" strokeWidth={1.75} aria-hidden />
      <p className="font-semibold text-danger-text">{what ?? t('This did not load. The hospital server did not answer.')}</p>
      <p className="text-small text-ink-700">{saved ?? t('Nothing was lost. Your recorded actions are saved on this device.')}</p>
      <Button variant="secondary" icon={RefreshCw} onClick={onRetry}>
        {t('Retry')}
      </Button>
    </div>
  )
}

export function Loadable({ state, retry, skeleton, children }: { state: LoadState; retry: () => void; skeleton?: ReactNode; children: ReactNode }) {
  if (state === 'loading') return <>{skeleton ?? <ListSkeleton />}</>
  if (state === 'error') return <ErrorState onRetry={retry} />
  return <>{children}</>
}

/** No access: role can't see this; who to ask */
export function NoAccess() {
  const t = useT()
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-border-subtle bg-neutral-bg px-4 py-8 text-center text-neutral-text">
      <Lock className="size-8" strokeWidth={1.75} aria-hidden />
      <p className="font-semibold">{t("Your role can't see this. Ask the ward manager.")}</p>
    </div>
  )
}

/** Permission denied: camera or microphone blocked. Why it is needed, and how to allow it. */
export function PermissionDenied({ what }: { what: 'camera' | 'microphone' }) {
  const t = useT()
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card border border-warning-border bg-warning-bg px-4 py-6 text-center text-warning-text">
      <MicOff className="size-8" strokeWidth={1.75} aria-hidden />
      <p className="font-semibold">{what === 'camera' ? t('Camera is blocked') : t('Microphone is blocked')}</p>
      <p className="text-small text-ink-700">
        {what === 'camera'
          ? t('The camera is needed to scan QR codes and photograph prescriptions. Allow it in your browser or device settings.')
          : t('The microphone is needed for voice commands. Allow it in your browser or device settings, or type instead.')}
      </p>
    </div>
  )
}

export function FullMessage({ icon: Icon, title, body, action, tone = 'primary' }: { icon: LucideIcon; title: string; body: ReactNode; action?: ReactNode; tone?: 'primary' | 'warning' }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-page px-6 text-center">
      <span className={cx('grid size-16 place-items-center rounded-full', tone === 'warning' ? 'bg-warning-bg text-warning-text' : 'bg-primary-50 text-primary-600')}>
        <Icon className="size-8" strokeWidth={1.75} aria-hidden />
      </span>
      <h1 className="text-h1 font-semibold">{title}</h1>
      <div className="max-w-sm text-body text-ink-700">{body}</div>
      {action}
    </div>
  )
}
