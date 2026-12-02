import { Languages } from 'lucide-react';
import type { Lang } from '../mock/types';
import { useStore, useT } from '../state/store';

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
        className="inline-flex h-10 w-10 items-center justify-center rounded-control border border-border-subtle bg-surface text-ink-700 hover:bg-primary-50 md:hidden"
      >
        <Languages size={20} strokeWidth={1.75} aria-hidden />
      </button>

      <div role="group" aria-label={t('top.language')} className="hidden rounded-control bg-primary-50 p-1 ring-1 ring-primary-100 md:flex">
        {LANGS.map(({ id, short, name }) => (
          <button
            key={id}
            type="button"
            lang={id}
            aria-pressed={lang === id}
            aria-label={name}
            title={name}
            onClick={() => dispatch({ type: 'set-lang', lang: id })}
            className={`h-8 min-w-10 rounded-[6px] px-2 text-sm font-semibold tracking-wide transition-colors ${
              lang === id ? 'bg-surface text-primary-700 shadow-bar' : 'text-ink-700 hover:text-primary-700'
            }`}
          >
            {short}
          </button>
        ))}
      </div>
    </>
  );
}
