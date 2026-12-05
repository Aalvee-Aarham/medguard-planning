import type { ComponentProps } from 'react';
import { HeroCtas } from './Hero';

/** Last word and the footer, on navy. */
export function Closing(props: ComponentProps<typeof HeroCtas>) {
  const { t } = props;
  return (
    <footer data-tone="dark" className="on-dark bg-night text-white">
      <div className="mx-auto w-full max-w-[1320px] px-5 md:px-10">
        <div className="py-28 text-center md:py-40">
          <h2 className="display-2 mx-auto max-w-[20ch] font-normal">
            {t('Every patient story, kept whole.')}{' '}
            <span className="font-serif font-light text-accent-soft">{t('From home to the ward and back.')}</span>
          </h2>
          <div className="mt-12 flex justify-center">
            <HeroCtas {...props} />
          </div>
        </div>

        <div className="grid gap-8 border-t border-white/15 py-10 text-[calc(14px*var(--ts))] text-white/65 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <a href="#top" className="inline-flex items-center gap-2.5 text-white">
              <img src="/icon.svg" alt="" className="size-7" />
              <span className="text-[calc(16px*var(--ts))] font-medium">{t('MedGuard AI')}</span>
            </a>
            <p className="mt-4 max-w-[28rem]">{t('One calm platform — from home record to hospital bed.')}</p>
          </div>
          <nav aria-label={t('Footer')} className="flex flex-wrap gap-x-6 gap-y-2">
            <a href="#apps" className="hover:text-white">{t('Apps')}</a>
            <a href="#how-it-works" className="hover:text-white">{t('How it works')}</a>
            <a href="#safety" className="hover:text-white">{t('Safety')}</a>
            <a href="#try-it" className="hover:text-white">{t('Try it')}</a>
            <a href="#demo-launch" className="hover:text-white">{t('Demo')}</a>
          </nav>
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-white/10 py-6 font-mono text-[calc(12px*var(--ts))] text-white/50">
          <span>{t('MedGuard AI · Team O(1) · AUST')}</span>
          <span>{t('Demo build · sample data only')}</span>
        </div>
      </div>
    </footer>
  );
}
