import { useState } from 'react';
import { Lock, LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isBn ? 'মেডগার্ড কেন্দ্রীয় লগইন' : 'MedGuard Central Sign In'}
    >
      <div className="relative w-full max-w-lg rounded-3xl border border-surface-border bg-white p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 inline-flex size-9 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-surface-muted hover:text-ink-900"
        >
          <X className="size-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex size-10 items-center justify-center rounded-2xl bg-primary-50 text-primary-700">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <h2 className="text-h3 font-bold text-ink-900">
              {isBn ? 'মেডগার্ড কেন্দ্রীয় অ্যাকাউন্ট' : 'MedGuard Central Account'}
            </h2>
            <p className="text-caption text-ink-500">
              {pendingApp
                ? isBn
                  ? `${APP_NAMES[pendingApp].bn} খুলতে সাইন ইন করুন`
                  : `Sign in to open ${APP_NAMES[pendingApp].en}`
                : isBn
                  ? 'একটি লগইনেই আপনার রোল অনুযায়ী সব অ্যাপে প্রবেশ করুন'
                  : 'One login for all apps your role has access to'}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-surface-muted p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError(null);
            }}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full text-small font-semibold transition-colors ${
              mode === 'signin' ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-600 hover:text-ink-900'
            }`}
          >
            <LogIn className="size-4" />
            {isBn ? 'সাইন ইন' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full text-small font-semibold transition-colors ${
              mode === 'signup' ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-600 hover:text-ink-900'
            }`}
          >
            <UserPlus className="size-4" />
            {isBn ? 'সাইন আপ' : 'Sign Up'}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-caption font-semibold text-ink-700">
                {isBn ? 'পুরো নাম' : 'Full Name'}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isBn ? 'যেমন: রিনা আক্তার' : 'e.g. Rina Akter'}
                className="mt-1.5 w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-body text-ink-900 outline-none focus:border-primary-600"
              />
            </div>
          )}

          <div>
            <label className="block text-caption font-semibold text-ink-700">
              {isBn ? 'ফোন নম্বর বা ইমেইল' : 'Phone number or Email'}
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="01711000001 or name@shantihospital.org"
              className="mt-1.5 w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-body text-ink-900 outline-none focus:border-primary-600"
            />
          </div>

          <div>
            <label className="block text-caption font-semibold text-ink-700">
              {isBn ? 'পাসওয়ার্ড' : 'Password'}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-body text-ink-900 outline-none focus:border-primary-600"
            />
          </div>

          {mode === 'signup' && (
            <div>
              <label className="block text-caption font-semibold text-ink-700">
                {isBn ? 'আপনার রোল নির্বাচন করুন' : 'Select your role'}
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as CentralRole)}
                className="mt-1.5 w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-body text-ink-900 outline-none focus:border-primary-600"
              >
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
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-caption font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="portal-btn-press inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary-600 px-5 text-body font-semibold text-white transition-colors hover:bg-primary-700"
          >
            <Lock className="size-4" />
            {mode === 'signin'
              ? isBn
                ? 'সাইন ইন করুন'
                : 'Sign In'
              : isBn
                ? 'অ্যাকাউন্ট তৈরি করুন'
                : 'Create Account'}
          </button>
        </form>

        {mode === 'signin' && (
          <div className="mt-5 border-t border-surface-border pt-4">
            <p className="text-caption font-semibold text-ink-500">
              {isBn ? 'দ্রুত ডেমো অ্যাকাউন্ট (পাসওয়ার্ড: medguard123):' : 'Quick demo accounts (password: medguard123):'}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.identifier}
                  type="button"
                  onClick={() => handleQuickFill(acc.identifier)}
                  className="rounded-full border border-surface-border bg-surface-muted px-2.5 py-1 text-caption font-medium text-ink-700 transition-colors hover:border-primary-600 hover:bg-primary-50 hover:text-primary-700"
                >
                  {acc.label} · <span className="text-ink-500">{acc.role}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
