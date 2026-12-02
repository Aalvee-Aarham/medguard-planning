import { useEffect, useRef } from 'react';

interface MedicalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
  size: number;
  rotation: number;
  vRot: number;
  kind: 'cross' | 'dot';
  rgb: string;
}

interface PulseRipple {
  x: number;
  y: number;
  born: number;
  life: number;
  maxRadius: number;
  rgb: string;
}

const MIN_STEP_PX = 4;
const PARTICLE_SPAWN_DIST_PX = 46;
const MAX_PARTICLES = 36;

const BLUE_RGB = '29, 95, 191';
const EMERALD_RGB = '6, 118, 71';
const TEAL_RGB = '14, 112, 144';

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('a, button, [role="button"], input, select, textarea, summary, label'));
}

/**
 * Global subtle medical-themed mouse-move overlay for MedGuard AI:
 *  - Tracks a spring-eased clinical diagnostic reticle + soft spotlight aura
 *  - Emits restrained floating medical crosses (+) and vitals dots on movement
 *  - Emits sonar vitals pulse ripples on click
 *
 * Automatically skips touch input and respects `prefers-reduced-motion: reduce`,
 * with zero idle CPU usage once particles and ripples fade out.
 */
export function ClinicalPointerTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery?.matches ?? false;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();

    const particles: MedicalParticle[] = [];
    const ripples: PulseRipple[] = [];

    let hasPointer = false;
    let pointerVisible = false;
    let hoverInteractive = false;
    let tx = width * 0.5;
    let ty = height * 0.5;
    let rx = tx;
    let ry = ty;
    let lastSampleX = tx;
    let lastSampleY = ty;
    let sinceParticleDist = 0;
    let reticleScale = 1;
    let reticleOpacity = 0;
    let speedSmooth = 0;
    let raf = 0;

    const spawnCrossParticle = (x: number, y: number, kind: 'cross' | 'dot', burst = false) => {
      if (particles.length >= MAX_PARTICLES) {
        particles.shift();
      }
      const angle = burst ? Math.random() * Math.PI * 2 : -Math.PI * 0.5 + (Math.random() - 0.5) * 1.1;
      const speed = burst ? 26 + Math.random() * 28 : 14 + Math.random() * 18;
      const palette = [BLUE_RGB, EMERALD_RGB, TEAL_RGB];
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (burst ? 4 : 8),
        born: performance.now(),
        life: burst ? 620 : 720,
        size: kind === 'cross' ? 3.5 + Math.random() * 2.2 : 1.8 + Math.random() * 1.2,
        rotation: (Math.random() - 0.5) * 0.4,
        vRot: (Math.random() - 0.5) * 1.4,
        kind,
        rgb: palette[Math.floor(Math.random() * palette.length)],
      });
    };

    const scheduleFrame = () => {
      if (!raf && !reducedMotion) {
        raf = window.requestAnimationFrame(render);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion || e.pointerType === 'touch') return;
      const nx = e.clientX;
      const ny = e.clientY;

      hoverInteractive = isInteractiveTarget(e.target);

      if (!hasPointer) {
        hasPointer = true;
        rx = nx;
        ry = ny;
        lastSampleX = nx;
        lastSampleY = ny;
      }

      pointerVisible = true;
      tx = nx;
      ty = ny;

      const step = Math.hypot(nx - lastSampleX, ny - lastSampleY);
      if (step >= MIN_STEP_PX) {
        sinceParticleDist += step;
        speedSmooth = Math.min(1, speedSmooth * 0.65 + Math.min(1, step / 28) * 0.35);

        if (sinceParticleDist >= PARTICLE_SPAWN_DIST_PX) {
          sinceParticleDist = 0;
          const kind = Math.random() < 0.62 ? 'cross' : 'dot';
          spawnCrossParticle(
            nx + (Math.random() - 0.5) * 10,
            ny + (Math.random() - 0.5) * 10,
            kind,
            false,
          );
        }

        lastSampleX = nx;
        lastSampleY = ny;
      }

      scheduleFrame();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (reducedMotion || e.pointerType === 'touch') return;
      const now = performance.now();
      const x = e.clientX;
      const y = e.clientY;
      const interactive = isInteractiveTarget(e.target);

      ripples.push({
        x,
        y,
        born: now,
        life: 560,
        maxRadius: interactive ? 44 : 36,
        rgb: interactive ? EMERALD_RGB : BLUE_RGB,
      });

      for (let i = 0; i < 4; i++) {
        spawnCrossParticle(x, y, i % 2 === 0 ? 'cross' : 'dot', true);
      }

      scheduleFrame();
    };

    const hidePointer = () => {
      pointerVisible = false;
      hoverInteractive = false;
      scheduleFrame();
    };

    let lastFrameTime = performance.now();

    const render = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (reducedMotion) {
        ctx.restore();
        return;
      }

      // Smoothly ease reticle and velocity
      const followRate = 1 - Math.exp(-dt * 18);
      rx += (tx - rx) * followRate;
      ry += (ty - ry) * followRate;
      speedSmooth *= Math.exp(-dt * 7);

      const targetOpacity = pointerVisible ? 1 : 0;
      reticleOpacity += (targetOpacity - reticleOpacity) * (1 - Math.exp(-dt * 12));

      const targetScale = hoverInteractive ? 1.24 : 1 + speedSmooth * 0.16;
      reticleScale += (targetScale - reticleScale) * (1 - Math.exp(-dt * 14));

      // 1. Soft diagnostic spotlight + precision clinical caliper reticle
      if (hasPointer && reticleOpacity > 0.015) {
        const accentRgb = hoverInteractive ? EMERALD_RGB : BLUE_RGB;

        const glowRadius = 86;
        const glow = ctx.createRadialGradient(rx, ry, 2, rx, ry, glowRadius);
        glow.addColorStop(0, `rgba(${accentRgb}, ${0.095 * reticleOpacity})`);
        glow.addColorStop(0.5, `rgba(${TEAL_RGB}, ${0.035 * reticleOpacity})`);
        glow.addColorStop(1, `rgba(${BLUE_RGB}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(rx, ry, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        const ringR = 13.5 * reticleScale;
        const rot = now * 0.0008;

        ctx.save();
        ctx.translate(rx, ry);

        // Outer subtle dashed vitals telemetry ring
        ctx.save();
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${accentRgb}, ${0.32 * reticleOpacity})`;
        ctx.lineWidth = 1.1;
        ctx.setLineDash([4, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        // 4 cardinal medical caliper ticks
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (ringR - 3), Math.sin(a) * (ringR - 3));
          ctx.lineTo(Math.cos(a) * (ringR + 2.5), Math.sin(a) * (ringR + 2.5));
          ctx.strokeStyle = `rgba(${accentRgb}, ${0.52 * reticleOpacity})`;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
        ctx.restore();

        // Crisp miniature medical cross inside center beacon
        const crossArm = 2.8 * reticleOpacity;
        ctx.beginPath();
        ctx.moveTo(-crossArm, 0);
        ctx.lineTo(crossArm, 0);
        ctx.moveTo(0, -crossArm);
        ctx.lineTo(0, crossArm);
        ctx.strokeStyle = `rgba(${accentRgb}, ${0.75 * reticleOpacity})`;
        ctx.lineWidth = 1.35;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.restore();
      }

      // 2. Expanding click sonar vitals ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rip = ripples[i];
        const t = (now - rip.born) / rip.life;
        if (t >= 1) {
          ripples.splice(i, 1);
          continue;
        }
        const easeOut = 1 - (1 - t) * (1 - t);
        const radius = 5 + easeOut * rip.maxRadius;
        const alpha = (1 - t) * 0.55;

        ctx.beginPath();
        ctx.arc(rip.x, rip.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rip.rgb}, ${alpha})`;
        ctx.lineWidth = 1.6 * (1 - t * 0.4);
        ctx.stroke();
      }

      // 3. Floating medical crosses (+) and SpO2 telemetry dots
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        const t = (now - pt.born) / pt.life;
        if (t >= 1) {
          particles.splice(i, 1);
          continue;
        }
        const elapsed = (now - pt.born) / 1000;
        const px = pt.x + pt.vx * elapsed;
        const py = pt.y + pt.vy * elapsed;
        const alpha = Math.sin(Math.min(1, t * 4) * (Math.PI / 2)) * (1 - t) * 0.62;
        const rot = pt.rotation + pt.vRot * elapsed;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        if (pt.kind === 'cross') {
          ctx.beginPath();
          ctx.moveTo(-pt.size, 0);
          ctx.lineTo(pt.size, 0);
          ctx.moveTo(0, -pt.size);
          ctx.lineTo(0, pt.size);
          ctx.strokeStyle = `rgba(${pt.rgb}, ${alpha})`;
          ctx.lineWidth = 1.5;
          ctx.lineCap = 'round';
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${pt.rgb}, ${alpha})`;
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();

      const unsettled =
        hasPointer &&
        (Math.abs(tx - rx) > 0.3 ||
          Math.abs(ty - ry) > 0.3 ||
          Math.abs(targetOpacity - reticleOpacity) > 0.015 ||
          Math.abs(targetScale - reticleScale) > 0.01 ||
          speedSmooth > 0.01);

      if (ripples.length > 0 || particles.length > 0 || unsettled) {
        scheduleFrame();
      }
    };

    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        if (raf) {
          window.cancelAnimationFrame(raf);
          raf = 0;
        }
        particles.length = 0;
        ripples.length = 0;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('blur', hidePointer);
    document.addEventListener('mouseleave', hidePointer);
    motionQuery?.addEventListener('change', onReducedMotionChange);

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('blur', hidePointer);
      document.removeEventListener('mouseleave', hidePointer);
      motionQuery?.removeEventListener('change', onReducedMotionChange);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
    />
  );
}
