import { useT } from '../i18n'
import { useApp } from '../state/store'
import { cx } from './ui'

const LANGS = [
  { id: 'en', short: 'EN', name: 'English' },
  { id: 'bn', short: 'BN', name: 'বাংলা' },
] as const

/** EN/BN switch for the top bar, the same look as the other MedGuard apps. Same setting as Me > App language. */
export function LangToggle({ className }: { className?: string }) {
  const t = useT()
  const { s, mutate } = useApp()
  return (
    <div role="group" aria-label={t('Language')} className={cx('rounded-control bg-primary-50 p-1 ring-1 ring-primary-100', className)}>
      {LANGS.map(({ id, short, name }) => (
        <button
          key={id}
          type="button"
          lang={id}
          aria-pressed={s.settings.lang === id}
          aria-label={name}
          title={name}
          onClick={() => mutate((d) => void (d.settings.lang = id))}
          className={cx(
            'h-8 min-w-10 rounded-[6px] px-2 text-sm font-semibold transition-colors',
            s.settings.lang === id ? 'bg-surface text-primary-700 shadow-bar' : 'text-ink-700 hover:text-primary-700',
          )}
        >
          {short}
        </button>
      ))}
    </div>
  )
}
