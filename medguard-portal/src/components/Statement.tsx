import type { T } from '../lib/apps';
import { useAppearAll } from '../lib/scroll';

const PRINCIPLES = [
  'AI drafts, a person confirms — low-confidence items stay highlighted.',
  'Allergies always pinned; no AI medicine goes live until a doctor approves.',
  'Cameras blur faces and keep events only, never video.',
  'Every action queues safely offline without overwriting another nurse’s work.',
];

/** The safety promise in one line, then the four rules behind it. */
export function Statement({ t }: { t: T }) {
  useAppearAll();
  return (
    <section id="safety" data-tone="dark" className="on-dark bg-night text-white">
      <div className="mx-auto w-full max-w-[1320px] px-5 py-28 md:px-10 md:py-44">
        <div className="text-center">
          <span className="chip-mono text-accent-soft">{t('Safety')}</span>
          <h2 className="display mt-8 font-normal">
            <span className="appear block">{t('AI drafts.')}</span>
            <span className="appear block font-serif font-light text-accent-soft" style={{ ['--d' as string]: 2 }}>
              {t('People decide.')}
            </span>
          </h2>
        </div>
        <ul className="mt-20 grid border-t border-white/15 sm:grid-cols-2 lg:grid-cols-4 md:mt-28">
          {PRINCIPLES.map((key, i) => (
            <li key={key} className="appear border-b border-white/15 py-8 sm:pr-8 lg:border-b-0 lg:border-l lg:px-8 lg:first:border-l-0 lg:first:pl-0" style={{ ['--d' as string]: i }}>
              <p className="font-mono text-[calc(12px*var(--ts))] text-accent-soft/80">{String(i + 1).padStart(2, '0')}</p>
              <p className="mt-4 text-[calc(16px*var(--ts))] leading-relaxed text-white/85">{t(key)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
