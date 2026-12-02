import { AlertCircle, Inbox, RefreshCw, ServerOff, type LucideIcon } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { useStore, useT } from '../state/store';
import { useParallax } from '../utils/motion';

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-control bg-border-subtle ${className}`} />;
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  const t = useT();
  return (
    <div role="status" aria-label={t('state.loading')} className="space-y-3 p-6">
      <Skeleton className="h-9 w-1/3" />
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-11 w-full" />
      ))}
    </div>
  );
}

export function PageSkeleton() {
  const t = useT();
  return (
    <div role="status" aria-label={t('state.loading')} className="space-y-6">
      <div className="grid grid-cols-4 gap-6">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-card" />
    </div>
  );
}

function StateBox({ icon: Icon, tone, title, body, children }: { icon: LucideIcon; tone: string; title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className={`flex h-12 w-12 items-center justify-center rounded-full ${tone}`}>
        <Icon size={24} strokeWidth={1.75} aria-hidden />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-ink-900">{title}</h2>
      {body && <p className="mt-1 max-w-md text-ink-700">{body}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

function EmptyIllustration() {
  const box = useRef<HTMLDivElement>(null);
  useParallax(box);
  return (
    <div ref={box} aria-hidden className="relative flex h-24 w-24 items-center justify-center">
      <div data-speed="-0.3" className="absolute inset-0 rounded-full border border-primary-100" />
      <div data-speed="0.2" className="absolute inset-3 rounded-full border border-dashed border-primary-100" />
      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-primary-600 bg-surface text-primary-600">
        <Inbox size={24} strokeWidth={1.5} />
      </span>
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <EmptyIllustration />
      <h2 className="mt-4 text-lg font-semibold text-ink-900">{title}</h2>
      {body && <p className="mt-1 max-w-md text-ink-700">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  return (
    <StateBox icon={AlertCircle} tone="bg-danger-bg text-danger-text" title={t('state.error')} body={t('state.errorBody')}>
      <button type="button" onClick={onRetry} className="btn-secondary">
        <RefreshCw size={16} aria-hidden /> {t('state.retry')}
      </button>
    </StateBox>
  );
}

export function ServerBanner() {
  const { serverDown } = useStore();
  const t = useT();
  if (!serverDown) return null;
  return (
    <div role="alert" className="flex items-center gap-2 border-b border-warning-border bg-warning-bg px-8 py-3 text-warning-text">
      <ServerOff size={20} strokeWidth={1.75} aria-hidden />
      <span className="font-semibold">{t('server.banner')}</span>
    </div>
  );
}
