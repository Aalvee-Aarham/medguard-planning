// D. Admission and documents: W24–W31 wizard, W32 Add report.
// Nothing reaches the ward until W31 commits it. Consent (W30) is required in every admission (UIUX decision 2).
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, CheckCircle2, ChevronLeft, ChevronRight, EyeOff, FilePlus2, Fingerprint, HeartPulse, ImagePlus, Loader2, PenLine, Printer, QrCode, Server, ShieldAlert, Sparkles, Trash2, UserPlus, Video, Volume2, BedDouble } from 'lucide-react'
import { translate, useT } from '../../i18n'
import { useApp } from '../../state/store'
import { readPlatformDB } from '@medguard/shared'
import { publishAdmissionToPlatform, publishEmergencyAccessToPlatform, publishQrAccessToPlatform } from '../../lib/platformBridge'
import type { AdmitDraft, AppState } from '../../state/init'
import { cameraFor, bedById, nameOf, patientById } from '../../state/select'
import { addOrder, approveOrder, notifyApprovers, rejectOrder } from '../../state/actions'
import { FREQ_LABEL, FREQ_TIMES } from '../../lib/clinical'
import { fmtDateTime, fmtHHMM, fmtTime } from '../../lib/format'
import { aiDraft, EMERGENCY_PATIENT, QR_PATIENT, uid } from '../../mock/seed'
import type { Allergy, Doc, Patient } from '../../mock/types'
import { Button, Card, Checkbox, Input, Note, PageHeader, Radio, Screen, Select, Textarea, cx, SideFacts } from '../../components/ui'
import { AiField, StatusChip } from '../../components/status'
import { AllergyStrip, PatientHeader, PatientPhoto } from '../../components/patient'
import { Paper } from '../../components/media'
import { BedFloor, FilterChips, Meter, StepTicks } from '../../components/record'
import { EmptyState, PermissionDenied } from '../../components/states'
import { QrViewfinder } from '../auth/Auth'
import { ApproveLines, LineEditor } from '../meds/Meds'
import { usePatient } from '../patients/Profile'

const STEPS = ['Bed', 'Identify', 'Documents', 'Review', 'Medicines', 'Consent']

function Stepper({ step }: { step: number }) {
  const t = useT()
  return (
    <div className="admit-step">
      <StepTicks label={t('Admission steps')} steps={STEPS} step={step} />
    </div>
  )
}

