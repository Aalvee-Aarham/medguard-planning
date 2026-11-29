// Compact EN | BN switch, like most dashboards. Each button keeps its full language name
// for screen readers and as a tooltip.
import { useStore, useT, type Lang } from '../state/store';

const LANGS: { id: Lang; short: string; name: string }[] = [
  { id: 'en', short: 'EN', name: 'English' },
  { id: 'bn', short: 'BN', name: 'বাংলা' },
];

export function LangToggle() {
  const { lang, dispatch } = useStore();
  const t = useT();
  return (
    <div role="group" aria-label={t('top.language')} className="flex rounded-xl bg-primary-50/80 p-1 ring-1 ring-primary-100">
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
  );
}
