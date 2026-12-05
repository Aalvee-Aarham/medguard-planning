import { Delete, Lock, LogOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LangToggle } from '../components/LangToggle';
import { IDLE_LOCK_MS, MOCK_AUTH_CODE, QUICK_LOCK_MS } from '../mock/auth';
import { useStore, useT } from '../state/store';

const LEN = 6;

/**
 * Covers the active console when idle or manually locked so underlying form inputs remain mounted & preserved.
 * The shared MedGuard lock card (packages/shared/styles/lock.css): on-screen keypad, and typing on a keyboard works too.
 */
export function LockScreen() {
  const { user, lockReason, quickLock, dispatch } = useStore();
  const t = useT();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [misses, setMisses] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const press = (k: string) => {
    setError('');
    if (k === 'del') return setCode((c) => c.slice(0, -1));
    const next = (code + k).slice(0, LEN);
    setCode(next);
    if (next.length < LEN) return;
    if (next === MOCK_AUTH_CODE) return dispatch({ type: 'unlock' });
    setError(t('lock.codeInvalid'));
    setCode('');
    setMisses((m) => m + 1);
  };
  const pressRef = useRef(press);
  pressRef.current = press;

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (!dlg.open) dlg.showModal();
    cardRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = /^\d$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'del' : '';
      if (!k) return;
      e.preventDefault();
      pressRef.current(k);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (dlg.open) dlg.close();
    };
  }, []);

  const idleTime = quickLock ? t('time.s', { n: QUICK_LOCK_MS / 1000 }) : t('time.min', { n: IDLE_LOCK_MS / 60_000 });
  const initials = user.name.split(' ').map((p) => p[0]).join('');

  return (
    <dialog
      ref={dialogRef}
      closedby="none"
      onCancel={(e) => e.preventDefault()}
      aria-labelledby="lock-title"
      className="lock-cover m-0 h-screen max-h-none w-screen max-w-none text-ink-900"
    >
      <div className="absolute right-6 top-4">
        <LangToggle />
      </div>
      {/* inline outline: the global :focus-visible ring beats utility classes, and this wrapper needs none */}
      <div ref={cardRef} tabIndex={-1} style={{ outline: 'none' }} className="lock-card">
        <div>
          <h1 id="lock-title" className="flex items-center justify-center gap-2 text-2xl font-semibold">
            <Lock size={24} strokeWidth={1.75} aria-hidden className="text-primary-600" /> {t('lock.title')}
          </h1>
          <p className="mt-1 text-ink-700">{lockReason === 'idle' ? t('lock.idle', { time: idleTime }) : t('lock.manual')}</p>
        </div>
        <div className="flex items-center gap-3 text-left">
          <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-lg font-semibold text-primary-700">
            {initials}
          </span>
          <div>
            <div className="text-lg font-semibold">{user.name}</div>
            <div className="text-sm text-ink-700">{user.roleLabel}</div>
          </div>
        </div>
        <p className="text-sm text-ink-700">{t('lock.codeHelp')}</p>
        <div key={misses} className={`lock-dots ${misses > 0 && error ? 'is-error' : ''}`} aria-hidden>
          {Array.from({ length: LEN }, (_, i) => (
            <span key={i} className={`lock-dot ${i < code.length ? 'is-on' : ''}`} />
          ))}
        </div>
        <div>
          <p className="visually-hidden" role="status">{t('lock.entered', { n: code.length, total: LEN })}</p>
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
        <button
          type="button"
          onClick={() => dispatch({ type: 'logout' })}
          className="inline-flex h-10 items-center gap-2 text-sm font-semibold text-primary-600 hover:underline"
        >
          <LogOut size={16} aria-hidden /> {t('lock.notYou', { name: user.name })}
        </button>
      </div>
    </dialog>
  );
}
