// H. Command assistant: W45 Command, W46 Confirm card. Nothing is saved without Confirm.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, AlertTriangle, CheckCircle2, HeartPulse, Mic, Send, Syringe, UserRound, type LucideIcon } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import type { AppState } from '../../state/init'
import { assignedNurse, giveDose } from '../../state/actions'
import { bedNoOf, myPatients, orderOf, patientById } from '../../state/select'
import { abnormalKeys, allergyConflict, doseGroup, medLine, vitalDef, type VitalKey } from '../../lib/clinical'
import { parseCommand, type Command as Cmd } from '../../lib/parse'
import { fmtTime } from '../../lib/format'
import { uid } from '../../mock/seed'
import type { Dose, Patient, Vital } from '../../mock/types'
import { Button, Checkbox, Note, Panel, Screen, cx } from '../../components/ui'
import { Sheet } from '../../components/overlays'
import { PatientHeader } from '../../components/patient'
import { PermissionDenied } from '../../components/states'
import { useSpeech } from '../../components/media'
import { Listening } from '../../components/record'
import { useOpenSheet } from '../../components/DoseRow'

/** W46 / W40: "I understood: …" with Confirm / Edit / Cancel */
export function ConfirmCard({ open, patient, lines, warn, onConfirm, onEdit, onCancel, confirmLabel, children }: { open: boolean; patient?: Patient; lines: ReactNode[]; warn?: ReactNode; onConfirm: () => void; onEdit?: () => void; onCancel: () => void; confirmLabel?: string; children?: ReactNode }) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onCancel}
      instant
      title={t('I understood')}
      header={patient && <PatientHeader p={patient} sticky={false} />}
      footer={
        <div className="flex flex-col gap-2">
          <Button big full onClick={onConfirm}>
            {confirmLabel ?? t('Confirm')}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={onCancel}>
              {t('Cancel')}
            </Button>
            {onEdit && (
              <Button variant="secondary" onClick={onEdit}>
                {t('Edit')}
              </Button>
            )}
          </div>
        </div>
      }
    >
      <ul className="flex flex-col gap-2 pt-3">
        {lines.map((l, i) => (
          <li key={i} className="text-h3 font-semibold tabular">
            {l}
          </li>
        ))}
      </ul>
      {warn && (
        <Note tone="danger" icon={AlertTriangle} className="mt-3">
          {warn}
        </Note>
      )}
      {children}
      <p className="mt-3 text-small text-ink-700">{t('Nothing is saved until you confirm.')}</p>
    </Sheet>
  )
}

export function vitalsLine(v: Partial<Record<VitalKey, number>>, t: (k: string) => string) {
  const parts: string[] = []
  if (v.bpSys != null) parts.push(`BP ${v.bpSys}/${v.bpDia ?? '?'}`)
  for (const k of ['pulse', 'temp', 'spo2', 'rr', 'sugar'] as VitalKey[]) if (v[k] != null) parts.push(`${t(vitalDef(k).label)} ${v[k]} ${vitalDef(k).unit}`)
  return parts.join(', ')
}

/** Saves vitals; out-of-range + Notify doctor raises a High alert to the attending doctor and assigned nurse */
export function saveVitals(d: AppState, p: Patient, values: Partial<Vital>, by: string, source: 'typed' | 'voice', notify: boolean) {
  const at = new Date().toISOString()
  d.vitals.push({ id: uid('v'), patientId: p.id, at, by, source, ...values })
  const bad = abnormalKeys(values)
  if (notify && bad.length) {
    const bed = d.beds.find((b) => b.id === p.bedId)!.number
    d.alerts.unshift({ id: uid('a'), tier: 'high', kind: 'vital', title: 'Out-of-range vital: Bed {bed}', body: '{values}', vars: { bed, values: bad.map((k) => `${vitalDef(k).label} ${values[k]} ${vitalDef(k).unit}`).join(', ') }, patientId: p.id, bedId: p.bedId, at, to: [p.attending, assignedNurse(d, bed)?.id ?? 'staffNurse'] })
  }
}

