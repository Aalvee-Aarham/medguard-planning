// Dev panel: fake events and switches for testing on mock data. Not part of the real product.
import { Wrench, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { onDevPanelToggle } from './devEvents';
import { MOCK_OTP, MOCK_PIN } from '../mock/auth';
import { ESCALATE_AFTER_SECS } from '../mock/incidents';
import { LIVE_INTERVAL_MS } from '../mock/liveEvents';
import type { AlertTier, Role } from '../mock/types';
import { useStore } from '../state/store';

const ROLES: { role: Role; label: string }[] = [
  { role: 'manager', label: 'Ward manager (Habib)' },
  { role: 'desk', label: 'Admission desk (Salma)' },
  { role: 'manager-senior', label: 'Manager as senior nurse' },
];

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex h-10 cursor-pointer items-center justify-between gap-4">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 accent-primary-600" />
    </label>
  );
}

export function DevPanel() {
  const [open, setOpen] = useState(false);
  const { role, session, liveOn, serverDown, forceErrors, quickLock, forceUpdate, maintenance, audit, beds, queue, cameras, incidents, orders, dispatch } = useStore();
  const rx4Sent = orders.some((o) => o.id === 'RX-304');
  const mizanur = queue.find((q) => q.id === 'Q-3');
  const cam2Online = cameras.find((c) => c.id === 'CAM-02')?.online ?? true;
  const fallOpen = incidents.some((i) => i.kind === 'fall' && !i.timeline.some((s) => s.step === 'acknowledged'));

  // Fakes the Ward app side: the nurse either answers in 6 s, or not at all and it escalates.
  const timers = useRef<number[]>([]);
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const fall = (nurseAnswers: boolean) => {
    // Next number after the existing incidents, e.g. INC-23.
    const id = `INC-${Math.max(0, ...incidents.map((i) => Number(i.id.replace(/\D/g, '')) || 0)) + 1}`;
    const start = Date.now();
    dispatch({ type: 'fall-start', id, bedId: 7, at: new Date(start).toISOString() });
    if (nurseAnswers) {
      timers.current.push(window.setTimeout(() => dispatch({ type: 'fall-ack', id, at: new Date().toISOString(), by: 'Nurse Rina Akter' }), 6000));
    } else {
      timers.current.push(window.setTimeout(() => dispatch({ type: 'fall-escalate', id, at: new Date().toISOString(), to: 'Habib Rahman' }), ESCALATE_AFTER_SECS * 1000));
    }
  };
  const bed2Occupied = beds.find((b) => b.id === 2)?.status === 'occupied';

  // Close the panel on logout, so the login page starts clean.
  useEffect(() => {
    if (session === 'out') { setOpen(false); clearTimers(); }
  }, [session]);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // The sidebar has its own Dev button; the floating one is for pages without the sidebar (login, choose ward, lock, update, maintenance).
  const sidebarShown = session === 'in' && !forceUpdate && maintenance.mode !== 'now' && pathname !== '/login' && pathname !== '/ward';
  useEffect(() => onDevPanelToggle(() => setOpen((o) => !o)), []);

  // Close on a click or tap anywhere outside the panel, or on Escape. The Dev buttons themselves toggle it.
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target || panel.current?.contains(target) || target.closest('[data-dev-toggle]')) return;
      setOpen(false);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const switchRole = (r: Role) => {
    dispatch({ type: 'set-role', role: r });
    if (r === 'desk') navigate('/queue');
  };

  const addAlert = (tier: AlertTier) => {
    const at = new Date().toISOString();
    dispatch({
      type: 'add-alert',
      alert: {
        id: `dev-${at}`, tier, kind: 'test', at, acknowledged: false,
        title: { key: `alert.test.${tier}` },
        detail: { key: 'alert.test.detail' },
      },
    });
  };

  if (!open && sidebarShown) {
    // Phones: the bottom bar has no Dev button, so a round button floats bottom-right.
    return (
      <button key="dev-phone" data-dev-toggle type="button" onClick={() => setOpen(true)} className="fixed bottom-24 right-3 z-[58] grid size-12 place-items-center rounded-full border border-border-input bg-surface text-ink-700 shadow-float md:hidden">
        <Wrench size={20} aria-hidden /><span className="sr-only">Dev</span>
      </button>
    );
  }
  if (!open) {
    return (
      <button
        key="dev-float"
        data-dev-toggle
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-24 left-4 z-[58] inline-flex md:bottom-6 md:left-[112px] h-10 items-center gap-2 rounded-full bg-ink-900 px-4 font-semibold text-surface shadow-float"
      >
        <Wrench size={16} aria-hidden /> Dev
      </button>
    );
  }

  return (
    <div ref={panel} role="dialog" aria-label="Dev panel" className="fixed bottom-24 left-4 right-4 z-[58] max-h-[70vh] overflow-y-auto md:bottom-6 md:left-[112px] md:right-auto md:max-h-[85vh] md:w-80 overflow-y-auto rounded-dialog border border-border-subtle bg-surface p-4 shadow-float">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold"><Wrench size={16} aria-hidden /> Dev panel</h2>
        <button type="button" aria-label="Close Dev panel" onClick={() => setOpen(false)} className="btn-icon"><X size={20} aria-hidden /></button>
      </div>
      <p className="text-sm text-ink-500">Mock data only. Not shown in the real app.</p>

      <fieldset className="mt-4">
        <legend className="mb-1 text-sm font-semibold text-ink-700">Switch user</legend>
        {ROLES.map((r) => (
          <label key={r.role} className="flex h-10 cursor-pointer items-center gap-2">
            <input type="radio" name="dev-role" checked={role === r.role} onChange={() => switchRole(r.role)} className="h-5 w-5 accent-primary-600" />
            {r.label}
          </label>
        ))}
      </fieldset>

      <div className="mt-4 border-t border-border-subtle pt-2">
        <Toggle label={`Live events (every ${LIVE_INTERVAL_MS / 1000} s)`} checked={liveOn} onChange={(v) => dispatch({ type: 'set-flag', flag: 'liveOn', value: v })} />
        <Toggle label="Hospital server unreachable" checked={serverDown} onChange={(v) => dispatch({ type: 'set-flag', flag: 'serverDown', value: v })} />
        <Toggle label="Force errors" checked={forceErrors} onChange={(v) => dispatch({ type: 'set-flag', flag: 'forceErrors', value: v })} />
        <Toggle label="Forced update (old version)" checked={forceUpdate} onChange={(v) => dispatch({ type: 'set-flag', flag: 'forceUpdate', value: v })} />
        <fieldset className="py-1">
          <legend className="text-sm font-semibold text-ink-700">Maintenance</legend>
          {(['off', 'scheduled', 'now'] as const).map((m) => (
            <label key={m} className="flex h-9 cursor-pointer items-center gap-2">
              <input type="radio" name="dev-maint" checked={maintenance.mode === m} onChange={() => dispatch({ type: 'set-maintenance', mode: m, at: new Date().toISOString() })} className="h-5 w-5 accent-primary-600" />
              {m === 'off' ? 'Off' : m === 'scheduled' ? 'Scheduled tonight' : 'Happening now'}
            </label>
          ))}
        </fieldset>
        <button type="button" onClick={() => dispatch({ type: 'empty-lists' })} className="btn-secondary mb-2 h-10 w-full text-sm">Empty all lists (test empty states)</button>
      </div>

      <div className="mt-2 space-y-2 border-t border-border-subtle pt-2">
        <p className="text-sm font-semibold text-ink-700">
          Session: {session === 'in' ? 'logged in' : session === 'locked' ? 'locked' : 'logged out'}
        </p>
        <Toggle label="Quick auto-lock (30 s, not 5 min)" checked={quickLock} onChange={(v) => dispatch({ type: 'set-flag', flag: 'quickLock', value: v })} />
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={session !== 'in'} onClick={() => dispatch({ type: 'lock', reason: 'idle' })} className="btn-secondary h-10 px-2 text-sm">Lock now</button>
          <button type="button" disabled={session === 'out'} onClick={() => dispatch({ type: 'logout' })} className="btn-secondary h-10 px-2 text-sm">Log out</button>
        </div>
        <p className="text-xs text-ink-500 tabular-nums">Login: 01711000001 (Habib) or 01711000002 (Salma) · code {MOCK_OTP} · PIN {MOCK_PIN}</p>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 border-t border-border-subtle pt-4">
        <button type="button" onClick={() => addAlert('high')} className="btn-secondary h-10 px-2 text-sm">+ High alert</button>
        <button type="button" onClick={() => addAlert('normal')} className="btn-secondary h-10 px-2 text-sm">+ Normal alert</button>
      </div>

      <div className="mt-4 space-y-2 border-t border-border-subtle pt-4">
        <p className="text-sm font-semibold text-ink-700">Ward events (from the other apps)</p>
        <Toggle
          label="CAM-02 offline"
          checked={!cam2Online}
          onChange={(off) => dispatch({ type: 'camera-online', id: 'CAM-02', online: !off, at: new Date().toISOString() })}
        />
        <button
          type="button"
          disabled={!bed2Occupied}
          onClick={() => dispatch({ type: 'discharge', bedId: 2, at: new Date().toISOString() })}
          className="btn-secondary h-10 w-full text-sm"
        >
          Discharge Bed 2
        </button>
        {!bed2Occupied && <p className="text-xs text-ink-500">Bed 2 is empty. Use Reset to bring the patient back.</p>}
        <button
          type="button"
          disabled={!mizanur || mizanur.urgencyRequest?.status === 'open'}
          onClick={() => dispatch({ type: 'request-new', id: 'Q-3', reason: 'My father is in pain and cannot sleep. Please give us a bed sooner.', at: new Date().toISOString() })}
          className="btn-secondary h-10 w-full text-sm"
        >
          New urgency request (Mizanur)
        </button>
      </div>

      <div className="mt-4 space-y-2 border-t border-border-subtle pt-4">
        <p className="text-sm font-semibold text-ink-700">Medicines (from the Ward app)</p>
        <button
          type="button"
          disabled={rx4Sent || beds.find((b) => b.id === 4)?.patientId !== 'P-1004'}
          onClick={() => {
            const at = new Date().toISOString();
            dispatch({
              type: 'order-add',
              order: {
                id: 'RX-304', patientId: 'P-1004', bedId: 4, source: 'photo', prescriber: 'Dr. Karim Hossain', submittedBy: 'Nurse Rina Akter', submittedAt: at,
                lines: [
                  { id: 'RX-304-1', drug: 'Lamotrigine', dose: '25 mg', route: 'Oral', frequency: 'Once daily', times: ['08:00'], confidence: 0.93, status: 'pending' },
                  { id: 'RX-304-2', drug: 'Folic acid', dose: '5 mg', route: 'Oral', frequency: 'Once daily', times: ['08:00'], confidence: 0.96, status: 'pending' },
                ],
              },
            });
          }}
          className="btn-secondary h-10 w-full text-sm"
        >
          New prescription to approve (Bed 4)
        </button>
        <p className="text-xs text-ink-500">Approvals only show for "Manager as senior nurse".</p>
      </div>

      <div className="mt-4 space-y-2 border-t border-border-subtle pt-4">
        <p className="text-sm font-semibold text-ink-700">Fall (from the camera AI)</p>
        <button type="button" disabled={fallOpen} onClick={() => fall(false)} className="btn-secondary h-10 w-full text-sm">
          Fall Bed 7, no acknowledgement
        </button>
        <button type="button" disabled={fallOpen} onClick={() => fall(true)} className="btn-secondary h-10 w-full text-sm">
          Fall Bed 7, nurse acknowledges
        </button>
        <p className="text-xs text-ink-500">
          No acknowledgement: after {ESCALATE_AFTER_SECS} s the alarm escalates to the manager, full screen.
        </p>
      </div>

      <div className="mt-4 flex flex-col gap-2 border-t border-border-subtle pt-4 text-sm">
        <Link to="/dev/screens" className="font-semibold text-primary-600 hover:underline">All 21 screens →</Link>
        <Link to="/dev/components" className="font-semibold text-primary-600 hover:underline">Component gallery →</Link>
        <span className="text-ink-500">Audit log entries: {audit.length}</span>
        <button type="button" onClick={() => { clearTimers(); dispatch({ type: 'reset' }); navigate('/'); }} className="btn-secondary mt-2 h-10">Reset all mock data</button>
      </div>
    </div>
  );
}
