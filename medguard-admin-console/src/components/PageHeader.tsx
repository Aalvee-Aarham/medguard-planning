import { ArrowLeft } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useStore, useT } from '../state/store';

interface Props {
  screenId?: string;
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  back?: { to: string; label: string };
  eyebrow?: string;
  /** Home screen only: full-width greeting band ("Good morning, {name}"), the same as the other MedGuard apps' home screens. */
  hero?: boolean;
}

/** One heartbeat, repeated across the hero band. Drawn in a 1200 x 120 box. */
const ECG = (() => {
  let d = 'M0,70';
  for (let x = 0; x < 1200; x += 300) {
    d += ` L${x + 120},70 L${x + 135},62 L${x + 150},70 L${x + 165},70 L${x + 175},84 L${x + 190},18 L${x + 205},100 L${x + 218},70 L${x + 245},70 L${x + 262},58 L${x + 282},70 L${x + 300},70`;
  }
  return d;
})();

/** Decoration of the home band, sized like Ward's (packages/shared/styles/hero-band.css). */
function HeroDecor() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <span className="blob blob-a -top-24 right-[8%] size-[420px]" />
      <span className="blob blob-b top-10 right-[34%] size-[300px]" />
      <span className="blob blob-c -bottom-32 -left-20 size-[380px]" />
      <div className="hero-grid absolute inset-0" />
      {/* Admin's band has no pills row, so the line sits in its own strip under the text (GreetingBand's pb-16) */}
      <svg className="absolute inset-x-0 bottom-1 h-14 w-full" viewBox="0 0 1200 120" preserveAspectRatio="none">
        <path d={ECG} fill="none" stroke="var(--color-primary-100)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <path d={ECG} pathLength={1} className="ecg-sweep" fill="none" stroke="var(--color-primary-600)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.5" />
      </svg>
    </div>
  );
}

export function PageHeader({ screenId, title, subtitle, actions, back, eyebrow, hero }: Props) {
  useEffect(() => {
    document.title = `${title} | MedGuard Admin Console`;
  }, [title]);

  if (hero) return <GreetingBand eyebrow={eyebrow} subtitle={subtitle} actions={actions} />;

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

/**
 * Home greeting band, the same as Ward and Health Profile: runs the full width of the content area
 * (it breaks out of main's padding; the shell clips any overflow), content lined up with the page below.
 */
function GreetingBand({ eyebrow, subtitle, actions }: Pick<Props, 'eyebrow' | 'subtitle' | 'actions'>) {
  const { user } = useStore();
  const t = useT();
  const h = new Date().getHours();
  const hello = t(h < 12 ? 'greet.morning' : h < 17 ? 'greet.afternoon' : 'greet.evening');
  return (
    <div className="hero-aurora relative left-1/2 -mt-8 mb-8 w-[calc(100vw-248px)] -translate-x-1/2 overflow-hidden border-b border-border-subtle">
      <HeroDecor />
      <div className="relative mx-auto flex max-w-[1440px] flex-wrap items-end justify-between gap-4 px-8 pt-8 pb-16">
        <div>
          <h1 id="page-heading" tabIndex={-1} className="text-[28px] leading-[1.15] font-bold tracking-tight text-ink-900 focus:outline-none lg:text-[40px]">
            {hello},{' '}
            <span className="bg-linear-to-r from-night via-primary-600 to-success-text bg-clip-text text-transparent">{user.name.split(' ')[0]}</span>
          </h1>
          <p className="mt-1 text-ink-700">
            {eyebrow && <span className="font-semibold text-ink-900">{eyebrow}</span>}
            {eyebrow && subtitle && ' · '}
            {subtitle}
          </p>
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
