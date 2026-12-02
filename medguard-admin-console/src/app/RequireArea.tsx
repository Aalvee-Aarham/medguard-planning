import { ShieldX } from 'lucide-react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { LangToggle } from '../components/LangToggle';
import type { Area } from '../mock/types';
import { useStore, useT } from '../state/store';

/**
 * Area gatekeeper: bounces logged-out users to the area's login page,
 * and shows a strict No Access screen if a Hospital admin tries to visit MedGuard team routes (or vice versa).
 */
export function RequireArea({ area }: { area: Area }) {
  const { session, user } = useStore();
  const t = useT();
  const { pathname, search } = useLocation();

  if (session === 'out') {
    const loginPath = area === 'hospital' ? '/login' : '/medguard/login';
    return <Navigate to={loginPath} state={{ from: `${pathname}${search}` }} replace />;
  }

  if (user.area !== area) {
    const home = user.area === 'hospital' ? '/hospital' : '/medguard';
    const bodyKey = user.area === 'hospital' ? 'state.noAccessHospital' : 'state.noAccessMedguard';
    const ctaKey = user.area === 'hospital' ? 'state.goHospital' : 'state.goMedguard';
    return (
      <div className="flex min-h-screen flex-col bg-page">
        <header className="flex h-16 items-center justify-end border-b border-border-subtle bg-surface px-8">
          <LangToggle />
        </header>
        <main className="flex flex-1 items-center justify-center p-8">
          <section className="w-full max-w-lg rounded-card border border-border-subtle bg-surface p-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-neutral-bg text-neutral-text">
              <ShieldX size={24} strokeWidth={1.75} aria-hidden />
            </span>
            <h1 className="mt-4 text-xl font-semibold">{t('state.noAccess')}</h1>
            <p className="mt-2 text-ink-700">{t(bodyKey)}</p>
            <Link to={home} className="btn-primary mt-6">
              {t(ctaKey)}
            </Link>
          </section>
        </main>
      </div>
    );
  }

  return <Outlet />;
}
