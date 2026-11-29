// Language switch. Desktop: compact EN | BN pill. Phones: one round icon button that switches to the other
// language. Every button keeps the full language name for screen readers and as a tooltip.
import { Languages } from 'lucide-react';
import { useStore, useT, type Lang } from '../state/store';

const LANGS: { id: Lang; short: string; name: string }[] = [
  { id: 'en', short: 'EN', name: 'English' },
  { id: 'bn', short: 'BN', name: 'বাংলা' },
];

export function LangToggle() {
  const { lang, dispatch } = useStore();
  const t = useT();
  const other = LANGS.find((l) => l.id !== lang)!;
  return (
    <>
      <button
        type="button"
        lang={other.id}
        aria-label={other.name}
        title={other.name}
        onClick={() => dispatch({ type: 'set-lang', lang: other.id })}
        className="top-icon grid size-11 place-items-center rounded-2xl md:hidden"
      >
        <Languages size={22} strokeWidth={1.75} aria-hidden />
      </button>

      <div role="group" aria-label={t('top.language')} className="hidden rounded-xl bg-primary-50/80 p-1 ring-1 ring-primary-100 md:flex">
        {LANGS.map(({ id, short, name }) => (
          <button
            key={id}
            type="button"
            lang={id}
            aria-pressed={lang === id}
            aria-label={name}
            title={name}
            onClick={() => dispatch({ type: 'set-lang', lang: id })}
            className={`h-8 min-w-10 rounded-lg px-2 text-sm font-semibold tracking-wide ${lang === id ? 'bg-surface text-primary-700 shadow-[0_2px_6px_-2px_rgba(23,76,153,0.35)]' : 'text-ink-700 hover:text-primary-700'}`}
          >
            {short}
          </button>
        ))}
      </div>
    </>
  );
}
