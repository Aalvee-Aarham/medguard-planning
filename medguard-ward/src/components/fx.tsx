// Calm motion (AI_LOG D4). Never used on Give dose, the fall alarm, the allergy strip or confirm dialogs.
// Everything rests under prefers-reduced-motion.
import { useRef, type ReactNode } from 'react'
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from '../lib/motion'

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
