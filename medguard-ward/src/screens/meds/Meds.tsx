// E. Medicines: W33 Approval queue, W34 Approve medicines, W35 Medicine order, W37 Give dose, W38 Overdue dose
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, ClipboardCheck, Eye, EyeOff, Pencil, Send, XCircle } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../state/store'
import { approvalRequests, bedNoOf, nameOf, orderOf, patientById } from '../../state/select'
import { addOrder, approveOrder, assignedNurse, giveDose, rejectOrder } from '../../state/actions'
import { allergyConflict, doseGroup, duplicateOf, FORMULARY, FREQ_LABEL, FREQ_TIMES, medLine, NOT_GIVEN_REASONS, ROUTES, UNITS } from '../../lib/clinical'
import { dur, fmtDateTime, fmtHHMM, fmtTime } from '../../lib/format'
import { useFakeLoad } from '../../mock/api'
import type { Allergy, Freq, MedOrder } from '../../mock/types'
import type { DraftLine } from '../../state/init'
import { Button, Card, Checkbox, Input, List, ListRow, Note, PageHeader, Radio, Screen, Select, Textarea, cx } from '../../components/ui'
import { SourceLabel, StatusChip, TONE } from '../../components/status'
import { PatientHeader } from '../../components/patient'
import { ConfirmDialog, Sheet } from '../../components/overlays'
import { Paper } from '../../components/media'
import { EmptyState, Loadable, NoAccess } from '../../components/states'
import { useOpenSheet } from '../../components/DoseRow'
import { usePatient } from '../patients/Profile'

// ---- W33 Approval queue: oldest first ----
export function ApprovalQueue() {
  const t = useT()
  const { s } = useApp()
  const { state, retry } = useFakeLoad('approvals')
  const reqs = approvalRequests(s)
  return (
    <Screen>
      <PageHeader title={t('Approval queue')} sub={t('AI-read and nurse-entered medicines reach the dose list only after you approve them.')} back={false} />
      <Loadable state={state} retry={retry}>
        {reqs.length ? (
          <List>
            {reqs.map((r) => {
              const p = patientById(s, r.patientId)
              return (
                <ListRow
                  key={r.id}
                  icon={ClipboardCheck}
                  iconTone="warning"
                  to={`/approvals/${r.id}`}
                  title={`${t('Bed {n}', { n: bedNoOf(s, p) })} · ${p?.name ?? t('New admission')}`}
                  sub={`${t('{n} medicines', { n: r.lines.length })} · ${r.source === 'ai' ? t('AI read') : r.source === 'intern' ? t('Intern draft') : t('Nurse entered')} · ${t('by {name}', { name: nameOf(s, r.createdBy) })} · ${fmtDateTime(r.createdAt)}`}
                  right={<StatusChip status="awaiting" />}
                />
              )
            })}
          </List>
        ) : (
          <EmptyState art="docs" text={t('Nothing waiting for approval.')} />
        )}
      </Loadable>
    </Screen>
  )
}

type LineLike = Pick<DraftLine, 'id' | 'drug' | 'brand' | 'dose' | 'unit' | 'route' | 'freq' | 'confidence' | 'decision' | 'reason'> & { instructions?: string }

/**
 * Per-line approval used by W34 and admission W29: each extracted line beside the prescription image,
 * Approve / Edit / Reject per line, allergy conflict as a danger banner that must be acknowledged.
 */
