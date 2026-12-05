import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { T } from '../lib/apps';
import { clamp, useAppearAll, useMedia, useScrollFrame } from '../lib/scroll';

/** Rahima's journey through the four apps. One line drawing per step. */
const STEPS = [
  {
    titleKey: 'Snap it at home',
    bodyKey: 'Her son snaps her prescriptions. AI reads them. He checks every line.',
    apps: ['Health Profile'],
  },
  {
    titleKey: 'One scan, she’s in',
    bodyKey: 'Her QR is scanned at the desk. Her allergies and medicines reach the bed before she does.',
    apps: ['Ward Dashboard', 'Health Profile'],
  },
  {
    titleKey: 'Safe at the bedside',
    bodyKey: 'Doses in two taps. Vitals by voice, in Bangla. Fall alerts in seconds.',
    apps: ['Ward App'],
  },
  {
    titleKey: 'Home, with a plan',
    bodyKey: 'The doctor signs off. Reminders go home with her. The bed’s ready for the next patient.',
    apps: ['Ward App', 'Ward Dashboard'],
  },
];
const N = STEPS.length;
/** Screen heights of scrolling per step while the section is pinned. */
const L = 0.9;
/** Cross-fade width between drawings, in steps. */
const F = 0.18;
/** Centre dot radius for each drawing (it hides behind the heartbeat and the shield). */
const DOT = [16, 30, 0, 0];

const arc = (r: number, a0: number, sweep: number) => {
  const pt = (a: number) => `${(r * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(r * Math.sin((a * Math.PI) / 180)).toFixed(2)}`;
  return `M${pt(a0)} A${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${pt(a0 + sweep)}`;
};
/** Layers of a record: open rings that close as they draw. */
const ARCS = [
  [62, 250],
  [94, 292],
  [126, 268],
  [158, 314],
  [190, 238],
  [218, 300],
].map(([r, sw]) => arc(r, 90, sw));
const MERIDIANS = 7;
const ECG = 'M-200 0 H-84 L-66 -16 L-50 0 H-30 L-18 22 L0 -118 L16 78 L30 0 H64 L84 -28 L106 0 H200';
const SHIELD = 'M256 96 136 144v104c0 84 52 144 120 168 68-24 120-84 120-168V144L256 96';
const CROSS = 'M256 200v112M200 256h112';

/** Draw the figure for scroll position s (in steps: 0 = first drawing, N-1 = last; negative while arriving). */
function paint(svg: SVGSVGElement, s: number) {
  let dot = 0;
  svg.querySelectorAll<SVGGElement>('[data-fig]').forEach((g, i) => {
    const vin = i === 0 ? 1 : clamp((s - i + F) / F);
    const vout = i === N - 1 ? 1 : clamp((i + 1 - s) / F);
    const vis = Math.min(vin, vout);
    g.style.opacity = vis.toFixed(3);
    dot += vis * DOT[i];
    const d = i === 0 ? clamp((s + 0.75) / 0.75) : clamp((s - i + 0.1) / 0.6);
    const paths = g.querySelectorAll<SVGGeometryElement>('[data-draw]');
    paths.forEach((p, k) => {
      const local = clamp(d * (1 + 0.08 * (paths.length - 1)) - 0.08 * k);
      // non-scaling-stroke measures dashes on screen, so a pathLength-1 dash covers only 1/scale of a scaled-up path.
      const m = p.getScreenCTM();
      const z = (m && Math.hypot(m.a, m.b)) || 1;
      p.style.strokeDasharray = `${z.toFixed(3)} ${z.toFixed(3)}`;
      p.style.strokeDashoffset = ((1 - local) * z).toFixed(3);
    });
  });
  // The rings turn slowly; the globe's meridians rotate like a sphere (3D read from 2D ellipses).
  svg.querySelector('[data-spin]')?.setAttribute('transform', `rotate(${(s * 32).toFixed(2)})`);
  const phase = s * 1.3;
  svg.querySelectorAll<SVGEllipseElement>('[data-mer]').forEach((e, k) => {
    e.setAttribute('rx', (200 * Math.abs(Math.cos(phase + (k * Math.PI) / MERIDIANS))).toFixed(2));
  });
  svg.querySelector('[data-dot]')?.setAttribute('r', dot.toFixed(2));
}

