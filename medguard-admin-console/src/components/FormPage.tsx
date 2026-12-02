import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useBlocker } from 'react-router-dom';
import { useT } from '../state/store';
import { Spinner } from './Spinner';

interface Props {
  dirty: boolean;
  saving?: boolean;
  saveLabel?: string;
  onSave: (e: React.FormEvent) => void;
  onReset?: () => void;
  extraAction?: ReactNode;
  children: ReactNode;
}

/**
 * Sectioned form wrapper with a sticky Save bar at the bottom and unsaved-changes warning on leave.
 */
export function FormPage({ dirty, saving, saveLabel, onSave, onReset, extraAction, children }: Props) {
  const t = useT();
  const blocker = useBlocker(dirty);
  const leaveDialogRef = useRef<HTMLDialogElement>(null);
  const stayBtnRef = useRef<HTMLButtonElement>(null);
  const ids = useId();

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    const dlg = leaveDialogRef.current;
    if (!dlg) return;
    if (blocker.state === 'blocked') {
      if (!dlg.open) dlg.showModal();
      stayBtnRef.current?.focus();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [blocker.state]);

  return (
    <>
      <form onSubmit={onSave} noValidate className="space-y-6 pb-24">
        {children}

        <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-4 rounded-card border border-border-subtle bg-surface px-5 py-3 shadow-float">
          <span className={`text-sm font-semibold ${dirty ? 'text-warning-text' : 'text-ink-500'}`}>
            {dirty ? t('form.unsaved') : t('form.saved')}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {extraAction}
            {onReset && (
              <button type="button" disabled={!dirty || saving} onClick={onReset} className="btn-secondary">
                {t('form.discard')}
              </button>
            )}
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Spinner />}
              {saveLabel ?? t('form.save')}
            </button>
          </div>
        </div>
      </form>

      <dialog
        ref={leaveDialogRef}
        closedby="closerequest"
        onCancel={(e) => {
          e.preventDefault();
          blocker.reset?.();
        }}
        aria-labelledby={`${ids}-title`}
        aria-describedby={`${ids}-body`}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-dialog border border-border-subtle bg-surface p-6 text-ink-900 shadow-float"
      >
        <h1 id={`${ids}-title`} className="text-xl font-semibold">
          {t('dialog.unsavedTitle')}
        </h1>
        <p id={`${ids}-body`} className="mt-2 text-ink-700">
          {t('dialog.unsavedBody')}
        </p>
        <div className="mt-6 flex justify-between gap-4">
          <button ref={stayBtnRef} type="button" onClick={() => blocker.reset?.()} className="btn-secondary">
            {t('dialog.stay')}
          </button>
          <button type="button" onClick={() => blocker.proceed?.()} className="btn-danger">
            {t('dialog.leave')}
          </button>
        </div>
      </dialog>
    </>
  );
}