export function ApproveLines({ lines, allergies, active, original, onApprove, onReject, onEdit }: { lines: LineLike[]; allergies?: Allergy[]; active: MedOrder[]; original?: { lines: string[]; label: string }; onApprove: (id: string) => void; onReject: (id: string, reason: string) => void; onEdit: (id: string, patch: Partial<LineLike>) => void }) {
  const t = useT()
  const [ack, setAck] = useState<Record<string, boolean>>({})
  const [editing, setEditing] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState<LineLike | null>(null)
  const [showOrig, setShowOrig] = useState(true)
  return (
    <div className={cx('grid gap-4', original && showOrig && 'lg:grid-cols-[minmax(280px,2fr)_3fr]')}>
      {original && (
        <div className="lg:sticky lg:top-20 lg:self-start">
          <Button variant="tertiary" icon={showOrig ? EyeOff : Eye} onClick={() => setShowOrig((v) => !v)}>
            {showOrig ? t('Hide original') : t('View original')}
          </Button>
          {showOrig && <Paper lines={original.lines} label={original.label} className="mt-2" />}
        </div>
      )}
      <ul className="flex flex-col gap-3">
        {lines.map((l) => {
          const clash = allergyConflict(l.drug, allergies)
          const dup = duplicateOf(l.drug, active)
          const needsAck = !!clash || !!dup
          const low = (k: 'drug' | 'dose' | 'freq') => (l.confidence[k] ?? 1) < 0.75
          const field = (k: 'drug' | 'dose' | 'freq', v: string) => (
            <span className={cx('rounded px-1', low(k) && !l.decision && 'border border-dashed border-warning-border bg-check-bg text-check-text')} title={low(k) ? t('Low confidence') : undefined}>
              {v}
              {low(k) && !l.decision && <AlertTriangle className="ml-0.5 inline size-4" aria-label={t('Low confidence')} />}
            </span>
          )
          return (
            <li key={l.id} className={cx('rounded-card border bg-surface p-4', l.decision === 'approved' ? 'border-success-border' : l.decision === 'rejected' ? 'border-border-subtle opacity-80' : clash ? 'border-2 border-danger-border' : 'border-border-subtle')}>
              {clash && !l.decision && (
                <div role="alert" className={cx('mb-3 flex gap-2 rounded-control border p-3 font-semibold', TONE.danger)}>
                  <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
                  <span>{t('Allergy conflict: {drug} and the patient’s {allergy} allergy ({reaction}).', { drug: l.drug, allergy: clash.name, reaction: clash.reaction ?? t('reaction not recorded') })}</span>
                </div>
              )}
              {dup && !l.decision && (
                <div role="alert" className={cx('mb-3 flex gap-2 rounded-control border p-3 font-semibold', TONE.warning)}>
                  <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
                  <span>{t('Same drug already active: {line}', { line: medLine(dup) })}</span>
                </div>
              )}
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-h3 font-semibold tabular">
                    {field('drug', l.drug)} {field('dose', `${l.dose} ${l.unit}`)} {l.route}
                  </p>
                  <p className="text-body text-ink-700">
                    {l.brand && `${l.brand} · `}
                    {field('freq', t(FREQ_LABEL[l.freq]))}
                  </p>
                  {l.instructions && <p className="mt-1 text-small">{l.instructions}</p>}
                </div>
                {l.decision ? <StatusChip status={l.decision} /> : <span className={cx('rounded-full border px-2 py-0.5 text-caption font-semibold', TONE.check)}>{t('AI read: check this')}</span>}
              </div>
              {l.decision === 'rejected' && l.reason && <SourceLabel className="mt-1">{t('Reason')}: {l.reason}</SourceLabel>}

              {editing === l.id && <LineEditor line={l} onDone={(patch) => (onEdit(l.id, patch), setEditing(null))} onCancel={() => setEditing(null)} />}

              {!l.decision && editing !== l.id && (
                <>
                  {needsAck && (
                    <Checkbox label={clash ? t('I have checked the allergy and still want to approve') : t('I have checked the duplicate')} checked={!!ack[l.id]} onChange={(v) => setAck((a) => ({ ...a, [l.id]: v }))} />
                  )}
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <Button variant="secondary" icon={XCircle} onClick={() => setRejecting(l)}>
                      {t('Reject')}
                    </Button>
                    <Button variant="secondary" icon={Pencil} onClick={() => setEditing(l.id)}>
                      {t('Edit')}
                    </Button>
                    <Button icon={CheckCircle2} disabled={needsAck && !ack[l.id]} onClick={() => onApprove(l.id)}>
                      {t('Approve')}
                    </Button>
                  </div>
                </>
              )}
            </li>
          )
        })}
      </ul>
      <ConfirmDialog
        open={!!rejecting}
        onClose={() => setRejecting(null)}
        title={rejecting ? t('Reject {drug}?', { drug: rejecting.drug }) : ''}
        body={t('This line will not reach the dose list. The person who sent it sees your reason.')}
        confirmLabel={t('Reject line')}
        destructive
        reason={t('Reason')}
        reasonRequired
        onConfirm={(r) => rejecting && onReject(rejecting.id, r)}
      />
    </div>
  )
}

