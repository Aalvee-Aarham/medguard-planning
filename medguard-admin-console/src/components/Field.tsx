import { AlertCircle } from 'lucide-react';
import { forwardRef, useId, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  help?: string;
  error?: string;
  prefix?: string;
  suffix?: string;
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, help, error, prefix, suffix, className = '', ...input },
  ref,
) {
  const id = useId();
  const describedBy = [help && `${id}-help`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-ink-900">
        {label}
        {input.required && <span aria-hidden className="ml-1 text-danger-text">*</span>}
      </label>
      {help && (
        <p id={`${id}-help`} className="mt-0.5 text-sm text-ink-500">
          {help}
        </p>
      )}
      <div className="relative mt-1.5">
        {prefix && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-ink-700">
            {prefix}
          </span>
        )}
        <input
          id={id}
          ref={ref}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          className={`input w-full ${prefix ? 'pl-12' : ''} ${suffix ? 'pr-16' : ''} ${error ? 'border-2 border-danger-text bg-danger-bg' : ''} ${className}`}
          {...input}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-500">
            {suffix}
          </span>
        )}
      </div>
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1 flex items-center gap-1 text-sm text-danger-text">
          <AlertCircle size={16} aria-hidden className="shrink-0" /> {error}
        </p>
      )}
    </div>
  );
});

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  help?: string;
  error?: string;
}

export function SelectField({ label, help, error, className = '', children, ...select }: SelectFieldProps) {
  const id = useId();
  const describedBy = [help && `${id}-help`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-ink-900">
        {label}
        {select.required && <span aria-hidden className="ml-1 text-danger-text">*</span>}
      </label>
      {help && (
        <p id={`${id}-help`} className="mt-0.5 text-sm text-ink-500">
          {help}
        </p>
      )}
      <select
        id={id}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy}
        className={`input mt-1.5 w-full ${error ? 'border-2 border-danger-text bg-danger-bg' : ''} ${className}`}
        {...select}
      >
        {children}
      </select>
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1 flex items-center gap-1 text-sm text-danger-text">
          <AlertCircle size={16} aria-hidden className="shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}

interface TextareaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  help?: string;
  error?: string;
}

export function TextareaField({ label, help, error, className = '', ...props }: TextareaFieldProps) {
  const id = useId();
  const describedBy = [help && `${id}-help`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-ink-900">
        {label}
        {props.required && <span aria-hidden className="ml-1 text-danger-text">*</span>}
      </label>
      {help && (
        <p id={`${id}-help`} className="mt-0.5 text-sm text-ink-500">
          {help}
        </p>
      )}
      <textarea
        id={id}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy}
        className={`input mt-1.5 h-auto w-full py-3 ${error ? 'border-2 border-danger-text bg-danger-bg' : ''} ${className}`}
        {...props}
      />
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1 flex items-center gap-1 text-sm text-danger-text">
          <AlertCircle size={16} aria-hidden className="shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}
