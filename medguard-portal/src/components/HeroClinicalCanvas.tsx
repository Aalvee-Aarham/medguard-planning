import { useEffect, useRef } from 'react';
import type { PlatformAppId } from '@medguard/shared';

interface HeroClinicalCanvasProps {
  activeApp: PlatformAppId | null;
  paused: boolean;
  labels: {
    bedTag: string;
    bedSub: string;
    guardTag: string;
    guardSub: string;
    qrTag: string;
    qrSub: string;
  };
}

interface OrbitNodeSpec {
  id: PlatformAppId;
  angle: number;
  label: string;
  accentRgb: string;
}

const ORBIT_NODES: OrbitNodeSpec[] = [
  { id: 'ward', angle: -Math.PI * 0.16, label: 'RX', accentRgb: '29, 95, 191' },
  { id: 'dashboard', angle: Math.PI * 0.34, label: 'CAM', accentRgb: '6, 118, 71' },
  { id: 'profile', angle: Math.PI * 0.96, label: 'QR', accentRgb: '14, 112, 144' },
  { id: 'admin', angle: -Math.PI * 0.56, label: '1:6', accentRgb: '23, 76, 153' },
];

/** Realistic normalized P-QRS-T cardiac waveform (phase in [0, 1)). */
function ecgAmplitude(phase: number): number {
  const p = ((phase % 1) + 1) % 1;
  if (p >= 0.12 && p < 0.22) {
    const u = (p - 0.12) / 0.1;
    return 0.16 * Math.sin(u * Math.PI);
  }
  if (p >= 0.26 && p < 0.295) {
    const u = (p - 0.26) / 0.035;
    return -0.22 * Math.sin(u * Math.PI);
  }
  if (p >= 0.295 && p < 0.355) {
    const u = (p - 0.295) / 0.06;
    return 1.0 * Math.sin(u * Math.PI);
  }
  if (p >= 0.355 && p < 0.395) {
    const u = (p - 0.355) / 0.04;
    return -0.34 * Math.sin(u * Math.PI);
  }
  if (p >= 0.48 && p < 0.68) {
    const u = (p - 0.48) / 0.2;
    return 0.26 * Math.sin(u * Math.PI);
  }
  return 0;
}

/** Soft luminous radial spotlight around the Shield Core over the unified parallax canvas. */
function drawClinicalBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cx: number,
  cy: number,
) {
  ctx.clearRect(0, 0, width, height);

  const skyGlow = ctx.createRadialGradient(cx, cy, 18, cx, cy, Math.max(width, height) * 0.56);
  skyGlow.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  skyGlow.addColorStop(0.4, 'rgba(214, 230, 251, 0.45)');
  skyGlow.addColorStop(0.75, 'rgba(234, 242, 253, 0.14)');
  skyGlow.addColorStop(1, 'rgba(245, 248, 252, 0)');
  ctx.fillStyle = skyGlow;
  ctx.fillRect(0, 0, width, height);
}

