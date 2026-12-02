// I. Discharge and transfer: W47 Summary, W48 Take-home meds, W49 Confirm, W50 Bed transfer
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, LogOut, Sparkles, Video, Moon, Pill, Sun, Sunrise } from 'lucide-react'
import { useT, translate } from '../../i18n'
import { useApp } from '../../state/store'
import { publishDischargeToPlatform } from '../../lib/platformBridge'
import { BedFloor, ROUTE_LOOK } from '../../components/record'
import { PatientFacts } from '../../components/patient'
import type { AppState, DischargeDraft } from '../../state/init'
import { bedById, cameraFor, nameOf, staffById } from '../../state/select'
import { FREQ_LABEL, medLine, dayParts } from '../../lib/clinical'
import { fmtDate, fmtDateTime, fmtHHMM } from '../../lib/format'
import { uid } from '../../mock/seed'
import { closeApprovalAlertIfDone } from '../../state/actions'
import type { Patient, MedOrder } from '../../mock/types'
import { Button, Card, Checkbox, Input, Note, PageHeader, Screen, Textarea, Toggle, cx } from '../../components/ui'
import { SourceLabel, StatusChip, TONE } from '../../components/status'
import { ConfirmDialog } from '../../components/overlays'
import { usePatient } from '../patients/Profile'

const STEPS = ['Summary', 'Take-home medicines', 'Confirm']
function Steps({ step }: { step: number }) {
  const t = useT()
  return (
    <ol aria-label={t('Discharge steps')} className="mb-4 flex gap-1">
      {STEPS.map((s, i) => (
        <li key={s} aria-current={i === step ? 'step' : undefined} className={cx('flex flex-1 flex-col gap-1 text-caption font-semibold', i <= step ? 'text-primary-700' : 'text-ink-500')}>
          <span className={cx('h-1.5 rounded-full', i <= step ? 'bg-primary-600' : 'bg-border-subtle')} />
          {i + 1}. {t(s)}
        </li>
      ))}
    </ol>
  )
}

/** AI draft of the discharge summary from the record (mock: assembled from the patient's data) */
function draftSummary(s: AppState, p: Patient) {
  const days = Math.max(1, Math.round((Date.now() - new Date(p.admittedAt).getTime()) / 86400000))
  const meds = s.orders.filter((o) => o.patientId === p.id && o.status === 'active')
  const last = s.vitals.filter((v) => v.patientId === p.id).sort((a, b) => b.at.localeCompare(a.at))[0]
  const tests = s.docs.filter((d) => d.patientId === p.id && d.kind !== 'prescription').map((d) => `${d.title}: ${d.fields[0]?.value ?? ''}`)
  return [
    `${p.name}, ${p.age} ${p.sex}, ID ${p.id}. Admitted ${fmtDate(p.admittedAt)} (${days} days) to ${s.wards.find((w) => w.id === bedById(s, p.bedId)?.wardId)?.name}.`,
    `Diagnosis: ${p.diagnosis}.`,
    `Allergies: ${p.allergies?.length ? p.allergies.map((a) => a.name).join(', ') : p.allergies ? 'none known' : 'not recorded'}.`,
    tests.length ? `Investigations: ${tests.join('; ')}.` : '',
    last ? `Vitals at discharge: BP ${last.bpSys}/${last.bpDia}, pulse ${last.pulse}, SpO2 ${last.spo2}%.` : '',
    `Medicines on discharge: ${meds.map((o) => `${medLine(o)} ${FREQ_LABEL[o.freq].toLowerCase()}`).join('; ') || 'none'}.`,
    'Follow-up: neurology outpatients in 2 weeks. Return at once if new weakness, confusion or a fall.',
  ].filter(Boolean).join('\n')
}

function useDischarge(p: Patient) {
  const { s, mutate } = useApp()
  const d = s.discharge[p.id]
  useEffect(() => {
    if (!d)
      mutate((st) => {
        st.discharge[p.id] = { summary: draftSummary(st, p), meds: Object.fromEntries(st.orders.filter((o) => o.patientId === p.id && o.status === 'active').map((o) => [o.id, { include: o.freq !== 'prn', days: 14 }])), sendToProfile: true }
      })
  }, [d, p, mutate])
  return [d, (fn: (x: DischargeDraft) => void) => mutate((st) => fn(st.discharge[p.id]))] as const
}