function LineEditor({ line, onDone, onCancel }: { line: LineLike; onDone: (p: Partial<LineLike>) => void; onCancel: () => void }) {
  const t = useT()
  const [v, setV] = useState({ drug: line.drug, dose: line.dose, unit: line.unit, route: line.route, freq: line.freq })
  return (
    <div className="mt-3 grid gap-3 rounded-control bg-page p-3 sm:grid-cols-2">
      <Input label={t('Drug')} value={v.drug} onChange={(e) => setV({ ...v, drug: e.target.value })} />
      <Input label={t('Dose')} value={v.dose} inputMode="decimal" onChange={(e) => setV({ ...v, dose: e.target.value })} />
      <Select label={t('Unit')} value={v.unit} onChange={(e) => setV({ ...v, unit: e.target.value })}>
        {UNITS.map((u) => <option key={u}>{u}</option>)}
      </Select>
      <Select label={t('Route')} value={v.route} onChange={(e) => setV({ ...v, route: e.target.value })}>
        {ROUTES.map((u) => <option key={u}>{u}</option>)}
      </Select>
      <Select label={t('Frequency')} className="sm:col-span-2" value={v.freq} onChange={(e) => setV({ ...v, freq: e.target.value as Freq })}>
        {(Object.keys(FREQ_LABEL) as Freq[]).map((f) => <option key={f} value={f}>{t(FREQ_LABEL[f])}</option>)}
      </Select>
      <div className="flex gap-2 sm:col-span-2">
        <Button variant="secondary" full onClick={onCancel}>
          {t('Cancel')}
        </Button>
        <Button full disabled={!v.drug.trim() || !v.dose.trim()} onClick={() => onDone({ ...v, confidence: { drug: 1, dose: 1, freq: 1 } })}>
          {t('Save changes')}
        </Button>
      </div>
    </div>
  )
}

