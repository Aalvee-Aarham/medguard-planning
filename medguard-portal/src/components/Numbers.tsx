import { useLayoutEffect, useRef } from 'react';
import type { T } from '../lib/apps';
import { useAppearAll } from '../lib/scroll';

const ROWS = [
  { to: 97.1, decimals: 1, suffix: '%', key: 'of prescriptions are handwritten. MedGuard reads them, and a person confirms every line before anything is saved.' },
  { to: 2, decimals: 0, suffix: '', key: 'taps to record a dose at the bedside: one to give, one to confirm. A single accidental touch never records anything.' },
  { to: 60, decimals: 0, suffix: 's', key: 'before an unanswered fall alert is passed up to the ward manager, so no alarm is left waiting.' },
];

/** Counts up once when it scrolls into view; shows the final value straight away with reduced motion. */
function CountUp({ to, decimals, suffix }: { to: number; decimals: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  // Layout effect: the start value is in place before the row first paints, so it never flashes the final figure.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.textContent = (0).toFixed(decimals) + suffix;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const x = Math.min(1, (now - start) / 1600);
        el.textContent = (to * (1 - Math.pow(1 - x, 3))).toFixed(decimals) + suffix;
        if (x < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, decimals, suffix]);
  return <span ref={ref}>{to.toFixed(decimals) + suffix}</span>;
}

/** Three numbers on hairline rows: the why on the left, the figure large on the right. */
export function Numbers({ t }: { t: T }) {
  useAppearAll();
  return (
    <section data-tone="dark" aria-label={t('In numbers')} className="on-dark bg-night text-white">
      <div className="mx-auto w-full max-w-[1320px] px-5 pb-28 md:px-10 md:pb-40">
        {ROWS.map((r, i) => (
          <div key={r.key} className="appear grid items-end gap-6 border-t border-white/15 py-10 md:grid-cols-[minmax(0,30rem)_1fr] md:py-14" style={{ ['--d' as string]: i }}>
            <p className="order-2 max-w-[30rem] text-[calc(16px*var(--ts))] leading-relaxed text-white/70 md:order-1 md:self-start">{t(r.key)}</p>
            <p className="order-1 font-serif text-[clamp(4.5rem,12vw,11rem)] leading-[0.9] font-light tracking-[-0.03em] tabular-nums md:order-2 md:text-right">
              <CountUp {...r} />
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