/** Side panel on wide screens: what this admission holds so far */
function AdmitSide() {
  const t = useT()
  const { s } = useApp()
  const d = s.admit
  const bed = bedById(s, d.bedId)
  const done = (ok: boolean, text: ReactNode) =>
    ok ? (
      <span className="inline-flex items-center gap-1 text-success-text">
        <CheckCircle2 className="size-4" aria-hidden />
        {text}
      </span>
    ) : (
      <span className="font-normal text-ink-500">{t('Not yet')}</span>
    )
  const checked = d.fields.filter((f) => f.confirmedBy).length + d.lines.filter((l) => l.confirmed).length
  return (
    <SideFacts
      title={t('This admission so far')}
      rows={[
        [t('Bed'), done(!!bed, bed && t('Bed {n}', { n: bed.number }))],
        [t('Patient'), done(!!d.patient, d.patient?.name)],
        [t('Pages'), done(d.pages.length > 0, d.pages.length)],
        [t('Values checked'), done(checked > 0, `${checked} / ${d.fields.length + d.lines.length}`)],
        [t('Medicines'), done(d.lines.length > 0, d.lines.length)],
        [t('Consent'), done(!!d.consent, t('Recorded'))],
      ]}
    />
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
  // already admitted (Back after W31): never commit the same draft twice
  const missing = !!d.done || !d.bedId || (need === 'patient' && !d.patient)
  useEffect(() => {
    if (missing) nav(d.done ? '/admit/done' : !d.bedId ? '/admit' : '/admit/identify', { replace: true })
  }, [missing, d.done, d.bedId, nav])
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
    <Screen aside={<AdmitSide />}>
      <PageHeader title={t('Admit a patient')} back="/home" />
      <Stepper step={0} />
      <h2 className="mb-3 text-h2 font-semibold">{t('Choose a free bed')}</h2>
      <div className={cx('grid items-start gap-4', bedId && top && 'xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]')}>
        <BedFloor
          beds={beds}
          tile={(b) => {
            const free = b.status === 'ready'
            return {
              name: t('Bed {n}', { n: b.number }),
              note: <StatusChip status={b.status} />,
              tone: free ? 'ready' : b.status === 'cleaning' ? 'warn' : 'off',
              selected: free ? bedId === b.id : undefined,
              onClick: free ? () => setBedId(b.id) : undefined,
              disabled: !free,
            }
          }}
        />
        {bedId && top && (
          <Card>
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
      </div>
      {!beds.some((b) => b.status === 'ready') && <Note tone="warning" className="mt-3">{t('No free bed. A bed turns Ready after cleaning; the ward manager marks it.')}</Note>}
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
  const { s, me, can } = useApp()
  const [d, set] = useDraft()
  const ok = useGuard('bed')
  const q = s.queue.find((x) => x.id === d.queueId)
  const [mode, setMode] = useState<'scan' | 'new'>('scan')
  const [nw, setNw] = useState({ name: q?.name ?? '', age: q ? String(q.age) : '', sex: (q?.sex ?? 'F') as 'F' | 'M', diagnosis: q?.reason ?? '', allergy: 'none' as 'known' | 'none' | 'unknown', allergies: '' })
  const [err, setErr] = useState('')
  if (!ok) return null
  const scanned = d.mode === 'qr' && d.patient
  return (
    <Screen aside={<AdmitSide />}>
      <PageHeader title={t('Identify the patient')} />
      <Stepper step={1} />
      {q && <Note tone="info" className="mb-3">{t('From the queue: {name}, {reason}. Scan their Health Profile QR to confirm identity.', { name: q.name, reason: q.reason })}</Note>}
      {scanned ? (
        <Card>
          <div className="flip-in flex items-center gap-3">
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
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            {(
              [
                ['scan', QrCode, 'Scan Health Profile QR', 'Fastest, if the patient has the app'],
                ['new', UserPlus, 'New patient', 'No phone or no profile'],
              ] as const
            ).map(([k, Icon, label, desc]) => (
              <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={cx('btn flex flex-col items-center gap-2 rounded-card border p-4 text-center', mode === k ? 'border-2 border-primary-600 bg-primary-50' : 'border-border-subtle bg-surface')}>
                <span className="grid size-14 place-items-center rounded-full bg-primary-100 text-primary-700">
                  <Icon className="size-7" strokeWidth={1.75} aria-hidden />
                </span>
                <span className="font-semibold">{t(label)}</span>
                <span className="text-small text-ink-700">{t(desc)}</span>
              </button>
            ))}
            <Card to={can('emergency') ? '/admit/emergency' : undefined} className="flex flex-col items-center gap-2 border-danger-border text-center">
              <span className="grid size-14 place-items-center rounded-full bg-danger-bg text-danger-text">
                <ShieldAlert className="size-7" strokeWidth={1.75} aria-hidden />
              </span>
              <span className="font-semibold">{t('Emergency access')}</span>
              <span className="text-small text-ink-700">{can('emergency') ? t('Unconscious patient. A reason is required and it is logged.') : t('Emergency access is for a senior nurse or doctor. Ask them to open it.')}</span>
            </Card>
          </div>
          {mode === 'scan' ? (
            <QrViewfinder
              label={t('Point at the QR in the patient’s Health Profile app')}
              onScan={() => {
                const liveQr = readPlatformDB().qrTokens.find((tk) => new Date(tk.expiresAt).getTime() > Date.now())
                if (liveQr && !q) {
                  set((x) => Object.assign(x, { mode: 'qr', patient: { id: liveQr.profileId === 'p-rahima' ? '1042' : liveQr.profileId, name: liveQr.name, age: liveQr.age, sex: liveQr.sex, allergies: liveQr.allergies, diagnosis: liveQr.diagnosis } }))
                  publishQrAccessToPlatform(me?.short ?? 'Ward staff', liveQr.profileId, liveQr.name)
                } else {
                  const pt = { ...QR_PATIENT, name: q?.name ?? QR_PATIENT.name, age: q?.age ?? QR_PATIENT.age, sex: q?.sex ?? QR_PATIENT.sex }
                  set((x) => Object.assign(x, { mode: 'qr', patient: pt }))
                  publishQrAccessToPlatform(me?.short ?? 'Ward staff', liveQr?.profileId ?? 'p-rahima', pt.name)
                }
              }}
            />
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
        </>
      )}
    </Screen>
  )
}

// ---- W26 Emergency access ----
export function EmergencyAccess() {
  const t = useT()
  const nav = useNavigate()
  const { write, me, now } = useApp()
  const [, set] = useDraft()
  const ok = useGuard('bed')
  const [reason, setReason] = useState('')
  const [lookup, setLookup] = useState('')
  const [found, setFound] = useState(false)
  if (!ok) return null
  return (
    <Screen
      aside={
        <SideFacts
          title={t('What gets recorded')}
          rows={[
            [t('Who'), me?.name],
            [t('When'), fmtTime(new Date(now))],
            [t('Reason'), reason.trim() || '—'],
            [t('Who is told'), t('Patient, caregivers and hospital admin')],
          ]}
        />
      }
    >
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
            publishEmergencyAccessToPlatform({
              staffId: me?.id ?? 's-karim',
              staffName: me?.name ?? 'Dr. Karim Hossain',
              patientId: EMERGENCY_PATIENT.id,
              patientName: EMERGENCY_PATIENT.name,
              reason: reason.trim(),
            })
            nav('/admit/documents')
          }}
        >
          {t('Open with emergency access')}
        </Button>
      </div>
    </Screen>
  )
}

const moved = <T,>(list: T[], from: number, to: number) => {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

/** Multi-page capture: the camera (file input) or a sample page in this mock build */
function PageCapture({ pages, onAdd, onRemove, onMove }: { pages: string[]; onAdd: (label: string) => void; onRemove: (i: number) => void; onMove: (from: number, to: number) => void }) {
  const t = useT()
  const { s } = useApp()
  const input = useRef<HTMLInputElement>(null)
  if (s.dev.denyPermission) return <PermissionDenied what="camera" />
  return (
    <div className="flex flex-col gap-3">
      {pages.length > 0 && (
        <>
          <p className="text-small font-semibold tabular">{t('{n} pages', { n: pages.length })}</p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {pages.map((p, i) => (
              <li key={i} className="depth overflow-hidden rounded-card border border-border-subtle bg-surface">
                <div className="paper relative flex aspect-[3/4] flex-col justify-end p-3">
                  <span className="text-small font-semibold">{t('Page {n}', { n: i + 1 })}</span>
                  <span className="truncate text-caption text-ink-700">{p}</span>
                  <button type="button" onClick={() => onRemove(i)} aria-label={t('Remove page {n}', { n: i + 1 })} className="absolute top-1 right-1 grid size-10 place-items-center rounded-full bg-surface/90 text-danger-text">
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
                {pages.length > 1 && (
                  <div className="flex justify-between border-t border-border-subtle">
                    <button type="button" disabled={i === 0} onClick={() => onMove(i, i - 1)} aria-label={t('Move page {n} earlier', { n: i + 1 })} className="grid min-h-10 flex-1 place-items-center text-primary-700 hover:bg-primary-50 disabled:text-ink-500 disabled:opacity-40">
                      <ChevronLeft className="size-5" aria-hidden />
                    </button>
                    <button type="button" disabled={i === pages.length - 1} onClick={() => onMove(i, i + 1)} aria-label={t('Move page {n} later', { n: i + 1 })} className="grid min-h-10 flex-1 place-items-center border-l border-border-subtle text-primary-700 hover:bg-primary-50 disabled:text-ink-500 disabled:opacity-40">
                      <ChevronRight className="size-5" aria-hidden />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <p className="text-small text-ink-700">{t('Check that each page is sharp and has no glare before reading it.')}</p>
        </>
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
      <Screen aside={<AdmitSide />} asideClass="top-52">
        <PageHeader title={t('Photograph documents')} sub={t('Prescriptions and reports the patient brought. Add every page.')} />
        <Stepper step={2} />
        <PageCapture pages={d.pages} onAdd={(l) => set((x) => void x.pages.push(l))} onRemove={(i) => set((x) => void x.pages.splice(i, 1))} onMove={(a, b) => set((x) => void (x.pages = moved(x.pages, a, b)))} />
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

/** Wraps a read value: touching or focusing it highlights its line on the original */
function Source({ id, line, active, onShow, children }: { id: string; line?: number; active?: number; onShow: (line?: number) => void; children: ReactNode }) {
  return (
    <div id={`check-${id}`} onClick={() => onShow(line)} onFocus={() => onShow(line)} className={cx('rounded-card', line != null && line === active && 'ring-2 ring-primary-600 ring-offset-2')}>
      {children}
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
  const [line, setLine] = useState<number>()
  if (!ok) return null
  const allOk = d.fields.every((f) => f.confirmedBy) && d.lines.every((l) => l.confirmed)
  const items = [...d.fields.map((f) => ({ id: f.key, line: f.line, done: !!f.confirmedBy })), ...d.lines.map((l) => ({ id: l.id, line: l.line, done: !!l.confirmed }))]
  const checked = items.filter((x) => x.done).length
  const show = (n?: number) => setLine(n)
  const nextUnchecked = () => {
    const x = items.find((i) => !i.done)
    if (!x) return
    show(x.line)
    const el = document.getElementById(`check-${x.id}`)
    el?.scrollIntoView({ block: 'center' })
    el?.querySelector('button')?.focus()
  }
  const confirmedNow = () => ({ confirmed: true, confirmedBy: me!.id, confirmedAt: new Date().toISOString() })
  const confirm = (key: string) => set((x) => void Object.assign(x.fields.find((f) => f.key === key)!, { confirmedBy: me!.id, confirmedAt: new Date().toISOString() }))
  return (
    <div>
      <DraftHeader />
      <Screen wide>
        <PageHeader title={t('Check the AI reading')} sub={t('Compare every field with the original. Low-confidence fields are highlighted.')} />
        <Stepper step={3} />
        <div className="mb-4 flex flex-wrap items-end gap-4">
          <div className="min-w-48 flex-1">
            <Meter label={t('Values checked')} value={checked} max={items.length} tone="bg-success-text" />
          </div>
          <Button variant="secondary" disabled={allOk} onClick={nextUnchecked}>
            {t('Next unchecked')}
          </Button>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="lg:sticky lg:top-52 lg:self-start">
            <Paper lines={d.page} label={t('Page 1 of {n}', { n: d.pages.length || 1 })} hi={line} pickable={items.flatMap((x) => (x.line != null ? [x.line] : []))} onPick={show} />
            <p className="mt-2 text-caption text-ink-700">{t('Tap a value or an underlined line to see where it was read from.')}</p>
          </div>
          <div className="flex flex-col gap-3">
            {d.fields.map((f) =>
              edit === f.key ? (
                <Card key={f.key} className="flex flex-col gap-2">
                  <Input label={t(f.label)} value={val} onChange={(e) => setVal(e.target.value)} />
                  <div className="flex gap-2">
                    <Button variant="secondary" full onClick={() => setEdit(null)}>{t('Cancel')}</Button>
                    <Button full disabled={!val.trim()} onClick={() => (set((x) => void Object.assign(x.fields.find((y) => y.key === f.key)!, { value: val.trim(), confidence: 1, confirmedBy: me!.id, confirmedAt: new Date().toISOString() })), setEdit(null))}>{t('Save and confirm')}</Button>
                  </div>
                </Card>
              ) : (
                <Source key={f.key} id={f.key} line={f.line} active={line} onShow={show}>
                  <AiField label={f.label} value={f.value} confidence={f.confidence} confirmedBy={f.confirmedBy && nameOf(s, f.confirmedBy)} confirmedAt={f.confirmedAt} onConfirm={() => confirm(f.key)} onEdit={() => (setEdit(f.key), setVal(f.value))} />
                </Source>
              ),
            )}
            <h2 className="mt-2 text-h3 font-semibold">{t('Medicines read')}</h2>
            {d.lines.map((l) =>
              edit === l.id ? (
                <Card key={l.id}>
                  {/* a corrected line needs approval again, so any earlier decision is dropped */}
                  <LineEditor line={l} onDone={(patch) => (set((x) => void Object.assign(x.lines.find((y) => y.id === l.id)!, patch, confirmedNow(), { decision: undefined, reason: undefined })), setEdit(null))} onCancel={() => setEdit(null)} />
                </Card>
              ) : (
                <Source key={l.id} id={l.id} line={l.line} active={line} onShow={show}>
                  <AiField
                    label="Medicine line"
                    value={`${l.drug} ${l.dose} ${l.unit} ${l.route} · ${t(FREQ_LABEL[l.freq])}`}
                    confidence={Math.min(l.confidence.drug ?? 1, l.confidence.dose ?? 1, l.confidence.freq ?? 1)}
                    confirmedBy={l.confirmed ? nameOf(s, l.confirmedBy ?? me!.id) : undefined}
                    confirmedAt={l.confirmedAt}
                    onConfirm={() => set((x) => void Object.assign(x.lines.find((y) => y.id === l.id)!, confirmedNow()))}
                    onEdit={() => setEdit(l.id)}
                  >
                    <p className="mt-1 text-caption text-ink-700">{t('Reading only. A doctor or senior nurse approves the schedule next.')}</p>
                  </AiField>
                </Source>
              ),
            )}
          </div>
        </div>
        <Button full className="mt-6" disabled={!allOk || !!edit} onClick={() => nav(d.lines.length ? '/admit/medicines' : '/admit/consent')}>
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
        className="h-56 w-full touch-none rounded-card border-2 border-dashed border-border-input bg-surface"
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
    const o = addOrder(st, { patientId: pid, drug: l.drug, brand: l.brand, dose: l.dose, unit: l.unit, route: l.route, freq: l.freq, times: FREQ_TIMES[l.freq], source: 'ai', docId, line: l.line, confidence: l.confidence, createdBy: by }, true, now)
    o.requestId = reqId
    if (d.medDecision === 'approved' && l.decision === 'approved') approveOrder(st, o.id, by, now)
    else if (d.medDecision === 'approved' && l.decision === 'rejected') rejectOrder(st, o.id, by, now, l.reason ?? '')
  }
  // addOrder raised one alert per line; collapse to the real count of waiting requests
  st.alerts = st.alerts.filter((a) => !(a.kind === 'approval' && !a.closedAt))
  if (st.orders.some((o) => o.status === 'awaiting')) notifyApprovers(st, now)
  d.done = { patientId: pid }
}

const CONSENT = 'Shanti Hospital uses ward cameras to detect falls and see visits to the bed. Faces are blurred and video stays on the hospital’s own server. Your health data is used for your care during this stay and is added to your Health Profile at discharge.'

/** Reads the consent text in Bangla. Shown only when this device has a Bangla voice. */
function ReadAloud({ text }: { text: string }) {
  const t = useT()
  const [voice, setVoice] = useState<SpeechSynthesisVoice>()
  useEffect(() => {
    if (!('speechSynthesis' in window)) return
    const find = () => setVoice(window.speechSynthesis.getVoices().find((v) => v.lang.startsWith('bn')))
    find()
    window.speechSynthesis.addEventListener('voiceschanged', find)
    return () => (window.speechSynthesis.removeEventListener('voiceschanged', find), window.speechSynthesis.cancel())
  }, [])
  if (!voice) return null
  return (
    <Button
      variant="secondary"
      icon={Volume2}
      className="mt-3"
      onClick={() => {
        window.speechSynthesis.cancel()
        const u = new SpeechSynthesisUtterance(translate('bn', text))
        u.voice = voice
        u.lang = voice.lang
        window.speechSynthesis.speak(u)
      }}
    >
      {t('Read aloud in Bangla')}
    </Button>
  )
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
      <Screen aside={<AdmitSide />} asideClass="top-52">
        <PageHeader title={t('Consent')} sub={t('Required for every admission.')} />
        <Stepper step={5} />
        <ul className="mb-3 grid grid-cols-3 gap-2">
          {(
            [
              [Video, 'Cameras watch for falls'],
              [EyeOff, 'Faces are blurred'],
              [Server, 'Video stays in the hospital'],
            ] as const
          ).map(([Icon, label]) => (
            <li key={label} className="flex flex-col items-center gap-2 rounded-card border border-border-subtle bg-surface p-3 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-primary-50 text-primary-700">
                <Icon className="size-6" strokeWidth={1.75} aria-hidden />
              </span>
              <span className="text-small font-semibold">{t(label)}</span>
            </li>
          ))}
        </ul>
        <Card className="bg-page">
          <p className="text-body">{t('Shanti Hospital uses ward cameras to detect falls and see visits to the bed. Faces are blurred and video stays on the hospital’s own server. Your health data is used for your care during this stay and is added to your Health Profile at discharge.')}</p>
          <ReadAloud text={CONSENT} />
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
            let admittedPt: Patient | undefined
            let bedNo = 0
            let wardId = 'nb'
            write('Patient admitted', (st) => {
              st.admit.consent = { by, guardian: guardian || undefined, method, camera, data, at: new Date().toISOString() }
              commitAdmission(st, me!.id, Date.now())
              const pid = st.admit.done?.patientId
              admittedPt = st.patients.find((x) => x.id === pid)
              const b = st.beds.find((x) => x.id === st.admit.bedId)
              bedNo = b?.number ?? 0
              wardId = b?.wardId ?? 'nb'
            }, { target: d.bedId })
            if (admittedPt && bedNo) {
              publishAdmissionToPlatform({ bedNumber: bedNo, wardId, patient: admittedPt, staffName: me?.name ?? 'Ward staff' })
            }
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
  const { s, can } = useApp()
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
        <div className="rise flex flex-col items-center gap-3 py-4 text-center">
          <CheckCircle2 className="size-16 text-success-text" strokeWidth={1.5} aria-hidden />
          <h1 className="text-h1 font-semibold">{t('{name} is admitted', { name: p.name })}</h1>
          <div className="flex w-full max-w-xs items-center gap-3 rounded-card border border-success-border bg-success-bg p-3 text-left">
            <span className="grid size-12 place-items-center rounded-control bg-success-text text-h2 font-bold text-white tabular">{bed.number}</span>
            <span className="flex-1">
              <span className="block font-semibold">{p.name}</span>
              <StatusChip status="occupied" />
            </span>
            <CheckCircle2 className="size-6 text-success-text" aria-hidden />
          </div>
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
        <div className="no-print mt-6 flex flex-col gap-2">
          {can('giveDose') && (
            <Button full icon={HeartPulse} to={`/patients/${p.id}/vitals/new`}>
              {t('Record first vitals')}
            </Button>
          )}
          <Button full variant="secondary" icon={Printer} onClick={() => window.print()}>
            {t('Print this summary')}
          </Button>
          <Button full variant="secondary" to={`/patients/${p.id}`}>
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
const SAMPLES: Record<'test' | 'imaging' | 'prescription', { title: string; lines: string[]; fields: { key: string; label: string; value: string; confidence: number; line: number }[] }> = {
  test: { title: 'Serum creatinine', lines: ['Shanti Hospital Lab', 'Creatinine 1.1 mg/dL', 'Urea 32 mg/dL'], fields: [{ key: 'cr', label: 'Creatinine', value: '1.1 mg/dL', confidence: 0.95, line: 1 }, { key: 'ur', label: 'Urea', value: '32 mg/dL', confidence: 0.7, line: 2 }] },
  imaging: { title: 'Chest X-ray', lines: ['Chest X-ray PA view', 'No consolidation', 'Heart size normal'], fields: [{ key: 'imp', label: 'Impression', value: 'No consolidation, heart size normal', confidence: 0.9, line: 1 }] },
  prescription: { title: 'Outside prescription', lines: ['Dr. Selim Reza', 'Tab Napa 1 g  SOS', 'for pain'], fields: [{ key: 'l1', label: 'Line 1', value: 'Paracetamol 1 g PO as needed', confidence: 0.88, line: 1 }] },
}
export function AddReport() {
  const t = useT()
  const nav = useNavigate()
  const { s, me, write, toast } = useApp()
  const p = usePatient()!
  const ai = useAiRead()
  const [pages, setPages] = useState<string[]>([])
  const [kind, setKind] = useState<'test' | 'imaging' | 'prescription'>('test')
  const [fields, setFields] = useState<{ key: string; label: string; value: string; confidence: number; line: number; confirmedBy?: string; confirmedAt?: string }[] | null>(null)
  const [line, setLine] = useState<number>()
  const sample = SAMPLES[kind]
  const attach = () => {
    const docId = uid('doc')
    write('Added report', (st) => {
      st.docs.unshift({ id: docId, patientId: p.id, kind, title: sample.title, pages: pages.length, lines: sample.lines, fields: fields!, createdBy: me!.id, createdAt: new Date().toISOString() })
      if (kind === 'prescription') {
        addOrder(st, { patientId: p.id, drug: 'Paracetamol', brand: 'Napa', dose: '1', unit: 'g', route: 'PO', freq: 'prn', times: [], source: 'ai', docId, line: 1, confidence: { drug: 0.9, dose: 0.88, freq: 0.8 }, createdBy: me!.id }, true, Date.now())
      }
    }, { target: p.id })
    toast(kind === 'prescription' ? t('Report attached. Medicines sent for approval.') : t('Report attached'))
    nav(`/documents/${docId}`, { replace: true })
  }
  return (
    <Screen wide={!!fields}>
      <PageHeader title={t('Add report')} />
      <StepTicks label={t('Add report steps')} steps={['Capture', 'AI read', 'Check', 'Attach']} step={fields ? (fields.every((f) => f.confirmedBy) ? 3 : 2) : ai.busy ? 1 : 0} />
      {!fields ? (
        <div className="flex flex-col gap-4">
          <FilterChips label={t('Type')} value={kind} onChange={setKind} options={[{ value: 'test' as const, label: t('Test report') }, { value: 'imaging' as const, label: t('Imaging') }, { value: 'prescription' as const, label: t('Prescription') }]} />
          <PageCapture pages={pages} onAdd={(l) => setPages((x) => [...x, l])} onRemove={(i) => setPages((x) => x.filter((_, j) => j !== i))} onMove={(a, b) => setPages((x) => moved(x, a, b))} />
          {!ai.available && <Note tone="warning">{t('AI reading needs the hospital server, which can’t be reached now. Try again when the banner turns green.')}</Note>}
          <Button full icon={Sparkles} loading={ai.busy} disabled={!pages.length || !ai.available} onClick={() => ai.run(() => setFields(sample.fields.map((f) => ({ ...f }))))}>
            {ai.busy ? t('Reading pages') : t('Read with AI')}
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="lg:sticky lg:top-52 lg:self-start">
            <Paper lines={sample.lines} label={sample.title} hi={line} pickable={fields.map((f) => f.line)} onPick={setLine} />
          </div>
          <div className="flex flex-col gap-3">
            <Meter label={t('Values checked')} value={fields.filter((f) => f.confirmedBy).length} max={fields.length} tone="bg-success-text" />
            {fields.map((f, i) => (
              <Source key={f.key} id={f.key} line={f.line} active={line} onShow={setLine}>
                <AiField label={f.label} value={f.value} confidence={f.confidence} confirmedBy={f.confirmedBy && nameOf(s, f.confirmedBy)} confirmedAt={f.confirmedAt} onConfirm={() => setFields((x) => x!.map((y, j) => (j === i ? { ...y, confirmedBy: me!.id, confirmedAt: new Date().toISOString() } : y)))} />
              </Source>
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
