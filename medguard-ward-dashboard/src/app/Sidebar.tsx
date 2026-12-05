// Left sidebar, the same as Admin Console and Ward app (theme prompt §6): 248 px, white, labelled links in groups,
// active page = primary-50 background, primary-700 text and a 3 px blue bar on the left. Counts sit at the end of a link.
// Phones: the same links in a scrollable white bottom bar. Admission desk sees only Queue. Dev button in npm run dev.
import { Home, ShieldPlus, Wrench } from 'lucide-react';
import { NavLink } from 'react-router-dom';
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

/** Count pill with the full meaning for screen readers. */
function Badge({ n, label, tone }: { n: number; label: string; tone: 'primary' | 'warning' }) {
  return (
    <span
      title={label}
      className={`absolute right-1 top-1 rounded-full px-1.5 text-xs font-bold leading-5 tabular-nums ring-1 md:static md:ml-auto md:px-2 ${tone === 'warning' ? 'bg-warning-bg text-warning-text ring-warning-border' : 'bg-primary-50 text-primary-700 ring-primary-100'}`}
    >
      {n}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

export function Sidebar() {
  const { role, queue, orders } = useStore();
  const t = useT();

  // Urgency requests waiting for an answer (D10) on Queue; medicine lines waiting (D21) on Approvals.
  const openRequests = queue.filter((q) => q.urgencyRequest?.status === 'open').length;
  const waitingLines = orders.reduce((n, o) => n + o.lines.filter((l) => l.status === 'pending').length, 0);

  const visible = GROUPS
    .map((g) => ({ ...g, items: NAV.filter((n) => g.sections.includes(n.section) && canSee(role, n.section)) }))
    .filter((g) => g.items.length > 0);

  return (
    <aside className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-surface shadow-bar md:sticky md:top-0 md:flex md:h-screen md:w-[248px] md:shrink-0 md:flex-col md:border-r md:border-t-0 md:shadow-none">
      <div className="side-brand hidden md:flex">
        <span aria-hidden className="side-brand-logo">
          <ShieldPlus size={20} strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <span className="side-brand-name">MedGuard</span>
          <span className="side-brand-app truncate">{t('app.subtitle')}</span>
        </div>
      </div>

      <nav aria-label={t('nav.label')} className="overflow-x-auto md:flex-1 md:overflow-y-auto md:py-3">
        <div className="flex md:block">
          {visible.map((group) => (
            <div key={group.id} className="flex md:mb-3 md:block">
              <p className="side-group hidden md:block">{t(`nav.group.${group.id}`)}</p>
              <ul aria-label={t(`nav.group.${group.id}`)} className="flex md:block md:space-y-0.5">
                {group.items.map(({ section, to, icon: Icon }) => (
                  <li key={section}>
                    <NavLink
                      to={to}
                      end={to === '/'}
                      className={({ isActive }) =>
                        `relative flex h-16 min-w-[76px] flex-col items-center justify-center gap-0.5 px-2 text-xs font-semibold transition-colors md:h-11 md:min-w-0 md:flex-row md:justify-start md:gap-3 md:border-l-[3px] md:px-4 md:text-sm ${
                          isActive
                            ? 'text-primary-700 md:border-primary-600 md:bg-primary-50'
                            : 'text-ink-700 hover:bg-page hover:text-ink-900 md:border-transparent'
                        }`
                      }
                    >
                      <Icon size={20} strokeWidth={1.75} aria-hidden className="shrink-0" />
                      <span className="truncate">{t(`nav.${section}`)}</span>
                      {section === 'approvals' && waitingLines > 0 && <Badge n={waitingLines} label={t('nav.waitingLines', { n: waitingLines })} tone="warning" />}
                      {section === 'queue' && openRequests > 0 && <Badge n={openRequests} label={t('nav.openRequests', { n: openRequests })} tone="primary" />}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div className="side-foot hidden md:flex">
        <a href="/" className="side-foot-link">
          <Home size={16} aria-hidden /> {t('user.portal')}
        </a>
        {/* Testing tool: only in npm run dev, removed from the real build. */}
        {import.meta.env.DEV && (
          <button type="button" data-dev-toggle onClick={openDevPanel} className="side-dev-btn">
            <Wrench size={16} aria-hidden /> Dev panel
          </button>
        )}
      </div>
    </aside>
  );
}
