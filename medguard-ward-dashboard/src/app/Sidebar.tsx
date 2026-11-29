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
      <div aria-hidden className="w-[108px] shrink-0" />
      <aside className="rail fixed left-4 z-40 flex w-[80px] flex-col items-center rounded-[32px] py-4">
        <span role="img" aria-label={`${t('app.name')} ${t('app.subtitle')}`} title={`${t('app.name')} · ${t('app.subtitle')}`} className="skeuo-icon relative grid h-14 w-14 shrink-0 place-items-center rounded-[20px]">
          <ShieldPlus size={28} strokeWidth={1.75} aria-hidden />
        </span>

        <nav aria-label={t('nav.label')} className="relative mt-4 flex min-h-0 w-full flex-1 flex-col items-center">
          <span aria-hidden className={`rail-mark ${mark.on ? 'on' : ''}`} style={{ transform: `translateY(${mark.y}px)` }} />
          <div ref={list} className="flex w-full flex-col items-center overflow-visible">
            {visible.map((group, gi) => (
              <Fragment key={group.id}>
                {gi > 0 && <span aria-hidden className="my-2 h-px w-8 bg-primary-100" />}
                <ul aria-label={t(`nav.group.${group.id}`)} className="flex flex-col items-center gap-2">
                  {group.items.map(({ section, to, icon: Icon }) => (
                    <li key={section}>
                      <NavLink
                        to={to}
                        end={to === '/'}
                        className={({ isActive }) => `rail-tile group relative grid h-[48px] w-[48px] place-items-center rounded-[16px] ${isActive ? 'is-active' : ''}`}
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
          <button type="button" onClick={openDevPanel} className="rail-tile group relative mt-3 grid h-[48px] w-[48px] shrink-0 place-items-center rounded-[16px] !bg-ink-900 !text-surface">
            <Wrench size={20} strokeWidth={1.75} aria-hidden />
            <span className="rail-tip">Dev</span>
          </button>
        )}
      </aside>
    </>
  );
}
