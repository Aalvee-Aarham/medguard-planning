// Overview hero band, the same as the other apps' home bands: full-width, "Good morning, {name}" + the ward,
// then summary pills and a slim "next to act" card, over drifting colour and a heartbeat sweep.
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
    <section aria-labelledby="next-title" className="glass flex w-full flex-wrap items-center gap-3 rounded-card py-2 pl-2 pr-3 sm:w-auto sm:flex-nowrap">
      <span aria-hidden className="skeuo-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-control"><BedDouble size={20} strokeWidth={1.75} /></span>
      <div className="min-w-0">
        <p id="next-title" className="text-xs font-semibold text-ink-500">{t('hero.next')}</p>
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
  const { beds, queue, openAlerts, ward, user } = useStore();
  const t = useT();
  const h = new Date().getHours();
  const hello = t(h < 12 ? 'greet.morning' : h < 17 ? 'greet.afternoon' : 'greet.evening');
  const occupied = beds.filter((b) => b.status === 'occupied').length;
  const requests = queue.filter((q) => q.urgencyRequest?.status === 'open').length;

  const pills: { icon: LucideIcon; label: string; tone: Tone }[] = [
    { icon: BedDouble, label: t('hero.pill.occupied', { n: occupied, total: beds.length }), tone: 'primary' },
    { icon: ListOrdered, label: t('hero.pill.waiting', { n: queue.length }), tone: 'primary' },
    { icon: Hand, label: t(requests === 1 ? 'hero.pill.requestsOne' : 'hero.pill.requests', { n: requests }), tone: requests ? 'warning' : 'success' },
    { icon: Siren, label: t(openAlerts === 1 ? 'hero.pill.alertsOne' : 'hero.pill.alerts', { n: openAlerts }), tone: openAlerts ? 'danger' : 'success' },
  ];

  return (
    // Breaks out of main's padding so it runs the full content width, like Ward and Health Profile (the shell clips overflow).
    <div className="hero-aurora relative left-1/2 -mt-4 mb-6 w-screen -translate-x-1/2 overflow-hidden border-b border-border-subtle md:-mt-8 md:mb-8 md:w-[calc(100vw-248px)]">
      {/* Decoration, sized like Ward's band (packages/shared/styles/hero-band.css). */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <span className="blob blob-a -top-24 right-[8%] size-[420px]" />
        <span className="blob blob-b top-10 right-[34%] size-[300px]" />
        <span className="blob blob-c -bottom-32 -left-20 size-[380px]" />
        <div className="hero-grid absolute inset-0" />
        <svg className="absolute inset-x-0 bottom-2 hidden h-24 w-full md:block" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path d={ECG} fill="none" stroke="var(--color-primary-100)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <path d={ECG} pathLength={1} className="ecg-sweep" fill="none" stroke="var(--color-primary-600)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.5" />
        </svg>
      </div>
      <div className="relative mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-6 md:px-8 md:py-8">
      <div>
        <h1 className="text-[28px] leading-[1.15] font-bold tracking-tight text-ink-900 lg:text-[40px]">
          {hello},{' '}
          <span className="bg-linear-to-r from-night via-primary-600 to-success-text bg-clip-text text-transparent">{user.name.split(' ')[0]}</span>
        </h1>
        <p className="mt-1 text-ink-700">
          <span className="font-semibold text-ink-900">{ward.name}</span> · {ward.hospital}
        </p>
      </div>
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
    </div>
  );
}
