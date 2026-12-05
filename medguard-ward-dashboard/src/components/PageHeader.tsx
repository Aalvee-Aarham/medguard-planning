import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { GROUPS } from '../app/Sidebar';
import type { Section } from '../app/screens';
import { useStore, useT } from '../state/store';

interface Props {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Buttons on the right. */
  actions?: ReactNode;
  back?: { to: string; label: string };
  /** Small label above the title. Defaults to the sidebar group and ward, e.g. "Ward · Neuro Ward B" (sentence case). */
  eyebrow?: ReactNode;
}

/** The sidebar group this page belongs to (from the first part of the URL), with the ward name. */
function useGroupLabel() {
  const { pathname } = useLocation();
  const { ward } = useStore();
  const t = useT();
  const first = pathname.split('/')[1] || 'overview';
  const group = GROUPS.find((g) => g.sections.includes(first as Section));
  return group ? `${t(`nav.group.${group.id}`)} · ${ward.name}` : ward.name;
}

export function PageHeader({ title, subtitle, actions, back, eyebrow }: Props) {
  const label = useGroupLabel();
  return (
    <div className="mb-6">
      {back && (
        <Link to={back.to} className="mb-2 inline-flex h-10 items-center gap-1 text-sm font-semibold text-primary-600 hover:underline">
          <ArrowLeft size={16} aria-hidden /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{eyebrow ?? label}</p>
          <h1 className="mt-1 text-2xl font-semibold text-ink-900">{title}</h1>
          {subtitle && <div className="mt-1 text-ink-700">{subtitle}</div>}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 [&>*]:shrink-0 [&>*]:whitespace-nowrap">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

/** White card with an optional title row, used for page sections. */
export function Card({ title, action, children, className = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card-soft ${className}`}>
      {title && (
        <div className="flex min-h-12 items-center justify-between gap-4 border-b border-border-subtle px-4 py-2">
          <h2 className="text-lg font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
