// Pure state changes shared by screens, the Dev panel and the self-check (scripts/selfcheck.ts).
// Each takes the draft state, the acting staff id and the time. Callers wrap them in write() for audit + offline queue.
import { dosesFor, FREQ_TIMES, shiftDate, shiftEnd, shiftKindAt } from '../lib/clinical'
import { ymd } from '../lib/format'
import { nurseFor, uid } from '../mock/seed'
import type { AppState } from './init'
import type { Alert, DoseStatus, MedOrder, Staff } from '../mock/types'

const bedNoOf = (d: AppState, bedId?: string) => d.beds.find((b) => b.id === bedId)?.number ?? 0

/** Staff ids with a published shift that contains `now` (night shift belongs to the day it started) */
export function onDutyIds(d: Pick<AppState, 'shifts'>, now = new Date()): string[] {
  return d.shifts.filter((s) => s.published && s.date === ymd(shiftDate(now)) && s.kind === shiftKindAt(now)).map((s) => s.staffId)
}

/** The nurse on duty now whose beds include this bed; falls back to the day-shift nurse */
export function assignedNurse(d: Pick<AppState, 'staff' | 'shifts'>, bedNo: number, now = new Date()): Staff | undefined {
  const on = onDutyIds(d, now)
  return d.staff.find((s) => s.role === 'nurse' && !s.isSenior && on.includes(s.id) && s.beds?.includes(bedNo)) ?? nurseFor(bedNo, d.staff)
}

/** End of this person's own shift; null when they have a rota but are off duty now. Staff without a rota (doctors, manager) follow the ward pattern. */
export function myShiftEnd(d: Pick<AppState, 'shifts'>, staffId: string, now = new Date()): Date | null {
  if (!d.shifts.some((s) => s.staffId === staffId)) return shiftEnd(now)
  return onDutyIds(d, now).includes(staffId) ? shiftEnd(now) : null
}

// ---- Doses ----
export function giveDose(d: AppState, doseId: string, status: Extract<DoseStatus, 'given' | 'late' | 'notGiven'>, by: string, now: number, reason?: string) {
  const dose = d.doses.find((x) => x.id === doseId)
  if (!dose || dose.status !== 'due') return false // never overwrite a dose someone already recorded
  Object.assign(dose, { status, by, at: new Date(now).toISOString(), reason })
  // the overdue alert for this dose is done
  for (const a of d.alerts) if (a.doseId === doseId && !a.closedAt) Object.assign(a, { ackBy: by, ackAt: dose.at, closedAt: dose.at })
  return true
}

// ---- Medicine approval (rule 1: AI drafts, a person confirms) ----
export function approveOrder(d: AppState, orderId: string, by: string, now: number) {
  const o = d.orders.find((x) => x.id === orderId)
  if (!o || o.status !== 'awaiting') return
  Object.assign(o, { status: 'active', decidedBy: by, decidedAt: new Date(now).toISOString() })
  if (!o.times.length && o.freq !== 'prn') o.times = FREQ_TIMES[o.freq]
  d.doses.push(...dosesFor(o, now, () => uid('d')))
  closeApprovalAlertIfDone(d, now)
}
export function rejectOrder(d: AppState, orderId: string, by: string, now: number, reason: string) {
  const o = d.orders.find((x) => x.id === orderId)
  if (!o || o.status !== 'awaiting') return
  Object.assign(o, { status: 'rejected', decidedBy: by, decidedAt: new Date(now).toISOString(), reason })
  closeApprovalAlertIfDone(d, now)
}
/** Keeps the "awaiting approval" alert's count right; closes it when nothing waits */
export function closeApprovalAlertIfDone(d: AppState, now: number) {
  const n = new Set(d.orders.filter((o) => o.status === 'awaiting').map((o) => o.requestId)).size
  for (const a of d.alerts) if (a.kind === 'approval' && !a.closedAt) n ? (a.vars = { n }) : (a.closedAt = new Date(now).toISOString())
}

/** Incoming nurse acknowledges; the "Handover to acknowledge" alert is done too */
export function ackHandover(d: AppState, handoverId: string, now: number) {
  const h = d.handovers.find((x) => x.id === handoverId)
  if (!h || h.ackAt) return
  h.ackAt = new Date(now).toISOString()
  for (const a of d.alerts) if (a.kind === 'handover' && !a.closedAt && a.to.includes(h.to)) Object.assign(a, { ackBy: h.to, ackAt: h.ackAt, closedAt: h.ackAt })
}

/** New order. Doctor: active now. Intern or nurse: awaiting approval (never reaches a dose list until approved). */
export function addOrder(d: AppState, o: Omit<MedOrder, 'id' | 'status' | 'createdAt'>, needsApproval: boolean, now: number) {
  const order: MedOrder = { ...o, id: uid('o'), status: 'awaiting', createdAt: new Date(now).toISOString(), requestId: needsApproval ? uid('req') : undefined }
  d.orders.push(order)
  if (needsApproval) notifyApprovers(d, now)
  else approveOrder(d, order.id, o.createdBy, now)
  return order
}
export function notifyApprovers(d: AppState, now: number) {
  const n = new Set(d.orders.filter((o) => o.status === 'awaiting').map((o) => o.requestId)).size
  const open = d.alerts.find((a) => a.kind === 'approval' && !a.closedAt)
  if (open) Object.assign(open, { vars: { n }, at: new Date(now).toISOString() })
  else d.alerts.unshift({ id: uid('a'), tier: 'normal', kind: 'approval', title: 'Medicines awaiting approval', body: '{n} medicine lists are waiting.', vars: { n }, at: new Date(now).toISOString(), to: ['doctor', 'seniorNurse'] })
}

