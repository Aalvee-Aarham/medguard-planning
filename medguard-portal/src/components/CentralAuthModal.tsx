import { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import {
  ROLE_APP_ACCESS,
  ROLE_LABELS,
  signInCentral,
  signUpCentral,
  type CentralRole,
  type CentralSession,
  type PlatformAppId,
  type PlatformLang,
} from '@medguard/shared';
import { GlobeBeat } from './CareLoop';

interface CentralAuthModalProps {
  open: boolean;
  initialMode?: 'signin' | 'signup';
  lang: PlatformLang;
  pendingApp?: PlatformAppId | null;
  onClose: () => void;
  onSuccess: (session: CentralSession) => void;
}

const APP_NAMES: Record<PlatformAppId, { en: string; bn: string }> = {
  ward: { en: 'Ward App', bn: 'ওয়ার্ড অ্যাপ' },
  profile: { en: 'Health Profile', bn: 'হেলথ প্রোফাইল' },
  dashboard: { en: 'Ward Dashboard', bn: 'ওয়ার্ড ড্যাশবোর্ড' },
  admin: { en: 'Admin Console', bn: 'অ্যাডমিন কনসোল' },
};

const SIGNUP_ROLES: CentralRole[] = ['patient', 'nurse', 'doctor', 'manager', 'desk', 'hospital_admin'];

const QUICK_DEMO_ACCOUNTS: { label: string; identifier: string; role: string }[] = [
  { label: 'Nurse Rina', identifier: '01711000001', role: 'Ward App' },
  { label: 'Dr. Karim', identifier: '01711000006', role: 'Ward App' },
  { label: 'Arif (Patient)', identifier: '01711000000', role: 'Health Profile' },
  { label: 'Habib (Manager)', identifier: '01711000009', role: 'Dashboard + Ward' },
  { label: 'Farhana (Admin)', identifier: 'farhana@shantihospital.org', role: 'Admin + Dashboard' },
  { label: 'Sabbir (MedGuard)', identifier: 'sabbir@medguard.ai', role: 'All 4 Apps' },
];

const LABEL = 'block text-[calc(13px*var(--ts))] font-medium text-ink-700';
const FIELD =
  'mt-1.5 min-h-12 w-full rounded-[4px] border border-primary-100 bg-white px-3.5 text-body text-ink-900 outline-none transition-[border-color,box-shadow] focus:border-primary-600 focus:ring-2 focus:ring-primary-100';

/** Sign in / sign up, full screen in the landing page's look: a navy panel with the care loop globe, the form on white. */
export function CentralAuthModal({
  open,
  initialMode = 'signin',
  lang,
  pendingApp,
  onClose,
  onSuccess,
}: CentralAuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<CentralRole>('nurse');
  const [error, setError] = useState<string | null>(null);

  // The component stays mounted while closed, so start each opening fresh.
  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setPassword('');
    setError(null);
  }, [open, initialMode]);

  // Esc closes the dialog, as users expect of any modal.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isBn = lang === 'bn';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'signin') {
      const res = signInCentral(identifier, password);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onSuccess(res.session);
    } else {
      const res = signUpCentral({ name, identifier, password, role });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onSuccess(res.session);
    }
  };

  const handleQuickFill = (id: string) => {
    setMode('signin');
    setIdentifier(id);
    setPassword('medguard123');
    setError(null);
  };

  const tab = (m: 'signin' | 'signup', label: string) => (
    <button
      type="button"
      onClick={() => {
        setMode(m);
        setError(null);
      }}
      aria-pressed={mode === m}
      className={`-mb-px min-h-11 border-b-2 px-1 text-small font-medium transition-colors ${
        mode === m ? 'border-primary-600 text-primary-700' : 'border-transparent text-ink-500 hover:text-ink-900'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div
      className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-white"
      role="dialog"
      aria-modal="true"
      aria-label={isBn ? 'মেডগার্ড কেন্দ্রীয় লগইন' : 'MedGuard Central Sign In'}
    >
      {/* Full screen, so nothing of the page shows behind it */}
      <div className="grid min-h-full md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* Navy side: the care loop's globe and heartbeat behind the promise */}
        <div className="on-dark relative isolate overflow-hidden bg-night px-6 pt-6 pb-8 text-white md:sticky md:top-0 md:h-dvh md:px-12 md:py-10 lg:px-16">
          <GlobeBeat className="absolute -right-16 -bottom-20 -z-10 w-64 text-accent-soft/30 md:top-1/2 md:-right-[22%] md:bottom-auto md:w-[88%] md:-translate-y-[34%]" />
          <div className="flex h-full flex-col">
            <div className="flex items-center gap-2.5">
              <img src="/icon.svg" alt="" className="size-7 shrink-0" />
              <span className="text-[calc(16px*var(--ts))] leading-none font-medium tracking-tight">{isBn ? 'মেডগার্ড এআই' : 'MedGuard AI'}</span>
            </div>
            <span className="chip-mono mt-8 w-fit text-accent-soft md:mt-16">{isBn ? 'মেডগার্ড কেন্দ্রীয় অ্যাকাউন্ট' : 'MedGuard Central Account'}</span>
            <h2 className="mt-6 text-[clamp(1.8rem,3.4vw,2.9rem)] leading-[1.12] font-normal tracking-[-0.015em]">
              {isBn ? 'একটি সাইন ইন।' : 'One sign-in.'}{' '}
              <span className="block font-serif font-light text-accent-soft">
                {isBn ? 'আপনার ভূমিকার সব অ্যাপ।' : 'Every app your role needs.'}
              </span>
            </h2>
            <p className="mt-4 max-w-[22rem] text-small text-white/75">
              {pendingApp
                ? isBn
                  ? `${APP_NAMES[pendingApp].bn} খুলতে সাইন ইন করুন`
                  : `Sign in to open ${APP_NAMES[pendingApp].en}`
                : isBn
                  ? 'একটি লগইনেই আপনার রোল অনুযায়ী সব অ্যাপে প্রবেশ করুন'
                  : 'One login for all apps your role has access to'}
            </p>
            <ul className="mt-auto hidden border-t border-white/15 pt-6 md:block">
              {(Object.keys(APP_NAMES) as PlatformAppId[]).map((id) => (
                <li
                  key={id}
                  className={`flex items-center justify-between py-1.5 font-mono text-[calc(12px*var(--ts))] ${id === pendingApp ? 'text-accent-soft' : 'text-white/55'}`}
                >
                  {isBn ? APP_NAMES[id].bn : APP_NAMES[id].en}
                  {id === pendingApp && <ArrowRight className="size-3.5" aria-hidden />}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Form side */}
        <div className="relative flex items-center justify-center px-6 pt-16 pb-10 md:px-12 md:py-20">
          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            className="absolute top-3 right-3 inline-flex size-11 items-center justify-center rounded-[4px] text-ink-500 transition-colors hover:bg-primary-50 hover:text-primary-700 md:top-6 md:right-6"
          >
            <X className="size-5" aria-hidden />
          </button>

          <div className="w-full max-w-[440px]">

          <div className="flex gap-6 border-b border-primary-100">
            {tab('signin', isBn ? 'সাইন ইন' : 'Sign In')}
            {tab('signup', isBn ? 'সাইন আপ' : 'Sign Up')}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className={LABEL}>
                  {isBn ? 'পুরো নাম' : 'Full Name'}
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isBn ? 'যেমন: রিনা আক্তার' : 'e.g. Rina Akter'}
                  className={FIELD}
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-id" className={LABEL}>
                {isBn ? 'ফোন নম্বর বা ইমেইল' : 'Phone number or Email'}
              </label>
              <input
                id="auth-id"
                type="text"
                autoComplete="username"
                autoFocus
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="01711000001 or name@shantihospital.org"
                className={FIELD}
              />
            </div>

            <div>
              <label htmlFor="auth-pass" className={LABEL}>
                {isBn ? 'পাসওয়ার্ড' : 'Password'}
              </label>
              <input
                id="auth-pass"
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={FIELD}
              />
            </div>

            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-role" className={LABEL}>
                  {isBn ? 'আপনার রোল নির্বাচন করুন' : 'Select your role'}
                </label>
                <select id="auth-role" value={role} onChange={(e) => setRole(e.target.value as CentralRole)} className={FIELD}>
                  {SIGNUP_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {isBn ? ROLE_LABELS[r].bn : ROLE_LABELS[r].en}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-caption text-ink-500">
                  {isBn ? 'অ্যাক্সেস পাবেন: ' : 'Grants access to: '}
                  <span className="font-semibold text-primary-700">
                    {ROLE_APP_ACCESS[role].map((a) => (isBn ? APP_NAMES[a].bn : APP_NAMES[a].en)).join(', ')}
                  </span>
                </p>
              </div>
            )}

            {error && (
              <div role="alert" className="rounded-[4px] border border-danger-border bg-danger-bg px-3.5 py-2.5 text-caption font-medium text-danger-text">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="portal-btn-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-primary-600 px-5 text-[calc(15px*var(--ts))] font-medium text-white hover:bg-primary-700"
            >
              {mode === 'signin' ? (isBn ? 'সাইন ইন করুন' : 'Sign In') : isBn ? 'অ্যাকাউন্ট তৈরি করুন' : 'Create Account'}
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </form>

          {mode === 'signin' && (
            <div className="mt-8">
              <p className="flex flex-wrap items-center justify-between gap-2 font-mono text-[calc(12px*var(--ts))] text-ink-500">
                <span className="text-primary-700">{isBn ? 'দ্রুত ডেমো অ্যাকাউন্ট' : 'Quick demo accounts'}</span>
                <span>{isBn ? 'পাসওয়ার্ড: medguard123' : 'password: medguard123'}</span>
              </p>
              <ul className="mt-3 grid grid-cols-2 border-t border-l border-primary-100">
                {QUICK_DEMO_ACCOUNTS.map((acc) => (
                  <li key={acc.identifier} className="border-r border-b border-primary-100">
                    <button
                      type="button"
                      onClick={() => handleQuickFill(acc.identifier)}
                      className={`flex min-h-14 w-full flex-col justify-center px-3 py-2 text-left transition-colors hover:bg-primary-50 ${
                        identifier === acc.identifier ? 'bg-primary-50' : ''
                      }`}
                    >
                      <span className="text-small font-medium text-ink-900">{acc.label}</span>
                      <span className="font-mono text-[calc(11px*var(--ts))] text-primary-700">{acc.role}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
