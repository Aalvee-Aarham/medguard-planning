import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  EyeOff,
  Pause,
  Play,
  QrCode,
  ShieldAlert,
  Siren,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { type DemoPersona, DEMO_PERSONAS } from '@medguard/shared';
import { useStickyScrollyStep } from '../hooks/useStickyScrollyStep';

interface StepDef {
  id: number;
  appKey: string;
  titleKey: string;
  bodyKey: string;
  safetyKey: string;
  personaId: string;
  icon: LucideIcon;
  previewHeader: string;
  previewBadge: string;
  previewTone: 'info' | 'danger' | 'critical' | 'success';
}

const STEPS: StepDef[] = [
  {
    id: 1,
    appKey: 'Health Profile',
    titleKey: '1. Build record at home',
    bodyKey: 'Arif photographs his mother Rahima’s prescriptions and HbA1c report. AI drafts the fields; Arif checks and confirms every one.',
    safetyKey: 'AI drafts, a person confirms — low-confidence items stay highlighted.',
    personaId: 'demo-arif',
    icon: Camera,
    previewHeader: 'Rahima Begum · O+ · Home Record',
    previewBadge: 'AI read: check this',
    previewTone: 'info',
  },
  {
    id: 2,
    appKey: 'Ward App',
    titleKey: '2. Two-tap admission & approval',
    bodyKey: 'Nurse Rina scans Rahima’s QR at Bed 7. Her Penicillin allergy pins to the top in red, and Dr. Karim approves every medicine line before it reaches Rina’s checklist.',
    safetyKey: 'Allergies always pinned; no AI medicine goes live until a doctor approves.',
    personaId: 'demo-karim',
    icon: QrCode,
    previewHeader: 'Bed 7 · Rahima Begum (ID 1042)',
    previewBadge: 'Allergies: Penicillin',
    previewTone: 'danger',
  },
  {
    id: 3,
    appKey: 'Ward App → Ward Dashboard',
    titleKey: '3. Fall caught in seconds',
    bodyKey: 'CAM-02 detects a fall at Bed 7. Nurse Rina gets a full-screen red alert first; if unacknowledged for 60 s, it escalates straight to Ward Manager Habib on the Dashboard.',
    safetyKey: 'Only falls take over the screen; escalation at 60 s prevents missed emergencies.',
    personaId: 'demo-habib',
    icon: Siren,
    previewHeader: 'Fall: Bed 7 · Escalated at 60 s',
    previewBadge: 'Critical Alarm',
    previewTone: 'critical',
  },
  {
    id: 4,
    appKey: 'Ward → Dashboard → Health Profile',
    titleKey: '4. Discharge & next bed ready',
    bodyKey: 'Dr. Karim signs the AI-drafted discharge summary. Take-home reminders land on Arif’s phone, Bed 7 switches to Cleaning on the Dashboard, and the next queue patient is notified.',
    safetyKey: 'Stay records flow back automatically; bed status updates live for the admission desk.',
    personaId: 'demo-salma',
    icon: ClipboardCheck,
    previewHeader: 'Discharge signed · Bed 7 → Cleaning',
    previewBadge: 'Synced across 4 apps',
    previewTone: 'success',
  },
];

const BADGE_STYLE: Record<StepDef['previewTone'], string> = {
  info: 'border-warning-border bg-check-bg text-check-text',
  danger: 'border-danger-border bg-danger-bg text-danger-text',
  critical: 'border-danger-text bg-danger-text text-white',
  success: 'border-success-border bg-success-bg text-success-text',
};

interface CareLoopScrollyProps {
  onLaunchPersona: (persona: DemoPersona) => void;
  t: (k: string, v?: Record<string, string | number>) => string;
}

type TransitionableElement = HTMLElement & {
  startViewTransition?: (callback: () => void) => { ready: Promise<void> };
};

