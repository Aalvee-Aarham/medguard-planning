import { ArrowLeft, ArrowRight, Info, ShieldCheck, ShieldPlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Field } from '../../components/Field';
import { LangToggle } from '../../components/LangToggle';
import { Spinner } from '../../components/Spinner';
import { mockFetch } from '../../mock/api';
import {
  findUserForLogin,
  HOSPITAL_ADMIN_USER,
  isValidIdentifier,
  maskIdentifier,
  MEDGUARD_TEAM_USERS,
  MOCK_AUTH_CODE,
  MOCK_OTP,
} from '../../mock/auth';
import type { Area, AuthUser } from '../../mock/types';
import { useStore, useT } from '../../state/store';

type Stage = 'id' | 'otp' | '2fa';
const RESEND_SECONDS = 30;

/**
 * Shared two-step + OTP login flow for A1 (/login) and M1 (/medguard/login).
 * Uses a single numeric input with autocomplete="one-time-code" and progressive WebOTP support.
 */
export function AreaLogin({ area }: { area: Area }) {
  const { session, user, serverDown, dispatch, toast } = useStore();
  const t = useT();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;

  const [signedInOnOpen] = useState(session !== 'out');
  const [stage, setStage] = useState<Stage>('id');
  const [identifier, setIdentifier] = useState('');
  const [matchedUser, setMatchedUser] = useState<AuthUser | null>(null);
  const [otp, setOtp] = useState('');
  const [authCode, setAuthCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  const otpFormRef = useRef<HTMLFormElement>(null);
  const otpInputRef = useRef<HTMLInputElement>(null);
  const authInputRef = useRef<HTMLInputElement>(null);
  const webOtpAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    document.title = `${t('login.id.title')} | ${t(area === 'hospital' ? 'login.hospital.subtitle' : 'login.medguard.subtitle')}`;
  }, [area, t]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  // Progressive WebOTP API (OTPCredential) tied to the OTP stage lifecycle.
  useEffect(() => {
    if (stage !== 'otp' || typeof window === 'undefined' || !('OTPCredential' in window)) return;
    webOtpAbortRef.current?.abort();
    const ac = new AbortController();
    webOtpAbortRef.current = ac;

    (
      navigator.credentials as CredentialsContainer & {
        get: (opts: unknown) => Promise<{ code?: string } | null>;
      }
    )
      .get({ otp: { transport: ['sms'] }, signal: ac.signal })
      .then((cred) => {
        if (cred?.code) {
          setOtp(cred.code.replace(/\D/g, '').slice(0, 6));
          otpFormRef.current?.requestSubmit();
        }
      })
      .catch(() => {
        // Expected on AbortError or unsupported environments.
      });

    return () => {
      ac.abort();
      webOtpAbortRef.current = null;
    };
  }, [stage]);

  if (signedInOnOpen) {
    return <Navigate to={user.area === 'hospital' ? '/hospital' : '/medguard'} replace />;
  }

  const runCheck = async (check: () => string | null, next: () => void) => {
    setError('');
    setBusy(true);
    try {
      await mockFetch(null, { serverDown, delay: 320 });
      const problem = check();
      if (problem) setError(problem);
      else next();
    } catch {
      setError(t('login.server'));
    } finally {
      setBusy(false);
    }
  };

  const submitId = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidIdentifier(identifier)) {
      setError(t('login.id.invalid'));
      return;
    }
    const found = findUserForLogin(identifier, area);
    runCheck(
      () => (found ? null : t('login.id.unknown')),
      () => {
        setMatchedUser(found);
        setStage('otp');
        setOtp('');
        setResendIn(RESEND_SECONDS);
      },
    );
  };

  const submitOtp = (e: React.FormEvent) => {
    e.preventDefault();
    webOtpAbortRef.current?.abort();
    runCheck(
      () => (otp === MOCK_OTP ? null : t('login.otp.invalid')),
      () => {
        setStage('2fa');
        setAuthCode('');
      },
    );
  };

  const submit2fa = (e: React.FormEvent) => {
    e.preventDefault();
    runCheck(
      () => (authCode === MOCK_AUTH_CODE ? null : t('login.2fa.invalid')),
      () => {
        const loggedUser = matchedUser!;
        dispatch({ type: 'login', user: loggedUser });
        const target =
          from && from.startsWith(area === 'hospital' ? '/hospital' : '/medguard')
            ? from
            : area === 'hospital'
              ? '/hospital'
              : '/medguard';
        navigate(target, { replace: true });
      },
    );
  };

  const stepNo = stage === 'id' ? 1 : stage === 'otp' ? 2 : 3;

  return (
    <div className="auth-scene relative flex min-h-screen flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="auth-orb left-[-80px] top-[-80px] h-80 w-80" />
        <div className="auth-orb right-[-60px] top-1/3 h-64 w-64 [animation-duration:18s]" />
        <svg className="auth-wave h-24 [animation-duration:18s]" viewBox="0 0 1440 110" preserveAspectRatio="none">
          <path d="M0 60 Q180 20 360 60 T720 60 T1080 60 T1440 60 V110 H0Z" fill="#7dd3fc" opacity=".35" />
        </svg>
      </div>

      <header className="relative z-10 flex h-16 items-center justify-between px-8">
        <span className="rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-primary-700 shadow-bar">
          {area === 'hospital' ? 'A1' : 'M1'} · {t(area === 'hospital' ? 'area.hospital' : 'area.medguard')}
        </span>
        <div className="rounded-control bg-white/85">
          <LangToggle />
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-6 pb-20">
        <div className="auth-card w-full max-w-md rounded-dialog border border-border-subtle bg-surface p-8 shadow-float">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-card bg-primary-600 text-surface">
              {area === 'hospital' ? <ShieldPlus size={28} strokeWidth={1.75} aria-hidden /> : <ShieldCheck size={28} strokeWidth={1.75} aria-hidden />}
            </div>
            <p className="mt-3 text-lg font-bold text-ink-900">{t('app.name')}</p>
            <p className="text-sm text-ink-500">{t(area === 'hospital' ? 'login.hospital.subtitle' : 'login.medguard.subtitle')}</p>
          </div>

          <div className="mb-2 flex gap-1.5" aria-hidden>
            {[1, 2, 3].map((n) => (
              <span key={n} className="h-1 flex-1 overflow-hidden rounded-full bg-primary-100">
                <span className={`block h-full origin-left bg-primary-600 transition-transform duration-300 ${n <= stepNo ? 'scale-x-100' : 'scale-x-0'}`} />
              </span>
            ))}
          </div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500 tabular-nums">
            {t('login.step', { n: stepNo })}
          </p>

          {stage === 'id' && (
            <form onSubmit={submitId} method="POST" noValidate className="auth-step-in mt-3 space-y-5">
              <div>
                <h1 className="text-2xl font-semibold text-ink-900">{t('login.id.title')}</h1>
                <p className="mt-1 text-sm text-ink-700">
                  {t(area === 'hospital' ? 'login.id.hospitalDesc' : 'login.id.medguardDesc')}
                </p>
              </div>
              <Field
                label={t('login.id.label')}
                help={t('login.id.help')}
                error={error}
                name="identifier"
                type="text"
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                required
                autoFocus
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setError('');
                }}
              />
              <button type="submit" disabled={busy} className="btn-primary h-11 w-full">
                {busy && <Spinner />}
                {t('login.id.send')}
                {!busy && <ArrowRight size={18} aria-hidden />}
              </button>
            </form>
          )}

          {stage === 'otp' && (
            <form ref={otpFormRef} onSubmit={submitOtp} method="POST" noValidate className="auth-step-in mt-3 space-y-5">
              <div>
                <h1 className="text-2xl font-semibold text-ink-900">{t('login.otp.title')}</h1>
                <p className="mt-1 text-sm text-ink-700">{t('login.otp.sent', { target: maskIdentifier(identifier) })}</p>
              </div>
              <Field
                ref={otpInputRef}
                label={t('login.otp.label')}
                help={t('login.otp.help')}
                error={error}
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                enterKeyHint="next"
                required
                autoFocus
                className="otp-single"
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setError('');
                }}
              />
              <button type="submit" disabled={busy || otp.length !== 6} className="btn-primary h-11 w-full">
                {busy && <Spinner />}
                {t('login.otp.verify')}
              </button>
              <div className="flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStage('id');
                  }}
                  className="inline-flex h-9 items-center gap-1 font-semibold text-primary-600 hover:underline"
                >
                  <ArrowLeft size={16} aria-hidden /> {t('login.otp.change')}
                </button>
                {resendIn > 0 ? (
                  <span className="text-ink-500 tabular-nums">{t('login.otp.resendIn', { s: resendIn })}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setResendIn(RESEND_SECONDS);
                      setOtp('');
                      setError('');
                      otpInputRef.current?.focus();
                      toast(t('login.otp.resent'));
                    }}
                    className="h-9 font-semibold text-primary-600 hover:underline"
                  >
                    {t('login.otp.resend')}
                  </button>
                )}
              </div>
            </form>
          )}

          {stage === '2fa' && (
            <form onSubmit={submit2fa} method="POST" noValidate className="auth-step-in mt-3 space-y-5">
              <div>
                <h1 className="text-2xl font-semibold text-ink-900">{t('login.2fa.title')}</h1>
                <p className="mt-1 text-sm text-ink-700">{t('login.2fa.body')}</p>
              </div>
              <Field
                ref={authInputRef}
                label={t('login.2fa.label')}
                help={t('login.2fa.help')}
                error={error}
                name="authCode"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                enterKeyHint="done"
                required
                autoFocus
                className="otp-single"
                value={authCode}
                onChange={(e) => {
                  setAuthCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setError('');
                }}
              />
              <button type="submit" disabled={busy || authCode.length !== 6} className="btn-primary h-11 w-full">
                {busy && <Spinner />}
                {t('login.2fa.submit')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStage('otp');
                }}
                className="inline-flex h-9 items-center gap-1 text-sm font-semibold text-primary-600 hover:underline"
              >
                <ArrowLeft size={16} aria-hidden /> {t('login.back')}
              </button>
            </form>
          )}

          {import.meta.env.DEV && (
            <div className="mt-6 flex gap-2.5 rounded-control border border-primary-100 bg-primary-50 p-3 text-xs text-ink-700">
              <Info size={16} aria-hidden className="mt-0.5 shrink-0 text-primary-600" />
              <div className="space-y-0.5 tabular-nums">
                <p className="font-semibold text-primary-700">{t('login.demo')}</p>
                {area === 'hospital' ? (
                  <p>
                    {HOSPITAL_ADMIN_USER.name}: {HOSPITAL_ADMIN_USER.phone} / {HOSPITAL_ADMIN_USER.email}
                  </p>
                ) : (
                  <p>
                    {MEDGUARD_TEAM_USERS.map((u) => `${u.name.split(' ')[0]}: ${u.email}`).join(' · ')}
                  </p>
                )}
                <p>
                  OTP: {MOCK_OTP} · 2FA: {MOCK_AUTH_CODE}
                </p>
              </div>
            </div>
          )}

          <div className="mt-5 border-t border-border-subtle pt-4 text-center text-sm">
            {area === 'hospital' ? (
              <Link to="/medguard/login" className="font-semibold text-primary-600 hover:underline">
                {t('login.switchToMedguard')}
              </Link>
            ) : (
              <Link to="/login" className="font-semibold text-primary-600 hover:underline">
                {t('login.switchToHospital')}
              </Link>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
