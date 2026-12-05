import { useEffect, useRef, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ChevronDown } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { bedNoOf, orderOf, patientById } from '../../state/select'
import { doseGroup, shiftProgress } from '../../lib/clinical'
import { fmtTime, hm12 } from '../../lib/format'
import { gsap, useGSAP, MOTION_OK } from '../../lib/motion'
import { useOpenSheet } from '../../components/DoseRow'
import { cx } from '../../components/ui'
import type { Dose, Patient } from '../../mock/types'

/** One heartbeat, repeated across the band. Drawn in a 1200 x 120 box. */
const ECG = (() => {
  let d = 'M0,70'
  for (let x = 0; x < 1200; x += 300)
    d += ` L${x + 120},70 L${x + 135},62 L${x + 150},70 L${x + 165},70 L${x + 175},84 L${x + 190},18 L${x + 205},100 L${x + 218},70 L${x + 245},70 L${x + 262},58 L${x + 282},70 L${x + 300},70`
  return d
})()

/**
 * Home band (Ward: depth and decorative motion allowed, user 2026-11-30). Colour drifts behind a dot grid,
 * a heartbeat sweeps the line, a glow follows the pointer, the greeting rises word by word.
 * `children` (status line, dose timeline) never animate. Phone: the greeting stays for screen readers only,
 * so the Overdue doses and their Give buttons stay above the fold.
 */
export function HomeHero({ hello, name, sub, children }: { hello: string; name: string; sub: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !window.matchMedia('(hover: hover)').matches) return
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      el.style.setProperty('--hx', `${e.clientX - r.left}px`)
      el.style.setProperty('--hy', `${e.clientY - r.top}px`)
    }
    el.addEventListener('pointermove', move)
    return () => el.removeEventListener('pointermove', move)
  }, [])

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .from('[data-word]', { yPercent: 110, duration: 0.7, stagger: 0.06 })
          .from('[data-hero-fade]', { opacity: 0, y: 10, duration: 0.5 }, '-=0.45')
        gsap.to('[data-depth]', {
          y: (_i, el) => -40 * Number((el as HTMLElement).dataset.depth),
          ease: 'none',
          scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true },
        })
      })
      return () => mm.revert()
    },
    { scope: ref },
  )

  const words = `${hello},`.split(' ')
  return (
    <div ref={ref} className="hero-aurora relative overflow-hidden border-b border-border-subtle">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div data-depth="0.5" className="absolute -top-24 right-[8%] size-[420px]">
          <span className="blob blob-a inset-0" />
        </div>
        <div data-depth="1.1" className="absolute top-10 right-[34%] size-[300px]">
          <span className="blob blob-b inset-0" />
        </div>
        <div data-depth="0.8" className="absolute -bottom-32 -left-20 size-[380px]">
          <span className="blob blob-c inset-0" />
        </div>
        <div className="hero-grid absolute inset-0" />
        <svg className="absolute inset-x-0 bottom-2 hidden h-24 w-full md:block" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path d={ECG} fill="none" stroke="var(--color-primary-100)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <path d={ECG} pathLength={1} className="ecg-sweep" fill="none" stroke="var(--color-primary-600)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.5" />
        </svg>
        <div className="hero-glow absolute inset-0" />
      </div>

      <div className="relative mx-auto flex max-w-[1240px] flex-col gap-3 px-4 py-3 md:gap-4 md:px-6 md:py-6 lg:px-8 lg:py-8">
        <h1 className="sr-only md:not-sr-only text-display font-bold tracking-tight lg:text-[calc(40px*var(--ts))] lg:leading-[1.15]">
          {words.map((w, i) => (
            <span key={i} className="inline-block overflow-hidden pb-1 align-bottom">
              <span data-word className="inline-block">
                {w}&nbsp;
              </span>
            </span>
          ))}
          <span className="inline-block overflow-hidden pb-1 align-bottom">
            <span data-word className="inline-block bg-linear-to-r from-night via-primary-600 to-success-text bg-clip-text text-transparent">
              {name}
            </span>
          </span>
        </h1>
        <p data-hero-fade className="-mt-3 hidden text-body text-ink-700 md:block">
          {sub}
        </p>
        {children}
      </div>
    </div>
  )
}

