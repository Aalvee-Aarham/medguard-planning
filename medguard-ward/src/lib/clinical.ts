import type { Allergy, Dose, Freq, MedOrder, ShiftKind, Vital } from '../mock/types'

const MIN = 60000

// ---- Dose groups (W10): Overdue > 30 min late, Now = within 30 min, Next = the next 12 h ----
export type DoseGroup = 'overdue' | 'now' | 'next' | 'later'
export function doseGroup(d: Dose, now = Date.now()): DoseGroup {
  const t = new Date(d.due).getTime()
  if (t < now - 30 * MIN) return 'overdue'
  if (t <= now + 30 * MIN) return 'now'
  if (t <= now + 12 * 60 * MIN) return 'next'
  return 'later'
}
/** Pending doses split into groups, each sorted by time. Overdue always comes first. */
export function groupDoses(doses: Dose[], now = Date.now()) {
  const g: Record<DoseGroup, Dose[]> = { overdue: [], now: [], next: [], later: [] }
  for (const d of doses) if (d.status === 'due') g[doseGroup(d, now)].push(d)
  for (const k of Object.keys(g) as DoseGroup[]) g[k].sort((a, b) => a.due.localeCompare(b.due))
  return g
}

// ---- Schedules ----
export const FREQ_TIMES: Record<Freq, string[]> = {
  once: ['08:00'],
  twice: ['08:00', '20:00'],
  thrice: ['08:00', '14:00', '20:00'],
  four: ['06:00', '12:00', '18:00', '00:00'],
  night: ['22:00'],
  prn: [],
}
export const FREQ_LABEL: Record<Freq, string> = {
  once: 'Once daily',
  twice: 'Twice daily',
  thrice: 'Three times daily',
  four: 'Four times daily',
  night: 'At night',
  prn: 'As needed',
}

/** One dose per scheduled time in the next 24 h (a time up to 30 min ago still counts as due now). */
export function dosesFor(o: MedOrder, now = Date.now(), id: () => string): Dose[] {
  return o.times.map((t) => {
    const [h, m] = t.split(':').map(Number)
    const d = new Date(now)
    d.setHours(h, m, 0, 0)
    if (d.getTime() < now - 30 * MIN) d.setDate(d.getDate() + 1)
    return { id: id(), orderId: o.id, patientId: o.patientId, due: d.toISOString(), status: 'due' as const }
  })
}

export const medLine = (o: Pick<MedOrder, 'drug' | 'dose' | 'unit' | 'route'>) => `${o.drug} ${o.dose} ${o.unit} ${o.route}`

