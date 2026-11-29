// D. Admission and documents: W24–W31 wizard, W32 Add report.
// Nothing reaches the ward until W31 commits it. Consent (W30) is required in every admission (UIUX decision 2).
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BedDouble, Camera, CheckCircle2, FilePlus2, Fingerprint, ImagePlus, Loader2, PenLine, QrCode, ShieldAlert, Sparkles, Trash2, UserPlus, Video } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import type { AdmitDraft, AppState } from '../../state/init'
import { cameraFor, bedById, nameOf, patientById } from '../../state/select'
import { addOrder, approveOrder, notifyApprovers, rejectOrder } from '../../state/actions'
import { FREQ_LABEL, FREQ_TIMES } from '../../lib/clinical'
import { fmtDateTime, fmtHHMM } from '../../lib/format'
import { aiDraft, EMERGENCY_PATIENT, QR_PATIENT, uid } from '../../mock/seed'
import type { Allergy, Doc } from '../../mock/types'
import { Button, Card, Checkbox, Input, Note, PageHeader, Radio, Screen, Select, Textarea, cx } from '../../components/ui'
import { AiField, StatusChip } from '../../components/status'
import { AllergyStrip, PatientHeader, PatientPhoto } from '../../components/patient'
import { Paper } from '../../components/media'
import { EmptyState, PermissionDenied } from '../../components/states'
import { QrViewfinder } from '../auth/Auth'
import { ApproveLines } from '../meds/Meds'
import { usePatient } from '../patients/Profile'

const STEPS = ['Bed', 'Identify', 'Documents', 'Review', 'Medicines', 'Consent']

function Stepper({ step }: { step: number }) {
  const t = useT()
  return (
    <ol aria-label={t('Admission steps')} className="no-scrollbar mb-4 flex gap-1 overflow-x-auto">
      {STEPS.map((s, i) => (
        <li key={s} aria-current={i === step ? 'step' : undefined} className={cx('flex min-w-[88px] flex-1 flex-col gap-1 text-caption font-semibold', i <= step ? 'text-primary-700' : 'text-ink-500')}>
          <span className={cx('h-1.5 rounded-full', i < step ? 'bg-primary-600' : i === step ? 'bg-primary-600' : 'bg-border-subtle')} />
          {i + 1}. {t(s)}
        </li>
      ))}
    </ol>
  )
}

function useDraft() {
  const { s, mutate } = useApp()
  return [s.admit, (fn: (d: AdmitDraft) => void) => mutate((st) => fn(st.admit))] as const
}

/** Guard: steps after Bed need a bed (and after Identify, a patient) */
function useGuard(need: 'bed' | 'patient') {
  const nav = useNavigate()
  const [d] = useDraft()
  const missing = !d.bedId || (need === 'patient' && !d.patient)
  useEffect(() => {
    if (missing) nav(!d.bedId ? '/admit' : '/admit/identify', { replace: true })
  }, [missing, d.bedId, nav])
  return !missing
}

function DraftHeader() {
  const [d] = useDraft()
  const { s } = useApp()
  if (!d.patient) return null
  return <PatientHeader p={d.patient} bedNo={bedById(s, d.bedId)?.number} />
}

// ---- W24 Admit 1: Bed ----
export function AdmitBed() {
  const t = useT()
  const nav = useNavigate()
  const { s } = useApp()
  const [d, set] = useDraft()
  const beds = s.beds.filter((b) => b.wardId === s.session.wardId)
  const [bedId, setBedId] = useState(d.bedId && bedById(s, d.bedId)?.status === 'ready' ? d.bedId : '')
  const top = [...s.queue].sort((a, b) => ['emergency', 'urgent', 'routine'].indexOf(a.priority) - ['emergency', 'urgent', 'routine'].indexOf(b.priority) || a.addedAt.localeCompare(b.addedAt))[0]
  const [useQueue, setUseQueue] = useState(true)
  return (
    <Screen>
      <PageHeader title={t('Admit a patient')} back="/home" />
      <Stepper step={0} />
      <h2 className="mb-3 text-h2 font-semibold">{t('Choose a free bed')}</h2>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="radiogroup" aria-label={t('Beds')}>
        {beds.map((b) => {
          const free = b.status === 'ready'
          return (
            <button key={b.id} type="button" role="radio" aria-checked={bedId === b.id} disabled={!free} onClick={() => setBedId(b.id)} className={cx('btn flex min-h-20 flex-col items-center justify-center gap-1 rounded-card border p-2 font-semibold tabular', bedId === b.id ? 'border-2 border-primary-600 bg-primary-50 text-primary-700' : free ? 'border-success-border bg-surface' : 'border-border-subtle bg-neutral-bg text-ink-500')}>
              <BedDouble className="size-5" aria-hidden />
              {t('Bed {n}', { n: b.number })}
              <StatusChip status={b.status} className="scale-90" />
            </button>
          )
        })}
      </div>
      {!beds.some((b) => b.status === 'ready') && <Note tone="warning" className="mt-3">{t('No free bed. A bed turns Ready after cleaning; the ward manager marks it.')}</Note>}
      {bedId && top && (
        <Card className="mt-4">
          <Radio
            name="src"
            legend={t('Who is coming to this bed?')}
            value={useQueue ? 'q' : 'n'}
            onChange={(v) => setUseQueue(v === 'q')}
            options={[
              { value: 'q', label: t('Next from queue: {name}', { name: top.name }), desc: `${top.age} ${top.sex === 'F' ? t('F') : t('M')} · ${top.reason}` },
              { value: 'n', label: t('Another patient'), desc: t('Walk-in, transfer or emergency') },
            ]}
          />
        </Card>
      )}
      <Button
        full
        className="mt-6"
        disabled={!bedId}
        onClick={() => {
          set((x) => Object.assign(x, { bedId, queueId: useQueue ? top?.id : undefined, mode: undefined, patient: undefined, emergencyReason: undefined, pages: [], page: [], fields: [], lines: [], medDecision: undefined, consent: undefined, done: undefined }))
          nav('/admit/identify')
        }}
      >
        {t('Continue')}
      </Button>
    </Screen>
  )
}