export function stopOrHold(d: AppState, orderId: string, status: 'stopped' | 'held', by: string, now: number, reason: string) {
  const o = d.orders.find((x) => x.id === orderId)
  if (!o) return
  Object.assign(o, { status, decidedBy: by, decidedAt: new Date(now).toISOString(), reason })
  if (status === 'stopped') d.doses = d.doses.filter((x) => !(x.orderId === orderId && x.status === 'due'))
  else for (const x of d.doses) if (x.orderId === orderId && x.status === 'due') Object.assign(x, { status: 'held', reason: `Held: ${reason}`, by, at: new Date(now).toISOString() })
  const p = d.patients.find((x) => x.id === o.patientId)
  const bedNo = bedNoOf(d, p?.bedId)
  const nurse = assignedNurse(d, bedNo, new Date(now))
  d.alerts.unshift({ id: uid('a'), tier: 'normal', kind: 'stop', title: status === 'stopped' ? '{drug} stopped: Bed {bed}' : '{drug} held: Bed {bed}', body: 'Reason: {reason}', vars: { drug: o.drug, bed: bedNo, reason }, patientId: o.patientId, bedId: p?.bedId, at: new Date(now).toISOString(), to: nurse ? [nurse.id] : ['staffNurse'] })
}
export function resumeOrder(d: AppState, orderId: string, by: string, now: number) {
  const o = d.orders.find((x) => x.id === orderId)
  if (!o || o.status !== 'held') return
  Object.assign(o, { status: 'active', decidedBy: by, decidedAt: new Date(now).toISOString(), reason: undefined })
  d.doses.push(...dosesFor(o, now, () => uid('d')))
}

// ---- Fall alarm (W42): assigned nurse first, everyone after 60 s ----
export const ESCALATE_MS = 60000
export function raiseFall(d: AppState, bedId: string, now: number): Alert {
  const bed = d.beds.find((b) => b.id === bedId)!
  const nurse = assignedNurse(d, bed.number, new Date(now))
  const a: Alert = { id: uid('a'), tier: 'critical', kind: 'fall', title: 'Fall: Bed {bed}', vars: { bed: bed.number }, patientId: bed.patientId, bedId, at: new Date(now).toISOString(), to: nurse ? [nurse.id] : ['staffNurse'] }
  d.alerts.unshift(a)
  return a
}
/** Returns true if anything escalated */
export function escalateFalls(d: AppState, now: number) {
  let changed = false
  for (const a of d.alerts) {
    if (a.kind !== 'fall' || a.goingBy || a.closedAt || a.escalatedAt) continue
    if (now - new Date(a.at).getTime() >= ESCALATE_MS) {
      const duty = d.staff.find((s) => s.dutyDoctor)?.id
      a.escalatedAt = new Date(now).toISOString()
      a.to = [...new Set([...a.to, 'staffNurse', 'seniorNurse', 'manager', ...(duty ? [duty] : [])])]
      changed = true
    }
  }
  return changed
}
export function iAmGoing(d: AppState, alertId: string, by: string, now: number) {
  const a = d.alerts.find((x) => x.id === alertId)
  if (!a || a.goingBy) return false // someone is already going: others see who
  Object.assign(a, { goingBy: by, goingAt: new Date(now).toISOString(), ackBy: by, ackAt: new Date(now).toISOString() })
  return true
}
export function recordFallOutcome(d: AppState, alertId: string, outcome: 'none' | 'injury' | 'false', note: string, by: string, now: number) {
  const a = d.alerts.find((x) => x.id === alertId)
  if (!a) return
  const at = new Date(now).toISOString()
  Object.assign(a, { outcome, outcomeNote: note, closedAt: at, ackBy: a.ackBy ?? by, ackAt: a.ackAt ?? at, goingBy: a.goingBy ?? by })
  if (outcome === 'injury') {
    const p = d.patients.find((x) => x.id === a.patientId)
    const duty = d.staff.find((s) => s.dutyDoctor)?.id
    d.alerts.unshift({ id: uid('a'), tier: 'high', kind: 'result', title: 'Injury after fall: Bed {bed}', body: 'Please review the patient. {note}', vars: { bed: a.vars?.bed ?? '', note }, patientId: a.patientId, bedId: a.bedId, at, to: [p?.attending ?? 'doctor', ...(duty ? [duty] : [])] })
  }
}

// ---- Sync: replay the offline queue. Conflicts are created, never auto-overwritten. ----
export function replayQueue(d: AppState, now: number) {
  if (d.pending.length && d.dev.conflictArmed) {
    const p = d.pending.find((x) => x.kind === 'dose' && x.target)
    const dose = p && d.doses.find((x) => x.id === p.target)
    if (p && dose) {
      const other = d.staff.find((s) => s.isSenior && s.id !== p.by) ?? d.staff.find((s) => s.role === 'nurse' && s.id !== p.by)!
      d.conflicts.push({
        id: uid('c'), doseId: dose.id, createdAt: new Date(now).toISOString(),
        local: { by: dose.by ?? p.by, at: dose.at ?? p.at, status: dose.status },
        server: { by: other.id, at: new Date(new Date(dose.at ?? p.at).getTime() + 2 * 60000).toISOString(), status: 'given' },
      })
      d.alerts.unshift({ id: uid('a'), tier: 'normal', kind: 'conflict', title: 'Sync conflict', body: 'A dose was marked by two people. Choose which record stands.', doseId: dose.id, at: new Date(now).toISOString(), to: [p.by] })
      d.dev.conflictArmed = false
    }
  }
  d.pending = []
  d.lastSynced = new Date(now).toISOString()
}
