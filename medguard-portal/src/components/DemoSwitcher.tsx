import { ArrowRight, RotateCcw, UserCheck } from 'lucide-react';
import { DEMO_PERSONAS, type DemoPersona } from '@medguard/shared';

interface DemoSwitcherProps {
  lang: 'en' | 'bn';
  onLaunchPersona: (persona: DemoPersona) => void;
  onResetShared: () => void;
  resetNotice: boolean;
  t: (k: string, v?: Record<string, string | number>) => string;
}

export function DemoSwitcher({ lang, onLaunchPersona, onResetShared, resetNotice, t }: DemoSwitcherProps) {
  return (
    <section id="demo-launch" className="scroll-reveal-section relative pt-12 pb-12 md:pt-16 md:pb-16">
      <div className="mx-auto max-w-[1280px] px-4 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-h1 font-semibold text-ink-900">{t('Quick demo launcher (all 8 roles)')}</h2>
          <button
            type="button"
            onClick={onResetShared}
            className="inline-flex min-h-11 items-center gap-2 rounded-control border border-border-subtle bg-surface px-4 text-small font-semibold text-ink-700 hover:border-primary-600 hover:text-primary-700"
          >
            <RotateCcw className="size-4" aria-hidden />
            {resetNotice ? t('Shared data reset') : t('Reset shared demo data')}
          </button>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DEMO_PERSONAS.map((p) => (
            <div key={p.id} className="portal-card flex flex-col justify-between gap-3 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <UserCheck className="size-4 shrink-0 text-primary-600" aria-hidden />
                  <p className="truncate font-semibold text-ink-900">{p.name}</p>
                </div>
                <p className="mt-0.5 text-caption font-semibold text-primary-700">
                  {lang === 'bn' ? p.roleLabelBn : p.roleLabelEn}
                </p>
                <p className="mt-2 text-small text-ink-700">{lang === 'bn' ? p.noteBn : p.noteEn}</p>
                <p className="mt-2 text-caption text-ink-500 tabular-nums">{p.phoneOrEmail}</p>
              </div>
              <button
                type="button"
                onClick={() => onLaunchPersona(p)}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-control border border-primary-600 bg-surface px-3 text-small font-semibold text-primary-700 transition-colors hover:bg-primary-50"
              >
                <span>{t('Launch session')}</span>
                <ArrowRight className="size-4" aria-hidden />
              </button>
            </div>
          ))}
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-6 text-small text-ink-700">
          <span className="font-semibold text-ink-900">{t('MedGuard AI · Team O(1) · AUST')}</span>
        </footer>
      </div>
    </section>
  );
}