// ---- W34 Approve medicines ----
export function ApproveMeds() {
  const t = useT()
  const { id } = useParams()
  const nav = useNavigate()
  const { s, me, write, toast } = useApp()
  const { state, retry } = useFakeLoad(`appr-${id}`)
  const all = s.orders.filter((o) => o.requestId === id)
  const p = patientById(s, all[0]?.patientId)
  const doc = s.docs.find((d) => d.id === all[0]?.docId)
  if (!all.length || !p)
    return (
      <Screen>
        <EmptyState art="docs" text={t('This request was not found. It may have been handled already.')} action={<Button variant="secondary" to="/approvals">{t('Approval queue')}</Button>} />
      </Screen>
    )
  const lines: LineLike[] = all.map((o) => ({ ...o, confidence: o.source === 'ai' ? (o.confidence ?? {}) : { drug: 1, dose: 1, freq: 1 }, decision: o.status === 'active' ? 'approved' : o.status === 'rejected' ? 'rejected' : undefined }))
  const done = lines.every((l) => l.decision)
  const active = s.orders.filter((o) => o.patientId === p.id && o.status === 'active' && o.requestId !== id)
  return (
    <div>
      <PatientHeader p={p} />
      <Screen wide>
        <PageHeader
          title={t('Approve medicines')}
          sub={`${all[0].source === 'ai' ? t('AI read from a prescription photo') : all[0].source === 'intern' ? t('Drafted by an intern') : t('Entered by a nurse')} · ${t('sent by {name}', { name: nameOf(s, all[0].createdBy) })}, ${fmtDateTime(all[0].createdAt)}`}
        />
        <Loadable state={state} retry={retry}>
          {!doc && <Note tone="info" className="mb-3">{t('No prescription photo: this was typed in the app. Check it against the patient’s chart.')}</Note>}
          <ApproveLines
            lines={lines}
            allergies={p.allergies}
            active={active}
            original={doc ? { lines: doc.lines, label: `${doc.title} · ${fmtDateTime(doc.createdAt)}` } : undefined}
            onApprove={(oid) => {
              write('Approved medicine', (d) => approveOrder(d, oid, me!.id, Date.now()), { target: oid })
              toast(t('Approved. Added to the dose list.'))
            }}
            onReject={(oid, reason) => {
              write('Rejected medicine', (d) => rejectOrder(d, oid, me!.id, Date.now(), reason), { target: oid })
              toast(t('Line rejected'))
            }}
            onEdit={(oid, patch) => write('Edited medicine line', (d) => void Object.assign(d.orders.find((o) => o.id === oid)!, patch, patch.freq ? { times: FREQ_TIMES[patch.freq] } : {}), { target: oid })}
          />
          {done && (
            <Note tone="success" icon={CheckCircle2} className="mt-4">
              <p className="font-semibold">{t('All lines handled.')}</p>
              <Button className="mt-2" variant="secondary" onClick={() => nav('/approvals')}>
                {t('Back to approval queue')}
              </Button>
            </Note>
          )}
        </Loadable>
      </Screen>
    </div>
  )
}

