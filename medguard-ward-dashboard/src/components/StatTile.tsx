// Label + big number + short detail (PLAN.md section 5). Soft card with a glossy icon tile.
// tone="danger" only when the number needs attention (e.g. open alerts). Optional link or action.
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CountUp } from '../utils/motion';

interface Props {
  label: string;
  value: string | number;
  icon: LucideIcon;
  /** Small line under the number, e.g. "1 ready · 1 cleaning". */
  trend?: string;
  tone?: 'neutral' | 'danger';
  /** Page the tile opens. */
  to?: string;
  /** Action instead of a link (e.g. open the alerts panel). */
  onClick?: () => void;
}

export function StatTile({ label, value, icon: Icon, trend, tone = 'neutral', to, onClick }: Props) {
  const danger = tone === 'danger';
  const body: ReactNode = (
    <>
      <span className="flex items-center gap-3">
        <span
          aria-hidden
          className={`skeuo-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${danger ? 'is-danger' : ''}`}
        >
          <Icon size={20} strokeWidth={1.75} />
        </span>
        <span className="text-sm font-semibold text-ink-700">{label}</span>
      </span>
      <span className={`mt-3 block text-[32px] font-bold leading-10 tracking-tight tabular-nums ${danger ? 'text-danger-text' : ''}`}>
        <CountUp value={value} />
      </span>
      {trend && <span className="mt-1 block text-sm text-ink-500">{trend}</span>}
    </>
  );
  const box = `card-soft block h-full w-full p-5 text-left ${danger ? '!border-danger-border' : ''}`;
  const interactive = 'transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:!border-primary-600 motion-reduce:hover:translate-y-0';

  if (to) return <Link to={to} className={`${box} ${interactive}`}>{body}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={`${box} ${interactive}`}>{body}</button>;
  return <div className={box}>{body}</div>;
}
