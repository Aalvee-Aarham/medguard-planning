// H. Command assistant: W45 Command, W46 Confirm card. Nothing is saved without Confirm.
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Mic, Send, Sparkles } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import type { AppState } from '../../state/init'
import { assignedNurse, giveDose } from '../../state/actions'
import { bedNoOf, orderOf, patientById } from '../../state/select'
import { abnormalKeys, allergyConflict, doseGroup, medLine, vitalDef, type VitalKey } from '../../lib/clinical'
import { parseCommand, type Command as Cmd } from '../../lib/parse'
import { fmtTime, hhmm } from '../../lib/format'
import { uid } from '../../mock/seed'
import type { Dose, Patient, Vital } from '../../mock/types'
import { Button, Checkbox, Note, PageHeader, Screen, cx } from '../../components/ui'
import { Sheet } from '../../components/overlays'
import { PatientHeader } from '../../components/patient'
import { PermissionDenied } from '../../components/states'
import { useSpeech } from '../../components/media'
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

const EXAMPLES = ['Bed 7 BP 120 by 80', 'Bed 7 insulin given', 'Show bed 2', 'বেড ৭ পালস ৮৮']

type Pending =
  | { kind: 'vitals'; p: Patient; values: Partial<Record<VitalKey, number>> }
  | { kind: 'dose'; p: Patient; dose: Dose }
  | { kind: 'show'; p: Patient }

export function Command() {
  const t = useT()
  const nav = useNavigate()
  const openSheet = useOpenSheet()
  const { s, me, write, toast, connected, now } = useApp()
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const [pending, setPending] = useState<Pending | null>(null)
  const [notify, setNotify] = useState(true)
  const [source, setSource] = useState<'typed' | 'voice'>('typed')
  const [log, setLog] = useState<string[]>([])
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
      .filter((d) => d.patientId === p.id && d.status === 'due' && orderOf(s, d)?.drug.toLowerCase().includes(c.drug))
      .sort((a, b) => a.due.localeCompare(b.due))[0]
    if (!due) return setErr(t('No due dose of {drug} for Bed {n}.', { drug: c.drug, n: c.bed }))
    setPending({ kind: 'dose', p, dose: due })
  }

  const done = (msg: string) => {
    setLog((l) => [`${hhmm(new Date())} · ${text}`, ...l].slice(0, 5))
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
    <Screen>
      <PageHeader title={t('Command')} sub={t('Type or hold to talk, in Bangla or English.')} back={false} />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) run(text, 'typed')
        }}
        className="flex gap-2"
      >
        <label className="flex-1">
          <span className="sr-only">{t('Command')}</span>
          <input value={text} onChange={(e) => (setText(e.target.value), setErr(''))} placeholder="Bed 7 BP 120 by 80" className="h-14 w-full rounded-control border border-border-input bg-surface px-4 text-h3 focus:border-2 focus:border-primary-600 focus:outline-none focus:ring-4 focus:ring-primary-100" />
        </label>
        <Button big type="submit" icon={Send} aria-label={t('Send command')} disabled={!text.trim()} />
      </form>
      {err && (
        <p role="alert" className="mt-2 text-body text-danger-text">
          {err}
        </p>
      )}
      <div className="mt-8 flex flex-col items-center gap-3">
        {sp.denied ? (
          <PermissionDenied what="microphone" />
        ) : sp.supported ? (
          <>
            <button
              type="button"
              onPointerDown={(e) => (e.preventDefault(), sp.start())}
              onPointerUp={sp.stop}
              onPointerLeave={() => sp.listening && sp.stop()}
              onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !sp.listening && sp.start()}
              onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && sp.stop()}
              aria-pressed={sp.listening}
              aria-label={t('Hold to talk')}
              className={cx('relative grid size-28 touch-none place-items-center rounded-full text-white shadow-float transition-colors select-none', sp.listening ? 'bg-danger-text' : 'bg-primary-600 hover:bg-primary-700')}
            >
              {sp.listening && <span className="alarm-pulse absolute inset-0 rounded-full border-4 border-danger-border" aria-hidden />}
              <Mic className="size-12" strokeWidth={1.75} aria-hidden />
            </button>
            <p className="text-body font-semibold text-ink-700" aria-live="polite">
              {sp.listening ? t('Listening… release to stop') : t('Hold to talk')}
            </p>
          </>
        ) : (
          <Note tone="info">{t('Voice is not available in this browser. Type the command instead.')}</Note>
        )}
      </div>
      <h2 className="mt-8 mb-2 text-small font-semibold text-ink-700">{t('Try')}</h2>
      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((x) => (
          <button key={x} type="button" onClick={() => (setText(x), run(x, 'typed'))} className="inline-flex min-h-12 items-center gap-1 rounded-full border border-primary-100 bg-primary-50 px-4 font-semibold text-primary-700 hover:bg-primary-100">
            <Sparkles className="size-4" aria-hidden />
            {x}
          </button>
        ))}
      </div>
      {log.length > 0 && (
        <>
          <h2 className="mt-8 mb-2 text-small font-semibold text-ink-700">{t('Saved this session')}</h2>
          <ul className="flex flex-col gap-1 text-small text-ink-700 tabular">
            {log.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        </>
      )}
      {pending && card && (
        <ConfirmCard open patient={pending.p} lines={card.lines} warn={card.warn} onConfirm={card.noConfirm ? card.edit! : confirm} confirmLabel={card.noConfirm ? t('Open Give dose') : card.confirmLabel} onEdit={card.noConfirm ? undefined : card.edit} onCancel={() => setPending(null)}>
          {card.extra}
        </ConfirmCard>
      )}
    </Screen>
  )
}