// ---- W35 Medicine order (doctor: active; intern: draft needing approval) ----
export function MedicineOrder() {
  const t = useT()
  const nav = useNavigate()
  const { s, me, can, write, toast } = useApp()
  const p = usePatient()!
  const draft = !can('order')
  const [f, setF] = useState({ drug: '', brand: '', dose: '', unit: 'mg', route: 'PO', freq: 'once' as Freq, times: FREQ_TIMES.once.join(', '), days: '5', prn: false, instructions: '' })
  const [ack, setAck] = useState(false)
  const [tried, setTried] = useState(false)
  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }))
  const formulary = FORMULARY.find((x) => x.drug.toLowerCase() === f.drug.trim().toLowerCase())
  const clash = f.drug.trim() ? allergyConflict(f.drug, p.allergies) : undefined
  const dup = f.drug.trim() ? duplicateOf(f.drug, s.orders.filter((o) => o.patientId === p.id)) : undefined
  const times = f.prn ? [] : f.times.split(/[,\s]+/).filter(Boolean)
  const badTime = times.some((x) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(x))
  const errs = { drug: !f.drug.trim() ? t('Choose a drug from the formulary.') : '', dose: !/^\d+(\.\d+)?(\/\d+)?$/.test(f.dose.trim()) ? t('Enter the dose as a number, for example 500.') : '', times: !f.prn && (badTime || !times.length) ? t('Enter times as HH:MM, for example 08:00, 20:00.') : '' }
  const ok = !errs.drug && !errs.dose && !errs.times && (!(clash || dup) || ack)
  const submit = () => {
    setTried(true)
    if (!ok) return
    const freq: Freq = f.prn ? 'prn' : f.freq
    write(draft ? 'Drafted medicine order' : 'Ordered medicine', (d) =>
      void addOrder(d, { patientId: p.id, drug: formulary?.drug ?? f.drug.trim(), brand: formulary?.brand ?? (f.brand || undefined), dose: f.dose.trim(), unit: f.unit, route: f.route, freq, times, days: Number(f.days) || undefined, instructions: f.instructions || undefined, source: draft ? 'intern' : 'doctor', createdBy: me!.id }, draft, Date.now()),
      { target: p.id },
    )
    toast(draft ? t('Sent for approval') : t('Order saved. Doses added to the list.'))
    nav(`/patients/${p.id}/meds`)
  }
  return (
    <Screen>
      <PageHeader title={draft ? t('Draft medicine order') : t('Medicine order')} sub={draft ? t('Interns draft orders. A doctor or senior nurse approves before any dose is scheduled.') : undefined} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Input
            label={t('Drug (formulary)')}
            list="formulary"
            value={f.drug}
            onChange={(e) => {
              const m = FORMULARY.find((x) => x.drug.toLowerCase() === e.target.value.toLowerCase())
              set({ drug: e.target.value, ...(m ? { unit: m.unit, route: m.route, brand: m.brand } : {}) })
            }}
            error={tried ? errs.drug : ''}
            hint={formulary ? `${t('Brand')}: ${formulary.brand}` : f.drug ? t('Not in the formulary. Check the spelling.') : t('Start typing, for example Metformin')}
          />
          <datalist id="formulary">
            {FORMULARY.map((x) => (
              <option key={x.drug} value={x.drug}>
                {x.brand}
              </option>
            ))}
          </datalist>
        </div>
        <Input label={t('Dose')} inputMode="decimal" value={f.dose} onChange={(e) => set({ dose: e.target.value })} unit={f.unit} error={tried ? errs.dose : ''} />
        <Select label={t('Unit')} value={f.unit} onChange={(e) => set({ unit: e.target.value })}>
          {UNITS.map((u) => <option key={u}>{u}</option>)}
        </Select>
        <Select label={t('Route')} value={f.route} onChange={(e) => set({ route: e.target.value })}>
          {ROUTES.map((u) => <option key={u}>{u}</option>)}
        </Select>
        <Select label={t('Frequency')} value={f.prn ? 'prn' : f.freq} disabled={f.prn} onChange={(e) => set({ freq: e.target.value as Freq, times: FREQ_TIMES[e.target.value as Freq].join(', ') })}>
          {(Object.keys(FREQ_LABEL) as Freq[]).filter((x) => x !== 'prn').map((x) => <option key={x} value={x}>{t(FREQ_LABEL[x])}</option>)}
        </Select>
        {!f.prn && <Input label={t('Times')} value={f.times} onChange={(e) => set({ times: e.target.value })} error={tried ? errs.times : ''} hint={times.length && !badTime ? times.map(fmtHHMM).join(', ') : undefined} />}
        <Input label={t('Duration')} inputMode="numeric" value={f.days} onChange={(e) => set({ days: e.target.value.replace(/\D/g, '') })} unit={t('days')} />
        <div className="sm:col-span-2">
          <Checkbox label={t('As needed (PRN)')} checked={f.prn} onChange={(v) => set({ prn: v })} />
        </div>
        <Textarea className="sm:col-span-2" label={t('Instructions')} value={f.instructions} onChange={(e) => set({ instructions: e.target.value })} hint={t('Optional. For example: after food, hold if BP below 100.')} />
      </div>
      {(clash || dup) && (
        <div className="mt-4 flex flex-col gap-2">
          {clash && <Note tone="danger" icon={AlertTriangle}>{t('Allergy conflict: {drug} and the patient’s {allergy} allergy ({reaction}).', { drug: f.drug, allergy: clash.name, reaction: clash.reaction ?? t('reaction not recorded') })}</Note>}
          {dup && <Note tone="warning" icon={AlertTriangle}>{t('Same drug already active: {line}', { line: medLine(dup) })}</Note>}
          <Checkbox label={t('I have checked this warning and want to continue')} checked={ack} onChange={setAck} />
        </div>
      )}
      <div className="mt-6 flex gap-3">
        <Button variant="secondary" full onClick={() => nav(-1)}>
          {t('Cancel')}
        </Button>
        <Button full icon={draft ? Send : CheckCircle2} onClick={submit}>
          {draft ? t('Send for approval') : t('Save order')}
        </Button>
      </div>
    </Screen>
  )
}

