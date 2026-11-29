// Calm motion (AI_LOG D4). Never used on Give dose, the fall alarm, the allergy strip or confirm dialogs.
// Everything rests under prefers-reduced-motion.
import { useEffect, useRef, type ReactNode } from 'react'
import { gsap, MOTION_OK, ScrollTrigger, useGSAP, prefersReduced } from '../lib/motion'
import { cx } from './ui'

/** Generative particle field: slow drifting dots joined by faint lines. Splash and sign-in only. */
export function ParticleField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    let w = 0
    let h = 0
    let raf = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const pts: { x: number; y: number; vx: number; vy: number; r: number }[] = []
    const pointer = { x: -999, y: -999 }
    const resize = () => {
      w = c.clientWidth
      h = c.clientHeight
      c.width = w * dpr
      c.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.round(Math.min(70, (w * h) / 14000))
      pts.length = 0
      for (let i = 0; i < n; i++) pts.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25, r: 1.2 + Math.random() * 1.8 })
    }
    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      for (const p of pts) {
        // gentle pull away from the pointer
        const dx = p.x - pointer.x
        const dy = p.y - pointer.y
        const d2 = dx * dx + dy * dy
        if (d2 < 9000) {
          p.vx += (dx / Math.sqrt(d2 + 1)) * 0.02
          p.vy += (dy / Math.sqrt(d2 + 1)) * 0.02
        }
        p.vx *= 0.995
        p.vy *= 0.995
        p.x = (p.x + p.vx + w) % w
        p.y = (p.y + p.vy + h) % h
      }
      for (let i = 0; i < pts.length; i++)
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i]
          const b = pts[j]
          const d = Math.hypot(a.x - b.x, a.y - b.y)
          if (d < 110) {
            ctx.strokeStyle = `rgba(29,95,191,${0.14 * (1 - d / 110)})`
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }
      for (const p of pts) {
        ctx.fillStyle = 'rgba(29,95,191,0.35)'
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    const loop = () => {
      draw()
      raf = requestAnimationFrame(loop)
    }
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect()
      pointer.x = e.clientX - r.left
      pointer.y = e.clientY - r.top
    }
    const vis = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden && !prefersReduced()) loop()
    }
    resize()
    draw()
    vis()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('visibilitychange', vis)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', move)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [])
  return <canvas ref={ref} aria-hidden className={cx('pointer-events-none absolute inset-0 size-full', className)} />
}

/** Animate on scroll: children marked [data-reveal] rise in as they enter, in small batches */
export function Reveal({ children, className, as: Tag = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'ul' | 'section' }) {
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const items = gsap.utils.toArray<HTMLElement>('[data-reveal]', ref.current)
        gsap.set(items, { opacity: 0, y: 14 })
        ScrollTrigger.batch(items, { start: 'top 95%', once: true, onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, duration: 0.25, stagger: 0.04, overwrite: true }) })
      })
      return () => mm.revert()
    },
    { scope: ref },
  )
  return (
    <Tag ref={ref as never} className={className}>
      {children}
    </Tag>
  )
}

/** Kinetic typography: words rise and settle once. Splash and section heroes only. */
export function KineticTitle({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.from('[data-word]', { yPercent: 110, opacity: 0, rotateX: -50, duration: 0.5, stagger: 0.07, ease: 'power3.out' })
      })
      return () => mm.revert()
    },
    { scope: ref },
  )
  return (
    <h1 ref={ref} className={className} aria-label={text} style={{ perspective: 600 }}>
      {text.split(' ').map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-1 align-bottom">
          <span data-word className="inline-block">
            {w}
            {' '}
          </span>
        </span>
      ))}
    </h1>
  )
}

/** 3D hover tilt for cards on pointer devices (PC). Sets --rx/--ry used by the .tilt class. */
export function useTilt<T extends HTMLElement>(max = 5) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || prefersReduced() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 2 * max}deg`)
      el.style.setProperty('--rx', `${-((e.clientY - r.top) / r.height - 0.5) * 2 * max}deg`)
      el.style.setProperty('--gx', `${((e.clientX - r.left) / r.width) * 100}%`)
      el.style.setProperty('--gy', `${((e.clientY - r.top) / r.height) * 100}%`)
    }
    const leave = () => {
      el.style.setProperty('--rx', '0deg')
      el.style.setProperty('--ry', '0deg')
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [max])
  return ref
}