/** The care loop's globe with the heartbeat through it, still: a quiet backdrop for other screens. */
export function GlobeBeat({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-240 -240 480 480" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round">
      <circle r={200} vectorEffect="non-scaling-stroke" />
      <ellipse rx={200} ry={34} strokeOpacity={0.5} vectorEffect="non-scaling-stroke" />
      {Array.from({ length: MERIDIANS }, (_, k) => (
        <ellipse key={k} rx={(200 * Math.abs(Math.cos(0.35 + (k * Math.PI) / MERIDIANS))).toFixed(2)} ry={200} strokeOpacity={0.6} vectorEffect="non-scaling-stroke" />
      ))}
      <path d={ECG} strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function LoopSvg({ svgRef, s }: { svgRef?: RefObject<SVGSVGElement | null>; s?: number }) {
  const own = useRef<SVGSVGElement>(null);
  const ref = svgRef ?? own;
  useLayoutEffect(() => {
    if (s !== undefined && ref.current) paint(ref.current, s);
  }, [s, ref]);
  return (
    <svg ref={ref} viewBox="-240 -240 480 480" aria-hidden className="loop-svg size-full overflow-visible" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round">
      <g data-fig="0">
        <g data-spin="">
          {ARCS.map((d, k) => (
            <path key={k} d={d} pathLength={1} data-draw="" vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      </g>
      <g data-fig="1">
        <circle r={200} vectorEffect="non-scaling-stroke" />
        <ellipse rx={200} ry={34} strokeOpacity={0.45} vectorEffect="non-scaling-stroke" />
        {Array.from({ length: MERIDIANS }, (_, k) => (
          <ellipse key={k} data-mer="" rx={200} ry={200} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <g data-fig="2">
        <circle r={200} pathLength={1} data-draw="" transform="rotate(180)" vectorEffect="non-scaling-stroke" />
        <path d={ECG} pathLength={1} data-draw="" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </g>
      <g data-fig="3">
        <g transform="scale(1.12) translate(-256 -258)">
          <path d={SHIELD} pathLength={1} data-draw="" vectorEffect="non-scaling-stroke" />
          <path d={CROSS} pathLength={1} data-draw="" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </g>
      </g>
      <circle data-dot="" r={DOT[0]} fill="var(--color-accent-soft)" stroke="none" className="loop-beat" />
    </svg>
  );
}

const stepLabel = (i: number, t: T) => `${String(i + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')} · ${STEPS[i].apps.map((a) => t(a)).join(' · ')}`;

/** Desktop with motion: the section pins while the drawing morphs through the four steps. */
function PinnedLoop({ t }: { t: T }) {
  const svg = useRef<SVGSVGElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const ref = useScrollFrame<HTMLElement>((el, rect, vh) => {
    const s = -rect.top / vh / L;
    if (svg.current) paint(svg.current, s);
    el.style.setProperty('--lp', clamp((s + 0.5) / N).toFixed(3));
    const a = clamp(Math.floor(s), 0, N - 1);
    if (a !== activeRef.current) {
      activeRef.current = a;
      setActive(a);
    }
  });

  const go = (i: number) => {
    const el = ref.current;
    if (!el) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (i + 0.35) * L * window.innerHeight, behavior: 'smooth' });
  };

  return (
    <section ref={ref} id="how-it-works" data-tone="dark" className="on-dark relative bg-night text-white" style={{ height: `${(N * L + 1.25) * 100}vh` }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="mx-auto grid h-full w-full max-w-[1320px] grid-cols-[minmax(0,0.95fr)_minmax(0,1.2fr)_minmax(0,0.85fr)] items-center gap-10 px-10">
          <div>
            <span className="chip-mono text-accent-soft">{t('The care loop')}</span>
            <h2 className="mt-6 max-w-[19rem] text-[calc(15px*var(--ts))] leading-relaxed text-white/65">{t('Follow Rahima, 62 — home, ward, and home again.')}</h2>
            <ol className="relative mt-10 pl-6">
              <span aria-hidden className="absolute top-2 bottom-2 left-0 w-px bg-white/15">
                <span className="block h-full w-px origin-top bg-accent-soft" style={{ transform: 'scaleY(var(--lp, 0))' }} />
              </span>
              {STEPS.map((st, i) => (
                <li key={st.titleKey}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-current={i === active ? 'step' : undefined}
                    className={`block py-1.5 text-left font-serif text-[clamp(1.35rem,2vw,1.85rem)] leading-snug transition-colors duration-500 hover:text-white ${
                      i <= active ? 'text-white' : 'text-white/35'
                    }`}
                  >
                    {t(st.titleKey)}
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div className="mx-auto aspect-square w-full max-w-[min(520px,64vh)]">
            <LoopSvg svgRef={svg} />
          </div>

          <div className="grid">
            {STEPS.map((st, i) => (
              <div
                key={st.titleKey}
                className={`col-start-1 row-start-1 transition-[opacity,translate] duration-700 ease-out ${i === active ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}
              >
                <p className="font-mono text-[calc(12px*var(--ts))] text-accent-soft/80">{stepLabel(i, t)}</p>
                <p className="mt-4 text-[calc(17px*var(--ts))] leading-relaxed text-white/85">{t(st.bodyKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Phones, tablets and reduced motion: the same four steps, stacked, each with its finished drawing. */
function StackedLoop({ t }: { t: T }) {
  useAppearAll();
  return (
    <section id="how-it-works" data-tone="dark" className="on-dark bg-night text-white">
      <div className="mx-auto w-full max-w-[1320px] px-5 py-24 md:px-10 md:py-32">
        <span className="chip-mono text-accent-soft">{t('The care loop')}</span>
        <h2 className="mt-6 max-w-[26rem] font-serif text-[clamp(1.6rem,4.6vw,2.2rem)] leading-snug font-light">{t('Follow Rahima, 62 — home, ward, and home again.')}</h2>
        <ol className="mt-14 grid gap-14 md:grid-cols-2 md:gap-x-16">
          {STEPS.map((st, i) => (
            <li key={st.titleKey} className="appear" style={{ ['--d' as string]: i % 2 }}>
              <div className="size-36 text-white">
                <LoopSvg s={i + 0.8} />
              </div>
              <p className="mt-6 font-mono text-[calc(12px*var(--ts))] text-accent-soft/80">{stepLabel(i, t)}</p>
              <h3 className="mt-2 font-serif text-[calc(26px*var(--ts))] leading-snug">{t(st.titleKey)}</h3>
              <p className="mt-2 max-w-[30rem] text-white/80">{t(st.bodyKey)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function CareLoop({ t }: { t: T }) {
  const pinned = useMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)');
  return pinned ? <PinnedLoop t={t} /> : <StackedLoop t={t} />;
}