export function CareLoopScrolly({ onLaunchPersona, t }: CareLoopScrollyProps) {
  const [clickStep, setClickStep] = useState<number | null>(null);
  const [stagePaused, setStagePaused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);

  const [scrollIdx, syncScrollIdx] = useStickyScrollyStep({
    count: STEPS.length,
    sectionRef,
    stickyRef,
    itemRefs: refs,
    dataAttr: 'stepIndex',
    initialIndex: 0,
    pinTopPx: 80,
    prePinViewportRatio: 0,
    onStepChange: () => setClickStep(null),
  });

  const active = clickStep ?? scrollIdx ?? 0;

  const selectStep = (nextIdx: number) => {
    if (nextIdx === active) return;
    syncScrollIdx(nextIdx);
    const scopeEl = stageRef.current as TransitionableElement | null;
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (scopeEl && 'startViewTransition' in Element.prototype && typeof scopeEl.startViewTransition === 'function' && !reduced) {
      const tr = scopeEl.startViewTransition(() => {
        flushSync(() => setClickStep(nextIdx));
      });
      tr.ready.catch(() => {});
    } else {
      setClickStep(nextIdx);
    }
  };

  const step = STEPS[active];
  const persona = DEMO_PERSONAS.find((p) => p.id === step.personaId) ?? DEMO_PERSONAS[0];
  const Icon = step.icon;
  const railHeightPct = ((active + 1) / STEPS.length) * 100;

  return (
    <section
      ref={sectionRef}
      className="relative py-12 md:py-16 lg:min-h-[155vh] lg:py-0 motion-reduce:lg:min-h-0 motion-reduce:lg:py-16"
    >
      <div
        ref={stickyRef}
        className="lg:sticky lg:top-20 lg:py-8 motion-reduce:lg:static motion-reduce:lg:py-0"
      >
        <div className="mx-auto w-full max-w-[1280px] px-4 md:px-8">
          <h2 className="text-h1 font-semibold text-ink-900 md:text-display">{t('Follow one 24-hour patient loop')}</h2>

          <div className="mt-6 grid items-start gap-8 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
          {/* Narrative Timeline with Animated Progress Track */}
          <div className="relative pl-6 sm:pl-8">
            <div aria-hidden className="absolute top-3 bottom-3 left-2 w-1 rounded-full bg-border-subtle sm:left-3">
              <div
                className="w-full rounded-full bg-primary-600 transition-all duration-300 ease-out"
                style={{ height: `${railHeightPct}%` }}
              />
            </div>

            <div className="flex flex-col gap-4">
              {STEPS.map((st, idx) => {
                const isCurrent = idx === active;
                const isDone = idx < active;
                return (
                  <div key={st.id} className="relative">
                    <span
                      aria-hidden
                      className={`absolute top-6 -left-6 grid size-5 place-items-center rounded-full border-2 text-[11px] font-bold transition-colors sm:-left-[27px] ${
                        isCurrent
                          ? 'border-primary-600 bg-primary-600 text-white'
                          : isDone
                            ? 'border-primary-600 bg-primary-100 text-primary-700'
                            : 'border-border-subtle bg-surface text-ink-500'
                      }`}
                    >
                      {st.id}
                    </span>

                    <button
                      ref={(el) => {
                        refs.current[idx] = el;
                      }}
                      data-step-index={idx}
                      type="button"
                      onClick={() => selectStep(idx)}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`portal-card portal-btn-press flex w-full flex-col gap-2 p-5 text-left transition-all ${
                        isCurrent ? 'border-2 border-primary-600 shadow-bar' : 'opacity-80 hover:border-primary-600 hover:opacity-100'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-caption font-semibold text-primary-700">{t('Step {n} of 4', { n: st.id })}</span>
                        <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-caption font-semibold text-primary-700">
                          {t(st.appKey)}
                        </span>
                      </div>
                      <h3 className="text-h3 font-semibold text-ink-900">{t(st.titleKey)}</h3>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Animated Scene Stage */}
          <div ref={stageRef} className={stagePaused ? 'is-paused' : ''}>
            <div className="portal-card overflow-hidden shadow-float">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-primary-50 px-5 py-3">
                <span className="text-small font-semibold text-primary-700">{t('What happens on screen')}</span>
                <div className="flex items-center gap-2">
                  <span className="text-caption font-semibold text-ink-700">{t(step.appKey)}</span>
                  <button
                    type="button"
                    onClick={() => setStagePaused((p) => !p)}
                    className="inline-flex min-h-8 items-center gap-1 rounded-full border border-border-subtle bg-surface px-2.5 text-caption font-semibold text-ink-700 hover:border-primary-600"
                  >
                    {stagePaused ? <Play className="size-3" aria-hidden /> : <Pause className="size-3" aria-hidden />}
                    <span>{stagePaused ? t('Play preview') : t('Pause preview')}</span>
                  </button>
                </div>
              </div>

              <div key={step.id} className="care-stage-body stage-enter p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-12 shrink-0 place-items-center rounded-control bg-primary-100 text-primary-700">
                      <Icon className="size-6" strokeWidth={1.75} aria-hidden />
                    </span>
                    <div>
                      <p className="text-h3 font-semibold text-ink-900">{step.previewHeader}</p>
                      <p className="text-caption text-ink-700">{t('Step {n} of 4', { n: step.id })}</p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-caption font-semibold ${BADGE_STYLE[step.previewTone]}`}
                  >
                    {step.previewTone === 'danger' || step.previewTone === 'critical' ? (
                      <ShieldAlert className="size-3.5" aria-hidden />
                    ) : step.previewTone === 'info' ? (
                      <Sparkles className="size-3.5" aria-hidden />
                    ) : (
                      <CheckCircle2 className="size-3.5" aria-hidden />
                    )}
                    {t(step.previewBadge)}
                  </span>
                </div>

                {/* Bespoke Visual Vignette per Step */}
                {active === 0 && (
                  <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                    <div className="rx-paper relative overflow-hidden rounded-control border border-border-subtle p-3.5 text-small">
                      <div
                        aria-hidden
                        className="scan-beam pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-linear-to-b from-primary-600/80 to-transparent"
                      />
                      <p className="text-caption font-bold text-danger-text">Rx · Dhaka Lab</p>
                      <p className="rx-handwriting mt-1.5 font-semibold text-ink-900">HbA1c : 8.1 %</p>
                      <p className="rx-handwriting text-ink-700">Metformin 500mg</p>
                      <p className="rx-handwriting text-ink-700">Stroke T2DM</p>
                    </div>
                    <ul className="flex flex-col gap-2">
                      <li className="token-pop flex items-center justify-between gap-2 rounded-control border border-success-border bg-success-bg px-3 py-2 text-small font-semibold text-success-text">
                        <span>HbA1c 8.1 %</span>
                        <CheckCircle2 className="size-4 shrink-0" aria-hidden />
                      </li>
                      <li className="token-pop flex items-center justify-between gap-2 rounded-control border border-border-subtle bg-page px-3 py-2 text-small font-semibold text-ink-900">
                        <span>{t('Type 2 diabetes · Stroke history')}</span>
                      </li>
                      <li className="token-pop flex items-center justify-between gap-2 rounded-control border border-primary-100 bg-primary-50 px-3 py-2 text-small font-semibold text-primary-700">
                        <span>{t('My QR ready for admission')}</span>
                        <QrCode className="size-4 shrink-0" aria-hidden />
                      </li>
                    </ul>
                  </div>
                )}

                {active === 1 && (
                  <div className="mt-5 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border-2 border-danger-border bg-danger-bg px-4 py-3 text-danger-text">
                      <span className="inline-flex items-center gap-2 text-body font-bold">
                        <ShieldAlert className="size-5 shrink-0" aria-hidden />
                        {t('Allergy Alert: Penicillin (Rash, swelling)')}
                      </span>
                      <span className="rounded-full bg-danger-text px-2.5 py-0.5 text-caption font-semibold text-white">
                        {t('Pinned top')}
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="flex items-center gap-3 rounded-control border border-primary-100 bg-page p-3">
                        <div className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-control border-2 border-primary-600 bg-surface text-primary-700">
                          <QrCode className="size-9" aria-hidden />
                          <div aria-hidden className="scan-beam absolute inset-x-0 top-0 h-1 bg-primary-600/80" />
                        </div>
                        <div>
                          <p className="text-caption font-semibold text-primary-700">{t('2-tap QR scanned')}</p>
                          <p className="text-small font-semibold text-ink-900">ID 1042 → Bed 7</p>
                        </div>
                      </div>
                      <div className="flex flex-col justify-center rounded-control border border-success-border bg-success-bg p-3">
                        <p className="text-caption font-semibold text-success-text">{t('Doctor sign-off')}</p>
                        <p className="text-small font-semibold text-ink-900">Insulin 10u · Dr. Karim ✓</p>
                      </div>
                    </div>
                  </div>
                )}

                {active === 2 && (
                  <div className="mt-5 grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)]">
                    <div className="flex flex-col items-center justify-center rounded-control border border-danger-border bg-danger-bg px-5 py-4 text-center">
                      <svg viewBox="0 0 60 60" className="size-16" aria-hidden>
                        <circle cx="30" cy="30" r="22" fill="none" stroke="#FDA29B" strokeWidth="5" />
                        <circle
                          cx="30"
                          cy="30"
                          r="22"
                          fill="none"
                          stroke="#B42318"
                          strokeWidth="5"
                          strokeLinecap="round"
                          transform="rotate(-90 30 30)"
                          className="countdown-ring"
                        />
                        <text x="30" y="34" textAnchor="middle" fill="#B42318" fontSize="13" fontWeight="700">
                          60s
                        </text>
                      </svg>
                      <span className="mt-1 inline-flex items-center gap-1 text-caption font-semibold text-danger-text">
                        <EyeOff className="size-3.5" aria-hidden />
                        {t('Face blurred')}
                      </span>
                    </div>
                    <div className="flex flex-col justify-center gap-2">
                      <div className="flex items-center justify-between gap-2 rounded-control border border-danger-border bg-danger-bg px-3.5 py-2.5 text-small font-semibold text-danger-text">
                        <span>00:00 → {t('Assigned Nurse Rina alerted')}</span>
                        <BellRing className="size-4 shrink-0" aria-hidden />
                      </div>
                      <div className="flex items-center justify-between gap-2 rounded-control border border-warning-border bg-warning-bg px-3.5 py-2.5 text-small font-semibold text-warning-text">
                        <span>01:00 → {t('Escalated to Habib Dashboard (D17)')}</span>
                        <Siren className="size-4 shrink-0" aria-hidden />
                      </div>
                    </div>
                  </div>
                )}

                {active === 3 && (
                  <div className="mt-5 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border-subtle bg-page p-3">
                      <span className="rounded-full bg-surface px-3 py-1 text-caption font-semibold text-ink-700">{t('Occupied')}</span>
                      <ArrowRight className="size-4 text-primary-600" aria-hidden />
                      <span className="rounded-full border border-warning-border bg-warning-bg px-3 py-1 text-caption font-semibold text-warning-text">
                        {t('Bed 7 Cleaning')}
                      </span>
                      <ArrowRight className="size-4 text-primary-600" aria-hidden />
                      <span className="rounded-full border border-success-border bg-success-bg px-3 py-1 text-caption font-semibold text-success-text">
                        {t('Ready for queue')}
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="rounded-control border border-success-border bg-success-bg p-3">
                        <p className="text-caption font-semibold text-success-text">{t('Health Profile updated')}</p>
                        <p className="text-small font-semibold text-ink-900">{t('Take-home alarms added for Arif')}</p>
                      </div>
                      <div className="rounded-control border border-primary-100 bg-primary-50 p-3">
                        <p className="text-caption font-semibold text-primary-700">{t('Admission Desk queue')}</p>
                        <p className="text-small font-semibold text-ink-900">{t('Next: Rokeya Begum notified')}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-5 flex items-center gap-2.5 rounded-control border border-primary-100 bg-primary-50 px-3.5 py-2.5">
                  <AlertTriangle className="size-4 shrink-0 text-primary-700" aria-hidden />
                  <p className="text-small font-medium text-ink-900">{t(step.safetyKey)}</p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
                  <span className="text-small text-ink-700">{persona.name}</span>
                  <button
                    type="button"
                    onClick={() => onLaunchPersona(persona)}
                    className="portal-btn-press inline-flex min-h-12 items-center gap-2 rounded-control bg-primary-600 px-5 text-small font-semibold text-white hover:bg-primary-700"
                  >
                    <span>{t('Launch session')}</span>
                    <ArrowRight className="size-4" aria-hidden />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
