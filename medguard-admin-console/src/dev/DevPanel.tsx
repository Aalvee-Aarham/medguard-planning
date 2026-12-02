import { Wrench, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HOSPITAL_ADMIN_USER, MEDGUARD_TEAM_USERS, MOCK_AUTH_CODE, MOCK_OTP } from '../mock/auth';
import type { AuthUser } from '../mock/types';
import { useStore } from '../state/store';
import { onDevPanelToggle } from './devEvents';

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex h-9 cursor-pointer items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-primary-600" />
    </label>
  );
}

const SWITCH_USERS: AuthUser[] = [HOSPITAL_ADMIN_USER, ...MEDGUARD_TEAM_USERS];

export function DevPanel() {
  const [open, setOpen] = useState(false);
  const {
    session,
    user,
    serverDown,
    forceErrors,
    forceLoading,
    forceUpdate,
    quickLock,
    maintenance,
    cameras,
    audit,
    dispatch,
  } = useStore();
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement>(null);

  const cam2Online = cameras.find((c) => c.id === 'CAM-02')?.online ?? true;

  useEffect(() => onDevPanelToggle(() => setOpen((o) => !o)), []);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target || panelRef.current?.contains(target) || target.closest('[data-dev-toggle]')) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onOutside, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onOutside, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const switchUser = (u: AuthUser) => {
    dispatch({ type: 'login', user: u });
    navigate(u.area === 'hospital' ? '/hospital' : '/medguard');
  };

  if (!open) {
    if (session === 'in' && !forceUpdate && maintenance.mode !== 'now') return null;
    return (
      <button
        type="button"
        data-dev-toggle
        onClick={() => setOpen(true)}
        className="fixed bottom-4 left-4 z-50 inline-flex h-10 items-center gap-2 rounded-full bg-ink-900 px-4 text-sm font-semibold text-surface shadow-float"
      >
        <Wrench size={16} aria-hidden /> Dev
      </button>
    );
  }

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Dev panel"
      className="fixed bottom-4 left-4 z-50 max-h-[85vh] w-80 overflow-y-auto rounded-dialog border border-border-subtle bg-surface p-4 shadow-float"
    >
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Wrench size={16} aria-hidden /> Dev panel
        </h2>
        <button type="button" aria-label="Close Dev panel" onClick={() => setOpen(false)} className="btn-icon">
          <X size={18} aria-hidden />
        </button>
      </div>
      <p className="text-xs text-ink-500">Mock testing controls. Only shown in dev.</p>

      <fieldset className="mt-3 border-t border-border-subtle pt-3">
        <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-500">Switch area / user</legend>
        {SWITCH_USERS.map((u) => (
          <label key={u.id} className="flex h-9 cursor-pointer items-center gap-2 text-sm">
            <input
              type="radio"
              name="dev-user"
              checked={session !== 'out' && user.id === u.id}
              onChange={() => switchUser(u)}
              className="h-4 w-4 accent-primary-600"
            />
            <span className="truncate">
              {u.name} ({u.roleLabel})
            </span>
          </label>
        ))}
      </fieldset>

      <div className="mt-3 border-t border-border-subtle pt-2">
        <Toggle label="Server unreachable" checked={serverDown} onChange={(v) => dispatch({ type: 'set-flag', flag: 'serverDown', value: v })} />
        <Toggle label="Force errors" checked={forceErrors} onChange={(v) => dispatch({ type: 'set-flag', flag: 'forceErrors', value: v })} />
        <Toggle label="Force skeleton loading" checked={forceLoading} onChange={(v) => dispatch({ type: 'set-flag', flag: 'forceLoading', value: v })} />
        <Toggle label="Forced update screen" checked={forceUpdate} onChange={(v) => dispatch({ type: 'set-flag', flag: 'forceUpdate', value: v })} />
        <Toggle label="CAM-02 offline" checked={!cam2Online} onChange={(off) => dispatch({ type: 'camera-online', id: 'CAM-02', online: !off })} />

        <fieldset className="mt-2">
          <legend className="text-xs font-semibold uppercase tracking-wide text-ink-500">Maintenance</legend>
          {(['off', 'scheduled', 'now'] as const).map((m) => (
            <label key={m} className="flex h-8 cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name="dev-maint"
                checked={maintenance.mode === m}
                onChange={() => dispatch({ type: 'set-maintenance', mode: m })}
                className="h-4 w-4 accent-primary-600"
              />
              {m === 'off' ? 'Off' : m === 'scheduled' ? 'Scheduled tonight' : 'Active now'}
            </label>
          ))}
        </fieldset>
      </div>

      <div className="mt-3 space-y-2 border-t border-border-subtle pt-3">
        <Toggle label="Quick auto-lock (30 s)" checked={quickLock} onChange={(v) => dispatch({ type: 'set-flag', flag: 'quickLock', value: v })} />
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={session !== 'in'} onClick={() => dispatch({ type: 'lock', reason: 'idle' })} className="btn-secondary h-9 px-2 text-xs">
            Lock now
          </button>
          <button type="button" disabled={session === 'out'} onClick={() => dispatch({ type: 'logout' })} className="btn-secondary h-9 px-2 text-xs">
            Log out
          </button>
        </div>
        <p className="text-xs text-ink-500 tabular-nums">
          OTP: {MOCK_OTP} · 2FA: {MOCK_AUTH_CODE}
        </p>
      </div>

      <div className="mt-3 space-y-2 border-t border-border-subtle pt-3 text-sm">
        <button type="button" onClick={() => dispatch({ type: 'empty-lists' })} className="btn-secondary h-9 w-full text-xs">
          Empty all lists (test empty states)
        </button>
        <button
          type="button"
          onClick={() => {
            dispatch({ type: 'reset' });
            navigate('/login');
          }}
          className="btn-secondary h-9 w-full text-xs"
        >
          Reset all mock data
        </button>
        <div className="flex items-center justify-between pt-1 text-xs text-ink-500">
          <Link to="/dev/screens" onClick={() => setOpen(false)} className="font-semibold text-primary-600 hover:underline">
            All 25 screens →
          </Link>
          <span className="tabular-nums">Audit: {audit.length}</span>
        </div>
      </div>
    </div>
  );
}
