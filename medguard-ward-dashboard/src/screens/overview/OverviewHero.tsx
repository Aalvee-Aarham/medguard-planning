// Compact Overview strip:
// summary pills and a slim "next to act" card over a thin heartbeat line.
import { ArrowRight, BedDouble, Hand, ListOrdered, Siren, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PriorityBadge } from '../../components/Chips';
import { rankQueue } from '../../mock/queue';
import { useStore, useT } from '../../state/store';
import { useAgo, useNow } from '../../utils/hooks';

/** One heartbeat, repeated across the strip. Drawn in a 1200 x 120 box. */
const ECG = (() => {
  let d = 'M0,70';
  for (let x = 0; x < 1200; x += 300) {
    d += ` L${x + 120},70 L${x + 135},62 L${x + 150},70 L${x + 165},70 L${x + 175},84 L${x + 190},18 L${x + 205},100 L${x + 218},70 L${x + 245},70 L${x + 262},58 L${x + 282},70 L${x + 300},70`;
  }
  return d;
})();

type Tone = 'primary' | 'danger' | 'success' | 'warning';
const TONE: Record<Tone, string> = {
  primary: 'text-primary-700 bg-primary-50 ring-primary-100',
  danger: 'text-danger-text bg-danger-bg ring-danger-border',
  success: 'text-success-text bg-success-bg ring-success-border',
  warning: 'text-warning-text bg-warning-bg ring-warning-border',
};

/** One line: bed ready + who gets it, or a bed being cleaned, or nothing waiting. */
function NextCard() {
  const { beds, queue } = useStore();
  const t = useT();
  const ago = useAgo();
  const now = useNow();
  const ready = beds.find((b) => b.status === 'ready');
  const cleaning = beds.find((b) => b.status === 'cleaning');
  // ICU patients wait for an ICU bed, so a general bed goes to the top general patient.
  const top = rankQueue(queue, now).find((r) => r.entry.bedType === 'General');

  return (
    <section aria-labelledby="next-title" className="glass flex w-full flex-wrap items-center gap-3 rounded-2xl py-2 pl-2 pr-3 sm:w-auto sm:flex-nowrap">
      <span aria-hidden className="skeuo-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"><BedDouble size={20} strokeWidth={1.75} /></span>
      <div className="min-w-0">
        <p id="next-title" className="text-xs font-semibold uppercase tracking-wide text-ink-500">{t('hero.next')}</p>
        {ready && top ? (
          <p className="flex flex-wrap items-center gap-x-2 font-semibold">
            {t('hero.bedReady', { bed: ready.id })}
            <span className="font-normal text-ink-700">· {t('hero.topPatient', { name: top.entry.name })}</span>
            <PriorityBadge priority={top.entry.priority} />
          </p>
        ) : cleaning ? (
          <p className="font-semibold">{t('hero.bedCleaning', { bed: cleaning.id })} <span className="font-normal text-ink-700 tabular-nums">· {t('common.for', { time: ago(cleaning.since) })}</span></p>
        ) : (
          <p className="text-ink-700">{t('hero.calm')}</p>
        )}
      </div>
      {ready && top ? (
        <div className="flex w-full shrink-0 gap-2 sm:ml-2 sm:w-auto [&>a]:flex-1 sm:[&>a]:flex-none">
          <Link to={`/queue/assign/${ready.id}`} className="btn-primary">{t('beds.assign')}</Link>
          <Link to="/queue" className="btn-secondary">{t('hero.openQueue')}</Link>
        </div>
      ) : cleaning ? (
        <Link to={`/beds/${cleaning.id}`} className="btn-secondary shrink-0 sm:ml-2">{t('hero.openBed')} <ArrowRight size={16} aria-hidden /></Link>
      ) : null}
    </section>
  );
}

export function OverviewHero() {
  const { beds, queue, openAlerts, ward } = useStore();
  const t = useT();
  const occupied = beds.filter((b) => b.status === 'occupied').length;
  const requests = queue.filter((q) => q.urgencyRequest?.status === 'open').length;

  const pills: { icon: LucideIcon; label: string; tone: Tone }[] = [
    { icon: BedDouble, label: t('hero.pill.occupied', { n: occupied, total: beds.length }), tone: 'primary' },
    { icon: ListOrdered, label: t('hero.pill.waiting', { n: queue.length }), tone: 'primary' },
    { icon: Hand, label: t(requests === 1 ? 'hero.pill.requestsOne' : 'hero.pill.requests', { n: requests }), tone: requests ? 'warning' : 'success' },
    { icon: Siren, label: t(openAlerts === 1 ? 'hero.pill.alertsOne' : 'hero.pill.alerts', { n: openAlerts }), tone: openAlerts ? 'danger' : 'success' },
  ];

  return (
    <div className="relative isolate mb-6 overflow-hidden">
      {/* Thin heartbeat line behind the strip. Decorative. */}
      <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 h-10 w-full -translate-y-1/2" viewBox="0 0 1200 120" preserveAspectRatio="none">
        <path d={ECG} fill="none" stroke="var(--color-primary-600)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.25" />
      </svg>
      {/* The page still has a heading for screen readers; there is no visible title by design. */}
      <h1 className="sr-only">{t('screen.D3.title')} · {ward.name}</h1>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ul aria-label={t('hero.summary')} className="flex flex-wrap gap-2">
          {pills.map((p) => (
            <li key={p.label} className={`inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-sm font-semibold ring-1 tabular-nums ${TONE[p.tone]}`}>
              <p.icon size={16} strokeWidth={2} aria-hidden /> {p.label}
            </li>
          ))}
        </ul>
        <NextCard />
      </div>
    </div>
  );
}
