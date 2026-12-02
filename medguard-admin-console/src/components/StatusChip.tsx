import {
  Activity,
  Ban,
  CheckCircle2,
  Clock,
  Lock,
  Mail,
  OctagonAlert,
  ShieldAlert,
  TriangleAlert,
  Wifi,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useT } from '../state/store';

export type Tone = 'info' | 'success' | 'warning' | 'danger' | 'neutral' | 'primary';

const TONE_CLASSES: Record<Tone, string> = {
  info: 'bg-primary-50 text-primary-600 border-primary-100',
  success: 'bg-success-bg text-success-text border-success-border',
  warning: 'bg-warning-bg text-warning-text border-warning-border',
  danger: 'bg-danger-bg text-danger-text border-danger-border',
  neutral: 'bg-neutral-bg text-neutral-text border-border-subtle',
  primary: 'bg-primary-100 text-primary-700 border-primary-100',
};

export type StatusKind =
  | 'active'
  | 'invited'
  | 'deactivated'
  | 'oos'
  | 'inService'
  | 'online'
  | 'offline'
  | 'pending'
  | 'reviewed'
  | 'escalated'
  | 'healthy'
  | 'degraded'
  | 'critical'
  | 'onboarding'
  | 'suspended'
  | 'paid'
  | 'due'
  | 'overdue'
  | 'passed'
  | 'failed'
  | 'verified'
  | 'locked'
  | 'revoked';

const STATUS_META: Record<StatusKind, { tone: Tone; icon: LucideIcon }> = {
  active: { tone: 'success', icon: CheckCircle2 },
  invited: { tone: 'info', icon: Mail },
  deactivated: { tone: 'neutral', icon: Ban },
  oos: { tone: 'neutral', icon: Ban },
  inService: { tone: 'success', icon: CheckCircle2 },
  online: { tone: 'success', icon: Wifi },
  offline: { tone: 'danger', icon: WifiOff },
  pending: { tone: 'warning', icon: Clock },
  reviewed: { tone: 'success', icon: CheckCircle2 },
  escalated: { tone: 'danger', icon: ShieldAlert },
  healthy: { tone: 'success', icon: Activity },
  degraded: { tone: 'warning', icon: TriangleAlert },
  critical: { tone: 'danger', icon: OctagonAlert },
  onboarding: { tone: 'info', icon: Clock },
  suspended: { tone: 'danger', icon: Ban },
  paid: { tone: 'success', icon: CheckCircle2 },
  due: { tone: 'warning', icon: Clock },
  overdue: { tone: 'danger', icon: OctagonAlert },
  passed: { tone: 'success', icon: CheckCircle2 },
  failed: { tone: 'danger', icon: OctagonAlert },
  verified: { tone: 'success', icon: CheckCircle2 },
  locked: { tone: 'danger', icon: Lock },
  revoked: { tone: 'neutral', icon: Ban },
};

export function Chip({ tone, icon: Icon, children }: { tone: Tone; icon: LucideIcon; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-sm font-semibold leading-4 ${TONE_CLASSES[tone]}`}>
      <Icon size={16} strokeWidth={1.75} aria-hidden />
      {children}
    </span>
  );
}

/** Status is always colour + icon + word (Safety rule 7). */
export function StatusChip({ status }: { status: StatusKind }) {
  const t = useT();
  const meta = STATUS_META[status];
  return (
    <Chip tone={meta.tone} icon={meta.icon}>
      {t(`status.${status}`)}
    </Chip>
  );
}
