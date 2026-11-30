import type { MouseEvent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, useGSAP)
gsap.defaults({ ease: 'power2.out', duration: 0.2 })

export { gsap, ScrollTrigger, useGSAP }

export const REDUCE = '(prefers-reduced-motion: reduce)'
export const MOTION_OK = '(prefers-reduced-motion: no-preference)'

export const prefersReduced = () => typeof window !== 'undefined' && window.matchMedia(REDUCE).matches

/**
 * Open a patient so the tapped tile grows into the patient header: the nurse sees that the right person opened.
 * Only the identity row moves (never the allergy strip). Plain navigation without the browser API, with reduced motion,
 * or for new-tab clicks.
 */
export function growTo(e: MouseEvent, go: () => void) {
  if (!document.startViewTransition || prefersReduced() || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  const tile = e.currentTarget as HTMLElement
  const root = document.documentElement
  tile.style.viewTransitionName = 'patient-hero'
  const move = document.startViewTransition(async () => {
    tile.style.viewTransitionName = '' // two elements with one name would cancel the transition
    root.classList.add('growing')
    go()
    // the router renders a moment later: wait for the header (about 300 ms at most) before the "after" picture is taken
    for (let i = 0; i < 20 && !document.querySelector('[data-hero]'); i++) await new Promise((r) => setTimeout(r, 16))
  })
  move.finished.finally(() => root.classList.remove('growing'))
}