// ---- W37 Give dose (sheet). Identity + allergy strip first. Never animated or delayed. ----
export function GiveDose() {
  const t = useT()
  const { doseId } = useParams()
  const nav = useNavigate()
  const loc = useLocation()
  const { s, me, can, write, toast, connected, now } = useApp()
  const [mode, setMode] = useState<'main' | 'notGiven'>('main')
  const [reason, setReason] = useState('')
  const [ackAllergy, setAckAllergy] = useState(false)
  const dose = s.doses.find((d) => d.id === doseId)
  const o = orderOf(s, dose)
  const p = patientById(s, dose?.patientId)
  const close = () => ((loc.state as { bg?: unknown } | null)?.bg ? nav(-1) : nav('/home', { replace: true }))
  if (!dose || !o || !p)
    return (
      <Sheet open onClose={close} title={t('Give dose')} instant>
        <EmptyState art="pills" text={t('This dose is no longer on the list. It may have been stopped.')} />
      </Sheet>
    )
  const clash = allergyConflict(o.drug, p.allergies)
  const g = doseGroup(dose, now)
  const save = (status: 'given' | 'late' | 'notGiven', why?: string) => {
    write(status === 'notGiven' ? `Dose not given: ${o.drug}` : `Dose given: ${o.drug}`, (d) => void giveDose(d, dose.id, status, me!.id, Date.now(), why), { target: dose.id, kind: 'dose' })
    toast(connected ? (status === 'notGiven' ? t('Saved: not given') : t('Dose saved')) : t('Saved on this device. Will sync.'))
    close()
  }
  return (
    <Sheet
      open
      onClose={close}
      instant
      title={t('Give dose')}
      header={<PatientHeader p={p} sticky={false} />}
      footer={
        dose.status !== 'due' || !can('giveDose') ? undefined : mode === 'main' ? (
          <div className="flex flex-col gap-2">
            <Button big full disabled={!!clash && !ackAllergy} onClick={() => save(g === 'overdue' ? 'late' : 'given')}>
              {t('Given')}
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" disabled={!!clash && !ackAllergy} onClick={() => save('late')}>
                {t('Given late')}
              </Button>
              <Button variant="secondary" onClick={() => setMode('notGiven')}>
                {t('Not given')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setMode('main')}>
              {t('Back')}
            </Button>
            <Button disabled={!reason} onClick={() => save('notGiven', reason)}>
              {t('Save: not given')}
            </Button>
          </div>
        )
      }
    >
      {!can('giveDose') ? (
        <NoAccess />
      ) : (
        <div className="flex flex-col gap-3 pt-3">
          <div>
            <p className="text-h2 font-semibold">
              {o.drug} {o.brand && <span className="font-normal text-ink-700">({o.brand})</span>}
            </p>
            <p className="text-h3 font-semibold tabular">
              {o.dose} {o.unit} · {o.route} · {t('due {time}', { time: fmtTime(dose.due) })}
            </p>
            {o.instructions && <p className="mt-1 text-body">{o.instructions}</p>}
            <div className="mt-2">
              <StatusChip status={dose.status !== 'due' ? dose.status : g === 'overdue' ? 'overdue' : g === 'now' ? 'due' : 'next'} label={g === 'overdue' && dose.status === 'due' ? t('Overdue {d}', { d: dur(now - new Date(dose.due).getTime()) }) : undefined} />
            </div>
          </div>
          {/* Rule 3: honest camera wording */}
          {dose.cameraVisitAt ? (
            <p className={cx('flex items-center gap-2 rounded-control border px-3 py-2 font-semibold', TONE.info)}>
              <Eye className="size-5" aria-hidden />
              {t('Visit seen by camera {time}', { time: fmtTime(dose.cameraVisitAt) })}
            </p>
          ) : (
            <p className={cx('flex items-center gap-2 rounded-control border px-3 py-2', TONE.neutral)}>
              <EyeOff className="size-5" aria-hidden />
              {t('No visit seen by camera yet')}
            </p>
          )}
          {clash && dose.status === 'due' && (
            <div role="alert" className={cx('rounded-control border p-3', TONE.danger)}>
              <p className="flex gap-2 font-semibold">
                <AlertTriangle className="size-5 shrink-0" aria-hidden />
                {t('Allergy conflict: {drug} and the patient’s {allergy} allergy ({reaction}).', { drug: o.drug, allergy: clash.name, reaction: clash.reaction ?? t('reaction not recorded') })}
              </p>
              <Checkbox label={t('I checked with the doctor. Give anyway.')} checked={ackAllergy} onChange={setAckAllergy} />
            </div>
          )}
          {dose.status !== 'due' && (
            <Note tone={dose.status === 'given' || dose.status === 'late' ? 'success' : 'neutral'} icon={CheckCircle2}>
              {t('Already recorded: {status} by {name}, {time}', { status: t({ given: 'Given', late: 'Given late', notGiven: 'Not given', held: 'Held', missed: 'Missed', due: '' }[dose.status]), name: nameOf(s, dose.by), time: dose.at ? fmtDateTime(dose.at) : '' })}
              {dose.reason && ` · ${t(dose.reason)}`}
            </Note>
          )}
          {mode === 'notGiven' && (
            <Radio name="why" legend={t('Why was it not given?')} value={reason} onChange={setReason} options={NOT_GIVEN_REASONS.map((r) => ({ value: r, label: t(r) }))} />
          )}
        </div>
      )}
    </Sheet>
  )
}

