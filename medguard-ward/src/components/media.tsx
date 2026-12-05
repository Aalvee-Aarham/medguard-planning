// Mock media: prescription "photos" (W22, W28, W34), camera feed (W23, W42), vitals chart (W16), speech (W40, W45).
import { useCallback, useEffect, useRef, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Circle } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../state/store'
import { fmtTime } from '../lib/format'
import { vitalDef, type VitalKey } from '../lib/clinical'
import type { Vital } from '../mock/types'
import { cx } from './ui'

/** The photographed original: handwriting on lined paper. Text lives in data, not in an image (rule 12). */
export function Paper({ lines, label, className, hi, pickable, onPick }: { lines: string[]; label?: string; className?: string; hi?: number; pickable?: number[]; onPick?: (line: number) => void }) {
  const t = useT()
  return (
    <figure className={cx('paper relative overflow-hidden rounded-card border border-border-subtle p-4 shadow-bar', className)} aria-label={label ?? t('Original photo')}>
      <div className="-rotate-1 space-y-1" style={{ fontFamily: '"Segoe Print","Bradley Hand","Comic Sans MS",cursive', color: '#23376b' }}>
        {lines.map((l, i) => {
          const cls = cx('block w-full rounded px-1 text-left text-body leading-7', i === 0 && 'font-bold', i === hi && 'bg-warning-bg ring-2 ring-warning-border')
          return onPick && pickable?.includes(i) ? (
            <button key={i} type="button" aria-pressed={i === hi} onClick={() => onPick(i)} className={cx(cls, 'underline decoration-warning-border decoration-dotted underline-offset-4')} style={{ fontFamily: 'inherit' }}>
              {l}
            </button>
          ) : (
            <p key={i} className={cls}>
              {l}
            </p>
          )
        })}
      </div>
      {label && <figcaption className="mt-3 text-caption text-ink-700">{label}</figcaption>}
    </figure>
  )
}

/**
 * Mock camera feed: a static ward drawing with a box per bed showing the bed ID only.
 * Faces are blurred with a CSS backdrop blur over each head (rule 4: camera view shows ID only).
 */
export function CameraView({ camera, from, to, focus, snapshot, tone = 'dark', mine }: { camera: string; from: number; to: number; focus?: number; snapshot?: boolean; tone?: 'dark' | 'alarm'; mine?: number[] }) {
  const t = useT()
  const { now } = useApp()
  const beds = Array.from({ length: to - from + 1 }, (_, i) => from + i)
  const w = 100 / beds.length
  return (
    <div className={cx('relative aspect-[16/9] w-full overflow-hidden rounded-card', tone === 'alarm' ? 'ring-2 ring-white' : '')} style={{ background: '#2a3442' }} role="img" aria-label={t('Camera {cam}, beds {from} to {to}. Faces blurred.', { cam: camera, from, to })}>
      <svg viewBox="0 0 400 225" className="absolute inset-0 size-full" aria-hidden>
        <rect x="0" y="0" width="400" height="90" fill="#3a4656" />
        <rect x="0" y="90" width="400" height="135" fill="#4a5566" />
        {beds.map((b, i) => {
          const x = i * (400 / beds.length) + 8
          const bw = 400 / beds.length - 16
          return (
            <g key={b}>
              <rect x={x} y="110" width={bw} height="80" rx="6" fill="#8d99aa" />
              <rect x={x + 4} y="114" width={bw - 8} height="22" rx="4" fill="#c7cfd9" />
              <ellipse cx={x + bw / 2} cy="126" rx="12" ry="10" fill="#b08968" />
              <rect x={x + 8} y="138" width={bw - 16} height="44" rx="4" fill="#6c7a8d" />
            </g>
          )
        })}
      </svg>
      {beds.map((b, i) => (
        <div key={b}>
          {/* face blur region over each head */}
          <span className="face-blur absolute rounded-full" style={{ left: `${i * w + w / 2 - 5}%`, top: '48%', width: '10%', height: '16%' }} aria-hidden />
          <span
            className={cx('absolute rounded-control border-2', focus === b ? 'border-warning-border' : mine?.includes(b) ? 'border-primary-100' : 'border-white/70')}
            style={{ left: `${i * w + 1.5}%`, top: '45%', width: `${w - 3}%`, height: '43%' }}
            aria-hidden
          >
            <span className={cx('absolute -top-3 left-1 rounded px-1.5 text-caption font-bold tabular', focus === b ? 'bg-warning-border text-ink-900' : mine?.includes(b) ? 'bg-primary-600 text-white' : 'bg-white text-ink-900')}>
              {t('Bed {n}', { n: b })}
            </span>
          </span>
        </div>
      ))}
      <div className="absolute top-2 left-2 flex items-center gap-2 rounded bg-ink-900/60 px-2 py-1 text-caption font-semibold text-white tabular">
        {!snapshot && <Circle className="size-2.5 fill-danger-border text-danger-border" aria-hidden />}
        {snapshot ? t('Snapshot') : t('Live')} · {camera} · {fmtTime(new Date(now))}
      </div>
    </div>
  )
}

