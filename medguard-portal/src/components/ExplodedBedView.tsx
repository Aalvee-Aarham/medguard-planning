import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BedDouble,
  Camera,
  CheckCircle2,
  EyeOff,
  QrCode,
  ShieldAlert,
  Syringe,
  type LucideIcon,
} from 'lucide-react';
import { useStickyScrollyStep } from '../hooks/useStickyScrollyStep';

interface LayerItem {
  id: number;
  icon: LucideIcon;
  badgeKey: string;
  titleKey: string;
  bodyKey: string;
  chipKey: string;
  flowKey: string;
  chipTone: 'info' | 'danger' | 'success' | 'warning';
}

const LAYERS: LayerItem[] = [
  {
    id: 1,
    icon: Camera,
    badgeKey: 'Layer 1 · Ceiling Camera AI',
    titleKey: 'CAM-02 · Neuro Ward B · Face blurred',
    bodyKey: 'Detects falls in seconds and logs "Visit seen by camera" — stores events, never video or faces.',
    chipKey: 'Bed 7 · ID 1042',
    flowKey: 'Sends fall alerts & visit events → Ward App & Dashboard',
    chipTone: 'info',
  },
  {
    id: 2,
    icon: Syringe,
    badgeKey: 'Layer 2 · Nurse Ward App',
    titleKey: 'Insulin (Actrapid) 10 units SC · Due 8:00 AM',
    bodyKey: 'Nurse taps Given in 2 taps — never auto-marked by camera alone.',
    chipKey: 'Allergies: Penicillin (Rash, swelling)',
    flowKey: 'Requires doctor approval · Pins allergy red at bedside',
    chipTone: 'danger',
  },
  {
    id: 3,
    icon: QrCode,
    badgeKey: 'Layer 3 · Patient Health Profile',
    titleKey: 'Rahima Begum · 62 F · Blood O+',
    bodyKey: 'QR brings allergy & stroke history into the ward. Take-home reminders return automatically at discharge.',
    chipKey: 'Visit seen by camera',
    flowKey: 'Shares QR at admission · Receives take-home schedule',
    chipTone: 'success',
  },
  {
    id: 4,
    icon: BedDouble,
    badgeKey: 'Layer 4 · Dashboard & Admin',
    titleKey: '1:6 Ratio Checked · Cleaning → Ready',
    bodyKey: 'Bed turnover, queue priority, shift rules, and full emergency access audit stay in sync.',
    chipKey: 'Synced across 4 apps',
    flowKey: 'Tracks live bed state & logs every emergency access',
    chipTone: 'warning',
  },
];

const CHIP_CLASS: Record<LayerItem['chipTone'], string> = {
  info: 'border-primary-100 bg-primary-50 text-primary-700',
  danger: 'border-danger-border bg-danger-bg text-danger-text',
  success: 'border-success-border bg-success-bg text-success-text',
  warning: 'border-warning-border bg-warning-bg text-warning-text',
};

const PLATE_ACCENT: Record<LayerItem['chipTone'], string> = {
  info: 'border-b-primary-600',
  danger: 'border-b-danger-text',
  success: 'border-b-success-text',
  warning: 'border-b-warning-text',
};