// ---- W47 Discharge 1: Summary (AI draft; doctor edits and signs) ----
export function DischargeSummary() {
  const t = useT()
  const nav = useNavigate()
  const { s, me, write } = useApp()
  const p = usePatient()!
  const [d, set] = useDischarge(p)
  const [checked, setChecked] = useState(false)
  if (!d) return null
  const signed = !!d.signedBy
  return (
    <Screen aside={<PatientFacts p={p} meds />} asideClass="top-52">
      <PageHeader title={t('Discharge summary')} />
      <Steps step={0} />
      {!signed ? (
        <span className={cx('mb-2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-caption font-semibold', TONE.check)}>
          <Sparkles className="size-3.5" aria-hidden />
          {t('AI draft: check this')}
        </span>
      ) : (
        <SourceLabel icon={CheckCircle2} className="mb-2 text-success-text">
          {t('Signed by {name}, {time}', { name: nameOf(s, d.signedBy), time: fmtDateTime(d.signedAt!) })}
        </SourceLabel>
      )}
      <Textarea label={t('Summary')} rows={12} value={d.summary} readOnly={signed} onChange={(e) => set((x) => void (x.summary = e.target.value))} />
      {!signed && <Checkbox label={t('I have read and corrected this summary')} checked={checked} onChange={setChecked} />}
      <div className="mt-6 flex flex-col gap-2">
        {!signed ? (
          <Button
            full
            disabled={!checked || !d.summary.trim()}
            onClick={() => {
              write('Signed discharge summary', (st) => Object.assign(st.discharge[p.id], { signedBy: me!.id, signedAt: new Date().toISOString() }), { target: p.id })
              nav(`/patients/${p.id}/discharge/meds`)
            }}
          >
            {t('Sign and continue')}
          </Button>
        ) : (
          <>
            <Button full onClick={() => nav(`/patients/${p.id}/discharge/meds`)}>
              {t('Continue')}
            </Button>
            <Button full variant="tertiary" onClick={() => set((x) => Object.assign(x, { signedBy: undefined, signedAt: undefined }))}>
              {t('Edit and sign again')}
            </Button>
          </>
        )}
      </div>
    </Screen>
  )
}

// ---- W48 Discharge 2: Take-home medicines → patient's Health Profile with reminders ----
export function DischargeMeds() {
  const t = useT()
  const nav = useNavigate()
  const { s } = useApp()
  const p = usePatient()!
  const [d, set] = useDischarge(p)
  if (!d) return null
  if (!d.signedBy) return <SignFirst id={p.id} />
  const orders = s.orders.filter((o) => d.meds[o.id])
  return (
    <Screen>
      <PageHeader title={t('Take-home medicines')} />
      <Steps step={1} />
      {orders.length ? (
        <ul className="flex flex-col gap-2">
          {orders.map((o) => (
            <li key={o.id} className="rounded-card border border-border-subtle bg-surface p-4">
              <Checkbox label={<span className="tabular">{medLine(o)}</span>} checked={d.meds[o.id].include} onChange={(v) => set((x) => void (x.meds[o.id].include = v))}>
                <p className="text-small text-ink-700">{t(FREQ_LABEL[o.freq])}</p>
              </Checkbox>
              {d.meds[o.id].include && <Input className="mt-2 max-w-48" label={t('For')} inputMode="numeric" unit={t('days')} value={String(d.meds[o.id].days)} onChange={(e) => set((x) => void (x.meds[o.id].days = Number(e.target.value.replace(/\D/g, '')) || 0))} />}
            </li>
          ))}
        </ul>
      ) : (
        <Note tone="info">{t('No active medicines to take home.')}</Note>
      )}
      <Card className="mt-4">
        <Toggle label={t('Send to the patient’s Health Profile with reminders')} checked={d.sendToProfile} onChange={(v) => set((x) => void (x.sendToProfile = v))} desc={p.access === 'new' ? t('Their profile is handed to their phone at discharge.') : t('They and their caregivers get dose reminders.')} />
      </Card>
      <TakeHomeSheet orders={orders.filter((o) => d.meds[o.id].include)} />
      <Button full className="mt-6" onClick={() => nav(`/patients/${p.id}/discharge/confirm`)}>
        {t('Continue')}
      </Button>
    </Screen>
  )
}

