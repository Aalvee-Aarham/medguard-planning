import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, X } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../state/store'
import { Button, Textarea, cx } from './ui'

function useEscape(open: boolean, onClose: () => void, locked = false) {
  useEffect(() => {
    if (!open || locked) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', k)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
}

/** Bottom sheet: grab handle, 16 px top radius, main button at the bottom in thumb reach */
export function Sheet({ open, onClose, title, children, footer, instant, header, layer = 'z-50' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; instant?: boolean; header?: ReactNode; layer?: string }) {
  const t = useT()
  const id = useId()
  const { s } = useApp()
  // under the lock (z-90) a sheet must not take keyboard input, Escape included; the Dev panel sits above it
  const locked = s.session.locked && layer === 'z-50'
  useEscape(open, onClose, locked)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (open) ref.current?.focus()
  }, [open])
  if (!open) return null
  return createPortal(
    <div inert={locked || undefined} className={`fixed inset-0 ${layer} flex items-end justify-center md:items-center md:p-6`}>
      <div className={instant ? 'absolute inset-0 bg-ink-900/40' : 'fade-in absolute inset-0 bg-ink-900/40'} onClick={onClose} aria-hidden />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id} className={`${instant ? '' : 'sheet-in'} safe-bottom relative flex max-h-[92dvh] w-full max-w-[480px] flex-col rounded-t-sheet bg-surface shadow-float focus:outline-none md:max-w-[560px] md:rounded-sheet`}>
        <div className="flex justify-center pt-2 md:hidden" aria-hidden>
          <span className="h-1 w-10 rounded-full bg-border-input" />
        </div>
        <div className="flex items-center gap-2 px-4 pt-2 pb-3">
          <h2 id={id} className="flex-1 text-h2 font-semibold">
            {title}
          </h2>
          <button type="button" aria-label={t('Close')} onClick={onClose} className="grid size-12 place-items-center rounded-full hover:bg-primary-50">
            <X className="size-6" strokeWidth={1.75} />
          </button>
        </div>
        {header}
        <div className="overflow-y-auto px-4 pb-4">{children}</div>
        {footer && <div className="border-t border-border-subtle px-4 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

/**
 * Title names the action, body says the consequence, reason field when needed, Cancel left.
 * Never animated beyond the 200 ms fade (README safety rule).
 */
export function ConfirmDialog({
  open, onClose, title, body, confirmLabel, onConfirm, destructive, reason, reasonRequired, reasonOptions, children,
}: {
  open: boolean
  onClose: () => void
  title: string
  body: ReactNode
  confirmLabel: string
  onConfirm: (reason: string) => void
  destructive?: boolean
  reason?: string
  reasonRequired?: boolean
  /** common reasons as one-tap chips; they fill the reason box, which stays editable and required */
  reasonOptions?: string[]
  children?: ReactNode
}) {
  const t = useT()
  const id = useId()
  const { s } = useApp()
  const [text, setText] = useState('')
  useEscape(open, onClose, s.session.locked)
  useEffect(() => {
    if (open) setText('')
  }, [open])
  if (!open) return null
  return createPortal(
    <div inert={s.session.locked || undefined} className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-900/40" onClick={onClose} aria-hidden />
      <div role="alertdialog" aria-modal="true" aria-labelledby={id} className="relative w-full max-w-[420px] rounded-sheet bg-surface p-6 shadow-float">
        <h2 id={id} className="text-h2 font-semibold">
          {title}
        </h2>
        <div className="mt-2 text-body text-ink-700">{body}</div>
        {children}
        {reason && reasonOptions && (
          <div role="group" aria-label={t('Common reasons')} className="mt-4 flex flex-wrap gap-2">
            {reasonOptions.map((r) => (
              <button key={r} type="button" aria-pressed={text === t(r)} onClick={() => setText(t(r))} className={cx('min-h-10 rounded-full border px-3 text-small font-semibold', text === t(r) ? 'border-primary-600 bg-primary-600 text-white' : 'border-border-input bg-surface text-ink-700')}>
                {t(r)}
              </button>
            ))}
          </div>
        )}
        {reason && (
          <Textarea className="mt-4" label={reason} value={text} onChange={(e) => setText(e.target.value)} hint={reasonRequired ? t('Required') : t('Optional')} />
        )}
        <div className="mt-6 flex gap-3">
          <Button variant="secondary" full onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button
            variant={destructive ? 'destructive' : 'primary'}
            full
            disabled={reasonRequired && !text.trim()}
            onClick={() => {
              onConfirm(text.trim())
              onClose()
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** Toasts only confirm; 4 s; never for errors that need action */
export function Toast() {
  const { toastMsg } = useApp()
  if (!toastMsg) return null
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 md:bottom-8 md:pl-[248px]" role="status" aria-live="polite">
      <div className="fade-in flex max-w-[440px] items-center gap-2 rounded-card bg-ink-900 px-4 py-3 text-body font-semibold text-white shadow-float">
        <CheckCircle2 className="size-5 shrink-0 text-success-border" aria-hidden />
        {toastMsg}
      </div>
    </div>,
    document.body,
  )
}
