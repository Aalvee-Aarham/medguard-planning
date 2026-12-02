import { AlertCircle } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useT } from '../state/store';

interface Props {
  open: boolean;
  title: string;
  body: string;
  actionLabel: string;
  destructive?: boolean;
  reasonOptional?: boolean;
  reasonLabel?: string;
  reasonHelp?: string;
  children?: ReactNode;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

/**
 * Native modal <dialog> for destructive or audited confirmations with required reason.
 * Never animated or delayed: confirm dialogs act immediately.
 */
export function ReasonDialog({
  open,
  title,
  body,
  actionLabel,
  destructive,
  reasonOptional,
  reasonLabel,
  reasonHelp,
  children,
  onConfirm,
  onCancel,
}: Props) {
  const t = useT();
  const [reason, setReason] = useState('');
  const [showError, setShowError] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const ids = useId();

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      setReason('');
      setShowError(false);
      if (!dlg.open) dlg.showModal();
      if (destructive) cancelBtnRef.current?.focus();
      else fieldRef.current?.focus();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open, destructive]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!reasonOptional && trimmed.length < 5) {
      setShowError(true);
      fieldRef.current?.focus();
      return;
    }
    onConfirm(trimmed);
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="closerequest"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      aria-labelledby={`${ids}-title`}
      aria-describedby={`${ids}-body`}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-dialog border border-border-subtle bg-surface p-6 text-ink-900 shadow-float"
    >
      <form onSubmit={submit} noValidate>
        <h1 id={`${ids}-title`} className="text-xl font-semibold text-ink-900">
          {title}
        </h1>
        <p id={`${ids}-body`} className="mt-2 text-ink-700">
          {body}
        </p>
        {children}

        <div className="mt-5">
          <label htmlFor={`${ids}-reason`} className="block text-sm font-semibold text-ink-900">
            {reasonLabel ?? t('dialog.reason')}
            {!reasonOptional && <span aria-hidden className="ml-1 text-danger-text">*</span>}
          </label>
          <p id={`${ids}-help`} className="mt-0.5 text-sm text-ink-500">
            {reasonHelp ?? t('dialog.reasonHelp')}
          </p>
          <textarea
            id={`${ids}-reason`}
            ref={fieldRef}
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setShowError(false);
            }}
            aria-invalid={showError ? 'true' : 'false'}
            aria-describedby={`${ids}-help${showError ? ` ${ids}-err` : ''}`}
            className={`input mt-1.5 h-auto w-full py-3 ${showError ? 'border-2 border-danger-text bg-danger-bg' : ''}`}
          />
          {showError && (
            <p id={`${ids}-err`} role="alert" className="mt-1 flex items-center gap-1 text-sm text-danger-text">
              <AlertCircle size={16} aria-hidden className="shrink-0" /> {t('dialog.reasonError')}
            </p>
          )}
        </div>

        <div className="mt-6 flex justify-between gap-4">
          <button ref={cancelBtnRef} type="button" onClick={onCancel} className="btn-secondary">
            {t('dialog.cancel')}
          </button>
          <button type="submit" className={destructive ? 'btn-danger' : 'btn-primary'}>
            {actionLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