/** Line chart: normal range as a primary-50 band, out-of-range points red with the value beside them */
export function VitalsChart({ vitals, keys, height = 180 }: { vitals: Vital[]; keys: VitalKey[]; height?: number }) {
  const t = useT()
  const data = [...vitals].sort((a, b) => a.at.localeCompare(b.at)).map((v) => ({ ...v, x: fmtTime(v.at) }))
  const defs = keys.map(vitalDef)
  const vals = data.flatMap((d) => keys.map((k) => d[k]).filter((x): x is number => x != null))
  const lo = Math.min(...vals, ...defs.map((d) => d.lo))
  const hi = Math.max(...vals, ...defs.map((d) => d.hi))
  const pad = (hi - lo) * 0.15 || 1
  const colors = ['var(--color-primary-600)', 'var(--color-primary-700)']
  return (
    <div className="draw" style={{ height }} role="img" aria-label={`${defs.map((d) => t(d.label)).join(', ')}: ${data.map((d) => keys.map((k) => d[k]).join('/')).join(', ')}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 20, right: 40, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--color-border-subtle)" vertical={false} />
          {defs.map((d) => (
            <ReferenceArea key={d.key} y1={d.lo} y2={d.hi} fill="var(--color-primary-50)" fillOpacity={1} stroke="none" ifOverflow="extendDomain" />
          ))}
          <XAxis dataKey="x" tick={{ fontSize: 14, fill: 'var(--color-ink-700)' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis domain={[Math.floor(lo - pad), Math.ceil(hi + pad)]} allowDecimals={false}tick={{ fontSize: 14, fill: 'var(--color-ink-700)' }} tickLine={false} axisLine={false} width={48} />
          <Tooltip formatter={(v, n) => [`${v} ${defs[0].unit}`, t(vitalDef(n as VitalKey).label)]} />
          {defs.map((d, i) => (
            <Line
              key={d.key}
              dataKey={d.key}
              stroke={colors[i]}
              strokeWidth={2}
              isAnimationActive={false}
              dot={(props: { cx?: number; cy?: number; value?: number; index?: number }) => {
                const bad = props.value != null && (props.value < d.lo || props.value > d.hi)
                return (
                  <g key={`${d.key}-${props.index}`}>
                    <circle cx={props.cx} cy={props.cy} r={bad ? 5 : 3.5} fill={bad ? 'var(--color-danger-text)' : colors[i]} stroke="#fff" strokeWidth={1.5} />
                    {bad && (
                      <text x={(props.cx ?? 0) + 7} y={(props.cy ?? 0) - 7} fontSize={13} fontWeight={600} fill="var(--color-danger-text)">
                        {props.value}
                      </text>
                    )}
                  </g>
                )
              }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

// ---- Web Speech API (bn-BD or en-US). Falls back to typing when missing or blocked. ----
type Rec = { lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null }

export function useSpeech(onText: (text: string) => void) {
  const { s } = useApp()
  const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }
  const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition
  const [listening, setListening] = useState(false)
  const [denied, setDenied] = useState(false)
  const rec = useRef<Rec | null>(null)
  const cb = useRef(onText)
  cb.current = onText
  const start = useCallback(() => {
    if (s.dev.denyPermission) return setDenied(true)
    if (!Ctor) return
    const r = new Ctor()
    r.lang = s.settings.lang === 'bn' ? 'bn-BD' : 'en-US'
    r.interimResults = false
    r.continuous = false
    r.onresult = (e) => cb.current(Array.from(e.results).map((x) => x[0].transcript).join(' '))
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setDenied(true)
      setListening(false)
    }
    r.onend = () => setListening(false)
    rec.current = r
    setDenied(false)
    setListening(true)
    r.start()
  }, [Ctor, s.dev.denyPermission, s.settings.lang])
  const stop = useCallback(() => rec.current?.stop(), [])
  useEffect(() => () => rec.current?.stop(), [])
  return { supported: !!Ctor, listening, denied: denied || s.dev.denyPermission, start, stop }
}
