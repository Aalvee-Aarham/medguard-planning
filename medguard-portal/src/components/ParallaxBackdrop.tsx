import { useEffect, useRef } from 'react';

/**
 * Bespoke MedGuard AI multi-depth parallax backdrop:
 *  - Layer 0: Architectural ward daylight louver beams (slowest)
 *  - Layer 1: Clinical vernier margin scales & polar telemetry astrolabe (slow-mid)
 *  - Layer 2: Isometric ward bay schematic, ceiling camera FOV cones & care-bus traces (mid)
 *  - Layer 3: Tilted isometric shield facets & crisp micro-telemetry markers (fastest)
 *
 * Uses native CSS Scroll-Driven Animations (`scroll(block root)`) where supported,
 * with a passive rAF `--scroll-progress` fallback and `prefers-reduced-motion` support.
 */
export function ParallaxBackdrop() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const supportsScrollTimeline = window.CSS?.supports?.(
      '(animation-timeline: scroll()) and (animation-range: 0% 100%)',
    );
    if (supportsScrollTimeline) return;

    const el = rootRef.current;
    if (!el) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      el.style.setProperty('--scroll-progress', progress.toFixed(4));
    };

    const onScroll = () => {
      if (!raf) {
        raf = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="parallax-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Layer 0: Architectural sunlit ward louvers & soft clinical daylight wash */}
      <div className="parallax-layer parallax-layer-wash absolute inset-x-0 -top-[16vh] h-[155vh]">
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(122deg, rgba(214, 230, 251, 0.55) 0%, rgba(245, 248, 252, 0.15) 28%, rgba(234, 242, 253, 0.48) 54%, rgba(245, 248, 252, 0.08) 76%, rgba(236, 253, 243, 0.34) 100%)',
          }}
        />
        {/* Diagonal sunlit architectural light shafts */}
        <div
          className="absolute -top-[10%] left-[8%] h-[130%] w-[24vw] -rotate-18 opacity-65"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.72) 48%, transparent 100%)',
          }}
        />
        <div
          className="absolute top-[12%] right-[10%] h-[125%] w-[28vw] -rotate-18 opacity-55"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(214, 230, 251, 0.45) 50%, transparent 100%)',
          }}
        />
      </div>

      {/* Layer 1: Clinical vernier edge rulers & polar astrolabe geometry */}
      <div className="parallax-layer parallax-layer-grid absolute inset-x-0 -top-[18vh] h-[175vh]">
        {/* Left & Right subtle clinical instrument margin ticks */}
        <div className="parallax-edge-ruler-left absolute inset-y-0 left-3 hidden w-6 opacity-50 xl:block" />
        <div className="parallax-edge-ruler-right absolute inset-y-0 right-3 hidden w-6 opacity-50 xl:block" />

        {/* Precision hexagonal/triangular medical lattice subtly masked toward margins */}
        <svg className="h-full w-full opacity-75" viewBox="0 0 1440 1800" preserveAspectRatio="xMidYMid slice" fill="none">
          <defs>
            <pattern id="mg-isogrid" width="72" height="62.35" patternUnits="userSpaceOnUse">
              <path
                d="M 36 0 L 72 20.78 L 72 41.57 L 36 62.35 L 0 41.57 L 0 20.78 Z"
                stroke="rgba(29, 95, 191, 0.055)"
                strokeWidth="0.9"
                fill="none"
              />
              <circle cx="36" cy="31.175" r="1.2" fill="rgba(29, 95, 191, 0.09)" />
            </pattern>
            <radialGradient id="mg-center-calm" cx="50%" cy="46%" r="54%">
              <stop offset="0%" stopColor="white" stopOpacity="0.22" />
              <stop offset="65%" stopColor="white" stopOpacity="0.65" />
              <stop offset="100%" stopColor="white" stopOpacity="1" />
            </radialGradient>
            <mask id="mg-grid-mask">
              <rect width="1440" height="1800" fill="url(#mg-center-calm)" />
            </mask>
          </defs>
          <rect width="1440" height="1800" fill="url(#mg-isogrid)" mask="url(#mg-grid-mask)" />
        </svg>
      </div>

      {/* Layer 2: Isometric Ward Wireframe, Ceiling Camera FOV Cones & Continuous Care-Bus Traces */}
      <div className="parallax-layer parallax-layer-arcs absolute inset-x-0 -top-[18vh] h-[190vh]">
        <svg className="h-full w-full" viewBox="0 0 1440 1900" preserveAspectRatio="xMidYMid slice" fill="none">
          {/* Continuous care-loop architectural bus lines threading down the page */}
          <path
            d="M 118 80 L 118 460 L 164 506 L 164 980 L 118 1026 L 118 1780"
            stroke="rgba(29, 95, 191, 0.14)"
            strokeWidth="1.25"
          />
          <path
            d="M 1322 140 L 1322 610 L 1274 658 L 1274 1260 L 1322 1308 L 1322 1820"
            stroke="rgba(6, 118, 71, 0.13)"
            strokeWidth="1.25"
            strokeDasharray="6 6"
          />

          {/* Isometric Smart Ward Bay Schematic (Right margin, upper-mid) */}
          <g transform="translate(1150, 560)" opacity="0.72">
            {/* Isometric room floor plate */}
            <path
              d="M 110 0 L 240 65 L 130 120 L 0 55 Z"
              fill="rgba(255, 255, 255, 0.35)"
              stroke="rgba(29, 95, 191, 0.18)"
              strokeWidth="1.2"
            />
            {/* Isometric bed silhouette inside bay */}
            <path
              d="M 105 32 L 175 67 L 135 87 L 65 52 Z"
              fill="rgba(214, 230, 251, 0.38)"
              stroke="rgba(29, 95, 191, 0.25)"
              strokeWidth="1.1"
            />
            {/* Ceiling Camera AI FOV cone */}
            <path
              d="M 120 -58 L 52 55 M 120 -58 L 190 68 M 120 -58 L 125 92"
              stroke="rgba(29, 95, 191, 0.18)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
            <circle cx="120" cy="-58" r="5" fill="#1D5FBF" fillOpacity="0.24" stroke="rgba(29, 95, 191, 0.45)" />
            <text
              x="132"
              y="-54"
              fill="rgba(23, 76, 153, 0.42)"
              fontSize="10"
              fontWeight="700"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              CAM-02 · PRIVACY BLUR
            </text>
          </g>

          {/* Polar Vitals Astrolabe (Left margin, mid) */}
          <g transform="translate(150, 960)" opacity="0.68">
            <circle cx="0" cy="0" r="142" stroke="rgba(29, 95, 191, 0.14)" strokeWidth="1" strokeDasharray="3 7" />
            <circle cx="0" cy="0" r="102" stroke="rgba(6, 118, 71, 0.15)" strokeWidth="1.2" />
            <circle cx="0" cy="0" r="64" stroke="rgba(29, 95, 191, 0.12)" strokeWidth="1" />
            <line x1="-165" y1="0" x2="165" y2="0" stroke="rgba(29, 95, 191, 0.1)" strokeWidth="1" />
            <line x1="0" y1="-165" x2="0" y2="165" stroke="rgba(29, 95, 191, 0.1)" strokeWidth="1" />
            {/* Mini geometric P-QRS-T heartbeat trace across the astrolabe */}
            <path
              d="M -92 0 L -54 0 L -42 -10 L -32 0 L -20 14 L -8 -44 L 4 22 L 16 0 L 34 -14 L 48 0 L 92 0"
              stroke="rgba(29, 95, 191, 0.28)"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Isometric QR + Rx Verification Frame (Right margin, lower) */}
          <g transform="translate(1200, 1410)" opacity="0.7">
            <path
              d="M 80 0 L 180 50 L 100 90 L 0 40 Z"
              fill="rgba(236, 253, 243, 0.35)"
              stroke="rgba(6, 118, 71, 0.2)"
              strokeWidth="1.2"
            />
            <path
              d="M 80 28 L 180 78 L 100 118 L 0 68 Z"
              fill="rgba(255, 255, 255, 0.42)"
              stroke="rgba(29, 95, 191, 0.2)"
              strokeWidth="1.2"
            />
            <path d="M 80 -18 L 80 42" stroke="rgba(6, 118, 71, 0.25)" strokeWidth="1.2" strokeDasharray="3 4" />
            <circle cx="80" cy="-18" r="4" fill="rgba(6, 118, 71, 0.35)" />
          </g>

          {/* Bus junction nodes */}
          {[
            { x: 118, y: 240, c: 'rgba(29, 95, 191, 0.34)' },
            { x: 164, y: 690, c: 'rgba(6, 118, 71, 0.34)' },
            { x: 118, y: 1320, c: 'rgba(29, 95, 191, 0.34)' },
            { x: 1322, y: 390, c: 'rgba(29, 95, 191, 0.3)' },
            { x: 1274, y: 980, c: 'rgba(6, 118, 71, 0.34)' },
            { x: 1322, y: 1580, c: 'rgba(14, 112, 144, 0.34)' },
          ].map((pt, i) => (
            <g key={i}>
              <circle cx={pt.x} cy={pt.y} r="7" fill="rgba(255, 255, 255, 0.65)" stroke={pt.c} strokeWidth="1.2" />
              <circle cx={pt.x} cy={pt.y} r="2.5" fill={pt.c} />
            </g>
          ))}
        </svg>
      </div>

      {/* Layer 3: Floating Isometric Shield Prisms & Clinical Caliper Corners (fastest parallax) */}
      <div className="parallax-layer parallax-layer-orbs absolute inset-x-0 -top-[10vh] h-[205vh]">
        {/* Left upper tilted shield-glass prism */}
        <div
          className="absolute top-[16%] left-[3.5%] hidden h-32 w-28 rotate-12 rounded-2xl border border-white/85 shadow-sm md:block"
          style={{
            background:
              'linear-gradient(155deg, rgba(255, 255, 255, 0.72) 0%, rgba(214, 230, 251, 0.22) 100%)',
            transform: 'perspective(700px) rotateX(22deg) rotateY(18deg) rotateZ(-8deg)',
          }}
        >
          <div className="m-3 h-1.5 w-10 rounded-full bg-primary-600/20" />
          <div className="mx-3 h-1.5 w-16 rounded-full bg-primary-600/12" />
        </div>

        {/* Right mid floating emerald-tinted telemetry plate */}
        <div
          className="absolute top-[43%] right-[3%] hidden h-36 w-32 rounded-2xl border border-white/85 shadow-sm md:block"
          style={{
            background:
              'linear-gradient(145deg, rgba(255, 255, 255, 0.72) 0%, rgba(236, 253, 243, 0.34) 100%)',
            transform: 'perspective(700px) rotateX(18deg) rotateY(-20deg) rotateZ(7deg)',
          }}
        >
          <div className="m-3.5 flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-success-text/45" />
            <span className="h-1.5 w-12 rounded-full bg-success-text/20" />
          </div>
          <div className="mx-3.5 mt-4 h-8 rounded-lg border border-success-border/35 bg-white/45" />
        </div>

        {/* Left lower tilted Rx-check glass facet */}
        <div
          className="absolute top-[69%] left-[4%] hidden h-28 w-36 rounded-2xl border border-white/85 shadow-sm md:block"
          style={{
            background:
              'linear-gradient(150deg, rgba(255, 255, 255, 0.74) 0%, rgba(234, 242, 253, 0.3) 100%)',
            transform: 'perspective(700px) rotateX(20deg) rotateY(15deg) rotateZ(6deg)',
          }}
        >
          <div className="m-3 flex items-center justify-between">
            <span className="text-[10px] font-bold tracking-wider text-primary-700/45">RX · SYNC</span>
            <span className="size-2 rounded-full bg-primary-600/35" />
          </div>
          <div className="mx-3 space-y-1.5">
            <div className="h-1.5 w-20 rounded-full bg-primary-600/16" />
            <div className="h-1.5 w-14 rounded-full bg-primary-600/12" />
          </div>
        </div>

        {/* Right lower crisp clinical shield crest prism */}
        <div
          className="absolute top-[86%] right-[4.5%] hidden h-32 w-28 rounded-2xl border border-white/85 shadow-sm md:block"
          style={{
            background:
              'linear-gradient(160deg, rgba(255, 255, 255, 0.75) 0%, rgba(214, 230, 251, 0.28) 100%)',
            transform: 'perspective(700px) rotateX(20deg) rotateY(-16deg) rotateZ(-6deg)',
          }}
        >
          <svg viewBox="0 0 64 64" className="m-auto mt-6 size-12 text-primary-600/25" fill="none">
            <path
              d="M32 10 L14 17 V31 C14 43 22 51 32 55 C42 51 50 43 50 31 V17 Z"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path d="M32 24 V40 M24 32 H40" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
