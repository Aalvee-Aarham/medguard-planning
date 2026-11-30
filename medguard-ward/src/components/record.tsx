// Shared pieces for the record, admission and discharge screens: filter chips, 24-hour medicine chart, bed floor, listening bars.
import { useEffect, useRef, type ReactNode } from 'react'
import { Check, Hand, Pill, Syringe, Wind, type LucideIcon } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../state/store'
import { doseGroup, medLine } from '../lib/clinical'
import { fmtTime, hm12 } from '../lib/format'
import type { Bed, Dose, MedOrder } from '../mock/types'
import { StatusChip } from './status'
import { cx, GrowLink } from './ui'

/** How a route is shown: plain words and an icon. SC, IV and IM are injections. */
export const ROUTE_LOOK: Record<string, [string, LucideIcon]> = {
  PO: ['By mouth', Pill],
  SC: ['Under the skin', Syringe],
  IV: ['Into a vein', Syringe],
  IM: ['Into a muscle', Syringe],
  Inhaled: ['Breathed in', Wind],
  Topical: ['On the skin', Hand],
}

/** One-of-many filter, as pills */
export function FilterChips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string; count?: number }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} className={cx('btn min-h-10 rounded-full border px-4 text-small font-semibold', value === o.value ? 'border-primary-600 bg-primary-600 text-white' : 'border-border-input bg-surface text-ink-700 hover:bg-primary-50')}>
          {o.label}
          {o.count != null && <span className="ml-2 tabular">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

const HOUR = 3600000

/** W15: today on one line per medicine. Part of the dose list, so nothing here moves. */
export function MarChart({ orders, doses, onGive }: { orders: MedOrder[]; doses: Dose[]; onGive?: (id: string) => void }) {
  const t = useT()
  const { now } = useApp()
  const start = new Date(now).setHours(0, 0, 0, 0)
  const box = useRef<HTMLElement>(null)
  // on a narrow screen the chart opens at the time now, not at midnight
  useEffect(() => {
    const el = box.current
    const line = el?.querySelector('[data-now]')
    if (el && line) el.scrollLeft += line.getBoundingClientRect().left - el.getBoundingClientRect().left - el.clientWidth * 0.65
  }, [])
  const pct = (at: number) => ((at - start) / (24 * HOUR)) * 100
  const rows = orders
    .filter((o) => o.status !== 'rejected')
    .map((o) => {
      const marks = doses
        .filter((d) => d.orderId === o.id)
        .map((d) => ({ d, at: new Date(d.status === 'due' || !d.at ? d.due : d.at).getTime() }))
        .filter((m) => m.at >= start && m.at < start + 24 * HOUR)
        .sort((a, b) => a.at - b.at)
      // doses closer than 4 hours would cover each other: put the later one on a second line
      const ends: number[] = []
      const placed = marks.map((m) => {
        let lane = ends.findIndex((end) => m.at - end >= 4 * HOUR)
        if (lane < 0) lane = ends.length
        ends[lane] = m.at
        return { ...m, lane }
      })
      return { o, marks: placed, lanes: Math.max(1, ends.length) }
    })
    .filter((r) => r.o.status !== 'stopped' || r.marks.length)
  if (!rows.length) return null
  const state = (d: Dose): string => {
    if (d.status !== 'due') return d.status
    const g = doseGroup(d, now)
    return g === 'overdue' ? 'overdue' : g === 'now' ? 'due' : 'next'
  }
  const cols = 'grid grid-cols-[calc(150px*var(--ts,1))_minmax(0,1fr)] lg:grid-cols-[calc(200px*var(--ts,1))_minmax(0,1fr)]'
  return (
    <section ref={box} aria-label={t('Today’s medicine chart')} className="mt-3 overflow-x-auto rounded-card border border-border-subtle bg-surface">
      <div className="min-w-[860px] pr-4 pb-2">
        <div className={cols} aria-hidden>
          <span className="sticky left-0 z-10 bg-surface" />
          <div className="relative mx-12 h-8">
            {[0, 6, 12, 18, 24].map((h) => (
              <span key={h} className="absolute top-2 -translate-x-1/2 text-caption whitespace-nowrap text-ink-500 tabular" style={{ left: `${(h / 24) * 100}%` }}>
                {hm12(h % 24, 0).replace(':00', '')}
              </span>
            ))}
          </div>
        </div>
        <ul>
          {rows.map(({ o, marks, lanes }) => (
            <li key={o.id} className={cx(cols, 'border-t border-border-subtle')}>
              <p className="sticky left-0 z-10 flex flex-col justify-center border-r border-border-subtle bg-surface py-2 pr-3 pl-4 text-small font-semibold tabular">
                {medLine(o)}
                {o.freq === 'prn' && <span className="block text-caption text-ink-700">{t('As needed')}</span>}
              </p>
              <div className="relative mx-12" style={{ height: lanes * 52 + 8 }}>
                <span aria-hidden data-now className="absolute inset-y-0 w-0.5 bg-primary-600" style={{ left: `${pct(now)}%` }} />
                {o.status === 'awaiting' && (
                  <p className="absolute inset-x-0 top-2 flex min-h-10 items-center justify-center gap-2 rounded-control border border-dashed border-approval-border bg-approval-bg text-caption font-semibold text-approval-text">
                    <StatusChip status="awaiting" />
                    {t('Not on the dose list')}
                  </p>
                )}
                {marks.map(({ d, at, lane }) => {
                  const body = (
                    <>
                      <StatusChip status={state(d)} />
                      <span className="text-caption text-ink-700 tabular">{fmtTime(new Date(at))}</span>
                    </>
                  )
                  const cls = 'absolute flex -translate-x-1/2 flex-col items-center gap-0.5 whitespace-nowrap'
                  const style = { left: `${pct(at)}%`, top: lane * 52 + 6 }
                  return d.status === 'due' && onGive ? (
                    <button key={d.id} type="button" onClick={() => onGive(d.id)} aria-label={`${t('Give')} ${medLine(o)}, ${fmtTime(new Date(at))}`} className={cx(cls, 'rounded-control')} style={style}>
                      {body}
                    </button>
                  ) : (
                    <span key={d.id} className={cls} style={style}>
                      {body}
                    </span>
                  )
                })}
              </div>
            </li>
          ))}
        </ul>
        <p className="sticky left-0 w-max pt-2 pl-4 text-caption text-ink-700">{t('The blue line is the time now.')}</p>
      </div>
    </section>
  )
}

export interface FloorTile {
  /** main line, usually the patient's name */
  name: ReactNode
  note?: ReactNode
  tone?: 'mine' | 'calm' | 'empty' | 'ready' | 'warn' | 'off'
  to?: string
  onClick?: () => void
  selected?: boolean
  disabled?: boolean
}

const FLOOR: Record<NonNullable<FloorTile['tone']>, string> = {
  mine: 'border-primary-600 bg-primary-50',
  calm: 'border-border-input bg-surface',
  empty: 'border-dashed border-border-input bg-page',
  ready: 'border-dashed border-success-text bg-success-bg',
  warn: 'border-warning-border bg-warning-bg',
  off: 'border-border-subtle bg-neutral-bg',
}

/** Beds in two facing rows with the nurse station between them (the same arrangement as the Home bed map). Static. */
export function BedFloor({ beds, tile }: { beds: Bed[]; tile: (b: Bed) => FloorTile }) {
  const t = useT()
  const sorted = [...beds].sort((a, b) => a.number - b.number)
  return (
    <ul className="grid auto-rows-[minmax(64px,auto)] grid-cols-[minmax(0,1fr)_2.25rem_minmax(0,1fr)] gap-2">
      <li aria-hidden className="col-start-2 grid place-items-center rounded-control bg-primary-50" style={{ gridRow: `1 / span ${Math.max(1, Math.ceil(sorted.length / 2))}` }}>
        <span className="rotate-180 py-2 text-caption font-semibold tracking-wide text-primary-700 [writing-mode:vertical-rl]">{t('Nurse station')}</span>
      </li>
      {sorted.map((b, i) => {
        const x = tile(b)
        const cls = cx('flex size-full items-center gap-2 rounded-control border px-2 py-2 text-left', FLOOR[x.tone ?? 'calm'], x.selected && 'border-2 !border-solid !border-primary-600 ring-2 ring-primary-100')
        const body = (
          <>
            <span className="w-7 shrink-0 text-center text-h3 font-bold tabular">{b.number}</span>
            <span className="flex min-w-0 flex-1 flex-col items-start">
              <span className="line-clamp-2 text-small font-semibold">{x.name}</span>
              {x.note && <span className="text-caption font-semibold text-ink-700">{x.note}</span>}
            </span>
          </>
        )
        return (
          <li key={b.id} style={{ gridColumn: i % 2 ? 3 : 1, gridRow: Math.floor(i / 2) + 1 }}>
            {x.to ? (
              <GrowLink to={x.to} className={cx(cls, 'card-link')}>
                {body}
              </GrowLink>
            ) : x.onClick || x.disabled ? (
              <button type="button" onClick={x.onClick} disabled={x.disabled} aria-pressed={x.selected} className={cx(cls, !x.disabled && 'btn')}>
                {body}
              </button>
            ) : (
              <div className={cls}>{body}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Numbered steps; finished ones get a tick */
export function StepTicks({ label, steps, step }: { label: string; steps: string[]; step: number }) {
  const t = useT()
  const list = useRef<HTMLOListElement>(null)
  // on a phone the row scrolls: keep the current step in view
  useEffect(() => {
    const row = list.current
    const now = row?.querySelector<HTMLElement>('[aria-current]')
    if (row && now) row.scrollLeft = now.offsetLeft - row.offsetLeft - (row.clientWidth - now.offsetWidth) / 2
  }, [step])
  return (
    <ol ref={list} aria-label={label} className="no-scrollbar mb-4 flex gap-1 overflow-x-auto">
      {steps.map((name, i) => (
        <li key={name} aria-current={i === step ? 'step' : undefined} className={cx('flex min-w-[88px] flex-1 flex-col gap-1 text-caption font-semibold', i <= step ? 'text-primary-700' : 'text-ink-500')}>
          <span className={cx('h-1.5 rounded-full', i < step ? 'bg-success-text' : i === step ? 'bg-primary-600' : 'bg-border-subtle')} />
          <span className="flex items-center gap-1">
            {i < step ? <Check className="size-3.5 text-success-text" strokeWidth={3} aria-label={t('Done')} /> : <span>{i + 1}.</span>}
            {t(name)}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** A labelled progress bar; the words carry the number, so colour is never the only sign */
export function Meter({ label, value, max, right, tone = 'bg-primary-600' }: { label: ReactNode; value: number; max: number; right?: ReactNode; tone?: string }) {
  return (
    <div>
      <p className="flex justify-between gap-3 text-small font-semibold">
        <span>{label}</span>
        <span className="tabular">{right ?? `${value} / ${max}`}</span>
      </p>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={typeof label === 'string' ? label : undefined} className="mt-1 h-2 overflow-hidden rounded-full bg-border-subtle">
        <div className={cx('h-full rounded-full', tone)} style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
      </div>
    </div>
  )
}

/** Shown while the microphone is on. A sign that it is listening, not a reading of the sound. */
export function Listening() {
  const t = useT()
  return (
    <div role="status" className="flex items-center gap-3 text-body font-semibold text-primary-700">
      <span aria-hidden className="listening flex h-10 items-center gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} className="block h-full w-1.5 rounded-full bg-primary-600" style={{ animationDelay: `${i * 0.12}s` }} />
        ))}
      </span>
      {t('Listening')}
    </div>
  )
}
