// Full-page layout for D1 Login and D2 Choose ward: the shared MedGuard sky scene (packages/shared/styles/auth-scene.css)
// with a centred card. The orbs and wave are decorative (aria-hidden) and stop under "reduce motion".
import { ShieldPlus } from 'lucide-react';
import type { ReactNode } from 'react';
import { useT } from '../../state/store';

export function AuthLayout({ children, aside, wide }: { children: ReactNode; aside?: ReactNode; wide?: boolean }) {
  const t = useT();
  return (
    <div className="auth-scene relative flex min-h-screen flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="auth-orb left-[-80px] top-[-80px] h-80 w-80" />
        <div className="auth-orb right-[-60px] top-1/3 h-64 w-64 [animation-duration:18s]" />
        <svg className="auth-wave h-24" viewBox="0 0 1440 110" preserveAspectRatio="none">
          <path d="M0 60 Q180 20 360 60 T720 60 T1080 60 T1440 60 V110 H0Z" />
        </svg>
      </div>

      <header className="relative z-10 flex h-16 items-center justify-end px-8">
        {aside && <div className="rounded-control bg-white/85">{aside}</div>}
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-6 pb-20">
        <div className={`auth-card w-full rounded-dialog border border-border-subtle bg-surface p-8 shadow-float ${wide ? 'max-w-3xl' : 'max-w-md'}`}>
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-card bg-primary-600 text-surface">
              <ShieldPlus size={28} strokeWidth={1.75} aria-hidden />
            </div>
            <p className="mt-3 text-lg font-bold text-ink-900">{t('app.name')}</p>
            <p className="text-sm text-ink-500">{t('app.subtitle')}</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
