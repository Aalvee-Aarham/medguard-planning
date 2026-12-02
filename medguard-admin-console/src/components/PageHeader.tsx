import { ArrowLeft } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface Props {
  screenId?: string;
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  back?: { to: string; label: string };
  eyebrow?: string;
}

export function PageHeader({ screenId, title, subtitle, actions, back, eyebrow }: Props) {
  useEffect(() => {
    document.title = `${title} | MedGuard Admin Console`;
  }, [title]);

  return (
    <div className="mb-6">
      {back && (
        <Link to={back.to} className="mb-2 inline-flex h-10 items-center gap-1.5 text-sm font-semibold text-primary-600 hover:underline">
          <ArrowLeft size={16} aria-hidden /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {(eyebrow || screenId) && (
            <p className="eyebrow">
              {screenId ? `${screenId}${eyebrow ? ` · ${eyebrow}` : ''}` : eyebrow}
            </p>
          )}
          <h1 id="page-heading" tabIndex={-1} className="mt-1 text-2xl font-semibold text-ink-900 focus:outline-none">
            {title}
          </h1>
          {subtitle && <div className="mt-1 text-sm text-ink-700">{subtitle}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
    </div>
  );
}

export function Card({ title, action, children, className = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card-flat ${className}`}>
      {title && (
        <div className="flex min-h-12 items-center justify-between gap-4 border-b border-border-subtle px-5 py-3">
          <h2 className="text-lg font-semibold text-ink-900">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