// ---- W25 Admit 2: Identify ----
export function AdmitIdentify() {
  const t = useT()
  const nav = useNavigate()
  const { s, can } = useApp()
  const [d, set] = useDraft()
  const ok = useGuard('bed')
  const q = s.queue.find((x) => x.id === d.queueId)
  const [mode, setMode] = useState<'scan' | 'new'>('scan')
  const [nw, setNw] = useState({ name: q?.name ?? '', age: q ? String(q.age) : '', sex: (q?.sex ?? 'F') as 'F' | 'M', diagnosis: q?.reason ?? '', allergy: 'none' as 'known' | 'none' | 'unknown', allergies: '' })
  const [err, setErr] = useState('')
  if (!ok) return null
  const scanned = d.mode === 'qr' && d.patient
  return (
    <Screen>
      <PageHeader title={t('Identify the patient')} />
      <Stepper step={1} />
      {q && <Note tone="info" className="mb-3">{t('From the queue: {name}, {reason}. Scan their Health Profile QR to confirm identity.', { name: q.name, reason: q.reason })}</Note>}
      {scanned ? (
        <Card>
          <div className="flex items-center gap-3">
            <PatientPhoto p={d.patient!} />
            <div className="flex-1">
              <p className="text-h3 font-semibold">{d.patient!.name}</p>
              <p className="text-small text-ink-700 tabular">
                {d.patient!.age} {d.patient!.sex === 'F' ? t('F') : t('M')} · {t('ID')} {d.patient!.id}
              </p>
            </div>
            <StatusChip status="verified" label={t('Profile found')} />
          </div>
          <AllergyStrip p={d.patient!} className="-mx-4 mt-3" />
          <p className="mt-3 text-small text-ink-700">{t('The hospital can view this profile until discharge. The patient and caregivers are told in their app.')}</p>
          <div className="mt-4 flex gap-2">
            <Button variant="secondary" full onClick={() => set((x) => Object.assign(x, { patient: undefined, mode: undefined }))}>
              {t('Scan again')}
            </Button>
            <Button full onClick={() => nav('/admit/documents')}>
              {t('Continue')}
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <div role="tablist" className="mb-4 grid grid-cols-2 gap-2">
            {[
              ['scan', QrCode, 'Scan Health Profile QR'],
              ['new', UserPlus, 'New patient'],
            ].map(([k, Icon, label]) => (
              <button key={k as string} role="tab" type="button" aria-selected={mode === k} onClick={() => setMode(k as 'scan' | 'new')} className={cx('flex min-h-14 items-center justify-center gap-2 rounded-card border px-3 font-semibold', mode === k ? 'border-2 border-primary-600 bg-primary-50 text-primary-700' : 'border-border-subtle bg-surface')}>
                <Icon className="size-5" aria-hidden />
                {t(label as string)}
              </button>
            ))}
          </div>
          {mode === 'scan' ? (
            <QrViewfinder label={t('Point at the QR in the patient’s Health Profile app')} onScan={() => set((x) => Object.assign(x, { mode: 'qr', patient: { ...QR_PATIENT, name: q?.name ?? QR_PATIENT.name, age: q?.age ?? QR_PATIENT.age, sex: q?.sex ?? QR_PATIENT.sex } }))} />
          ) : (
            <Card className="flex flex-col gap-3">
              <p className="text-small text-ink-700">{t('No phone or no profile: the hospital creates one. It is handed to the patient’s phone later.')}</p>
              <Input label={t('Full name')} value={nw.name} onChange={(e) => setNw({ ...nw, name: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <Input label={t('Age')} inputMode="numeric" value={nw.age} onChange={(e) => setNw({ ...nw, age: e.target.value.replace(/\D/g, '') })} unit={t('years')} />
                <Select label={t('Sex')} value={nw.sex} onChange={(e) => setNw({ ...nw, sex: e.target.value as 'F' | 'M' })}>
                  <option value="F">{t('Female')}</option>
                  <option value="M">{t('Male')}</option>
                </Select>
              </div>
              <Input label={t('Reason for admission')} value={nw.diagnosis} onChange={(e) => setNw({ ...nw, diagnosis: e.target.value })} />
              <Radio
                name="allergy"
                legend={t('Allergies')}
                value={nw.allergy}
                onChange={(v) => setNw({ ...nw, allergy: v as 'known' | 'none' | 'unknown' })}
                options={[
                  { value: 'none', label: t('No known allergies') },
                  { value: 'known', label: t('Has allergies') },
                  { value: 'unknown', label: t('Not known yet') },
                ]}
              />
              {nw.allergy === 'known' && <Input label={t('Allergies, separated by commas')} value={nw.allergies} onChange={(e) => setNw({ ...nw, allergies: e.target.value })} />}
              {err && <p role="alert" className="text-small text-danger-text">{err}</p>}
              <Button
                full
                onClick={() => {
                  if (!nw.name.trim() || !nw.age) return setErr(t('Enter the name and age.'))
                  if (nw.allergy === 'known' && !nw.allergies.trim()) return setErr(t('List the allergies, or choose another option.'))
                  const allergies: Allergy[] | undefined = nw.allergy === 'none' ? [] : nw.allergy === 'unknown' ? undefined : nw.allergies.split(',').map((a) => ({ name: a.trim() })).filter((a) => a.name)
                  set((x) => Object.assign(x, { mode: 'new', patient: { id: String(1200 + Math.floor(Math.random() * 700)), name: nw.name.trim(), age: Number(nw.age), sex: nw.sex, allergies, diagnosis: nw.diagnosis.trim() || t('Under assessment') } }))
                  nav('/admit/documents')
                }}
              >
                {t('Create profile and continue')}
              </Button>
            </Card>
          )}
          <Card className="mt-4 border-danger-border">
            <div className="flex items-center gap-3">
              <ShieldAlert className="size-6 shrink-0 text-danger-text" aria-hidden />
              <div className="flex-1">
                <p className="font-semibold">{t('Unconscious patient?')}</p>
                <p className="text-small text-ink-700">{can('emergency') ? t('Open their profile with emergency access. A reason is required and it is logged.') : t('Emergency access is for a senior nurse or doctor. Ask them to open it.')}</p>
              </div>
              {can('emergency') && (
                <Button variant="secondary" to="/admit/emergency">
                  {t('Emergency access')}
                </Button>
              )}
            </div>
          </Card>
        </>
      )}
    </Screen>
  )
}

// ---- W26 Emergency access ----
export function EmergencyAccess() {
  const t = useT()
  const nav = useNavigate()
  const { write } = useApp()
  const [, set] = useDraft()
  const ok = useGuard('bed')
  const [reason, setReason] = useState('')
  const [lookup, setLookup] = useState('')
  const [found, setFound] = useState(false)
  if (!ok) return null
  return (
    <Screen>
      <PageHeader title={t('Emergency access')} />
      <Note tone="danger" icon={ShieldAlert}>
        <p className="font-semibold">{t('This is logged. Patient and caregivers will be notified.')}</p>
        <p className="text-small">{t('The hospital admin reviews every emergency access.')}</p>
      </Note>
      <div className="mt-4 flex flex-col gap-3">
        <Input label={t('Phone, national ID or name')} value={lookup} onChange={(e) => (setLookup(e.target.value), setFound(false))} hint={t('From a relative, a card in their wallet, or the referral letter')} />
        <Button variant="secondary" disabled={!lookup.trim()} onClick={() => setFound(true)}>
          {t('Find profile')}
        </Button>
        {found && (
          <Card className="flex items-center gap-3">
            <PatientPhoto p={EMERGENCY_PATIENT} />
            <div className="flex-1">
              <p className="text-h3 font-semibold">{EMERGENCY_PATIENT.name}</p>
              <p className="text-small text-ink-700 tabular">
                {EMERGENCY_PATIENT.age} {t('M')} · {t('ID')} {EMERGENCY_PATIENT.id}
              </p>
            </div>
            <StatusChip status="verified" label={t('Profile found')} />
          </Card>
        )}
        <Textarea label={t('Reason for emergency access')} value={reason} onChange={(e) => setReason(e.target.value)} hint={t('Required. For example: unconscious after a road accident, no relative present.')} />
        <Button
          variant="destructive"
          full
          disabled={!found || reason.trim().length < 5}
          onClick={() => {
            set((x) => Object.assign(x, { mode: 'emergency', emergencyReason: reason.trim(), patient: { ...EMERGENCY_PATIENT } }))
            write('Emergency access opened', () => {}, { target: EMERGENCY_PATIENT.id })
            nav('/admit/documents')
          }}
        >
          {t('Open with emergency access')}
        </Button>
      </div>
    </Screen>
  )
}

/** Multi-page capture: the camera (file input) or a sample page in this mock build */
function PageCapture({ pages, onAdd, onRemove }: { pages: string[]; onAdd: (label: string) => void; onRemove: (i: number) => void }) {
  const t = useT()
  const { s } = useApp()
  const input = useRef<HTMLInputElement>(null)
  if (s.dev.denyPermission) return <PermissionDenied what="camera" />
  return (
    <div className="flex flex-col gap-3">
      {pages.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {pages.map((p, i) => (
            <li key={i} className="paper relative flex aspect-[3/4] flex-col justify-end rounded-card border border-border-subtle p-2">
              <span className="text-caption font-semibold">{t('Page {n}', { n: i + 1 })}</span>
              <span className="truncate text-caption text-ink-700">{p}</span>
              <button type="button" onClick={() => onRemove(i)} aria-label={t('Remove page {n}', { n: i + 1 })} className="absolute top-1 right-1 grid size-10 place-items-center rounded-full bg-surface/90 text-danger-text">
                <Trash2 className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" icon={Camera} onClick={() => input.current?.click()}>
          {t('Take photo')}
        </Button>
        <Button variant="secondary" icon={ImagePlus} onClick={() => onAdd(t('Sample prescription'))}>
          {t('Add sample page')}
        </Button>
      </div>
      <input ref={input} type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => [...(e.target.files ?? [])].forEach((f) => onAdd(f.name))} />
    </div>
  )
}

/** AI reading needs the hospital server; greyed out with the reason when it can't be reached */
function useAiRead() {
  const { connected } = useApp()
  const [busy, setBusy] = useState(false)
  const run = (done: () => void) => {
    setBusy(true)
    window.setTimeout(() => (setBusy(false), done()), 1200)
  }
  return { busy, run, available: connected }
}

// ---- W27 Admit 3: Documents ----
export function AdmitDocuments() {
  const t = useT()
  const nav = useNavigate()
  const [d, set] = useDraft()
  const ok = useGuard('patient')
  const ai = useAiRead()
  if (!ok) return null
  return (
    <div>
      <DraftHeader />
      <Screen>
        <PageHeader title={t('Photograph documents')} sub={t('Prescriptions and reports the patient brought. Add every page.')} />
        <Stepper step={2} />
        <PageCapture pages={d.pages} onAdd={(l) => set((x) => void x.pages.push(l))} onRemove={(i) => set((x) => void x.pages.splice(i, 1))} />
        {!ai.available && <Note tone="warning" className="mt-4">{t('AI reading needs the hospital server, which can’t be reached now. Continue without it and add medicines by hand, or wait.')}</Note>}
        <div className="mt-6 flex flex-col gap-2">
          <Button
            full
            icon={ai.busy ? Loader2 : Sparkles}
            loading={ai.busy}
            disabled={!d.pages.length || !ai.available}
            onClick={() =>
              ai.run(() => {
                const r = aiDraft()
                set((x) => Object.assign(x, { page: r.page, fields: r.fields, lines: r.lines.map((l) => ({ ...l, id: uid('l') })) }))
                nav('/admit/review')
              })
            }
          >
            {ai.busy ? t('Reading pages') : t('Read with AI')}
          </Button>
          <Button full variant="tertiary" onClick={() => (set((x) => Object.assign(x, { page: [], fields: [], lines: [] })), nav('/admit/consent'))}>
            {t('No documents: skip to consent')}
          </Button>
        </div>
      </Screen>
    </div>
  )
}

// ---- W28 Admit 4: Review AI reading beside originals ----
export function AdmitReview() {
  const t = useT()
  const nav = useNavigate()
  const { s, me } = useApp()
  const [d, set] = useDraft()
  const ok = useGuard('patient')
  const [edit, setEdit] = useState<string | null>(null)
  const [val, setVal] = useState('')
  if (!ok) return null
  const allOk = d.fields.every((f) => f.confirmedBy) && d.lines.every((l) => l.confirmed)
  const confirm = (key: string) => set((x) => void Object.assign(x.fields.find((f) => f.key === key)!, { confirmedBy: me!.id, confirmedAt: new Date().toISOString() }))
  return (
    <div>
      <DraftHeader />
      <Screen wide>
        <PageHeader title={t('Check the AI reading')} sub={t('Compare every field with the original. Low-confidence fields are highlighted.')} />
        <Stepper step={3} />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="lg:sticky lg:top-20 lg:self-start">
            <Paper lines={d.page} label={t('Page 1 of {n}', { n: d.pages.length || 1 })} />
          </div>
          <div className="flex flex-col gap-3">
            {d.fields.map((f) =>
              edit === f.key ? (
                <Card key={f.key} className="flex flex-col gap-2">
                  <Input label={t(f.label)} value={val} onChange={(e) => setVal(e.target.value)} />
                  <Button onClick={() => (set((x) => void Object.assign(x.fields.find((y) => y.key === f.key)!, { value: val, confidence: 1, confirmedBy: me!.id, confirmedAt: new Date().toISOString() })), setEdit(null))}>{t('Save and confirm')}</Button>
                </Card>
              ) : (
                <AiField key={f.key} label={f.label} value={f.value} confidence={f.confidence} confirmedBy={f.confirmedBy && nameOf(s, f.confirmedBy)} confirmedAt={f.confirmedAt} onConfirm={() => confirm(f.key)} onEdit={() => (setEdit(f.key), setVal(f.value))} />
              ),
            )}
            <h2 className="mt-2 text-h3 font-semibold">{t('Medicines read')}</h2>
            {d.lines.map((l) => (
              <AiField
                key={l.id}
                label="Medicine line"
                value={`${l.drug} ${l.dose} ${l.unit} ${l.route} · ${t(FREQ_LABEL[l.freq])}`}
                confidence={Math.min(l.confidence.drug ?? 1, l.confidence.dose ?? 1, l.confidence.freq ?? 1)}
                confirmedBy={l.confirmed ? nameOf(s, me!.id) : undefined}
                onConfirm={() => set((x) => void (x.lines.find((y) => y.id === l.id)!.confirmed = true))}
              >
                <p className="mt-1 text-caption text-ink-700">{t('Reading only. A doctor or senior nurse approves the schedule next.')}</p>
              </AiField>
            ))}
          </div>
        </div>
        <Button full className="mt-6" disabled={!allOk} onClick={() => nav(d.lines.length ? '/admit/medicines' : '/admit/consent')}>
          {allOk ? t('Continue') : t('Confirm every field to continue')}
        </Button>
      </Screen>
    </div>
  )
}
// ---- W29 Admit 5: Medicine draft ----
export function AdmitMedicines() {
  const t = useT()
  const nav = useNavigate()
  const { s, can } = useApp()
  const [d, set] = useDraft()
  const ok = useGuard('patient')
  if (!ok) return null
  const approver = can('approve')
  const decided = d.lines.every((l) => l.decision)
  return (
    <div>
      <DraftHeader />
      <Screen wide>
        <PageHeader title={t('Medicine draft')} sub={approver ? t('You can approve now. Each line is checked against the allergy list.') : t('A doctor or senior nurse must approve these before any dose is scheduled.')} />
        <Stepper step={4} />
        {approver ? (
          <ApproveLines
            lines={d.lines}
            allergies={d.patient?.allergies}
            active={[]}
            original={{ lines: d.page, label: t('Original prescription') }}
            onApprove={(id) => set((x) => void (x.lines.find((l) => l.id === id)!.decision = 'approved'))}
            onReject={(id, reason) => set((x) => void Object.assign(x.lines.find((l) => l.id === id)!, { decision: 'rejected', reason }))}
            onEdit={(id, patch) => set((x) => void Object.assign(x.lines.find((l) => l.id === id)!, patch))}
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {d.lines.map((l) => (
              <li key={l.id} className="rounded-card border-2 border-dashed border-warning-border bg-surface p-4">
                <p className="text-h3 font-semibold tabular">
                  {l.drug} {l.dose} {l.unit} {l.route}
                </p>
                <p className="text-body text-ink-700 tabular">
                  {t(FREQ_LABEL[l.freq])} · {FREQ_TIMES[l.freq].map(fmtHHMM).join(', ')}
                </p>
                <StatusChip status="awaiting" className="mt-2" />
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex flex-col gap-2">
          {approver ? (
            <>
              <Button full disabled={!decided} onClick={() => (set((x) => void (x.medDecision = 'approved')), nav('/admit/consent'))}>
                {decided ? t('Continue') : t('Approve or reject every line')}
              </Button>
              <Button full variant="tertiary" onClick={() => (set((x) => Object.assign(x, { medDecision: 'sent', lines: x.lines.map((l) => ({ ...l, decision: undefined })) })), nav('/admit/consent'))}>
                {t('Send to the approval queue instead')}
              </Button>
            </>
          ) : (
            <Button full icon={CheckCircle2} onClick={() => (set((x) => void (x.medDecision = 'sent')), nav('/admit/consent'))}>
              {t('Send for approval')}
            </Button>
          )}
          <p className="text-center text-small text-ink-700">{t('{n} people can approve on this ward now.', { n: s.staff.filter((x) => x.isSenior || (x.role === 'doctor' && x.tier !== 'intern')).length })}</p>
        </div>
      </Screen>
    </div>
  )
}

/** On-screen signature pad (pointer events), with a Clear button */
function SignaturePad({ onChange }: { onChange: (signed: boolean) => void }) {
  const t = useT()
  const ref = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * ref.current!.width, ((e.clientY - r.top) / r.height) * ref.current!.height] as const
  }
  return (
    <div>
      <canvas
        ref={ref}
        width={600}
        height={200}
        aria-label={t('Signature pad. Sign with your finger or mouse.')}
        className="h-40 w-full touch-none rounded-card border-2 border-dashed border-border-input bg-surface"
        onPointerDown={(e) => {
          drawing.current = true
          const c = ref.current!.getContext('2d')!
          const [x, y] = pos(e)
          c.lineWidth = 3
          c.lineCap = 'round'
          c.strokeStyle = '#0F1B2D'
          c.beginPath()
          c.moveTo(x, y)
          ref.current!.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return
          const c = ref.current!.getContext('2d')!
          const [x, y] = pos(e)
          c.lineTo(x, y)
          c.stroke()
          onChange(true)
        }}
        onPointerUp={() => (drawing.current = false)}
      />
      <Button
        variant="tertiary"
        onClick={() => {
          ref.current!.getContext('2d')!.clearRect(0, 0, 600, 200)
          onChange(false)
        }}
      >
        {t('Clear')}
      </Button>
    </div>
  )
}

/** W31 commit: patient, bed, orders (approved → doses, sent → approval queue), document, audit */
function commitAdmission(st: AppState, by: string, now: number) {
  const d = st.admit
  const p = d.patient!
  const at = new Date(now).toISOString()
  const bed = st.beds.find((b) => b.id === d.bedId)!
  const pid = st.patients.some((x) => x.id === p.id) ? `${p.id}-${st.patients.length}` : p.id
  st.patients.push({
    id: pid, name: p.name, age: p.age, sex: p.sex, allergies: p.allergies, diagnosis: p.diagnosis, bedId: bed.id, fallRisk: p.age >= 65 ? 'high' : 'medium', priority: 'high',
    attending: st.staff.find((x) => x.role === 'doctor' && x.tier === 'consultant' && x.wards.includes(bed.wardId))?.id ?? 's-karim',
    admittedAt: at, status: 'admitted', access: d.mode ?? 'new', record: d.mode === 'qr' ? [{ id: 'r1', kind: 'allergy', title: 'Penicillin', detail: 'Rash', date: new Date(now - 400 * 86400000).toISOString(), source: 'Added by the patient (self)' }, { id: 'r2', kind: 'condition', title: 'Type 2 diabetes', detail: 'Since 2018', date: new Date(now - 2900 * 86400000).toISOString(), source: 'From Dr. Selim Reza, Popular Medical' }] : [], createdBy: by, createdAt: at,
  })
  Object.assign(bed, { status: 'occupied', patientId: pid })
  if (d.queueId) st.queue = st.queue.filter((q) => q.id !== d.queueId)
  let docId: string | undefined
  if (d.page.length) {
    docId = uid('doc')
    const doc: Doc = { id: docId, patientId: pid, kind: 'prescription', title: 'Admission prescription', pages: Math.max(1, d.pages.length), lines: d.page, fields: d.fields.map((f) => ({ ...f })), createdBy: by, createdAt: at }
    st.docs.push(doc)
  }
  const reqId = uid('req')
  for (const l of d.lines) {
    const o = addOrder(st, { patientId: pid, drug: l.drug, brand: l.brand, dose: l.dose, unit: l.unit, route: l.route, freq: l.freq, times: FREQ_TIMES[l.freq], source: 'ai', docId, confidence: l.confidence, createdBy: by }, true, now)
    o.requestId = reqId
    if (d.medDecision === 'approved' && l.decision === 'approved') approveOrder(st, o.id, by, now)
    else if (d.medDecision === 'approved' && l.decision === 'rejected') rejectOrder(st, o.id, by, now, l.reason ?? '')
  }
  // addOrder raised one alert per line; collapse to the real count of waiting requests
  st.alerts = st.alerts.filter((a) => !(a.kind === 'approval' && !a.closedAt))
  if (st.orders.some((o) => o.status === 'awaiting')) notifyApprovers(st, now)
  d.done = { patientId: pid }
}

// ---- W30 Admit 6: Consent ----
export function AdmitConsent() {
  const t = useT()
  const nav = useNavigate()
  const { me, write } = useApp()
  const [d] = useDraft()
  const ok = useGuard('patient')
  const [by, setBy] = useState<'patient' | 'guardian'>(d.mode === 'emergency' ? 'guardian' : 'patient')
  const [guardian, setGuardian] = useState('')
  const [method, setMethod] = useState<'signature' | 'thumb'>('signature')
  const [signed, setSigned] = useState(false)
  const [camera, setCamera] = useState(true)
  const [data, setData] = useState(false)
  if (!ok) return null
  const ready = data && signed && (by === 'patient' || guardian.trim())
  return (
    <div>
      <DraftHeader />
      <Screen>
        <PageHeader title={t('Consent')} sub={t('Required for every admission.')} />
        <Stepper step={5} />
        <Card className="bg-page">
          <p className="text-body">{t('Shanti Hospital uses ward cameras to detect falls and see visits to the bed. Faces are blurred and video stays on the hospital’s own server. Your health data is used for your care during this stay and is added to your Health Profile at discharge.')}</p>
          <p className="mt-2 text-caption text-ink-700">{t('Consent text set by the hospital admin')}</p>
        </Card>
        <div className="mt-4 flex flex-col gap-3">
          <Radio name="by" legend={t('Who is giving consent?')} value={by} onChange={(v) => setBy(v as 'patient' | 'guardian')} options={[{ value: 'patient', label: t('The patient') }, { value: 'guardian', label: t('Guardian or relative'), desc: t('When the patient cannot consent') }]} />
          {by === 'guardian' && <Input label={t('Guardian name and relation')} value={guardian} onChange={(e) => setGuardian(e.target.value)} />}
          <Checkbox label={t('Camera monitoring for falls and visits')} checked={camera} onChange={setCamera}>
            <p className="text-small text-ink-700">{t('Optional. Without it, no fall alarm for this bed.')}</p>
          </Checkbox>
          <Checkbox label={t('Use of health data for care during this stay')} checked={data} onChange={setData}>
            <p className="text-small text-ink-700">{t('Required to admit.')}</p>
          </Checkbox>
          <Radio name="method" legend={t('How')} value={method} onChange={(v) => (setMethod(v as 'signature' | 'thumb'), setSigned(false))} options={[{ value: 'signature', label: <span className="inline-flex items-center gap-2"><PenLine className="size-5" aria-hidden />{t('Signature on screen')}</span> }, { value: 'thumb', label: <span className="inline-flex items-center gap-2"><Fingerprint className="size-5" aria-hidden />{t('Thumbprint photo')}</span> }]} />
          {method === 'signature' ? (
            <SignaturePad onChange={setSigned} />
          ) : signed ? (
            <Note tone="success" icon={CheckCircle2}>{t('Thumbprint photo added')}</Note>
          ) : (
            <Button variant="secondary" icon={Camera} onClick={() => setSigned(true)}>
              {t('Photograph thumbprint')}
            </Button>
          )}
        </div>
        <Button
          full
          className="mt-6"
          disabled={!ready}
          onClick={() => {
            write('Patient admitted', (st) => {
              st.admit.consent = { by, guardian: guardian || undefined, method, camera, data, at: new Date().toISOString() }
              commitAdmission(st, me!.id, Date.now())
            }, { target: d.bedId })
            nav('/admit/done', { replace: true })
          }}
        >
          {t('Record consent and admit')}
        </Button>
      </Screen>
    </div>
  )
}

// ---- W31 Admit done ----
export function AdmitDone() {
  const t = useT()
  const { s } = useApp()
  const d = s.admit
  const p = patientById(s, d.done?.patientId)
  if (!p)
    return (
      <Screen>
        <EmptyState art="people" text={t('No admission in progress.')} action={<Button to="/admit">{t('Admit a patient')}</Button>} />
      </Screen>
    )
  const orders = s.orders.filter((o) => o.patientId === p.id)
  const approved = orders.filter((o) => o.status === 'active').length
  const waiting = orders.filter((o) => o.status === 'awaiting').length
  const bed = bedById(s, p.bedId)!
  return (
    <div>
      <PatientHeader p={p} />
      <Screen>
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <CheckCircle2 className="size-16 text-success-text" strokeWidth={1.5} aria-hidden />
          <h1 className="text-h1 font-semibold">{t('{name} is admitted', { name: p.name })}</h1>
        </div>
        <Card>
          <ul className="flex flex-col gap-3 text-body">
            <li className="flex items-center gap-2">
              <BedDouble className="size-5 text-primary-600" aria-hidden />
              {t('Bed {n}', { n: bed.number })} <StatusChip status="occupied" />
            </li>
            <li className="flex items-center gap-2">
              <Video className="size-5 text-primary-600" aria-hidden />
              {d.consent?.camera ? t('Camera linked: {cam}', { cam: cameraFor(s, bed.id) }) : t('Camera not linked: no consent')}
            </li>
            <li className="flex items-center gap-2">
              <FilePlus2 className="size-5 text-primary-600" aria-hidden />
              {t('{a} medicines on the dose list · {b} waiting for approval', { a: approved, b: waiting })}
            </li>
            {p.access === 'emergency' && (
              <li className="flex items-center gap-2 text-danger-text">
                <ShieldAlert className="size-5" aria-hidden />
                {t('Emergency access logged for admin review')}
              </li>
            )}
            <li className="text-small text-ink-700">{d.consent && t('Consent by {who}, {time}', { who: d.consent.by === 'patient' ? t('the patient') : d.consent.guardian ?? '', time: fmtDateTime(d.consent.at) })}</li>
          </ul>
        </Card>
        <div className="mt-6 flex flex-col gap-2">
          <Button full to={`/patients/${p.id}`}>
            {t('Open profile')}
          </Button>
          <Button full variant="secondary" to="/admit">
            {t('Admit another patient')}
          </Button>
        </div>
      </Screen>
    </div>
  )
}

// ---- W32 Add report: capture → AI read → review → attach ----
const SAMPLES: Record<'test' | 'imaging' | 'prescription', { title: string; lines: string[]; fields: { key: string; label: string; value: string; confidence: number }[] }> = {
  test: { title: 'Serum creatinine', lines: ['Shanti Hospital Lab', 'Creatinine 1.1 mg/dL', 'Urea 32 mg/dL'], fields: [{ key: 'cr', label: 'Creatinine', value: '1.1 mg/dL', confidence: 0.95 }, { key: 'ur', label: 'Urea', value: '32 mg/dL', confidence: 0.7 }] },
  imaging: { title: 'Chest X-ray', lines: ['Chest X-ray PA view', 'No consolidation', 'Heart size normal'], fields: [{ key: 'imp', label: 'Impression', value: 'No consolidation, heart size normal', confidence: 0.9 }] },
  prescription: { title: 'Outside prescription', lines: ['Dr. Selim Reza', 'Tab Napa 1 g  SOS', 'for pain'], fields: [{ key: 'l1', label: 'Line 1', value: 'Paracetamol 1 g PO as needed', confidence: 0.88 }] },
}
export function AddReport() {
  const t = useT()
  const nav = useNavigate()
  const { s, me, write, toast } = useApp()
  const p = usePatient()!
  const ai = useAiRead()
  const [pages, setPages] = useState<string[]>([])
  const [kind, setKind] = useState<'test' | 'imaging' | 'prescription'>('test')
  const [fields, setFields] = useState<{ key: string; label: string; value: string; confidence: number; confirmedBy?: string; confirmedAt?: string }[] | null>(null)
  const sample = SAMPLES[kind]
  const attach = () => {
    const docId = uid('doc')
    write('Added report', (st) => {
      st.docs.unshift({ id: docId, patientId: p.id, kind, title: sample.title, pages: pages.length, lines: sample.lines, fields: fields!, createdBy: me!.id, createdAt: new Date().toISOString() })
      if (kind === 'prescription') {
        addOrder(st, { patientId: p.id, drug: 'Paracetamol', brand: 'Napa', dose: '1', unit: 'g', route: 'PO', freq: 'prn', times: [], source: 'ai', docId, confidence: { drug: 0.9, dose: 0.88, freq: 0.8 }, createdBy: me!.id }, true, Date.now())
      }
    }, { target: p.id })
    toast(kind === 'prescription' ? t('Report attached. Medicines sent for approval.') : t('Report attached'))
    nav(`/documents/${docId}`, { replace: true })
  }
  return (
    <Screen>
      <PageHeader title={t('Add report')} />
      {!fields ? (
        <div className="flex flex-col gap-4">
          <Select label={t('Type')} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="test">{t('Test report')}</option>
            <option value="imaging">{t('Imaging')}</option>
            <option value="prescription">{t('Prescription')}</option>
          </Select>
          <PageCapture pages={pages} onAdd={(l) => setPages((x) => [...x, l])} onRemove={(i) => setPages((x) => x.filter((_, j) => j !== i))} />
          {!ai.available && <Note tone="warning">{t('AI reading needs the hospital server, which can’t be reached now. Try again when the banner turns green.')}</Note>}
          <Button full icon={Sparkles} loading={ai.busy} disabled={!pages.length || !ai.available} onClick={() => ai.run(() => setFields(sample.fields.map((f) => ({ ...f }))))}>
            {ai.busy ? t('Reading pages') : t('Read with AI')}
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Paper lines={sample.lines} label={sample.title} />
          <div className="flex flex-col gap-3">
            {fields.map((f, i) => (
              <AiField key={f.key} label={f.label} value={f.value} confidence={f.confidence} confirmedBy={f.confirmedBy && nameOf(s, f.confirmedBy)} confirmedAt={f.confirmedAt} onConfirm={() => setFields((x) => x!.map((y, j) => (j === i ? { ...y, confirmedBy: me!.id, confirmedAt: new Date().toISOString() } : y)))} />
            ))}
            {kind === 'prescription' && <Note tone="warning">{t('Medicines read from this prescription go to the approval queue. They are not given until approved.')}</Note>}
            <Button full disabled={!fields.every((f) => f.confirmedBy)} onClick={attach}>
              {fields.every((f) => f.confirmedBy) ? t('Attach to profile') : t('Confirm every field to continue')}
            </Button>
          </div>
        </div>
      )}
    </Screen>
  )
}
