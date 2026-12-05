import { ArrowRight, RotateCcw } from 'lucide-react';
import { DEMO_PERSONAS, type DemoPersona } from '@medguard/shared';
import { appTitleKey } from '../lib/apps';

interface DemoSwitcherProps {
  lang: 'en' | 'bn';
  onLaunchPersona: (persona: DemoPersona) => void;
  onResetShared: () => void;
  resetNotice: boolean;
  t: (k: string, v?: Record<string, string | number>) => string;
}

/** One-click sign-in as any of the 8 demo roles, as a hairline grid. */
export function DemoSwitcher({ lang, onLaunchPersona, onResetShared, resetNotice, t }: DemoSwitcherProps) {
  return (
    <section id="demo-launch" data-tone="light" className="bg-white">
      <div className="mx-auto w-full max-w-[1320px] px-5 pb-28 md:px-10 md:pb-40">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="chip-mono text-primary-700">{t('Demo')}</span>
            <h2 className="display-2 mt-6 max-w-[22ch] font-normal text-ink-900">
              {t('Try a demo')}{' '}
              <span className="font-serif font-light text-primary-600">{t('Open any app already signed in as one of 8 demo roles.')}</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onResetShared}
            className="inline-flex min-h-11 items-center gap-2 font-mono text-[calc(12px*var(--ts))] text-ink-700 underline decoration-primary-600/30 underline-offset-4 hover:text-primary-700 hover:decoration-primary-600"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            <span role="status">{resetNotice ? t('Shared data reset') : t('Reset shared demo data')}</span>
          </button>
        </div>

        <ul className="mt-12 grid border-t border-l border-primary-100 sm:grid-cols-2 lg:grid-cols-4">
          {DEMO_PERSONAS.map((p) => (
            <li key={p.id} className="border-r border-b border-primary-100">
              <button
                type="button"
                onClick={() => onLaunchPersona(p)}
                className="group flex min-h-40 w-full flex-col justify-between gap-6 p-6 text-left transition-colors hover:bg-primary-50"
              >
                <span className="font-mono text-[calc(12px*var(--ts))] text-primary-700">{t(appTitleKey(p.app))}</span>
                <span className="flex items-end justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-[calc(18px*var(--ts))] leading-snug font-medium text-ink-900">{p.name}</span>
                    <span className="mt-1 block text-[calc(14px*var(--ts))] text-ink-700">{lang === 'bn' ? p.roleLabelBn : p.roleLabelEn}</span>
                  </span>
                  <ArrowRight
                    className="size-5 shrink-0 text-primary-600 opacity-40 transition-[opacity,translate] group-hover:translate-x-1 group-hover:opacity-100"
                    aria-label={t('Launch session')}
                  />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
