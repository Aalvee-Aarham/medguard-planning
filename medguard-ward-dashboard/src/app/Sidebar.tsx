// Floating icon rail:
// 80 px glass pill, page names as tooltips (and as the links' accessible names), the active page as a glossy
// blue tile with a glowing marker that slides to it. Groups are split by thin dividers; counts sit on the icons.
// Admission desk sees only Queue. Bottom slot: the Dev button in npm run dev.
// Note: replaces the plan's 248 px labelled sidebar so all MedGuard apps share one look.
import { ShieldPlus, Wrench } from 'lucide-react';
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { openDevPanel } from '../dev/devEvents';
import { useStore, useT } from '../state/store';
import { canSee } from './access';
import { NAV, type Section } from './screens';

export const GROUPS: { id: string; sections: Section[] }[] = [
  { id: 'ward', sections: ['overview', 'camera', 'beds'] },
  { id: 'patients', sections: ['queue', 'patients'] },
  { id: 'team', sections: ['staff', 'shifts'] },
  { id: 'review', sections: ['incidents', 'reports', 'approvals'] },
];

/** Small count bubble on a tile's corner, with the full meaning for screen readers. */
function Badge({ n, label, tone }: { n: number; label: string; tone: 'primary' | 'warning' }) {
  return (
    <span
      title={label}
      className={`absolute -right-1 -top-1 min-w-5 rounded-full px-1 text-center text-xs font-bold leading-5 tabular-nums text-surface ring-2 ring-surface ${tone === 'warning' ? 'bg-warning-text' : 'bg-primary-600'}`}
    >
      {n}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

export function Sidebar() {
  const { role, queue, orders, lang } = useStore();
  const t = useT();
  const { pathname } = useLocation();
  const list = useRef<HTMLDivElement>(null);
  const [mark, setMark] = useState<{ y: number; on: boolean }>({ y: 0, on: false });

  // Urgency requests waiting for an answer (D10) on Queue; medicine lines waiting (D21) on Approvals.
  const openRequests = queue.filter((q) => q.urgencyRequest?.status === 'open').length;
  const waitingLines = orders.reduce((n, o) => n + o.lines.filter((l) => l.status === 'pending').length, 0);

  // Slide the glowing marker to the active tile.
  useLayoutEffect(() => {
    const el = list.current?.querySelector<HTMLElement>('a[aria-current="page"]');
    if (!el) { setMark((m) => ({ ...m, on: false })); return; }
    setMark({ y: el.offsetTop + el.offsetHeight / 2, on: true });
  }, [pathname, role, lang]);

  const visible = GROUPS
    .map((g) => ({ ...g, items: NAV.filter((n) => g.sections.includes(n.section) && canSee(role, n.section)) }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      {/* Keeps page content clear of the floating rail. */}
      <div aria-hidden className="hidden w-[108px] shrink-0 md:block" />
      <aside className="rail fixed inset-x-3 bottom-3 z-40 flex items-center rounded-[24px] px-2 py-1.5 md:inset-x-auto md:bottom-auto md:left-4 md:w-[80px] md:flex-col md:rounded-[32px] md:px-0 md:py-4">
        <span role="img" aria-label={`${t('app.name')} ${t('app.subtitle')}`} title={`${t('app.name')} · ${t('app.subtitle')}`} className="skeuo-icon relative hidden h-14 w-14 shrink-0 place-items-center rounded-[20px] md:grid">
          <ShieldPlus size={28} strokeWidth={1.75} aria-hidden />
        </span>

        <nav aria-label={t('nav.label')} className="relative flex min-h-0 min-w-0 flex-1 items-center md:mt-4 md:w-full md:flex-col">
          <span aria-hidden className={`rail-mark hidden md:block ${mark.on ? 'on' : ''}`} style={{ transform: `translateY(${mark.y}px)` }} />
          <div ref={list} className="rail-scroll flex w-full items-center overflow-x-auto pt-1.5 pb-0.5 md:flex-col md:overflow-visible md:p-0">
            {visible.map((group, gi) => (
              <Fragment key={group.id}>
                {gi > 0 && <span aria-hidden className="mx-1 h-8 w-px shrink-0 bg-primary-100 md:mx-0 md:my-2 md:h-px md:w-8" />}
                <ul aria-label={t(`nav.group.${group.id}`)} className="flex shrink-0 items-center gap-1 md:flex-col md:gap-2">
                  {group.items.map(({ section, to, icon: Icon }) => (
                    <li key={section}>
                      <NavLink
                        to={to}
                        end={to === '/'}
                        className={({ isActive }) => `rail-tile group relative grid h-11 w-11 place-items-center rounded-[14px] md:h-[48px] md:w-[48px] md:rounded-[16px] ${isActive ? 'is-active' : ''}`}
                      >
                        <Icon size={22} strokeWidth={1.75} aria-hidden className="relative" />
                        <span className="rail-tip">{t(`nav.${section}`)}</span>
                        {section === 'approvals' && waitingLines > 0 && <Badge n={waitingLines} label={t('nav.waitingLines', { n: waitingLines })} tone="warning" />}
                        {section === 'queue' && openRequests > 0 && <Badge n={openRequests} label={t('nav.openRequests', { n: openRequests })} tone="primary" />}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </Fragment>
            ))}
          </div>
        </nav>

        {/* Testing tool: only in npm run dev, removed from the real build. */}
        {import.meta.env.DEV && (
          <button type="button" data-dev-toggle onClick={openDevPanel} className="rail-tile group relative ml-1 hidden h-11 w-11 shrink-0 md:grid place-items-center rounded-[14px] !bg-ink-900 !text-surface md:ml-0 md:mt-3 md:h-[48px] md:w-[48px] md:rounded-[16px]">
            <Wrench size={20} strokeWidth={1.75} aria-hidden />
            <span className="rail-tip">Dev</span>
          </button>
        )}
      </aside>
    </>
  );
}