// ---- W38 Overdue dose ----
export function OverdueDose() {
  const t = useT()
  const { doseId } = useParams()
  const nav = useNavigate()
  const open = useOpenSheet()
  const { s, me, write, toast, now } = useApp()
  const [reason, setReason] = useState('')
  const dose = s.doses.find((d) => d.id === doseId)
  const o = orderOf(s, dose)
  const p = patientById(s, dose?.patientId)
  if (!dose || !o || !p)
    return (
      <Screen>
        <EmptyState art="pills" text={t('This dose is no longer on the list.')} />
      </Screen>
    )
  const nurse = assignedNurse(s, bedNoOf(s, p), new Date(now))
  return (
    <div>
      <PatientHeader p={p} />
      <Screen>
        <PageHeader title={t('Overdue dose')} />
        <Card className={cx(dose.status === 'due' && 'border-danger-border bg-danger-bg')}>
          <p className="text-h3 font-semibold tabular">{medLine(o)}</p>
          <p className="mt-1 text-body tabular">
            {t('Due {time}', { time: fmtTime(dose.due) })} ·{' '}
            {dose.status === 'due' ? <strong className="text-danger-text">{t('{d} late', { d: dur(now - new Date(dose.due).getTime()) })}</strong> : <StatusChip status={dose.status} />}
          </p>
          <p className="mt-1 text-small text-ink-700">{t('Assigned nurse')}: {nurse?.short ?? '—'}</p>
        </Card>
        {dose.status === 'due' ? (
          <>
            <Button big full className="mt-4" onClick={() => open(`/doses/${dose.id}`)}>
              {t('Give now')}
            </Button>
            <Card className="mt-4">
              <Radio name="why" legend={t('Or record why it was not given')} value={reason} onChange={setReason} options={NOT_GIVEN_REASONS.map((r) => ({ value: r, label: t(r) }))} />
              <Button
                variant="secondary"
                full
                className="mt-3"
                disabled={!reason}
                onClick={() => {
                  write(`Dose not given: ${o.drug}`, (d) => void giveDose(d, dose.id, 'notGiven', me!.id, Date.now(), reason), { target: dose.id, kind: 'dose' })
                  toast(t('Saved: not given'))
                  nav(-1)
                }}
              >
                {t('Save reason')}
              </Button>
            </Card>
          </>
        ) : (
          <Note tone="success" className="mt-4">{t('This dose has been recorded.')}</Note>
        )}
      </Screen>
    </div>
  )
}
