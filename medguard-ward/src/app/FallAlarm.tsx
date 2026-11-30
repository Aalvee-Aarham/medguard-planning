import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Siren, Video, VolumeX, Volume2 } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../state/store'
import { activeFall, bedById, cameraFor, nameOf, patientById } from '../state/select'
import { ESCALATE_MS, iAmGoing } from '../state/actions'
import { countdown, fmtTime } from '../lib/format'
import { beep, vibrate } from '../lib/sound'
import { CameraView } from '../components/media'
import { cx } from '../components/ui'

/**
 * W42 Fall alarm: the only thing that takes over the screen. Solid red, white 32 px title,
 * repeating sound + vibration + icon pulsing once per second, countdown to escalation.
 * Works with sound off: vibration and the visual takeover still run.
 */
export function FallAlarm() {
  const t = useT()
  const nav = useNavigate()
  const { s, me, write, mutate } = useApp()
  const a = activeFall(s, me)
  const [tick, setTick] = useState(Date.now())
  const [live, setLive] = useState(false)

  useEffect(() => {
    if (!a) return
    setTick(Date.now()) // a new alarm: the countdown starts from now, not from when this component mounted
    const id = window.setInterval(() => {
      setTick(Date.now())
      if (s.settings.sound) beep(a.escalatedAt ? 1040 : 880, 300)
      vibrate([400, 200, 300])
    }, 1000)
    if (s.settings.sound) beep(880, 300)
    vibrate([400, 200, 300])
    return () => {
      window.clearInterval(id)
      vibrate(0)
    }
  }, [a?.id, a?.escalatedAt, s.settings.sound])

  useEffect(() => {
    setLive(false)
  }, [a?.id])

  if (!a || !me) return null
  const bed = bedById(s, a.bedId)
  const p = patientById(s, a.patientId)
  const cam = s.wards.flatMap((w) => w.cameras).find((c) => c.id === cameraFor(s, a.bedId))
  const left = ESCALATE_MS - (tick - new Date(a.at).getTime())

  const going = () => write('I am going to the fall', (d) => iAmGoing(d, a.id, me.id, Date.now()), { target: a.id })
  const toOutcome = (o?: 'false') => {
    write('Responded to fall', (d) => iAmGoing(d, a.id, me.id, Date.now()), { target: a.id })
    nav(`/alerts/${a.id}/outcome${o ? '?o=false' : ''}`)
  }

  return createPortal(
    <div role="alertdialog" aria-modal="true" aria-labelledby="fall-title" aria-describedby="fall-desc" className="fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-danger-text text-white">
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 pt-6 pb-6 safe-bottom">
        <div className="flex items-center gap-3">
          <Siren className="alarm-pulse size-10 shrink-0" strokeWidth={2} aria-hidden />
          <h1 id="fall-title" className="text-[32px] leading-10 font-bold tabular">
            {t('Fall: Bed {n}', { n: bed?.number ?? '?' })}
          </h1>
          <button
            type="button"
            onClick={() => mutate((d) => void (d.settings.sound = !d.settings.sound))}
            aria-label={s.settings.sound ? t('Turn alarm sound off') : t('Turn alarm sound on')}
            className="ml-auto grid size-12 shrink-0 place-items-center rounded-full border border-white/60"
          >
            {s.settings.sound ? <Volume2 className="size-6" aria-hidden /> : <VolumeX className="size-6" aria-hidden />}
          </button>
        </div>
        <div id="fall-desc" className="text-h3 font-semibold">
          <p>{p?.name}</p>
          <p className="text-body font-normal tabular">
            {t('Detected by camera at {time}', { time: fmtTime(a.at) })} · {cam?.id}
          </p>
          {p && (
            <p className="text-body tabular">
              {p.age} {p.sex === 'F' ? t('F') : t('M')} · {p.diagnosis}
              {p.fallRisk === 'high' && ` · ${t('High fall risk')}`}
            </p>
          )}
        </div>

        <div className="rounded-card border border-white/60 px-4 py-3">
          <p className="text-body font-semibold tabular" aria-live="polite">
            {a.escalatedAt ? t('Escalated: all nurses, ward manager and duty doctor alerted') : t('Alerts all staff in {time} if no one responds', { time: countdown(left) })}
          </p>
          {!a.escalatedAt && (
            // time left before everyone is alerted; steps once a second with the number above
            <div aria-hidden className="mt-2 h-3 overflow-hidden rounded-full bg-white/30">
              <div className="h-full rounded-full bg-white" style={{ width: `${Math.max(0, Math.min(100, (left / ESCALATE_MS) * 100))}%` }} />
            </div>
          )}
        </div>

        {/* where the bed is: two facing rows with the nurse station between. Static. */}
        <div role="img" aria-label={t('Fall: Bed {n}', { n: bed?.number ?? '?' })}>
          {[1, 0].map((odd) => (
            <div key={odd}>
              {odd === 0 && <p aria-hidden className="py-1 text-center text-caption font-semibold text-white/90">{t('Nurse station')}</p>}
              <div className="grid grid-cols-5 gap-1.5">
                {s.beds
                  .filter((b) => b.wardId === s.session.wardId && b.number % 2 === odd)
                  .sort((x, y) => x.number - y.number)
                  .map((b) => (
                    <span key={b.id} className={cx('flex min-h-9 items-center justify-center gap-1 rounded-control border text-body font-bold tabular', b.id === a.bedId ? 'border-white bg-white text-danger-text' : 'border-white/50 text-white/90')}>
                      {b.id === a.bedId && <Siren className="size-4" aria-hidden />}
                      {b.number}
                    </span>
                  ))}
              </div>
            </div>
          ))}
        </div>

        {cam && <CameraView camera={cam.id} from={cam.from} to={cam.to} focus={bed?.number} snapshot={!live} tone="alarm" />}
        <button type="button" onClick={() => setLive((v) => !v)} className="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-control border border-white/70 px-4 font-semibold">
          <Video className="size-5" aria-hidden />
          {live ? t('Show snapshot') : t('Live view')}
        </button>

        {/* the answers stay at the bottom of the screen, whatever the phone's height */}
        <div className="sticky bottom-0 mt-auto flex flex-col gap-3 bg-danger-text pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
          <button type="button" onClick={going} className="min-h-14 w-full rounded-control bg-white text-h3 font-bold text-danger-text">
            {t('I am going')}
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => toOutcome()} className="min-h-12 rounded-control border-2 border-white font-semibold">
              {t('Resolved')}
            </button>
            <button type="button" onClick={() => toOutcome('false')} className="min-h-12 rounded-control border-2 border-white font-semibold">
              {t('False alarm')}
            </button>
          </div>
          {!s.settings.sound && <p className="text-center text-small">{t('Sound is off. Vibration and this screen still alert you.')}</p>}
          <p className="text-center text-caption text-white/90">{t('Signed in as {name}', { name: nameOf(s, me.id) })}</p>
        </div>
      </div>
    </div>,
    document.body,
  )
}