/** Sweeping hospital ECG + SpO2 telemetry waves across the horizontal plane. */
function drawVitalsHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  horizonY: number,
  time: number,
  isMobile: boolean,
  focus: PlatformAppId | null,
) {
  const amp = isMobile ? 22 : 34;
  const cyclePx = isMobile ? 165 : 220;
  const cursorX = width * (((time * 0.12) % 1.08) - 0.04);
  const trailSpan = width * 0.55;

  // Emerald respiratory / SpO2 harmonic wave
  ctx.save();
  ctx.beginPath();
  for (let x = 0; x <= width; x += 4) {
    const wave =
      Math.sin(x * 0.014 - time * 1.6) * 0.65 +
      Math.sin(x * 0.028 - time * 2.1 + 1.1) * 0.35;
    const py = horizonY + 18 + wave * (isMobile ? 7 : 10);
    if (x === 0) ctx.moveTo(x, py);
    else ctx.lineTo(x, py);
  }
  ctx.strokeStyle = focus === 'dashboard' ? 'rgba(6, 118, 71, 0.28)' : 'rgba(6, 118, 71, 0.16)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  // Baseline ECG trace in clinical blue mist
  ctx.save();
  ctx.beginPath();
  for (let x = 0; x <= width; x += 2.5) {
    const phase = (x / cyclePx - time * 0.18) % 1;
    const py = horizonY - ecgAmplitude(phase) * amp;
    if (x === 0) ctx.moveTo(x, py);
    else ctx.lineTo(x, py);
  }
  ctx.strokeStyle = 'rgba(29, 95, 191, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Highlighted live ECG beam trailing behind the scanning cursor
  const startX = Math.max(0, cursorX - trailSpan);
  const endX = Math.min(width, cursorX);
  if (endX > startX + 2) {
    const grad = ctx.createLinearGradient(startX, horizonY, endX, horizonY);
    grad.addColorStop(0, 'rgba(29, 95, 191, 0)');
    grad.addColorStop(0.55, 'rgba(29, 95, 191, 0.45)');
    grad.addColorStop(1, 'rgba(29, 95, 191, 0.92)');

    ctx.beginPath();
    for (let x = startX; x <= endX; x += 2) {
      const phase = (x / cyclePx - time * 0.18) % 1;
      const py = horizonY - ecgAmplitude(phase) * amp;
      if (x === startX) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    const headPhase = (endX / cyclePx - time * 0.18) % 1;
    const headY = horizonY - ecgAmplitude(headPhase) * amp;
    const beaconGlow = ctx.createRadialGradient(endX, headY, 1, endX, headY, 15);
    beaconGlow.addColorStop(0, 'rgba(29, 95, 191, 0.42)');
    beaconGlow.addColorStop(1, 'rgba(29, 95, 191, 0)');
    ctx.fillStyle = beaconGlow;
    ctx.beginPath();
    ctx.arc(endX, headY, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(endX, headY, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#1D5FBF';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(endX, headY, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }
  ctx.restore();
}

/** Clean frosted center lens featuring the official MedGuard AI logo inside the telemetry ring. */
function drawMedGuardShieldCore(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  ringR: number,
  time: number,
  focus: PlatformAppId | null,
  logoImg: HTMLImageElement | null,
) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);

  [1.75, 1.38, 1.0].forEach((mult, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, ringR * mult, 0, Math.PI * 2);
    ctx.fillStyle =
      idx === 2
        ? 'rgba(255, 255, 255, 0.72)'
        : `rgba(214, 230, 251, ${idx === 0 ? 0.22 : 0.34})`;
    ctx.fill();
  });

  // Smoothly rotating outer precision instrument dial ticks
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(time * 0.08);
  const ticks = 48;
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * Math.PI * 2;
    const major = i % 6 === 0;
    const r0 = ringR * (major ? 0.94 : 0.97);
    const r1 = ringR * 1.03;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.strokeStyle = major ? 'rgba(29, 95, 191, 0.32)' : 'rgba(29, 95, 191, 0.14)';
    ctx.lineWidth = major ? 1.5 : 1;
    ctx.stroke();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, ringR * 0.96, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(29, 95, 191, 0.18)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, ringR * 0.66, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(6, 118, 71, ${0.18 + pulse * 0.16})`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const coreR = ringR * 0.46;
  const lensGrad = ctx.createRadialGradient(-coreR * 0.28 + cx, -coreR * 0.28 + cy, 4, cx, cy, coreR);
  lensGrad.addColorStop(0, '#FFFFFF');
  lensGrad.addColorStop(0.68, '#F4F8FE');
  lensGrad.addColorStop(1, '#D6E6FB');
  ctx.beginPath();
  ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
  ctx.fillStyle = lensGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
  ctx.strokeStyle = focus ? 'rgba(29, 95, 191, 0.45)' : 'rgba(29, 95, 191, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Official MedGuard AI logo (/icon.svg) crisp in the center lens
  ctx.save();
  ctx.translate(cx, cy);
  const logoSize = coreR * 1.16;
  const half = logoSize / 2;
  ctx.shadowColor = 'rgba(29, 95, 191, 0.24)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;

  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    ctx.drawImage(logoImg, -half, -half, logoSize, logoSize);
  } else {
    // Exact instant-frame vector parity with /icon.svg while image decodes
    const s = logoSize / 512;
    ctx.save();
    ctx.scale(s, s);
    ctx.translate(-256, -256);
    ctx.beginPath();
    ctx.roundRect(0, 0, 512, 512, 112);
    ctx.fillStyle = '#1D5FBF';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.beginPath();
    ctx.moveTo(256, 96);
    ctx.lineTo(136, 144);
    ctx.lineTo(136, 248);
    ctx.bezierCurveTo(136, 332, 188, 392, 256, 416);
    ctx.bezierCurveTo(324, 392, 376, 332, 376, 248);
    ctx.lineTo(376, 144);
    ctx.closePath();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 28;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 196);
    ctx.lineTo(256, 316);
    ctx.moveTo(196, 256);
    ctx.lineTo(316, 256);
    ctx.lineWidth = 32;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }
  ctx.shadowColor = 'transparent';

  const rippleT = (time * 0.45) % 1;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + rippleT * ringR * 0.42, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(29, 95, 191, ${(1 - rippleT) * 0.24})`;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.restore();
}

/** 4 connected app nodes balanced softly in their fixed quadrants so callouts never collide. */
function drawOrbitEcosystem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  ringR: number,
  time: number,
  focus: PlatformAppId | null,
  isMobile: boolean,
) {
  const positions: Record<PlatformAppId, { x: number; y: number }> = {
    ward: { x: cx, y: cy },
    profile: { x: cx, y: cy },
    dashboard: { x: cx, y: cy },
    admin: { x: cx, y: cy },
  };

  ORBIT_NODES.forEach((node, idx) => {
    // Gentle organic breathe along each quadrant instead of full-circle flipping
    const a = node.angle + Math.sin(time * 0.55 + idx * 1.4) * 0.045;
    const nr = ringR * 0.96;
    const nx = cx + Math.cos(a) * nr;
    const ny = cy + Math.sin(a) * nr;
    positions[node.id] = { x: nx, y: ny };
    const isActive = focus === node.id;

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (ringR * 0.46), cy + Math.sin(a) * (ringR * 0.46));
    ctx.lineTo(nx, ny);
    ctx.strokeStyle = isActive
      ? `rgba(${node.accentRgb}, 0.55)`
      : `rgba(${node.accentRgb}, 0.14)`;
    ctx.lineWidth = isActive ? 2 : 1;
    ctx.stroke();

    const flowT = (time * 0.55 + idx * 0.27) % 1;
    const px = nx + (cx - nx) * flowT * 0.54;
    const py = ny + (cy - ny) * flowT * 0.54;
    ctx.beginPath();
    ctx.arc(px, py, isActive ? 3.2 : 2.1, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${node.accentRgb}, ${Math.sin(flowT * Math.PI) * (isActive ? 0.9 : 0.45)})`;
    ctx.fill();

    const capR = isMobile ? (isActive ? 15 : 13) : (isActive ? 19 : 16);
    if (isActive) {
      ctx.beginPath();
      ctx.arc(nx, ny, capR + 5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${node.accentRgb}, 0.14)`;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(nx, ny, capR, 0, Math.PI * 2);
    ctx.fillStyle = isActive ? '#FFFFFF' : 'rgba(255, 255, 255, 0.94)';
    ctx.fill();
    ctx.strokeStyle = isActive
      ? `rgba(${node.accentRgb}, 0.85)`
      : 'rgba(203, 218, 236, 0.95)';
    ctx.lineWidth = isActive ? 1.8 : 1.1;
    ctx.stroke();

    ctx.font = `700 ${isMobile ? 9 : 10}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isActive ? `rgb(${node.accentRgb})` : '#0F1B2D';
    ctx.fillText(node.label, nx, ny + 0.5);
  });

  return positions;
}

/** Crisp light frosted clinical telemetry pill with dashed leader line. */
function drawClinicalCallout(
  ctx: CanvasRenderingContext2D,
  pillX: number,
  pillY: number,
  targetX: number,
  targetY: number,
  title: string,
  sub: string,
  accentColor: string,
  alignRight = false,
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pillX, pillY);
  ctx.lineTo(targetX, targetY);
  ctx.strokeStyle = 'rgba(29, 95, 191, 0.30)';
  ctx.lineWidth = 1.1;
  ctx.setLineDash([3, 3]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(targetX, targetY, 4.5, 0, Math.PI * 2);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(targetX, targetY, 2, 0, Math.PI * 2);
  ctx.fillStyle = accentColor;
  ctx.fill();

  ctx.font = '700 10px ui-sans-serif, system-ui, sans-serif';
  const tw = Math.max(ctx.measureText(title).width, ctx.measureText(sub).width);
  const pw = Math.round(tw + 22);
  const ph = 34;
  const bx = alignRight ? pillX - pw : pillX;
  const by = pillY - ph / 2;

  ctx.shadowColor = 'rgba(15, 27, 45, 0.08)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.beginPath();
  ctx.roundRect(bx, by, pw, ph, 8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(203, 218, 236, 0.95)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(bx + 6, by + 7, 3, ph - 14, 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0F1B2D';
  ctx.fillText(title, bx + 14, by + 11.5);

  ctx.font = '600 9px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = '#475467';
  ctx.fillText(sub, bx + 14, by + 23.5);
  ctx.restore();
}

export function HeroClinicalCanvas({ activeApp, paused, labels }: HeroClinicalCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({
    px: 0.5,
    py: 0.45,
    tx: 0.5,
    ty: 0.45,
    activeApp,
    paused,
    labels,
  });

  stateRef.current.activeApp = activeApp;
  stateRef.current.paused = paused;
  stateRef.current.labels = labels;

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      stateRef.current.tx = e.clientX / Math.max(1, window.innerWidth);
      stateRef.current.ty = e.clientY / Math.max(1, window.innerHeight);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const logoImg = new Image();
    logoImg.src = '/icon.svg';
    let width = 0;
    let height = 0;
    let dialRingR = 0;
    let dialCenterY = 0;
    let dpr = 1;
    let raf = 0;
    let t = 4.2;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const probeRect = probeRef.current?.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(300, canvas.clientWidth || rect.width);
      height = Math.max(420, canvas.clientHeight || rect.height);
      const isMobile = width < 768;
      dialRingR = probeRect && probeRect.width > 0 ? probeRect.width : Math.min(width, height) * (isMobile ? 0.185 : 0.215);
      dialCenterY = probeRect && probeRect.height > 0 ? probeRect.height : height * (isMobile ? 0.345 : 0.365);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    if (probeRef.current) ro?.observe(probeRef.current);

    const draw = (time: number) => {
      const s = stateRef.current;
      s.px += (s.tx - s.px) * 0.05;
      s.py += (s.ty - s.py) * 0.05;

      const isMobile = width < 768;
      const focus = s.activeApp;
      const dx = (s.px - 0.5) * (isMobile ? 8 : 22);
      const dy = (s.py - 0.5) * (isMobile ? 6 : 16);

      const ringR = dialRingR;
      const center = {
        x: width * (isMobile ? 0.5 : 0.64) + dx * 0.45,
        y: dialCenterY + dy * 0.45,
      };

      ctx.save();
      ctx.scale(dpr, dpr);

      drawClinicalBackdrop(ctx, width, height, center.x, center.y);
      drawVitalsHorizon(ctx, width, center.y + (isMobile ? 4 : 0), time, isMobile, focus);

      if (!isMobile) {
        [
          { x: width * 0.14 - dx * 0.5, y: dialCenterY - ringR * 0.12 - dy * 0.4, r: 74 },
          { x: width * 0.9 - dx * 0.7, y: dialCenterY - ringR * 0.38 - dy * 0.5, r: 58 },
        ].forEach((lens) => {
          const g = ctx.createRadialGradient(lens.x, lens.y, 4, lens.x, lens.y, lens.r);
          g.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
          g.addColorStop(0.75, 'rgba(214, 230, 251, 0.28)');
          g.addColorStop(1, 'rgba(214, 230, 251, 0)');
          ctx.beginPath();
          ctx.arc(lens.x, lens.y, lens.r, 0, Math.PI * 2);
          ctx.fillStyle = g;
          ctx.fill();
        });
      }

      drawMedGuardShieldCore(ctx, center.x, center.y, ringR, time, focus, logoImg);
      const orbitPos = drawOrbitEcosystem(ctx, center.x, center.y, ringR, time, focus, isMobile);

      if (width >= 640) {
        drawClinicalCallout(
          ctx,
          center.x - ringR * 1.15,
          center.y - ringR * 0.66,
          center.x - ringR * 0.48,
          center.y - ringR * 0.32,
          s.labels.bedTag,
          s.labels.bedSub,
          '#1D5FBF',
          true,
        );
        drawClinicalCallout(
          ctx,
          orbitPos.ward.x + 38,
          orbitPos.ward.y - 26,
          orbitPos.ward.x + 21,
          orbitPos.ward.y - 10,
          s.labels.guardTag,
          s.labels.guardSub,
          '#B42318',
          false,
        );
        if (width >= 960) {
          drawClinicalCallout(
            ctx,
            orbitPos.profile.x - 36,
            orbitPos.profile.y + 34,
            orbitPos.profile.x - 19,
            orbitPos.profile.y + 13,
            s.labels.qrTag,
            s.labels.qrSub,
            '#067647',
            true,
          );
        }
      }

      ctx.restore();
    };

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!stateRef.current.paused && !reducedMotion) {
        t += dt;
      }
      draw(t);
      if (!reducedMotion) {
        raf = window.requestAnimationFrame(tick);
      }
    };

    draw(t);
    logoImg.onload = () => {
      if (reducedMotion) draw(t);
    };
    if (!reducedMotion) {
      raf = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, []);

  return (
    <>
      <div
        ref={probeRef}
        aria-hidden="true"
        className="hero-dial-probe pointer-events-none absolute top-0 left-0 opacity-0"
      />
      <canvas ref={canvasRef} aria-hidden="true" className="hero-canvas-parallax pointer-events-none absolute inset-0 h-full w-full" />
    </>
  );
}
