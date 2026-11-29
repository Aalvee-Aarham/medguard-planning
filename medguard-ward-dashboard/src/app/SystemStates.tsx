// App-wide states from PLAN.md section 10: forced update and maintenance.
// Calm colours on purpose: full-screen red is kept for fall alarms only.
import { CalendarClock, Construction, RefreshCw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { LangToggle } from '../components/LangToggle';
import { useStore, useT } from '../state/store';
import { formatTime } from '../utils/format';
import { useNow } from '../utils/hooks';

export const APP_VERSION = '1.4.0';
export const REQUIRED_VERSION = '1.4.1';

function FullPage({ icon: Icon, label, children }: { icon: typeof ShieldCheck; label: string; children: React.ReactNode }) {
  return (
    <main aria-labelledby="system-title" className="flex min-h-screen flex-col bg-page">
      <div className="flex justify-end p-6"><LangToggle /></div>
      <div className="flex flex-1 items-center justify-center px-6 pb-24">
        <section className="w-full max-w-lg rounded-dialog border border-border-subtle bg-surface p-8 text-center shadow-float">
          <span aria-hidden className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-600">
            <Icon size={28} strokeWidth={1.75} />
          </span>
          <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-ink-500">{label}</p>
          {children}
        </section>
      </div>
    </main>
  );
}

/** Old version blocked until it is updated. Reloading gets the new version (in the mock, it clears the flag). */
export function ForcedUpdate() {
  const t = useT();
  return (
    <FullPage icon={ShieldCheck} label={t('update.label')}>
      <h1 id="system-title" className="mt-1 text-2xl font-semibold">{t('update.title')}</h1>
      <p className="mt-2 text-ink-700">{t('update.body', { current: APP_VERSION, next: REQUIRED_VERSION })}</p>
      <ul className="mx-auto mt-4 max-w-sm space-y-1 text-left text-sm text-ink-700">
        <li>• {t('update.saved')}</li>
        <li>• {t('update.alarms')}</li>
      </ul>
      <button type="button" onClick={() => window.location.reload()} className="btn-primary mt-6 h-12 w-full">
        <RefreshCw size={16} aria-hidden /> {t('update.action', { next: REQUIRED_VERSION })}
      </button>
      <p className="mt-3 text-sm text-ink-500 tabular-nums">{t('update.version', { current: APP_VERSION })}</p>
    </FullPage>
  );
}

/** Planned downtime is running: says when it should end, and that the Ward app keeps working. */
export function Maintenance() {
  const { maintenance } = useStore();
  const t = useT();
  const now = useNow(30_000);
  const [checked, setChecked] = useState<string | null>(null);
  const left = Math.max(1, Math.round((new Date(maintenance.end).getTime() - now) / 60_000));
  return (
    <FullPage icon={Construction} label={t('maint.label')}>
      <h1 id="system-title" className="mt-1 text-2xl font-semibold">{t('maint.title')}</h1>
      <p className="mt-2 text-lg tabular-nums">{t('maint.until', { time: formatTime(maintenance.end), mins: left })}</p>
      <p className="mt-2 text-ink-700">{t('maint.body')}</p>
      <button type="button" onClick={() => setChecked(new Date().toISOString())} className="btn-secondary mt-6 h-12 w-full">
        <RefreshCw size={16} aria-hidden /> {t('maint.check')}
      </button>
      <p aria-live="polite" className="mt-3 min-h-5 text-sm text-ink-500 tabular-nums">
        {checked && t('maint.still', { time: formatTime(checked) })}
      </p>
    </FullPage>
  );
}

/** Notice before planned downtime, under the top bar on every page. */
export function MaintenanceBanner() {
  const { maintenance } = useStore();
  const t = useT();
  if (maintenance.mode !== 'scheduled') return null;
  return (
    <div role="status" className="flex items-center gap-2 border-b border-primary-100 bg-primary-50 px-8 py-3 text-primary-700">
      <CalendarClock size={20} strokeWidth={1.75} aria-hidden />
      <span className="font-semibold tabular-nums">{t('maint.banner', { start: formatTime(maintenance.start), end: formatTime(maintenance.end) })}</span>
    </div>
  );
}
