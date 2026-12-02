import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CountUp } from '../utils/motion';

interface Props {
  label: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  tone?: 'neutral' | 'danger' | 'warning';
  to?: string;
}

export function StatTile({ label, value, icon: Icon, trend, tone = 'neutral', to }: Props) {
  const iconTone =
    tone === 'danger'
      ? 'bg-danger-bg text-danger-text border-danger-border'
      : tone === 'warning'
        ? 'bg-warning-bg text-warning-text border-warning-border'
        : 'bg-primary-50 text-primary-600 border-primary-100';

  const cardTone =
    tone === 'danger'
      ? 'border-danger-border'
      : tone === 'warning'
        ? 'border-warning-border'
        : 'border-border-subtle';

  const body: ReactNode = (
    <>
      <div className="flex items-center gap-3">
        <span aria-hidden className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-control border ${iconTone}`}>
          <Icon size={20} strokeWidth={1.75} />
        </span>
        <span className="text-sm font-semibold text-ink-700">{label}</span>
      </div>
      <div className={`mt-3 text-[28px] font-bold leading-9 tracking-tight tabular-nums ${tone === 'danger' ? 'text-danger-text' : 'text-ink-900'}`}>
        <CountUp value={value} />
      </div>
      {trend && <div className="mt-1 text-sm text-ink-500">{trend}</div>}
    </>
  );

  const cls = `block h-full w-full rounded-card border bg-surface p-5 text-left ${cardTone}`;
  if (to) {
    return (
      <Link to={to} className={`${cls} transition-colors hover:border-primary-600 hover:bg-primary-50/30`}>
        {body}
      </Link>
    );
  }
  return <div className={cls}>{body}</div>;
}