/** What the patient sees, always in Bangla: morning, noon and night in order. Drug names are never translated. */
function TakeHomeSheet({ orders }: { orders: MedOrder[] }) {
  const t = useT()
  const bn = (key: string) => translate('bn', key)
  if (!orders.length) return null
  const day = dayParts(orders)
  const parts = [
    [Sunrise, 'Morning', day.morning],
    [Sun, 'Noon', day.noon],
    [Moon, 'Night', day.night],
  ] as const
  const row = (o: MedOrder, time?: string) => {
    const [word, Icon] = ROUTE_LOOK[o.route] ?? [o.route, Pill]
    const injection = ['SC', 'IV', 'IM'].includes(o.route)
    return (
    <li key={o.id + (time ?? '')} className="flex items-center gap-3 rounded-card border border-border-subtle bg-surface p-3">
      <span className="grid size-12 shrink-0 place-items-center rounded-control bg-primary-50 text-primary-700">
        <Icon className="size-6" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{o.drug}</span>
        <span className="block text-small text-ink-700 tabular">
          {o.dose} {o.unit} · {bn(injection ? 'Injection' : word)}
        </span>
      </span>
      {time && <span className="text-small font-semibold tabular">{fmtHHMM(time)}</span>}
    </li>
    )
  }
  return (
    <section aria-label={t('Preview for the patient')} className="mt-6 rounded-sheet border border-primary-100 bg-primary-50 p-4">
      <h2 className="text-small font-semibold text-ink-700">{t('Preview for the patient')}</h2>
      <div lang="bn" className="mt-3">
        {parts
          .filter(([, , list]) => list.length)
          .map(([Icon, name, list], i, all) => (
            <div key={name} className="relative flex gap-3 pb-4 last:pb-0">
              {i < all.length - 1 && <span aria-hidden className="absolute top-12 bottom-0 left-6 w-0.5 bg-primary-100" />}
              <span className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-primary-100 bg-surface text-primary-600">
                <Icon className="size-6" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="flex min-h-12 items-center text-h3 font-semibold">{bn(name)}</h3>
                <ul className="flex flex-col gap-2">{list.map((x) => row(x.o, x.time))}</ul>
              </div>
            </div>
          ))}
        {day.asNeeded.length > 0 && (
          <div className="mt-3">
            <h3 className="mb-2 text-h3 font-semibold">{bn('As needed')}</h3>
            <ul className="flex flex-col gap-2">{day.asNeeded.map((o) => row(o))}</ul>
          </div>
        )}
      </div>
    </section>
  )
}

function SignFirst({ id }: { id: string }) {
  const t = useT()
  return (
    <Screen>
      <Note tone="warning">{t('Sign the discharge summary first.')}</Note>
      <Button className="mt-3" to={`/patients/${id}/discharge`}>
        {t('Open summary')}
      </Button>
    </Screen>
  )
}