// ---- Drug safety: allergy conflict + same-drug duplicate only (PLAN.md section 10 default) ----
const ALLERGY_CLASS: Record<string, string[]> = {
  penicillin: ['penicillin', 'amoxicillin', 'ampicillin', 'co-amoxiclav', 'flucloxacillin', 'piperacillin', 'cloxacillin'],
  sulfa: ['co-trimoxazole', 'sulfamethoxazole', 'sulfasalazine'],
  aspirin: ['aspirin', 'ibuprofen', 'diclofenac', 'naproxen', 'ketorolac'],
}
export function allergyConflict(drug: string, allergies: Allergy[] | undefined): Allergy | undefined {
  const d = drug.toLowerCase()
  return allergies?.find((a) => {
    const key = a.name.toLowerCase()
    return d.includes(key) || (ALLERGY_CLASS[key] ?? []).some((x) => d.includes(x))
  })
}
export function duplicateOf(drug: string, active: MedOrder[]): MedOrder | undefined {
  const d = drug.toLowerCase().split(/[\s(]/)[0]
  return active.find((o) => o.status === 'active' && o.drug.toLowerCase().split(/[\s(]/)[0] === d)
}

// ---- Vitals: normal ranges come from the hospital's vitals setup (Admin A8); mocked here ----
export type VitalKey = 'bpSys' | 'bpDia' | 'pulse' | 'temp' | 'spo2' | 'rr' | 'sugar'
export const VITALS: { key: VitalKey; label: string; unit: string; lo: number; hi: number; step?: number }[] = [
  { key: 'bpSys', label: 'BP systolic', unit: 'mmHg', lo: 90, hi: 140 },
  { key: 'bpDia', label: 'BP diastolic', unit: 'mmHg', lo: 60, hi: 90 },
  { key: 'pulse', label: 'Pulse', unit: 'bpm', lo: 60, hi: 100 },
  { key: 'temp', label: 'Temperature', unit: '°C', lo: 36.1, hi: 37.5, step: 0.1 },
  { key: 'spo2', label: 'SpO2', unit: '%', lo: 94, hi: 100 },
  { key: 'rr', label: 'Respiratory rate', unit: '/min', lo: 12, hi: 20 },
  { key: 'sugar', label: 'Blood sugar', unit: 'mmol/L', lo: 4, hi: 10, step: 0.1 },
]
export const vitalDef = (k: VitalKey) => VITALS.find((v) => v.key === k)!
export const outOfRange = (k: VitalKey, v: number | undefined) => v != null && (v < vitalDef(k).lo || v > vitalDef(k).hi)
export const abnormalKeys = (v: Partial<Vital>) => VITALS.filter((d) => outOfRange(d.key, v[d.key])).map((d) => d.key)

// ---- Shifts: hospital pattern (Admin A7), mocked as 8–2, 2–8, 8–8 ----
export const SHIFT_HOURS: Record<ShiftKind, [number, number]> = { morning: [8, 14], evening: [14, 20], night: [20, 32] }
export const SHIFT_LABEL: Record<ShiftKind, string> = { morning: 'Morning', evening: 'Evening', night: 'Night' }
export function shiftKindAt(d = new Date()): ShiftKind {
  const h = d.getHours()
  return h >= 8 && h < 14 ? 'morning' : h >= 14 && h < 20 ? 'evening' : 'night'
}
/** End of the shift that contains `now` */
export function shiftEnd(now = new Date()): Date {
  const kind = shiftKindAt(now)
  const end = new Date(now)
  end.setMinutes(0, 0, 0)
  if (kind === 'night') {
    if (now.getHours() >= 20) end.setDate(end.getDate() + 1)
    end.setHours(8)
  } else end.setHours(SHIFT_HOURS[kind][1])
  return end
}
/** Date the shift containing `now` started on: before 8 AM it is still last night's shift */
export function shiftDate(now = new Date()): Date {
  const d = new Date(now)
  if (now.getHours() < 8) d.setDate(d.getDate() - 1)
  return d
}
/** Start, end and how far through (0 to 100) the shift that contains `now` is. From the shift length: the night shift crosses midnight. */
export function shiftProgress(now = new Date()) {
  const end = shiftEnd(now)
  const [from, to] = SHIFT_HOURS[shiftKindAt(now)]
  const start = new Date(end.getTime() - (to - from) * 3600000)
  const pct = Math.round(Math.min(100, Math.max(0, ((now.getTime() - start.getTime()) / (end.getTime() - start.getTime())) * 100)))
  return { start, end, pct }
}
/** Names one particular shift, so "shift started" expires when the next shift begins */
export const shiftKey = (now: Date) => shiftProgress(now).start.toISOString()
/** Take-home sheet: medicines in the order of the day, by the clock time of each dose. As-needed ones have no time. */
export function dayParts<T extends { times: string[] }>(orders: T[]) {
  const part = (time: string) => (Number(time.slice(0, 2)) < 11 ? 0 : Number(time.slice(0, 2)) < 16 ? 1 : 2)
  const parts = [0, 1, 2].map((p) => orders.flatMap((o) => o.times.filter((x) => part(x) === p).map((time) => ({ o, time }))).sort((a, b) => a.time.localeCompare(b.time)))
  return { morning: parts[0], noon: parts[1], night: parts[2], asNeeded: orders.filter((o) => !o.times.length) }
}

/** Day of stay, counting from 1 */
export const stayDay = (admittedAt: string, now: number) => Math.max(1, Math.round((now - new Date(admittedAt).getTime()) / 86400000))
export const nextKind = (k: ShiftKind): ShiftKind => (k === 'morning' ? 'evening' : k === 'evening' ? 'night' : 'morning')

// ---- Formulary (MedGuard base list + hospital additions, Admin A9/M9): generic + Bangladeshi brand ----
export const FORMULARY: { drug: string; brand: string; unit: string; route: string }[] = [
  { drug: 'Amlodipine', brand: 'Amdocal', unit: 'mg', route: 'PO' },
  { drug: 'Amoxicillin', brand: 'Moxacil', unit: 'mg', route: 'PO' },
  { drug: 'Aspirin', brand: 'Ecosprin', unit: 'mg', route: 'PO' },
  { drug: 'Atorvastatin', brand: 'Atova', unit: 'mg', route: 'PO' },
  { drug: 'Ceftriaxone', brand: 'Ceftron', unit: 'g', route: 'IV' },
  { drug: 'Clopidogrel', brand: 'Clopid', unit: 'mg', route: 'PO' },
  { drug: 'Co-amoxiclav', brand: 'Moxaclav', unit: 'mg', route: 'PO' },
  { drug: 'Diclofenac', brand: 'Clofenac', unit: 'mg', route: 'PO' },
  { drug: 'Enoxaparin', brand: 'Clexane', unit: 'mg', route: 'SC' },
  { drug: 'Furosemide', brand: 'Lasix', unit: 'mg', route: 'IV' },
  { drug: 'Ibuprofen', brand: 'Flamex', unit: 'mg', route: 'PO' },
  { drug: 'Insulin', brand: 'Actrapid', unit: 'units', route: 'SC' },
  { drug: 'Levetiracetam', brand: 'Leveta', unit: 'mg', route: 'PO' },
  { drug: 'Levodopa/Carbidopa', brand: 'Sinemet', unit: 'mg', route: 'PO' },
  { drug: 'Mannitol', brand: 'Osmitrol', unit: 'ml', route: 'IV' },
  { drug: 'Metformin', brand: 'Comet', unit: 'mg', route: 'PO' },
  { drug: 'Omeprazole', brand: 'Seclo', unit: 'mg', route: 'PO' },
  { drug: 'Ondansetron', brand: 'Emistat', unit: 'mg', route: 'IV' },
  { drug: 'Paracetamol', brand: 'Napa', unit: 'g', route: 'PO' },
  { drug: 'Phenytoin', brand: 'Epitoin', unit: 'mg', route: 'IV' },
  { drug: 'Prednisolone', brand: 'Cortan', unit: 'mg', route: 'PO' },
]
export const UNITS = ['mg', 'g', 'mcg', 'units', 'ml']
export const ROUTES = ['PO', 'IV', 'IM', 'SC', 'Inhaled', 'Topical']
export const NOT_GIVEN_REASONS = ['Refused', 'Nil by mouth', 'Out of stock', 'Vomiting', 'Held by doctor']
