import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import type { CentralSession, PlatformAppId, PlatformPrefs } from '@medguard/shared';
import { continueTarget, type T } from '../lib/apps';
import { clamp, useReducedMotion, useScrollFrame } from '../lib/scroll';

interface CtaProps {
  prefs: PlatformPrefs;
  session: CentralSession | null;
  onOpenApp: (app: PlatformAppId) => void;
  onOpenAuth: () => void;
  t: T;
}

/** "Continue to {app}" when we know where you were going, otherwise "Sign in"; plus "Try a demo". On dark. */
export function HeroCtas({ prefs, session, onOpenApp, onOpenAuth, t }: CtaProps) {
  const next = continueTarget(session, prefs);
  const solid =
    'portal-btn-press inline-flex min-h-12 items-center gap-2 rounded-[4px] bg-primary-600 px-5 text-[calc(15px*var(--ts))] font-medium text-white hover:bg-primary-700';
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      {next ? (
        <a href={next.href} onClick={() => onOpenApp(next.id)} className={solid}>
          {t('Continue to {app}', { app: t(next.titleKey) })}
          <ArrowRight className="size-4" aria-hidden />
        </a>
      ) : (
        <button type="button" onClick={onOpenAuth} className={solid}>
          {t('Sign in')}
          <ArrowRight className="size-4" aria-hidden />
        </button>
      )}
      <a
        href="#demo-launch"
        className="group inline-flex min-h-12 items-center gap-2 text-[calc(15px*var(--ts))] font-medium text-white/85 underline decoration-accent-soft/50 underline-offset-[6px] transition-colors hover:text-white hover:decoration-accent-soft"
      >
        {t('Try a demo')}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
      </a>
    </div>
  );
}

/** Full-screen hero: warm care footage behind a navy scrim, headline bottom-left, parallax as you scroll away. */
export function Hero(props: CtaProps) {
  const { t } = props;
  const reduced = useReducedMotion();
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const ref = useScrollFrame<HTMLElement>((el, rect, vh) => {
    el.style.setProperty('--hp', String(clamp(-rect.top / vh)));
  });

  // Footage only plays when motion is welcome; the poster shows otherwise. The button pauses it (WCAG 2.2.2).
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (reduced) {
      v.pause();
      setPlaying(false);
      return;
    }
    v.play().then(
      () => setPlaying(true),
      () => setPlaying(false),
    );
  }, [reduced]);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) void v.play().then(() => setPlaying(true));
    else {
      v.pause();
      setPlaying(false);
    }
  };

  return (
    <section id="top" ref={ref} data-tone="dark" className="on-dark relative isolate h-[100svh] min-h-[600px] overflow-hidden bg-night text-white">
      <div className="hero-media absolute inset-0 -z-20">
        <video
          ref={video}
          muted
          loop
          playsInline
          preload="metadata"
          poster="/media/hero-care-poster.jpg"
          aria-hidden
          className="size-full object-cover object-[62%_center]"
        >
          <source src="/media/hero-care.mp4" type="video/mp4" />
        </video>
      </div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(11,36,71,0.9)_0%,rgba(11,36,71,0.66)_42%,rgba(11,36,71,0.2)_100%)]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-2/5 bg-linear-to-t from-night/85 to-transparent" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-32 bg-linear-to-b from-night/60 to-transparent" />

      <div className="hero-copy mx-auto flex h-full w-full max-w-[1320px] flex-col justify-end px-5 pb-24 md:px-10">
        <span className="chip-mono fade-in w-fit text-accent-soft">{t('Shanti Hospital · Dhaka Network')}</span>
        <h1 className="display mt-6 font-normal">
          <span className="mask-line">
            <span>{t('Connecting bedside safety')}</span>
          </span>
          <span className="mask-line d2 font-serif font-light text-accent-soft">
            <span>{t('to human care.')}</span>
          </span>
        </h1>
        <p className="fade-in mt-6 max-w-[44rem] text-[calc(17px*var(--ts))] leading-relaxed text-white/80 md:text-[calc(19px*var(--ts))]">
          {t('One calm platform — from home record to hospital bed.')}
        </p>
        <div className="fade-in mt-9">
          <HeroCtas {...props} />
        </div>
      </div>

      {!reduced && (
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? t('Pause video') : t('Play video')}
          className="absolute right-5 bottom-6 inline-flex min-h-10 items-center gap-2 rounded-[4px] border border-white/25 px-3 font-mono text-[calc(12px*var(--ts))] text-white/75 transition-colors hover:border-white/60 hover:text-white md:right-10 md:bottom-10"
        >
          {playing ? <Pause className="size-3.5" aria-hidden /> : <Play className="size-3.5" aria-hidden />}
          {playing ? t('Pause') : t('Play')}
        </button>
      )}
    </section>
  );
}
