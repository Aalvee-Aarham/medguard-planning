import { useEffect, useState } from 'react';
import { LogOut, Type } from 'lucide-react';
import { ROLE_LABELS, type CentralSession, type PlatformLang } from '@medguard/shared';

interface PortalHeaderProps {
  lang: PlatformLang;
  largeText: boolean;
  session: CentralSession | null;
  onLang: (lang: PlatformLang) => void;
  onToggleText: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
  t: (k: string, v?: Record<string, string | number>) => string;
}

type Tone = 'hero' | 'dark' | 'light';

const NAV = [
  ['#apps', 'Apps'],
  ['#how-it-works', 'How it works'],
  ['#try-it', 'Try it'],
  ['#demo-launch', 'Demo'],
] as const;

/**
 * Fixed bar: see-through over the hero video, then it takes the colour of the section under it
 * (sections carry data-tone). It slides away while you scroll down and comes back when you scroll up.
 */
export function PortalHeader({ lang, largeText, session, onLang, onToggleText, onOpenAuth, onSignOut, t }: PortalHeaderProps) {
  const [tone, setTone] = useState<Tone>('hero');
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let raf = 0;
    let lastY = window.scrollY;
    const run = () => {
      raf = 0;
      const y = window.scrollY;
      const hero = document.getElementById('top');
      const pastHero = !hero || y > hero.offsetHeight - 72;
      let next: Tone = 'hero';
      if (pastHero) {
        const under = [...document.querySelectorAll<HTMLElement>('[data-tone]')].find((s) => {
          const r = s.getBoundingClientRect();
          return r.top <= 36 && r.bottom > 36;
        });
        next = under?.dataset.tone === 'dark' ? 'dark' : 'light';
      }
      setTone(next);
      if (!pastHero || lastY - y > 6) setHidden(false);
      else if (y - lastY > 6 && !document.querySelector('header')?.contains(document.activeElement)) setHidden(true);
      lastY = y;
    };
    const req = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    run();
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    return () => {
      removeEventListener('scroll', req);
      removeEventListener('resize', req);
      cancelAnimationFrame(raf);
    };
  }, []);

  const dark = tone !== 'light';
  const other: PlatformLang = lang === 'bn' ? 'en' : 'bn';
  const link = `rounded-[4px] px-3 py-2 text-[calc(14px*var(--ts))] transition-colors ${dark ? 'text-white/80 hover:text-white' : 'text-ink-700 hover:text-primary-700'}`;
  const ghost = `inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-[4px] border px-3 text-[calc(13px*var(--ts))] whitespace-nowrap transition-colors ${
    dark ? 'border-white/25 text-white/85 hover:border-white/60 hover:text-white' : 'border-primary-100 text-ink-700 hover:border-primary-600 hover:text-primary-700'
  }`;

  return (
    <header
      onFocus={() => setHidden(false)}
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,color,translate] duration-500 ease-out ${
        hidden ? '-translate-y-full' : 'translate-y-0'
      } ${
        tone === 'hero'
          ? 'on-dark border-transparent bg-transparent text-white'
          : tone === 'dark'
            ? 'on-dark border-white/10 bg-night text-white'
            : 'border-primary-100 bg-white text-ink-900'
      }`}
    >
      <div className="mx-auto flex min-h-16 w-full max-w-[1320px] items-center justify-between gap-2 px-5 md:px-10 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4">
        <a href="#top" className="flex min-h-10 w-fit shrink-0 items-center gap-2.5 whitespace-nowrap">
          <img src="/icon.svg" alt="" className="size-7 shrink-0" />
          <span className="text-[calc(16px*var(--ts))] leading-none font-medium tracking-tight">{t('MedGuard AI')}</span>
        </a>

        <nav aria-label={t('Primary navigation')} className="hidden items-center justify-center gap-1 whitespace-nowrap lg:flex">
          {NAV.map(([href, key]) => (
            <a key={href} href={href} className={link}>
              {t(key)}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center justify-end gap-1.5 whitespace-nowrap sm:gap-2">
          <button
            type="button"
            onClick={onToggleText}
            aria-pressed={largeText}
            aria-label={largeText ? t('150% Text On') : t('Larger text')}
            className={`${ghost} ${largeText ? (dark ? 'border-white/70! text-white!' : 'border-primary-600! text-primary-700!') : ''}`}
          >
            <Type className="size-3.5 shrink-0" aria-hidden />
            <span className="hidden xl:inline">{largeText ? t('150% Text On') : t('Larger text')}</span>
          </button>

          <button type="button" lang={other} onClick={() => onLang(other)} aria-label={other === 'bn' ? 'বাংলায় দেখুন' : 'View in English'} className={ghost}>
            {other === 'bn' ? 'বাংলা' : 'English'}
          </button>

          {session ? (
            <div className="hidden items-center gap-1.5 sm:inline-flex">
              <span className={`inline-flex min-h-10 items-center gap-1.5 px-2 text-[calc(13px*var(--ts))] ${dark ? 'text-white/85' : 'text-ink-700'}`}>
                <span className="font-medium">{session.user.short}</span>
                <span className="opacity-50">·</span>
                <span>{lang === 'bn' ? ROLE_LABELS[session.user.role].bn : ROLE_LABELS[session.user.role].en}</span>
              </span>
              <button type="button" onClick={onSignOut} aria-label={lang === 'bn' ? 'সাইন আউট' : 'Sign out'} className={ghost}>
                <LogOut className="size-3.5 shrink-0" aria-hidden />
                <span className="hidden xl:inline">{lang === 'bn' ? 'সাইন আউট' : 'Sign out'}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className={`portal-btn-press hidden min-h-10 shrink-0 items-center rounded-[4px] px-4 text-[calc(13px*var(--ts))] font-medium whitespace-nowrap sm:inline-flex ${
                dark ? 'bg-white text-primary-700 hover:bg-primary-50' : 'bg-primary-600 text-white hover:bg-primary-700'
              }`}
            >
              {lang === 'bn' ? 'সাইন ইন' : 'Sign in'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