// ---- W49 Discharge 3: Confirm (destructive + reason). Bed → Cleaning; manager told the next patient. ----
export function DischargeConfirm() {
  const t = useT()
  const nav = useNavigate()
  const { s, me, write, toast } = useApp()
  const p = usePatient()!
  const [d] = useDischarge(p)
  const [open, setOpen] = useState(false)
  if (!d) return null
  if (!d.signedBy) return <SignFirst id={p.id} />
  const bed = bedById(s, p.bedId)!
  const take = s.orders.filter((o) => d.meds[o.id]?.include)
  const next = [...s.queue].sort((a, b) => ['emergency', 'urgent', 'routine'].indexOf(a.priority) - ['emergency', 'urgent', 'routine'].indexOf(b.priority) || a.addedAt.localeCompare(b.addedAt))[0]
  return (
    <Screen aside={<PatientFacts p={p} meds />} asideClass="top-52">
      <PageHeader title={t('Confirm discharge')} />
      <Steps step={2} />
      <Card>
        <ul className="flex flex-col gap-3 text-body">
          <li className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-success-text" aria-hidden />
            {t('Summary signed by {name}', { name: nameOf(s, d.signedBy) })}
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-success-text" aria-hidden />
            {d.sendToProfile ? t('{n} take-home medicines sent to the Health Profile with reminders', { n: take.length }) : t('Take-home medicines not sent to the Health Profile')}
          </li>
          <li className="flex items-center gap-2">
            <ArrowRight className="size-5 text-primary-600" aria-hidden />
            {t('Bed {n} turns', { n: bed.number })} <StatusChip status="cleaning" />
          </li>
          <li className="flex items-center gap-2">
            <ArrowRight className="size-5 text-primary-600" aria-hidden />
            {next ? t('Ward manager told: next in queue is {name}', { name: next.name }) : t('Ward manager told the bed is free')}
          </li>
          <li className="flex items-center gap-2">
            <ArrowRight className="size-5 text-primary-600" aria-hidden />
            {t('Stay records are added to the patient’s Health Profile. Hospital access ends.')}
          </li>
        </ul>
      </Card>
      <Button full variant="destructive" icon={LogOut} className="mt-6" onClick={() => setOpen(true)}>
        {t('Discharge patient')}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={t('Discharge {name}?', { name: p.name })}
        body={t('All active medicines stop on the ward and Bed {n} turns Cleaning. This cannot be undone from the app.', { n: bed.number })}
        confirmLabel={t('Discharge')}
        destructive
        reason={t('Reason')}
        reasonRequired
        onConfirm={(reason) => {
          const at = new Date().toISOString()
          write('Patient discharged', (st) => {
            const pt = st.patients.find((x) => x.id === p.id)!
            pt.status = 'discharged'
            Object.assign(st.beds.find((b) => b.id === bed.id)!, { status: 'cleaning', patientId: undefined })
            for (const o of st.orders) if (o.patientId === p.id && (o.status === 'active' || o.status === 'held' || o.status === 'awaiting')) Object.assign(o, { status: 'stopped', decidedBy: me!.id, decidedAt: at, reason: `Discharged: ${reason}` })
            st.doses = st.doses.filter((x) => !(x.patientId === p.id && x.status === 'due'))
            st.docs.push({ id: uid('doc'), patientId: p.id, kind: 'discharge', title: 'Discharge summary', pages: 1, lines: st.discharge[p.id].summary.split('\n'), fields: [{ key: 's', label: 'Summary', value: 'Signed', confidence: 1, confirmedBy: st.discharge[p.id].signedBy, confirmedAt: st.discharge[p.id].signedAt }], createdBy: me!.id, createdAt: at })
            for (const a of st.alerts) if (a.patientId === p.id && !a.closedAt) a.closedAt = at
            closeApprovalAlertIfDone(st, Date.now()) // their awaiting lines were just stopped
            st.alerts.unshift({ id: uid('a'), tier: 'normal', kind: 'bed', title: 'Bed {bed} is being cleaned', body: next ? 'Next in queue: {name}.' : 'No one waiting in the queue.', vars: { bed: bed.number, name: next?.name ?? '' }, bedId: bed.id, at, to: ['manager'] })
          }, { target: p.id })
          publishDischargeToPlatform({
            patient: p,
            bedNumber: bed.number,
            wardId: bed.wardId,
            summary: d.summary,
            orders: take.map((order) => ({ order, days: d.meds[order.id]?.days ?? 14 })),
            sendToProfile: d.sendToProfile,
            signedBy: nameOf(s, d.signedBy!),
            reason,
          })
          toast(t('{name} discharged. Bed {n} is being cleaned.', { name: p.name, n: bed.number }))
          nav('/patients', { replace: true })
        }}
      />
    </Screen>
  )
}

