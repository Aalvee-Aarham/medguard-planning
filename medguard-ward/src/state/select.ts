// Read helpers over the store. Plain functions so screens and the self-check share them.
import type { AppState } from './init'
import type { Alert, Dose, Patient, Staff } from '../mock/types'
import { roleKey } from '../lib/perms'
import { doseGroup } from '../lib/clinical'
import { assignedNurse } from './actions'

export const staffById = (s: AppState, id?: string) => s.staff.find((x) => x.id === id)
export const nameOf = (s: AppState, id?: string) => staffById(s, id)?.short ?? '—'
export const patientById = (s: AppState, id?: string) => s.patients.find((p) => p.id === id)
export const bedById = (s: AppState, id?: string) => s.beds.find((b) => b.id === id)
export const bedNoOf = (s: AppState, p?: Patient) => bedById(s, p?.bedId)?.number ?? 0
export const ward = (s: AppState) => s.wards.find((w) => w.id === s.session.wardId) ?? s.wards[0]
export const cameraFor = (s: AppState, bedId?: string) => {
  const b = bedById(s, bedId)
  return s.wards.find((w) => w.id === b?.wardId)?.cameras.find((c) => b && b.number >= c.from && b.number <= c.to)?.id ?? '—'
}

/** Admitted patients in the current ward, sorted by bed */
export function wardPatients(s: AppState) {
  return s.patients
    .filter((p) => p.status === 'admitted' && bedById(s, p.bedId)?.wardId === s.session.wardId)
    .sort((a, b) => bedNoOf(s, a) - bedNoOf(s, b))
}

/** Patients this person looks after. Senior nurse and others with no beds: the whole ward. */
export function myPatients(s: AppState, me?: Staff) {
  const all = wardPatients(s)
  if (!me) return all
  if (me.role === 'doctor') {
    const lead = me.tier === 'intern' ? me.supervisor : me.id
    return all.filter((p) => p.attending === lead)
  }
  if (me.beds?.length) return all.filter((p) => me.beds!.includes(bedNoOf(s, p)))
  return all
}

export const pendingDoses = (s: AppState, patients: Patient[]): Dose[] => {
  const ids = new Set(patients.map((p) => p.id))
  return s.doses.filter((d) => d.status === 'due' && ids.has(d.patientId))
}
/** Patient list "most urgent first": overdue (most late first), then an open high or critical alert, then a dose due now, then bed number */
export function byUrgency(s: AppState, me: Staff | undefined, patients: Patient[], now: number): Patient[] {
  const alerting = new Set(myAlerts(s, me).filter((a) => !a.closedAt && !a.ackAt && a.tier !== 'normal').map((a) => a.patientId))
  const rank = (p: Patient): [number, number, number] => {
    const next = s.doses.filter((d) => d.patientId === p.id && d.status === 'due').sort((a, b) => a.due.localeCompare(b.due))[0]
    const g = next ? doseGroup(next, now) : undefined
    return [g === 'overdue' ? 0 : alerting.has(p.id) ? 1 : g === 'now' ? 2 : 3, g === 'overdue' ? new Date(next!.due).getTime() : 0, bedNoOf(s, p)]
  }
  return patients
    .map((p) => [rank(p), p] as const)
    .sort(([a], [b]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
    .map(([, p]) => p)
}
export const orderOf = (s: AppState, d?: Dose) => s.orders.find((o) => o.id === d?.orderId)

/** Alerts this person receives: addressed to them, their role tier, or (manager with senior flag) senior-nurse alerts */
export function myAlerts(s: AppState, me?: Staff): Alert[] {
  if (!me) return []
  const rk = roleKey(me)
  return s.alerts.filter((a) => a.to.includes(me.id) || a.to.includes(rk) || (rk === 'manager' && !!me.isSenior && a.to.includes('seniorNurse')))
}
export const openAlerts = (s: AppState, me?: Staff) => myAlerts(s, me).filter((a) => !a.closedAt && !a.ackAt)

/** The fall alarm this person must see full screen: open, nobody going yet, addressed to them */
export const activeFall = (s: AppState, me?: Staff) => myAlerts(s, me).find((a) => a.kind === 'fall' && !a.closedAt && !a.goingBy)
/** Falls someone is going to, still open: a banner for everyone who got the alarm */
export const goingFalls = (s: AppState, me?: Staff) => myAlerts(s, me).filter((a) => a.kind === 'fall' && !a.closedAt && a.goingBy)

/** Approval requests: awaiting lines grouped by request, oldest first (W33) */
export function approvalRequests(s: AppState) {
  const map = new Map<string, AppState['orders']>()
  for (const o of s.orders) if (o.status === 'awaiting' && o.requestId) map.set(o.requestId, [...(map.get(o.requestId) ?? []), o])
  return [...map.entries()]
    .map(([id, lines]) => ({ id, lines, patientId: lines[0].patientId, createdAt: lines[0].createdAt, createdBy: lines[0].createdBy, source: lines[0].source }))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export const assignedNurseName = (s: AppState, bedNo: number) => assignedNurse(s, bedNo)?.short ?? '—'