type Kind = 'given' | 'overdue' | 'now' | 'next' | 'skip'
const PIN: Record<Kind, string> = {
  given: 'size-[18px] bg-success-text text-white',
  overdue: 'size-[18px] bg-danger-text text-white',
  now: 'size-[18px] border-[3px] border-warning-text bg-surface',
  next: 'size-3.5 border-2 border-ink-500 bg-surface',
  skip: 'size-3.5 bg-ink-500',
}
const kindOf = (d: Dose, now: number): Kind => {
  if (d.status === 'given' || d.status === 'late') return 'given'
  if (d.status !== 'due') return 'skip'
  const g = doseGroup(d, now)
  return g === 'overdue' ? 'overdue' : g === 'now' ? 'now' : 'next'
}

/**
 * Every dose of this shift on one line (Flighty-style), with a "now" marker. Tap a pin to give it.
 * Pins that land within ~2% of each other and share a status merge into one with a count.
 */
export function ShiftStrip({ patients }: { patients: Patient[] }) {
  const t = useT()
  const { s, now, can } = useApp()
  const open = useOpenSheet()
  const nav = useNavigate()
  const { start, end } = shiftProgress(new Date(now))
  const a = start.getTime()
  const len = end.getTime() - a
  const ids = new Set(patients.map((p) => p.id))
  const doses = s.doses
    .filter((d) => ids.has(d.patientId))
    .filter((d) => {
      const x = new Date(d.due).getTime()
      return x >= a && x <= a + len
    })
    .sort((x, y) => x.due.localeCompare(y.due))
  if (!doses.length) return null

  const groups = new Map<string, { kind: Kind; x: number; list: Dose[] }>()
  for (const d of doses) {
    const kind = kindOf(d, now)
    const x = ((new Date(d.due).getTime() - a) / len) * 100
    const key = `${Math.round(x / 2)}-${kind}`
    const g = groups.get(key)
    if (g) g.list.push(d)
    else groups.set(key, { kind, x, list: [d] })
  }
  const stack = new Map<number, number>()
  const pins = [...groups.values()].map((g) => {
    const slot = Math.round(g.x / 2)
    const k = stack.get(slot) ?? 0
    stack.set(slot, k + 1)
    return { ...g, k: Math.min(k, 2) }
  })

  const count = (k: Kind) => doses.filter((d) => kindOf(d, now) === k).length
  const nowPct = Math.min(100, Math.max(0, ((now - a) / len) * 100))
  const step = len > 6 * 3600000 ? 2 : 1
  const ticks = Array.from({ length: Math.round(len / 3600000 / step) + 1 }, (_, i) => {
    const d = new Date(a + i * step * 3600000)
    return { pct: (i * step * 3600000 * 100) / len, label: hm12(d.getHours(), 0).replace(':00', '') }
  })
  const byHour = new Map<number, number>()
  for (const d of doses) {
    const h = new Date(d.due).getHours()
    byHour.set(h, (byHour.get(h) ?? 0) + 1)
  }
  const [busyH, busyN] = [...byHour.entries()].sort((x, y) => y[1] - x[1])[0]

  const label = (g: (typeof pins)[number]) => {
    const d = g.list[0]
    const p = patientById(s, d.patientId)
    const what = g.list.length > 1 ? t('{n} doses', { n: g.list.length }) : `${orderOf(s, d)?.drug ?? ''}, ${t('Bed {n}', { n: bedNoOf(s, p) })}`
    const state = { given: t('Given'), overdue: t('Overdue'), now: t('Due now'), next: t('Next'), skip: t('Not given') }[g.kind]
    return `${fmtTime(d.due)}, ${what}, ${state}`
  }
  const tap = (g: (typeof pins)[number]) => {
    const due = g.list.find((d) => d.status === 'due')
    if (due && can('giveDose')) open(`/doses/${due.id}`)
    else nav(`/patients/${g.list[0].patientId}`)
  }

  // jumps to that group in the dose checklist below; instant, so Give never moves under a finger
  const jump = (k: Kind) => {
    const el = document.getElementById(`g-${k}`)
    el?.scrollIntoView({ block: 'start' })
    el?.focus({ preventScroll: true })
  }

  const chips: [Kind, string, string, string][] = [
    ['given', t('{n} given', { n: count('given') }), 'bg-success-bg text-success-text', 'bg-success-text'],
    ['overdue', t('{n} overdue', { n: count('overdue') }), 'bg-danger-bg text-danger-text', 'bg-danger-text'],
    ['now', t('{n} due now', { n: count('now') }), 'bg-warning-bg text-warning-text', 'border-2 border-warning-text'],
    ['next', t('{n} to come', { n: count('next') }), 'bg-neutral-bg text-neutral-text', 'border-2 border-ink-500'],
  ]

  return (
    <section aria-labelledby="strip-title" className="glass depth rounded-card border px-4 pt-3 pb-2 lg:px-6 lg:pt-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="strip-title" className="text-body font-semibold">
          {t('Your doses this shift')} <span className="font-normal text-ink-700 tabular">· {fmtTime(start)} – {fmtTime(end)}</span>
        </h2>
        <ul aria-label={t('Dose counts')} className="flex flex-wrap gap-1.5 text-caption font-semibold tabular sm:gap-2">
          {chips
            .filter(([k]) => count(k) > 0)
            .map(([k, text, cls, dot]) => {
              const pill = cx('flex items-center gap-1.5 rounded-full px-2.5', cls)
              const body = (
                <>
                  <span aria-hidden className={cx('size-2 rounded-full', dot)} />
                  {text}
                </>
              )
              // given doses have no list on Home, so that count is not a button
              return (
                <li key={k} className="flex items-center">
                  {k === 'given' ? (
                    <span className={cx(pill, 'py-0.5')}>{body}</span>
                  ) : (
                    <button type="button" onClick={() => jump(k)} className={cx(pill, 'min-h-12 lg:min-h-10')}>
                      {body}
                      <ChevronDown className="hidden size-4 sm:block" aria-hidden />
                    </button>
                  )}
                </li>
              )
            })}
        </ul>
      </div>
      <div className="relative mt-2 h-[88px]">
        <div aria-hidden className="absolute top-[42px] left-0 h-5 rounded-l-full bg-primary-50" style={{ width: `${nowPct}%` }} />
        <div aria-hidden className="absolute inset-x-0 top-[51px] h-0.5 bg-border-subtle" />
        {ticks.map((tk) => (
          <span key={tk.pct} aria-hidden className="absolute top-16 flex -translate-x-1/2 flex-col items-center gap-0.5 text-caption whitespace-nowrap text-ink-500" style={{ left: `${tk.pct}%` }}>
            <span className="h-1.5 w-px bg-border-input" />
            {tk.label}
          </span>
        ))}
        <div aria-hidden className="absolute top-5 -ml-px h-[46px] w-0.5 bg-primary-600" style={{ left: `${nowPct}%` }} />
        <span className="absolute top-0 -translate-x-1/2 rounded-full bg-primary-600 px-2 text-caption font-semibold whitespace-nowrap text-white tabular" style={{ left: `${nowPct}%` }}>
          {t('Now {time}', { time: fmtTime(new Date(now)) })}
        </span>
        {pins.map((g, i) => (
          <button
            key={i}
            type="button"
            onClick={() => tap(g)}
            aria-label={label(g)}
            title={label(g)}
            className={cx('absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full transition-transform hover:scale-125 focus-visible:scale-125', PIN[g.kind])}
            style={{ left: `${g.x}%`, top: 52 - g.k * 18 }}
          >
            {g.kind === 'given' && <Check className="size-2.5" strokeWidth={4} aria-hidden />}
            {g.kind === 'overdue' && (
              <span aria-hidden className="text-[11px] leading-none font-bold">
                !
              </span>
            )}
            {g.list.length > 1 && (
              <span aria-hidden className="absolute -top-2 -right-2.5 min-w-4 rounded-full bg-ink-900 px-1 text-[10px] leading-4 font-bold text-white tabular">
                {g.list.length}
              </span>
            )}
          </button>
        ))}
      </div>
      {busyN >= 3 && (
        <p className="hidden text-caption text-ink-700 sm:block">
          {t('Busiest hour: {from} – {to}, {n} doses', { from: hm12(busyH, 0), to: hm12((busyH + 1) % 24, 0), n: busyN })}
        </p>
      )}
    </section>
  )
}
