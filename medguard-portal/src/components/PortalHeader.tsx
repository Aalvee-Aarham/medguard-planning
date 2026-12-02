import { LogOut, Type, User } from 'lucide-react';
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

export function PortalHeader({
  lang,
  largeText,
  session,
  onLang,
  onToggleText,
  onOpenAuth,
  onSignOut,
  t,
}: PortalHeaderProps) {
  return (
    <header className="portal-floating-nav fixed top-3.5 left-1/2 z-50 w-[calc(100%-24px)] max-w-[1180px] -translate-x-1/2">
      <div className="portal-pill-shell flex min-h-14 items-center justify-between gap-2 rounded-full px-3 py-1.5 sm:px-5 lg:grid lg:grid-cols-[auto_1fr_auto] lg:gap-4">
        {/* Left: Brand Emblem */}
        <a href="#top" className="flex min-h-10 w-fit shrink-0 items-center gap-2.5 rounded-full pr-2 whitespace-nowrap">
          <img src="/icon.svg" alt="" className="size-8 shrink-0" />
          <span className="text-body leading-none font-bold tracking-tight text-ink-900">{t('MedGuard AI')}</span>
        </a>

        {/* Exact Center: Editorial Navigation Links */}
        <nav aria-label={t('Primary navigation')} className="hidden items-center justify-center gap-1 whitespace-nowrap lg:flex">
          <a
            href="#workspaces"
            className="rounded-full px-3.5 py-2 text-small font-medium text-ink-700 transition-colors hover:bg-primary-50 hover:text-primary-700"
          >
            {t('Workspaces')}
          </a>
          <a
            href="#how-it-works"
            className="rounded-full px-3.5 py-2 text-small font-medium text-ink-700 transition-colors hover:bg-primary-50 hover:text-primary-700"
          >
            {t('How it connects')}
          </a>
          <a
            href="#interactive-labs"
            className="rounded-full px-3.5 py-2 text-small font-medium text-ink-700 transition-colors hover:bg-primary-50 hover:text-primary-700"
          >
            {t('Try tools')}
          </a>
          <a
            href="#demo-launch"
            className="rounded-full px-3.5 py-2 text-small font-medium text-ink-700 transition-colors hover:bg-primary-50 hover:text-primary-700"
          >
            {t('8-role demo')}
          </a>
        </nav>

        {/* Right: 150% Text + Bangla/English + Primary Pill */}
        <div className="flex shrink-0 items-center justify-end gap-1.5 whitespace-nowrap sm:gap-2">
          <button
            type="button"
            onClick={onToggleText}
            aria-pressed={largeText}
            aria-label={largeText ? t('150% Text On') : t('Larger text')}
            className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-caption font-semibold whitespace-nowrap transition-colors sm:px-3.5 ${
              largeText
                ? 'border-primary-600 bg-primary-100/90 text-primary-700'
                : 'border-white/75 bg-white/55 text-ink-700 hover:border-primary-600 hover:bg-white/80'
            }`}
          >
            <Type className="size-3.5 shrink-0" aria-hidden />
            <span className="hidden xl:inline">{largeText ? t('150% Text On') : t('Larger text')}</span>
          </button>

          <div
            role="group"
            aria-label="Language"
            className="inline-flex shrink-0 rounded-full border border-white/75 bg-white/50 p-0.5 whitespace-nowrap backdrop-blur-md"
          >
            <button
              type="button"
              lang="bn"
              aria-pressed={lang === 'bn'}
              onClick={() => onLang('bn')}
              className={`min-h-9 rounded-full px-2.5 text-caption font-semibold whitespace-nowrap transition-colors sm:px-3 ${
                lang === 'bn' ? 'bg-primary-600 text-white' : 'text-ink-700 hover:bg-primary-50'
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              lang="en"
              aria-pressed={lang === 'en'}
              onClick={() => onLang('en')}
              className={`min-h-9 rounded-full px-2.5 text-caption font-semibold whitespace-nowrap transition-colors sm:px-3 ${
                lang === 'en' ? 'bg-primary-600 text-white' : 'text-ink-700 hover:bg-primary-50'
              }`}
            >
              English
            </button>
          </div>

          {session ? (
            <div className="hidden items-center gap-1.5 sm:inline-flex">
              <span className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50/90 px-3 text-caption font-semibold text-primary-800">
                <User className="size-3.5 shrink-0" aria-hidden />
                <span>{session.user.short}</span>
                <span className="text-primary-600">·</span>
                <span className="text-primary-700">
                  {lang === 'bn' ? ROLE_LABELS[session.user.role].bn : ROLE_LABELS[session.user.role].en}
                </span>
              </span>
              <button
                type="button"
                onClick={onSignOut}
                aria-label={lang === 'bn' ? 'সাইন আউট' : 'Sign out'}
                className="inline-flex min-h-10 items-center gap-1 rounded-full border border-white/75 bg-white/60 px-3 text-caption font-semibold text-ink-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="size-3.5 shrink-0" aria-hidden />
                <span className="hidden xl:inline">{lang === 'bn' ? 'সাইন আউট' : 'Sign out'}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="portal-btn-press hidden min-h-10 shrink-0 items-center rounded-full bg-primary-600 px-4 text-caption font-semibold whitespace-nowrap text-white hover:bg-primary-700 sm:inline-flex"
            >
              {lang === 'bn' ? 'সাইন ইন' : 'Sign in'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
