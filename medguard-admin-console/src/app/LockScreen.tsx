import { Lock, LogOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Field } from '../components/Field';
import { LangToggle } from '../components/LangToggle';
import { IDLE_LOCK_MS, MOCK_AUTH_CODE, QUICK_LOCK_MS } from '../mock/auth';
import { useStore, useT } from '../state/store';

/**
 * Covers the active console when idle or manually locked so underlying form inputs remain mounted & preserved.
 */
export function LockScreen() {
  const { user, lockReason, quickLock, dispatch } = useStore();
  const t = useT();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (!dlg.open) dlg.showModal();
    inputRef.current?.focus();
    return () => {
      if (dlg.open) dlg.close();
    };
  }, []);

  const idleTime = quickLock ? t('time.s', { n: QUICK_LOCK_MS / 1000 }) : t('time.min', { n: IDLE_LOCK_MS / 60_000 });
  const initials = user.name.split(' ').map((p) => p[0]).join('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code !== MOCK_AUTH_CODE) {
      setError(t('lock.codeInvalid'));
      setCode('');
      inputRef.current?.focus();
      return;
    }
    dispatch({ type: 'unlock' });
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="none"
      onCancel={(e) => e.preventDefault()}
      aria-labelledby="lock-title"
      className="fixed inset-0 z-50 m-0 flex h-screen max-h-none w-screen max-w-none flex-col bg-page p-0 text-ink-900"
    >
      <div className="flex h-16 items-center justify-end border-b border-border-subtle bg-surface px-8">
        <LangToggle />
      </div>
      <div className="flex flex-1 items-start justify-center px-8 py-16">
        <form onSubmit={submit} noValidate className="w-full max-w-md rounded-card border border-border-subtle bg-surface p-8 shadow-float">
          <div className="flex items-center gap-3">
            <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-lg font-semibold text-primary-700">
              {initials}
            </span>
            <div>
              <div className="text-lg font-semibold">{user.name}</div>
              <div className="text-sm text-ink-700">{user.roleLabel}</div>
            </div>
          </div>

          <h1 id="lock-title" className="mt-6 flex items-center gap-2 text-2xl font-semibold">
            <Lock size={24} strokeWidth={1.75} aria-hidden className="text-primary-600" /> {t('lock.title')}
          </h1>
          <p className="mt-1 text-ink-700">
            {lockReason === 'idle' ? t('lock.idle', { time: idleTime }) : t('lock.manual')}
          </p>

          <div className="mt-6">
            <Field
              ref={inputRef}
              label={t('lock.codeLabel')}
              help={t('lock.codeHelp')}
              error={error}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                setError('');
              }}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              className="otp-single"
            />
          </div>
          <button type="submit" disabled={code.length !== 6} className="btn-primary mt-6 h-12 w-full">
            {t('lock.unlock')}
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: 'logout' })}
            className="mt-4 inline-flex h-10 items-center gap-2 text-sm font-semibold text-primary-600 hover:underline"
          >
            <LogOut size={16} aria-hidden /> {t('lock.notYou', { name: user.name })}
          </button>
        </form>
      </div>
    </dialog>
  );
}