const EXAMPLES: { text: string; label: string; icon: LucideIcon }[] = [
  { text: 'Bed 7 BP 120 by 80', label: 'Record vitals', icon: Activity },
  { text: 'Bed 7 insulin given', label: 'Give a dose', icon: Syringe },
  { text: 'Show bed 2', label: 'Open a patient', icon: UserRound },
  { text: 'বেড ৭ পালস ৮৮', label: 'Record pulse in Bangla', icon: HeartPulse },
]

type Pending =
  | { kind: 'vitals'; p: Patient; values: Partial<Record<VitalKey, number>> }
  | { kind: 'dose'; p: Patient; dose: Dose }
  | { kind: 'show'; p: Patient }

export function Command() {
  const t = useT()
  const nav = useNavigate()
  const openSheet = useOpenSheet()
  const { s, me, write, mutate, toast, connected, now } = useApp()
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const [pending, setPending] = useState<Pending | null>(null)
  const [notify, setNotify] = useState(true)
  const [source, setSource] = useState<'typed' | 'voice'>('typed')
  // today's saved commands for this person, kept with the session so they survive leaving the screen
  const log = (s.session.commands ?? []).filter((c) => c.by === me?.id && new Date(c.at).toDateString() === new Date(now).toDateString()).slice(0, 8)
  const myBeds = myPatients(s, me)
  const checkRef = useRef<HTMLHeadingElement>(null)
  // The check panel opens below the input: take focus there so keyboard and screen-reader users land on it
  useEffect(() => {
    if (!pending) return
    checkRef.current?.focus()
    checkRef.current?.scrollIntoView({ block: 'nearest' })
  }, [pending])
  const sp = useSpeech((x) => {
    setText(x)
    setSource('voice')
    run(x, 'voice')
  })

  function run(input: string, src: 'typed' | 'voice' = source) {
    setErr('')
    setSource(src)
    const c: Cmd = parseCommand(input)
    if (c.kind === 'unknown') return setErr(c.reason === 'noBed' ? t('Say the bed number first, for example “Bed 7 BP 120 by 80”.') : t('I could not tell what to record. Try a vital (BP, pulse, temp, SpO2, sugar), “insulin given” or “show bed 2”.'))
    const bed = s.beds.find((b) => b.wardId === s.session.wardId && b.number === c.bed)
    const p = patientById(s, bed?.patientId)
    if (!p) return setErr(t('Bed {n} has no patient.', { n: c.bed }))
    if (c.kind === 'show') return setPending({ kind: 'show', p })
    if (c.kind === 'vitals') {
      setNotify(true)
      return setPending({ kind: 'vitals', p, values: c.values })
    }
    const due = s.doses
      // word start, not substring: a stray word must not match inside another drug's name
      .filter((d) => d.patientId === p.id && d.status === 'due' && orderOf(s, d)?.drug.toLowerCase().split(/[\s/()-]+/).some((w) => w.startsWith(c.drug)))
      .sort((a, b) => a.due.localeCompare(b.due))[0]
    if (!due) return setErr(t('No due dose of {drug} for Bed {n}.', { drug: c.drug, n: c.bed }))
    setPending({ kind: 'dose', p, dose: due })
  }

  const done = (msg: string) => {
    mutate((d) => void (d.session.commands = [{ at: new Date().toISOString(), by: me!.id, text }, ...(d.session.commands ?? [])].slice(0, 40)))
    setPending(null)
    setText('')
    toast(connected ? msg : t('Saved on this device. Will sync.'))
  }

  const confirm = () => {
    if (!pending || !me) return
    if (pending.kind === 'show') {
      setPending(null)
      return nav(`/patients/${pending.p.id}`)
    }
    if (pending.kind === 'vitals') {
      write('Vitals recorded by command', (d) => saveVitals(d, pending.p, pending.values, me.id, source, notify), { target: pending.p.id })
      done(t('Vitals saved'))
      return nav(`/patients/${pending.p.id}/vitals`)
    }
    const late = doseGroup(pending.dose, now) === 'overdue'
    write('Dose given by command', (d) => void giveDose(d, pending.dose.id, late ? 'late' : 'given', me.id, Date.now()), { target: pending.dose.id, kind: 'dose' })
    done(t('Dose saved'))
  }

  const card = (() => {
    if (!pending) return null
    const bedNo = bedNoOf(s, pending.p)
    if (pending.kind === 'show') return { lines: [t('Open Bed {n}: {name}', { n: bedNo, name: pending.p.name })], confirmLabel: t('Open profile') }
    if (pending.kind === 'vitals') {
      const bad = abnormalKeys(pending.values)
      return {
        lines: [`${t('Bed {n}', { n: bedNo })}: ${vitalsLine(pending.values, t)}`],
        warn: bad.length ? t('Out of normal range: {list}', { list: bad.map((k) => t(vitalDef(k).label)).join(', ') }) : undefined,
        extra: bad.length ? <Checkbox label={t('Notify doctor')} checked={notify} onChange={setNotify} /> : null,
        edit: () => (setPending(null), nav(`/patients/${pending.p.id}/vitals/new`, { state: { values: pending.values } })),
      }
    }
    const o = orderOf(s, pending.dose)!
    const clash = allergyConflict(o.drug, pending.p.allergies)
    return {
      lines: [`${t('Bed {n}', { n: bedNo })}, ${medLine(o)}`, t('Given {time} (due {due})', { time: fmtTime(new Date()), due: fmtTime(pending.dose.due) })],
      warn: clash ? t('Allergy conflict: {drug} and the patient’s {allergy} allergy ({reaction}).', { drug: o.drug, allergy: clash.name, reaction: clash.reaction ?? '' }) + ' ' + t('Open Give dose to check before recording.') : undefined,
      edit: () => (setPending(null), openSheet(`/doses/${pending.dose.id}`)),
      noConfirm: !!clash,
    }
  })()

  return (
    <Screen wide>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-h1 font-semibold">{t('Command')}</h1>
          <p className="mt-1 text-body text-ink-700">
            {t('Type or hold to talk, in Bangla or English.')} {t('Nothing is saved until you confirm.')}
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 grow-[2] basis-[min(100%,520px)] flex-col gap-6">
            <section aria-label={t('New command')} className="flex flex-col items-center gap-6 rounded-card border border-border-subtle bg-surface px-4 pt-8 pb-6 lg:px-6">
              {sp.denied ? (
                <PermissionDenied what="microphone" />
              ) : sp.supported ? (
                <div className="flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onPointerDown={(e) => (e.preventDefault(), sp.start())}
                    onPointerUp={sp.stop}
                    onPointerLeave={() => sp.listening && sp.stop()}
                    onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !sp.listening && sp.start()}
                    onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && sp.stop()}
                    aria-pressed={sp.listening}
                    aria-label={t('Hold to talk')}
                    className={cx('relative grid size-32 touch-none place-items-center rounded-full text-white ring-[12px] transition-colors select-none', sp.listening ? 'bg-danger-text ring-danger-bg' : 'bg-primary-600 ring-primary-50 hover:bg-primary-700')}
                  >
                    <Mic className="size-14" strokeWidth={1.75} aria-hidden />
                  </button>
                  {sp.listening && <div className="mt-5"><Listening /></div>}
                  <div className="text-center" aria-live="polite">
                    <p className="text-body font-semibold">{sp.listening ? t('Listening… release to stop') : t('Hold to talk')}</p>
                    {!sp.listening && <p className="text-small text-ink-700">{t('Release to send')}</p>}
                  </div>
                </div>
              ) : (
                <Note tone="info">{t('Voice is not available in this browser. Type the command instead.')}</Note>
              )}
              <div className="flex w-full items-center gap-3 text-small font-semibold text-ink-700" aria-hidden>
                <span className="h-px flex-1 bg-border-subtle" />
                {t('Or type')}
                <span className="h-px flex-1 bg-border-subtle" />
              </div>
              <form
                className="w-full"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (text.trim()) run(text, 'typed')
                }}
              >
                <label className="flex min-h-14 items-center gap-2 rounded-control border border-border-input bg-surface py-1 pr-1 pl-4 focus-within:border-2 focus-within:border-primary-600 focus-within:ring-4 focus-within:ring-primary-100">
                  <span className="sr-only">{t('Command')}</span>
                  <input value={text} onChange={(e) => (setText(e.target.value), setErr(''))} placeholder="Bed 7 BP 120 by 80" className="min-h-12 min-w-0 flex-1 bg-transparent text-h3 focus:outline-none" />
                  <Button type="submit" icon={Send} aria-label={t('Send command')} disabled={!text.trim()} />
                </label>
              </form>
              {source === 'voice' && text && (
                <p className="w-full text-center text-h2 font-semibold">
                  <span className="block text-small font-semibold text-ink-700">{t('Heard')}</span>“{text}”
                </p>
              )}
              {myBeds.length > 0 && (
                <div role="group" aria-label={t('My beds')} className="flex w-full flex-wrap justify-center gap-2">
                  {myBeds.map((p) => {
                    const cmd = `Show bed ${bedNoOf(s, p)}`
                    return (
                      <button key={p.id} type="button" onClick={() => (setText(cmd), run(cmd, 'typed'))} className="btn min-h-10 rounded-full border border-border-input bg-surface px-3 text-small font-semibold hover:bg-primary-50">
                        {t('Show bed {n}', { n: bedNoOf(s, p) })}
                      </button>
                    )
                  })}
                </div>
              )}
              {err && (
                <p role="alert" className="w-full text-body text-danger-text">
                  {err}
                </p>
              )}
            </section>

            {pending && card && (
              <section aria-labelledby="check-title" className="overflow-hidden rounded-card border border-primary-100 bg-surface">
                <div className="flex min-h-16 items-center gap-2 border-b border-primary-100 bg-primary-50 px-4 lg:px-6">
                  <CheckCircle2 className="size-5 shrink-0 text-primary-600" strokeWidth={1.75} aria-hidden />
                  <h2 id="check-title" ref={checkRef} tabIndex={-1} className="text-h3 font-semibold" style={{ outline: 'none' }}>
                    {t('Check before saving')}
                  </h2>
                </div>
                {/* Patient, bed and allergies, exactly as on every patient screen */}
                <PatientHeader p={pending.p} sticky={false} />
                <div className="px-4 py-4 lg:px-6">
                  <ul className="flex flex-col gap-2">
                    {card.lines.map((l, i) => (
                      <li key={i} className="text-h3 font-semibold tabular">
                        {l}
                      </li>
                    ))}
                  </ul>
                  {card.warn && (
                    <Note tone="danger" icon={AlertTriangle} className="mt-3">
                      {card.warn}
                    </Note>
                  )}
                  {card.extra}
                  <p className="mt-3 text-small text-ink-700">{t('Nothing is saved until you confirm.')}</p>
                </div>
                <div className="flex flex-wrap justify-end gap-2 border-t border-border-subtle bg-page px-4 py-3 lg:px-6">
                  <Button variant="secondary" onClick={() => setPending(null)}>
                    {t('Cancel')}
                  </Button>
                  {!card.noConfirm && card.edit && (
                    <Button variant="secondary" onClick={card.edit}>
                      {t('Edit')}
                    </Button>
                  )}
                  <Button onClick={card.noConfirm ? card.edit! : confirm}>{card.noConfirm ? t('Open Give dose') : (card.confirmLabel ?? t('Confirm'))}</Button>
                </div>
              </section>
            )}
          </div>

          <div className="flex min-w-0 grow basis-[min(100%,300px)] flex-col gap-6">
            <Panel title={t('Try saying')}>
              <ul className="divide-y divide-border-subtle">
                {EXAMPLES.map((x) => (
                  <li key={x.text}>
                    <button type="button" onClick={() => (setText(x.text), run(x.text, 'typed'))} className="flex min-h-18 w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-primary-50 lg:px-6">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-600">
                        <x.icon className="size-5" strokeWidth={1.75} aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold">“{x.text}”</span>
                        <span className="block text-small text-ink-700">{t(x.label)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
            {log.length > 0 && (
              <Panel title={t('Saved today')}>
                <ul className="divide-y divide-border-subtle">
                  {log.map((c, i) => (
                    <li key={i} className="flex items-center gap-3 px-4 py-3 lg:px-6">
                      <CheckCircle2 className="size-5 shrink-0 text-success-text" aria-label={t('Saved')} />
                      <span className="min-w-0 flex-1 font-semibold">“{c.text}”</span>
                      <span className="text-small text-ink-700 tabular">{fmtTime(c.at)}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>
        </div>
      </div>
    </Screen>
  )
}
