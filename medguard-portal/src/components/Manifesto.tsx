import { clamp, useScrollFrame } from '../lib/scroll';
import type { T } from '../lib/apps';

/** Words light up one by one as the paragraph scrolls up the screen (CSS: .fill-text, --on / --i). */
export function FillText({ text, className = '' }: { text: string; className?: string }) {
  const words = text.split(' ');
  const ref = useScrollFrame<HTMLParagraphElement>(
    (el, rect, vh) => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return el.style.setProperty('--on', '999');
      // Starts when the top passes 85% of the screen, done when the bottom reaches 55%.
      const p = clamp((vh * 0.85 - rect.top) / (rect.height + vh * 0.3));
      el.style.setProperty('--on', (p * (words.length + 2)).toFixed(2));
    },
    [text],
  );
  return (
    <p ref={ref} className={`fill-text ${className}`}>
      {words.map((w, i) => (
        <span key={i} style={{ ['--i' as string]: i }}>
          {w}{' '}
        </span>
      ))}
    </p>
  );
}

export function Manifesto({ t }: { t: T }) {
  return (
    <section data-tone="light" className="bg-white">
      <div className="mx-auto w-full max-w-[1320px] px-5 py-28 md:px-10 md:py-44">
        <div className="mx-auto max-w-[920px]">
          <span className="chip-mono text-primary-700">{t('Why MedGuard')}</span>
          <h2 className="sr-only">{t('Why MedGuard')}</h2>
          <FillText
            text={t('Care breaks in the gaps — home to hospital, shift to shift. MedGuard closes them. One patient, one story, start to finish.')}
            className="display-2 mt-6 font-serif font-light text-ink-900"
          />
        </div>
      </div>
    </section>
  );
}
