// Session locked (safety rule 15): covers the whole page so patient data is hidden on a shared PC.
// The page underneath stays mounted, so anything typed before the lock is kept.
// The shared MedGuard lock card (packages/shared/styles/lock.css): on-screen keypad, and typing on a keyboard works too.
import { Delete, Lock, LogOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LangToggle } from '../components/LangToggle';
import { IDLE_LOCK_MS, MOCK_PIN, QUICK_LOCK_MS } from '../mock/auth';
import { useStore, useT } from '../state/store';

const LEN = MOCK_PIN.length;

export function LockScreen() {
  const { user, role, lockReason, quickLock, dispatch } = useStore();
  const t = useT();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [misses, setMisses] = useState(0);
  const card = useRef<HTMLDivElement>(null);

  const press = (k: string) => {
    setError('');
    if (k === 'del') return setPin((p) => p.slice(0, -1));
    const next = (pin + k).slice(0, LEN);
    setPin(next);
    if (next.length < LEN) return;
    if (next === MOCK_PIN) return dispatch({ type: 'unlock' });
    setError(t('login.pin.invalid'));
    setPin('');
    setMisses((m) => m + 1);
  };
  const pressRef = useRef(press);
  pressRef.current = press;

  // Focus starts inside the lock and goes back where it was once unlocked. (The page underneath is made inert in App while locked.)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    card.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = /^\d$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'del' : '';
      // leave typing alone in anything opened above the lock (Dev panel)
      const dialog = (e.target as HTMLElement).closest?.('[role="dialog"]');
      if (!k || (dialog && !dialog.contains(card.current))) return;
      e.preventDefault();
      pressRef.current(k);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, []);

  const idleTime = quickLock ? t('time.s', { n: QUICK_LOCK_MS / 1000 }) : t('time.min', { n: IDLE_LOCK_MS / 60_000 });
  const initials = user.name.split(' ').map((p) => p[0]).join('');

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="lock-title" className="lock-cover z-[55]">
      <div className="absolute right-6 top-4">
        <LangToggle />
      </div>
      {/* inline outline: the global :focus-visible ring beats utility classes, and this wrapper needs none */}
      <div ref={card} tabIndex={-1} style={{ outline: 'none' }} className="lock-card">
        <div>
          <h1 id="lock-title" className="flex items-center justify-center gap-2 text-2xl font-semibold">
            <Lock size={24} strokeWidth={1.75} aria-hidden className="text-primary-600" /> {t('lock.title')}
          </h1>
          <p className="mt-1 text-ink-700">{lockReason === 'idle' ? t('lock.idle', { time: idleTime }) : t('lock.manual')}</p>
        </div>
        <div className="flex items-center gap-3 text-left">
          <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-lg font-semibold text-primary-700">{initials}</span>
          <div>
            <div className="text-lg font-semibold">{user.name}</div>
            <div className="text-sm text-ink-700">{t(`role.${role}`)}</div>
          </div>
        </div>
        <div key={misses} className={`lock-dots ${misses > 0 && error ? 'is-error' : ''}`} aria-hidden>
          {Array.from({ length: LEN }, (_, i) => (
            <span key={i} className={`lock-dot ${i < pin.length ? 'is-on' : ''}`} />
          ))}
        </div>
        <div>
          <p className="sr-only" role="status">{t('lock.entered', { n: pin.length, total: LEN })}</p>
          <p className="min-h-5 text-sm font-semibold text-danger-text" role="alert">{error}</p>
        </div>
        <div className="lock-pad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => (
            <button key={k} type="button" className="lock-key" onClick={() => press(k)}>{k}</button>
          ))}
          <span />
          <button type="button" className="lock-key" onClick={() => press('0')}>0</button>
          <button type="button" className="lock-key is-quiet" onClick={() => press('del')} aria-label={t('lock.delete')}>
            <Delete size={24} strokeWidth={1.75} aria-hidden />
          </button>
        </div>
        <button type="button" onClick={() => dispatch({ type: 'logout' })} className="inline-flex h-10 items-center gap-2 text-sm font-semibold text-primary-600 hover:underline">
          <LogOut size={16} aria-hidden /> {t('lock.notYou', { name: user.name })}
        </button>
      </div>
    </div>
  );
}
