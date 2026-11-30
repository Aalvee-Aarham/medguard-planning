// F. Vitals: W39 Record vitals, W40 Voice vitals confirm (sheet)
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, Mic } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { bedNoOf } from '../../state/select'
import { abnormalKeys, outOfRange, VITALS, vitalDef, type VitalKey } from '../../lib/clinical'
import { parseCommand } from '../../lib/parse'
import { Button, Checkbox, cx, Input, Note, PageHeader, Screen } from '../../components/ui'
import { PermissionDenied } from '../../components/states'
import { PatientFacts } from '../../components/patient'
import { useSpeech } from '../../components/media'
import { usePatient } from '../patients/Profile'
import { ConfirmCard, saveVitals, vitalsLine } from '../command/Command'

export function RecordVitals() {
  const t = useT()
  const nav = useNavigate()
  const loc = useLocation()
  const { s, me, write, toast, connected } = useApp()
  const p = usePatient()!
  const init = (loc.state as { values?: Partial<Record<VitalKey, number>> } | null)?.values ?? {}
  const [v, setV] = useState<Record<VitalKey, string>>(() => Object.fromEntries(VITALS.map((d) => [d.key, init[d.key] != null ? String(init[d.key]) : ''])) as Record<VitalKey, string>)
  const [notify, setNotify] = useState(true)
  const [heard, setHeard] = useState<Partial<Record<VitalKey, number>> | null>(null)
  const [said, setSaid] = useState('')
  const [voiceErr, setVoiceErr] = useState('')
  const [source, setSource] = useState<'typed' | 'voice'>(Object.keys(init).length ? 'voice' : 'typed')
  const sp = useSpeech((text) => {
    const c = parseCommand(`bed ${bedNoOf(s, p)} ${text}`)
    if (c.kind === 'vitals') (setSaid(text), setHeard(c.values))
    else setVoiceErr(t('I did not catch a vital. Try “BP 120 by 80, pulse 88”.'))
  })
  const values = Object.fromEntries(VITALS.filter((d) => v[d.key].trim() !== '').map((d) => [d.key, Number(v[d.key])])) as Partial<Record<VitalKey, number>>
  const invalid = VITALS.filter((d) => v[d.key].trim() !== '' && Number.isNaN(Number(v[d.key])))
  const bad = abnormalKeys(values)
  const bpHalf = (v.bpSys === '') !== (v.bpDia === '')
  const can = Object.keys(values).length > 0 && !invalid.length && !bpHalf

  const save = (vals: Partial<Record<VitalKey, number>>, src: 'typed' | 'voice', n: boolean) => {
    write('Vitals recorded', (d) => saveVitals(d, p, vals, me!.id, src, n), { target: p.id })
    toast(connected ? (n && abnormalKeys(vals).length ? t('Vitals saved. Doctor notified.') : t('Vitals saved')) : t('Saved on this device. Will sync.'))
    nav(`/patients/${p.id}/vitals`, { replace: true })
  }

  return (
    <Screen aside={<PatientFacts p={p} />} asideClass="top-52">
      <PageHeader title={t('Record vitals')} sub={t('Fields and normal ranges are set by the hospital.')} />
      {sp.supported && !sp.denied && (
        <Button variant="secondary" icon={Mic} full className="mb-4" onClick={sp.listening ? sp.stop : sp.start} aria-pressed={sp.listening}>
          {sp.listening ? t('Listening… tap to stop') : t('Say vitals')}
        </Button>
      )}
      {sp.denied && <div className="mb-4"><PermissionDenied what="microphone" /></div>}
      {voiceErr && <p role="alert" className="mb-3 text-body text-danger-text">{voiceErr}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {VITALS.map((d) => {
          const n = v[d.key] === '' ? undefined : Number(v[d.key])
          const flag = outOfRange(d.key, n)
          return (
            <Input
              key={d.key}
              label={t(d.label)}
              inputMode="decimal"
              unit={d.unit}
              value={v[d.key]}
              onChange={(e) => (setV((x) => ({ ...x, [d.key]: e.target.value.replace(/[^\d.]/g, '') })), setSource('typed'))}
              error={Number.isNaN(n as number) ? t('Enter a number.') : flag ? t('{dir} normal ({lo}–{hi} {unit})', { dir: n! < d.lo ? t('Below') : t('Above'), lo: d.lo, hi: d.hi, unit: d.unit }) : ''}
            />
          )
        })}
      </div>
      {bpHalf && <p role="alert" className="mt-2 text-small text-danger-text">{t('Enter both BP numbers, or neither.')}</p>}
      {bad.length > 0 && (
        <div className="mt-4">
          <Note tone="danger" icon={AlertTriangle}>
            {t('Out of normal range: {list}', { list: bad.map((k) => t(vitalDef(k).label)).join(', ') })}
          </Note>
          <Checkbox label={t('Notify doctor')} checked={notify} onChange={setNotify}>
            <p className="text-small text-ink-700">{t('Sends a high alert to the attending doctor and the assigned nurse.')}</p>
          </Checkbox>
        </div>
      )}
      <div className="mt-6 flex gap-3">
        <Button variant="secondary" full onClick={() => nav(-1)}>
          {t('Cancel')}
        </Button>
        <Button full disabled={!can} onClick={() => save(values, source, notify)}>
          {t('Save vitals')}
        </Button>
      </div>
      {/* W40 Voice vitals confirm */}
      <ConfirmCard
        open={!!heard}
        patient={p}
        lines={heard ? [t('Bed {n}', { n: bedNoOf(s, p) })] : []}
        warn={heard && abnormalKeys(heard).length ? t('Out of normal range: {list}', { list: abnormalKeys(heard).map((k) => t(vitalDef(k).label)).join(', ') }) + ' ' + t('The doctor will be notified.') : undefined}
        onConfirm={() => heard && save(heard, 'voice', true)}
        onEdit={() => {
          if (!heard) return
          setV((x) => ({ ...x, ...Object.fromEntries(Object.entries(heard).map(([k, n]) => [k, String(n)])) }))
          setSource('voice')
          setHeard(null)
        }}
        onCancel={() => setHeard(null)}
      >
        {heard && (
          <>
            <p className="mt-2 text-body">
              <span className="block text-small font-semibold text-ink-700">{t('Heard')}</span>
              {/* the numbers in the sentence are marked, so each can be matched to its tile */}
              {said.split(/(\d+(?:\.\d+)?|[০-৯]+)/).map((part, i) =>
                i % 2 ? (
                  <mark key={i} className="rounded bg-primary-100 px-1 font-semibold text-ink-900">
                    {part}
                  </mark>
                ) : (
                  part
                ),
              )}
            </p>
            <ul aria-label={vitalsLine(heard, t)} className="mt-3 grid grid-cols-2 gap-2">
              {VITALS.filter((d) => heard[d.key] != null).map((d) => {
                const out = outOfRange(d.key, heard[d.key])
                return (
                  <li key={d.key} className={cx('rounded-card border p-3', out ? 'border-danger-border bg-danger-bg text-danger-text' : 'border-primary-100 bg-primary-50')}>
                    <p className="text-small font-semibold">{t(d.label)}</p>
                    <p className="text-h1 font-bold tabular">
                      {heard[d.key]} <span className="text-small font-semibold">{d.unit}</span>
                    </p>
                    {out && (
                      <p className="flex items-center gap-1 text-caption font-semibold">
                        <AlertTriangle className="size-3.5" aria-hidden />
                        {heard[d.key]! < d.lo ? t('Below') : t('Above')}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </ConfirmCard>
    </Screen>
  )
}