// ---- W50 Bed transfer: new bed or ward + reason; camera mapping updates ----
export function BedTransfer() {
  const t = useT()
  const nav = useNavigate()
  const { s, write, toast } = useApp()
  const p = usePatient()!
  const [to, setTo] = useState('')
  const [open, setOpen] = useState(false)
  const free = s.beds.filter((b) => b.status === 'ready')
  const from = bedById(s, p.bedId)!
  const target = bedById(s, to)
  const wardName = (id?: string) => s.wards.find((w) => w.id === id)?.name ?? ''
  return (
    <Screen aside={<PatientFacts p={p} meds />} asideClass="top-52">
      <PageHeader title={t('Bed transfer')} sub={t('Attending: {name}', { name: staffById(s, p.attending)?.name ?? '' })} />
      <div className="mb-4 flex items-center gap-3" aria-live="polite">
        <div className="flex-1 rounded-card border border-primary-600 bg-primary-50 p-3">
          <p className="text-caption font-semibold text-ink-700">{t('Now')}</p>
          <p className="text-h3 font-semibold tabular">{t('Bed {n}', { n: from.number })}</p>
          <p className="text-small text-ink-700">{wardName(from.wardId)}</p>
        </div>
        <ArrowRight className="size-6 shrink-0 text-primary-700" aria-hidden />
        <div className={cx('flex-1 rounded-card border p-3', target ? 'border-success-text bg-success-bg' : 'border-dashed border-border-input')}>
          <p className="text-caption font-semibold text-ink-700">{t('Moving to')}</p>
          <p className="text-h3 font-semibold tabular">{target ? t('Bed {n}', { n: target.number }) : t('Choose a free bed')}</p>
          <p className="text-small text-ink-700">{target ? wardName(target.wardId) : ''}</p>
        </div>
      </div>
      {s.wards
        .filter((w) => w.id === from.wardId || free.some((b) => b.wardId === w.id))
        .map((w) => (
          <section key={w.id} aria-label={w.name} className="mb-4">
            <h2 className="mb-2 text-small font-semibold text-ink-700">{w.name}</h2>
            <BedFloor
              beds={s.beds.filter((b) => b.wardId === w.id)}
              tile={(b) => {
                const free = b.status === 'ready'
                return {
                  name: t('Bed {n}', { n: b.number }),
                  note: b.id === from.id ? t('Now') : <StatusChip status={b.status} />,
                  tone: b.id === from.id ? 'mine' : free ? 'ready' : b.status === 'cleaning' ? 'warn' : 'off',
                  selected: free ? to === b.id : undefined,
                  onClick: free ? () => setTo(b.id) : undefined,
                  disabled: !free,
                }
              }}
            />
          </section>
        ))}
      {!free.length && <Note tone="warning" className="mt-3">{t('No free beds. A bed must be Ready before a transfer.')}</Note>}
      {target && (
        <Card className="mt-4">
          <p className="flex flex-wrap items-center gap-2 text-body font-semibold tabular">
            {wardName(from.wardId)} · {t('Bed {n}', { n: from.number })} <ArrowRight className="size-5" aria-hidden /> {wardName(target.wardId)} · {t('Bed {n}', { n: target.number })}
          </p>
          <p className="mt-2 flex items-center gap-2 text-small text-ink-700">
            <Video className="size-4" aria-hidden />
            {t('Camera mapping: {a} → {b}', { a: cameraFor(s, from.id), b: cameraFor(s, target.id) })}
          </p>
          <p className="mt-1 text-small text-ink-700">{t('The old bed turns Cleaning.')}</p>
        </Card>
      )}
      <Button full className="mt-6" disabled={!target} onClick={() => setOpen(true)}>
        {t('Transfer')}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={t('Move {name} to Bed {n}?', { name: p.name, n: target?.number ?? '' })}
        body={t('The dose list, camera and assigned nurse follow the new bed.')}
        confirmLabel={t('Transfer')}
        reason={t('Reason')}
        reasonRequired
        onConfirm={() => {
          if (!target) return
          write('Bed transfer', (st) => {
            Object.assign(st.beds.find((b) => b.id === from.id)!, { status: 'cleaning', patientId: undefined })
            Object.assign(st.beds.find((b) => b.id === target.id)!, { status: 'occupied', patientId: p.id })
            st.patients.find((x) => x.id === p.id)!.bedId = target.id
            if (target.wardId !== st.session.wardId) for (const a of st.alerts) if (a.patientId === p.id && !a.closedAt) a.closedAt = new Date().toISOString()
          }, { target: p.id })
          toast(t('Moved to Bed {n}', { n: target.number }))
          nav(target.wardId === s.session.wardId ? `/patients/${p.id}` : '/patients', { replace: true })
        }}
      />
    </Screen>
  )
}
