// Sidebar + top bar + alerts panel around every page.
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ServerBanner } from '../components/States';
import { AlertsPanel } from './AlertsPanel';
import { MaintenanceBanner } from './SystemStates';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function Shell() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);

  // Quick page entrance. Turned off for "reduce motion".
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(main.current, { opacity: 0, y: 8, duration: 0.2, ease: 'power2.out' });
      });
      return () => mm.revert();
    },
    { dependencies: [pathname], scope: main },
  );

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="relative isolate flex min-w-0 flex-1 flex-col">
        {/* Aurora wash behind the top of every page. Decorative only. */}
        <div aria-hidden className="hero-aurora pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] overflow-hidden">
          <span className="blob blob-a -top-40 right-[8%] h-[420px] w-[420px]" />
          <span className="blob blob-b top-10 left-[35%] h-[300px] w-[300px]" />
          <span className="blob blob-c -left-24 top-0 h-[360px] w-[360px]" />
          <div className="hero-grid absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-page" />
        </div>
        {/* Banner sticks under the top bar, so "server unreachable" never scrolls out of view. */}
        <div className="sticky top-0 z-30">
          <TopBar />
          <ServerBanner />
          <MaintenanceBanner />
        </div>
        <main ref={main} className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 p-4 pb-28 md:p-8">
          <Outlet />
        </main>
      </div>
      <AlertsPanel />
    </div>
  );
}