export function ExplodedBedView({ t }: { t: (k: string, v?: Record<string, string | number>) => string }) {
  const [hoverFocus, setHoverFocus] = useState<number | null>(null);
  const [clickFocus, setClickFocus] = useState<number | null>(null);
  const [fallbackExplode, setFallbackExplode] = useState(0.92);

  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [scrollIdx] = useStickyScrollyStep({
    count: LAYERS.length,
    sectionRef,
    stickyRef,
    itemRefs: cardRefs,
    dataAttr: 'layerIndex',
    initialIndex: null,
    pinTopPx: 80,
    prePinViewportRatio: 0.45,
    onStepChange: () => setClickFocus(null),
  });

  const scrollActive = scrollIdx !== null ? LAYERS[scrollIdx].id : null;
  const activeId = hoverFocus ?? clickFocus ?? scrollActive;

  // Progressive fallback for browsers lacking CSS view-timeline + animation-range (matches Scrollytelling guidance)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const supportsNative = window.CSS?.supports?.('(animation-timeline: scroll()) and (animation-range: 0% 100%)');
    if (supportsNative) return;
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const ratio = Math.min(1, Math.max(0.2, entry.intersectionRatio * 1.4));
            setFallbackExplode(ratio);
          }
        }
      },
      { threshold: [0.1, 0.25, 0.45, 0.65, 0.85, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const handleToggleLayer = (layerId: number) => {
    setClickFocus((prev) => (prev === layerId ? null : layerId));
  };

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="iso-runway relative py-12 md:py-16 lg:min-h-[155vh] lg:py-0 motion-reduce:lg:min-h-0 motion-reduce:lg:py-16"
    >
      <div
        ref={stickyRef}
        className="lg:sticky lg:top-20 lg:py-8 motion-reduce:lg:static motion-reduce:lg:py-0"
      >
        <div className="mx-auto w-full max-w-[1280px] px-4 md:px-8">
          <h2 className="text-h1 font-semibold text-ink-900 md:text-display">{t('Inside one connected bed')}</h2>

          <div className="mt-6 grid items-center gap-8 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
            {/* True 3D Isometric Layered Bed Stage */}
            <div
              ref={stageRef}
              style={{ '--explode': String(fallbackExplode) } as React.CSSProperties}
              className="iso-stage portal-glass-stage overflow-hidden rounded-sheet px-5 py-7 sm:px-8 sm:py-9"
            >
              <div className="iso-scene mx-auto max-w-[430px]">
                <div className="iso-stack">
                  {LAYERS.map((layer) => {
                    const Icon = layer.icon;
                    const isFocused = activeId === layer.id;
                    const isDimmed = activeId !== null && !isFocused;
                    return (
                      <button
                        key={layer.id}
                        type="button"
                        aria-current={isFocused ? 'step' : undefined}
                        onClick={() => handleToggleLayer(layer.id)}
                        onMouseEnter={() => setHoverFocus(layer.id)}
                        onMouseLeave={() => setHoverFocus(null)}
                        className={`iso-plate ${PLATE_ACCENT[layer.chipTone]} flex w-full flex-col gap-1.5 p-3.5 text-left ${
                          isFocused ? 'is-active border-2 border-primary-600 shadow-float ring-2 ring-primary-100' : ''
                        } ${isDimmed ? 'opacity-50' : 'opacity-100'}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-caption font-semibold text-primary-700">
                            <Icon className="size-4 shrink-0" aria-hidden />
                            {t(layer.badgeKey)}
                          </span>
                          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-caption font-semibold ${CHIP_CLASS[layer.chipTone]}`}>
                            {t(layer.chipKey)}
                          </span>
                        </div>
                        <p className="text-small font-semibold text-ink-900">{t(layer.titleKey)}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Minimal 4-step sequential progress rail */}
              <div aria-hidden="true" className="mx-auto mt-6 flex max-w-[220px] items-center gap-1.5">
                {LAYERS.map((layer) => {
                  const isStepActive = activeId === layer.id;
                  const isStepDone = activeId !== null && layer.id < activeId;
                  return (
                    <span
                      key={layer.id}
                      className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                        isStepActive
                          ? 'bg-primary-600'
                          : isStepDone
                            ? 'bg-primary-200'
                            : 'bg-border-subtle'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-caption font-semibold text-ink-700">
                <span className="inline-flex items-center gap-1">
                  <EyeOff className="size-3.5 text-primary-600" aria-hidden />
                  {t('CAM-02 · Neuro Ward B · Face blurred')}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Activity className="size-3.5 text-success-text" aria-hidden />
                  {t('Synced across 4 apps')}
                </span>
              </div>
            </div>

            {/* Synchronized interactive architectural breakdown cards */}
            <div className="flex flex-col gap-3.5">
              {LAYERS.map((layer, idx) => {
                const Icon = layer.icon;
                const isFocused = activeId === layer.id;
                const isDimmed = activeId !== null && !isFocused;
                const ChipIcon =
                  layer.chipTone === 'danger' ? ShieldAlert : layer.chipTone === 'success' ? CheckCircle2 : Activity;
                return (
                  <button
                    key={layer.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    data-layer-index={idx}
                    type="button"
                    aria-current={isFocused ? 'step' : undefined}
                    onClick={() => handleToggleLayer(layer.id)}
                    onMouseEnter={() => setHoverFocus(layer.id)}
                    onMouseLeave={() => setHoverFocus(null)}
                    className={`portal-card portal-btn-press flex w-full flex-col gap-2 p-4 text-left transition-all duration-300 ${
                      isFocused
                        ? 'border-2 border-primary-600 bg-white shadow-float ring-2 ring-primary-100/80 lg:-translate-x-1.5'
                        : isDimmed
                          ? 'opacity-50 hover:border-primary-600 hover:opacity-85'
                          : 'hover:border-primary-600'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-caption font-semibold text-primary-700">
                        <Icon className="size-4 shrink-0" aria-hidden />
                        {t(layer.badgeKey)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-caption font-semibold ${CHIP_CLASS[layer.chipTone]}`}
                      >
                        <ChipIcon className="size-3.5 shrink-0" aria-hidden />
                        {t(layer.chipKey)}
                      </span>
                    </div>
                    <p className="text-h3 font-semibold text-ink-900">{t(layer.titleKey)}</p>
                    <p className="text-small font-semibold text-primary-700">{t(layer.flowKey)}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
