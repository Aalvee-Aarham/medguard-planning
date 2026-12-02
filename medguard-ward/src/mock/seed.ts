// Mock cast, same in all 4 apps (PLAN.md section 9): Shanti Hospital, Dhaka · Neuro Ward B, 10 beds,
// CAM-01 (beds 1–5) and CAM-02 (6–10). Times are relative to now so Overdue / Now / Next all show.
import { hhmm, ymd } from '../lib/format'
import { nextKind, shiftKindAt } from '../lib/clinical'
import type {
  Alert, Bed, Doc, Dose, DoseStatus, Freq, Handover, MedOrder, Note, Patient, QueueEntry, RecordItem, Shift,
  ShiftKind, SimilarCase, Staff, Vital, Ward,
} from './types'

const MIN = 60000
let n = 0
export const uid = (p = 'id') => `${p}-${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 5)}`

export const HOSPITAL = 'Shanti Hospital, Dhaka'
export const WARD_ID = 'nb'

export const WARDS: Ward[] = [
  { id: 'nb', name: 'Neuro Ward B', hospital: HOSPITAL, cameras: [{ id: 'CAM-01', from: 1, to: 5 }, { id: 'CAM-02', from: 6, to: 10 }] },
  { id: 'ma', name: 'Medicine Ward A', hospital: HOSPITAL, cameras: [{ id: 'CAM-05', from: 1, to: 4 }] },
]

export const STAFF: Staff[] = [
  { id: 's-rina', name: 'Rina Akter', short: 'Nurse Rina', role: 'nurse', wards: ['nb'], beds: [1, 2, 3, 4, 5, 7], phone: '01711000001' },
  { id: 's-poly', name: 'Poly Saha', short: 'Nurse Poly', role: 'nurse', wards: ['nb'], beds: [6, 8, 9, 10], phone: '01711000002' },
  { id: 's-mitu', name: 'Mitu Das', short: 'Nurse Mitu', role: 'nurse', wards: ['nb'], beds: [1, 2, 3, 4, 5, 7], phone: '01711000003' },
  { id: 's-joba', name: 'Joba Roy', short: 'Nurse Joba', role: 'nurse', wards: ['nb'], beds: [1, 2, 3, 4, 5, 7], phone: '01711000004' },
  { id: 's-shahana', name: 'Shahana Parvin', short: 'Sister Shahana', role: 'nurse', isSenior: true, wards: ['nb'], phone: '01711000005' },
  { id: 's-karim', name: 'Dr. Karim Hossain', short: 'Dr. Karim', role: 'doctor', tier: 'consultant', wards: ['nb', 'ma'], phone: '01711000006' },
  { id: 's-nusrat', name: 'Dr. Nusrat Jahan', short: 'Dr. Nusrat', role: 'doctor', tier: 'mo', dutyDoctor: true, wards: ['nb'], phone: '01711000007' },
  { id: 's-tanvir', name: 'Dr. Tanvir Ahmed', short: 'Dr. Tanvir', role: 'doctor', tier: 'intern', supervisor: 's-karim', wards: ['nb'], phone: '01711000008' },
  { id: 's-habib', name: 'Habib Rahman', short: 'Habib Rahman', role: 'manager', wards: ['nb'], phone: '01711000009' },
  { id: 's-salma', name: 'Salma Khatun', short: 'Salma Khatun', role: 'desk', wards: ['nb'], phone: '01711000012' },
]

/** The day-shift nurse for this bed (Rina and Poly come first in STAFF). The store picks whoever is on duty now. */
export const nurseFor = (bedNo: number, staff: Staff[] = STAFF) => staff.find((s) => s.role === 'nurse' && !s.isSenior && s.beds?.includes(bedNo))

export const SIMILAR: SimilarCase[] = [
  { id: 'c1', summary: '64-year-old woman, left MCA stroke, type 2 diabetes. Admitted within 6 hours.', match: 'Age, stroke type, diabetes', outcome: 'Walked with support at 3 weeks. Speech improved over 2 months with therapy. Blood sugar control was the main issue during the stay.' },
  { id: 'c2', summary: '59-year-old woman, ischaemic stroke with right-sided weakness, on insulin.', match: 'Stroke type, insulin, age', outcome: 'Fell once on day 4 (no injury). Discharged on day 12 to home care with physiotherapy.' },
  { id: 'c3', summary: '70-year-old woman, stroke and diabetes, penicillin allergy.', match: 'Diagnosis, allergy', outcome: 'Developed a chest infection on day 6, treated with a non-penicillin antibiotic. Recovered fully.' },
]

// ---- Admission fixtures (W25): the patient found by QR scan, and by emergency search ----
export const QR_PATIENT = { id: '1131', name: 'Sufia Khatun', age: 55, sex: 'F' as const, allergies: [{ name: 'Penicillin', reaction: 'Rash' }], diagnosis: 'Suspected ischaemic stroke' }
export const EMERGENCY_PATIENT = { id: '1140', name: 'Abul Kashem', age: 60, sex: 'M' as const, allergies: [] as { name: string }[], diagnosis: 'Unconscious, head injury' }

/** AI reading of the photographed prescription (W28). One line clashes with a penicillin allergy. */
export function aiDraft() {
  return {
    fields: [
      { line: 0, key: 'doctor', label: 'Prescribing doctor', value: 'Dr. Selim Reza, Popular Medical', confidence: 0.94 },
      { line: 8, key: 'date', label: 'Prescription date', value: '20 Nov 2026', confidence: 0.9 },
      { line: 3, key: 'dx', label: 'Diagnosis', value: 'Stroke? T2DM', confidence: 0.71 },
    ],
    lines: [
      { line: 5, drug: 'Amoxicillin', brand: 'Moxacil', dose: '500', unit: 'mg', route: 'PO', freq: 'thrice' as Freq, confidence: { drug: 0.92, dose: 0.9, freq: 0.88 } },
      { line: 6, drug: 'Metformin', brand: 'Comet', dose: '500', unit: 'mg', route: 'PO', freq: 'twice' as Freq, confidence: { drug: 0.96, dose: 0.95, freq: 0.93 } },
      { line: 7, drug: 'Atorvastatin', brand: 'Atova', dose: '10', unit: 'mg', route: 'PO', freq: 'night' as Freq, confidence: { drug: 0.9, dose: 0.58, freq: 0.86 } },
    ],
    page: ['Dr. Selim Reza  MBBS, FCPS', 'Popular Medical, Dhanmondi', 'Pt: Sufia Khatun  55 F', 'Dx: Stroke?  T2DM', 'Rx', '1. Cap Moxacil 500 mg  1+1+1', '2. Tab Comet 500 mg  1+0+1', '3. Tab Atova 10 (?) mg  0+0+1', '20/11/26'],
  }
}

interface OrderSeed {
  bed: number
  drug: string
  brand: string
  dose: string
  unit: string
  route: string
  freq: Freq
  offs: number[]
  overdue?: number
  yesterday?: DoseStatus
  source?: MedOrder['source']
  by?: string
}

export function makeSeed(now = Date.now()) {
  const iso = (min: number) => new Date(now + min * MIN).toISOString()
  const beds: Bed[] = [
    ...Array.from({ length: 10 }, (_, i) => ({ id: `nb-${i + 1}`, wardId: 'nb', number: i + 1, status: 'occupied' as const })),
    ...Array.from({ length: 4 }, (_, i) => ({ id: `ma-${i + 1}`, wardId: 'ma', number: i + 1, status: (i < 2 ? 'occupied' : 'ready') as Bed['status'] })),
  ]
  const bed = (no: number) => beds.find((b) => b.id === `nb-${no}`)!
  bed(3).status = 'ready'
  bed(9).status = 'cleaning'

  const rec = (id: string, kind: RecordItem['kind'], title: string, detail: string, daysAgo: number, source: string): RecordItem => ({ id, kind, title, detail, date: iso(-daysAgo * 1440), source })

  const base: Omit<Patient, 'bedId' | 'admittedAt' | 'status' | 'access' | 'createdBy' | 'createdAt' | 'record'>[] = [
    { id: '1015', name: 'Jamal Uddin', age: 45, sex: 'M', allergies: [], diagnosis: 'Epilepsy, seizure control', fallRisk: 'medium', priority: 'routine', attending: 's-nusrat' },
    { id: '1102', name: 'Abdul Malek', age: 58, sex: 'M', allergies: [], diagnosis: 'Hypertension, transient ischaemic attack', fallRisk: 'low', priority: 'routine', attending: 's-nusrat' },
    { id: '1120', name: 'Nasima Akter', age: 39, sex: 'F', allergies: [{ name: 'Sulfa', reaction: 'Rash' }], diagnosis: 'Bacterial meningitis, recovering', fallRisk: 'low', priority: 'high', attending: 's-karim' },
    { id: '1089', name: 'Fatema Khatun', age: 71, sex: 'F', allergies: [], diagnosis: "Parkinson's disease, fall at home", fallRisk: 'high', priority: 'high', attending: 's-karim' },
    { id: '1097', name: 'Kamal Hossain', age: 66, sex: 'M', allergies: [], diagnosis: 'Ischaemic stroke, right-sided weakness', fallRisk: 'medium', priority: 'high', attending: 's-nusrat' },
    { id: '1042', name: 'Rahima Begum', age: 62, sex: 'F', allergies: [{ name: 'Penicillin', reaction: 'Rash, swelling' }], diagnosis: 'Stroke, type 2 diabetes', fallRisk: 'high', priority: 'high', attending: 's-karim' },
    { id: '1110', name: 'Shirin Sultana', age: 50, sex: 'F', allergies: [{ name: 'Aspirin', reaction: 'Wheeze' }], diagnosis: "Bell's palsy", fallRisk: 'low', priority: 'routine', attending: 's-nusrat' },
    { id: '1076', name: 'Mizanur Rahman', age: 74, sex: 'M', allergies: [], diagnosis: 'Subdural haematoma, after surgery', fallRisk: 'high', priority: 'critical', attending: 's-karim' },
  ]
  const bedNos = [1, 2, 4, 5, 6, 7, 8, 10]
  const patients: Patient[] = base.map((p, i) => {
    const days = 1 + (i % 4)
    bed(bedNos[i]).patientId = p.id
    return {
      ...p,
      bedId: `nb-${bedNos[i]}`,
      admittedAt: iso(-days * 1440 - 180),
      status: 'admitted',
      access: 'qr',
      newResults: p.id === '1076',
      createdBy: 's-rina',
      createdAt: iso(-days * 1440 - 180),
      record:
        p.id === '1042'
          ? [
              rec('r1', 'condition', 'Type 2 diabetes', 'Since 2015', 3650, 'Added by Rahima Begum (self)'),
              rec('r2', 'allergy', 'Penicillin', 'Rash, swelling', 900, 'Confirmed by Dr. Farhana, Dhaka Medical College'),
              rec('r3', 'medicine', 'Metformin 500 mg twice daily', 'Taken at home', 200, 'From Dr. Selim Reza, Popular Medical'),
              rec('r4', 'test', 'HbA1c 8.1 %', 'High', 240, 'From Ibn Sina Diagnostic, report photo'),
              rec('r5', 'visit', 'Eye check: early diabetic retinopathy', '', 400, 'From Islamia Eye Hospital'),
              rec('r6', 'condition', 'High blood pressure', 'Since 2019', 2500, 'Added by her son (caregiver)'),
            ]
          : [
              rec('r1', 'condition', p.diagnosis.split(',')[0], '', 120, 'Added by the patient (self)'),
              rec('r2', 'visit', 'Outpatient visit', 'Referred to neurology', 20, `From ${HOSPITAL}`),
            ],
    }
  })
  const pid = (no: number) => bed(no).patientId!

  // ---- Orders + doses ----
  const orderSeeds: OrderSeed[] = [
    { bed: 7, drug: 'Insulin', brand: 'Actrapid', dose: '10', unit: 'units', route: 'SC', freq: 'twice', offs: [5, 725] },
    { bed: 7, drug: 'Metformin', brand: 'Comet', dose: '500', unit: 'mg', route: 'PO', freq: 'twice', offs: [-570, 150], yesterday: 'late' },
    { bed: 7, drug: 'Clopidogrel', brand: 'Clopid', dose: '75', unit: 'mg', route: 'PO', freq: 'once', offs: [-180] },
    { bed: 2, drug: 'Amlodipine', brand: 'Amdocal', dose: '5', unit: 'mg', route: 'PO', freq: 'once', offs: [-35], overdue: -35 },
    { bed: 2, drug: 'Aspirin', brand: 'Ecosprin', dose: '75', unit: 'mg', route: 'PO', freq: 'once', offs: [-240] },
    { bed: 1, drug: 'Levetiracetam', brand: 'Leveta', dose: '500', unit: 'mg', route: 'PO', freq: 'twice', offs: [-630, 90], yesterday: 'held' },
    { bed: 4, drug: 'Ceftriaxone', brand: 'Ceftron', dose: '2', unit: 'g', route: 'IV', freq: 'twice', offs: [-700, 20] },
    { bed: 5, drug: 'Levodopa/Carbidopa', brand: 'Sinemet', dose: '100/25', unit: 'mg', route: 'PO', freq: 'thrice', offs: [-370, -10, 350] },
    { bed: 6, drug: 'Atorvastatin', brand: 'Atova', dose: '40', unit: 'mg', route: 'PO', freq: 'night', offs: [300], yesterday: 'missed' },
    { bed: 8, drug: 'Prednisolone', brand: 'Cortan', dose: '40', unit: 'mg', route: 'PO', freq: 'once', offs: [60] },
    { bed: 10, drug: 'Phenytoin', brand: 'Epitoin', dose: '100', unit: 'mg', route: 'IV', freq: 'thrice', offs: [-300, 180, 660] },
    { bed: 10, drug: 'Omeprazole', brand: 'Seclo', dose: '20', unit: 'mg', route: 'PO', freq: 'once', offs: [-120], yesterday: 'notGiven', source: 'intern', by: 's-tanvir' },
  ]
  const orders: MedOrder[] = []
  const doses: Dose[] = []
  for (const o of orderSeeds) {
    const id = uid('o')
    const nurse = nurseFor(o.bed)!.id
    orders.push({
      id, patientId: pid(o.bed), drug: o.drug, brand: o.brand, dose: o.dose, unit: o.unit, route: o.route, freq: o.freq,
      times: o.offs.map((m) => hhmm(new Date(now + m * MIN))), status: 'active', source: o.source ?? 'doctor',
      createdBy: o.by ?? 's-karim', createdAt: iso(-2 * 1440), decidedBy: 's-karim', decidedAt: iso(-2 * 1440 + 30),
    })
    o.offs.forEach((m, i) => {
      // yesterday: given, except the one marked status for the day grid (W15)
      const ys: DoseStatus = i === 0 && o.yesterday ? o.yesterday : 'given'
      doses.push({
        id: uid('d'), orderId: id, patientId: pid(o.bed), due: iso(m - 1440), status: ys,
        by: ys === 'missed' ? undefined : nurse, at: ys === 'missed' ? undefined : iso(m - 1440 + (ys === 'late' ? 55 : 4)),
        reason: ys === 'held' ? 'Held by doctor' : ys === 'notGiven' ? 'Vomiting' : undefined,
      })
      const past = m < -30 && o.overdue !== m
      doses.push({
        id: uid('d'), orderId: id, patientId: pid(o.bed), due: iso(m), status: past ? 'given' : 'due',
        by: past ? nurse : undefined, at: past ? iso(m + 3) : undefined,
        cameraVisitAt: past ? iso(m + 2) : Math.abs(m) <= 30 && o.bed !== 4 ? iso(-2) : undefined,
      })
    })
  }
  // Approval queue: 2 items (PLAN.md section 9)
  orders.push(
    { id: uid('o'), patientId: pid(7), drug: 'Atorvastatin', brand: 'Atova', dose: '20', unit: 'mg', route: 'PO', freq: 'night', times: ['22:00'], status: 'awaiting', source: 'ai', requestId: 'req-1', docId: 'doc-1042-2', line: 3, confidence: { drug: 0.93, dose: 0.62, freq: 0.88 }, createdBy: 's-rina', createdAt: iso(-95) },
    { id: uid('o'), patientId: pid(6), drug: 'Paracetamol', brand: 'Napa', dose: '1', unit: 'g', route: 'PO', freq: 'prn', times: [], instructions: 'For pain or fever above 38 °C. Max 4 g a day.', status: 'awaiting', source: 'nurse', requestId: 'req-2', createdBy: 's-poly', createdAt: iso(-40) },
    { id: uid('o'), patientId: pid(8), drug: 'Diclofenac', brand: 'Clofenac', dose: '50', unit: 'mg', route: 'PO', freq: 'twice', times: ['08:00', '20:00'], status: 'rejected', source: 'intern', requestId: 'req-0', createdBy: 's-tanvir', createdAt: iso(-1500), decidedBy: 's-karim', decidedAt: iso(-1440), reason: 'Aspirin allergy: avoid NSAIDs' },
  )

  // ---- Vitals: 6 readings over the last day ----
  const vitals: Vital[] = []
  patients.forEach((p, pi) => {
    for (let k = 5; k >= 0; k--) {
      const j = (pi * 7 + k * 3) % 5
      const v: Vital = { id: uid('v'), patientId: p.id, at: iso(-k * 240 - 45), by: nurseFor(bedNos[pi])!.id, source: 'typed', bpSys: 118 + j * 4, bpDia: 74 + j * 2, pulse: 72 + j * 3, temp: 36.6 + j * 0.1, spo2: 97 - (j % 3), rr: 16 + (j % 3), sugar: 6 + j * 0.4 }
      if (p.id === '1042') Object.assign(v, { bpSys: [135, 128, 142, 138, 145, 150][k], bpDia: [86, 84, 90, 88, 92, 95][k], sugar: [10.6, 7.9, 8.6, 11.2, 9.8, 12.4][k] })
      if (p.id === '1076' && k === 2) v.temp = 38.2
      vitals.push(v)
    }
  })

  // ---- Documents ----
  const docs: Doc[] = [
    { id: 'doc-1042-1', patientId: '1042', kind: 'prescription', title: 'Admission prescription', pages: 2, createdBy: 's-rina', createdAt: iso(-4500), lines: ['Dr. Karim Hossain  FCPS (Neuro)', 'Shanti Hospital, Neuro Ward B', 'Pt: Rahima Begum  62 F', 'Dx: L MCA stroke, T2DM', 'Rx', '1. Inj Actrapid 10 u SC  1+0+1', '2. Tab Comet 500 mg  1+0+1', '3. Tab Clopid 75 mg  1+0+0'], fields: [{ line: 5, key: 'drug1', label: 'Line 1', value: 'Insulin (Actrapid) 10 units SC twice daily', confidence: 0.95, confirmedBy: 's-rina', confirmedAt: iso(-4490) }, { line: 6, key: 'drug2', label: 'Line 2', value: 'Metformin 500 mg PO twice daily', confidence: 0.97, confirmedBy: 's-rina', confirmedAt: iso(-4490) }, { line: 7, key: 'drug3', label: 'Line 3', value: 'Clopidogrel 75 mg PO once daily', confidence: 0.91, confirmedBy: 's-rina', confirmedAt: iso(-4490) }] },
    { id: 'doc-1042-2', patientId: '1042', kind: 'prescription', title: 'Ward round prescription', pages: 1, createdBy: 's-rina', createdAt: iso(-95), lines: ['Ward round  Dr. Karim', 'Pt: Rahima Begum  Bed 7', 'Add:', 'Tab Atova 20 (?) mg  0+0+1', 'Continue rest'], fields: [{ line: 3, key: 'drug1', label: 'Line 1', value: 'Atorvastatin 20 mg PO at night', confidence: 0.62 }] },
    { id: 'doc-1042-3', patientId: '1042', kind: 'test', title: 'HbA1c', pages: 1, createdBy: 's-rina', createdAt: iso(-3000), lines: ['Shanti Hospital Lab', 'HbA1c: 8.9 %', 'Ref: 4.0 – 5.6 %'], fields: [{ line: 1, key: 'v', label: 'HbA1c', value: '8.9 % (high)', confidence: 0.97, confirmedBy: 's-shahana', confirmedAt: iso(-2990) }] },
    { id: 'doc-1042-4', patientId: '1042', kind: 'imaging', title: 'CT head', pages: 1, createdBy: 's-rina', createdAt: iso(-4400), lines: ['CT head (plain)', 'Hypodense area, left MCA territory', 'No bleed'], fields: [{ line: 1, key: 'v', label: 'Impression', value: 'Left MCA territory infarct, no haemorrhage', confidence: 0.93, confirmedBy: 's-karim', confirmedAt: iso(-4380) }] },
    { id: 'doc-1102-1', patientId: '1102', kind: 'test', title: 'Lipid profile', pages: 1, createdBy: 's-rina', createdAt: iso(-2000), lines: ['Total cholesterol 232 mg/dL', 'LDL 151 mg/dL'], fields: [{ line: 1, key: 'v', label: 'LDL', value: '151 mg/dL (high)', confidence: 0.95, confirmedBy: 's-rina', confirmedAt: iso(-1990) }] },
    { id: 'doc-1076-1', patientId: '1076', kind: 'test', title: 'Serum electrolytes', pages: 1, createdBy: 's-poly', createdAt: iso(-25), lines: ['Na 136 mmol/L', 'K 6.1 mmol/L  (H)', 'Cl 101 mmol/L'], fields: [{ line: 1, key: 'k', label: 'Potassium', value: '6.1 mmol/L (critical)', confidence: 0.96, confirmedBy: 's-poly', confirmedAt: iso(-20) }] },
  ]

  const notes: Note[] = [
    { id: uid('n'), patientId: '1042', kind: 'doctor', text: 'Day 3. Right arm power 3/5, improving. Sugar still high in the evening. Plan: continue insulin, add atorvastatin, start physiotherapy.', by: 's-karim', at: iso(-150) },
    { id: uid('n'), patientId: '1042', kind: 'nursing', text: 'Tried to get out of bed alone at night. Bed rails up, call bell in reach. Son staying tonight.', by: 's-mitu', at: iso(-420) },
    { id: uid('n'), patientId: '1042', kind: 'voice', text: 'Ate half of breakfast. Swallowing fine with soft food.', by: 's-rina', at: iso(-60) },
    ...patients.map((p, i) => ({ id: uid('n'), patientId: p.id, kind: 'nursing' as const, text: 'Comfortable overnight. Observations stable.', by: nurseFor(bedNos[i])!.id, at: iso(-300) })).filter((x) => x.patientId !== '1042'),
  ]

  const overdueDose = doses.find((d) => d.patientId === '1102' && d.status === 'due')!
  const alerts: Alert[] = [
    { id: uid('a'), tier: 'high', kind: 'overdue', title: 'Dose overdue: Bed {bed}', body: '{drug} was due at {time}.', vars: { bed: 2, drug: 'Amlodipine 5 mg PO', time: hhmm(new Date(now - 35 * MIN)) }, patientId: '1102', bedId: 'nb-2', doseId: overdueDose.id, at: iso(-5), to: ['s-rina', 'seniorNurse'] },
    { id: uid('a'), tier: 'high', kind: 'result', title: 'Critical result: Bed {bed}', body: 'Potassium {value} (critical).', vars: { bed: 10, value: '6.1 mmol/L' }, patientId: '1076', bedId: 'nb-10', at: iso(-20), to: ['s-karim', 's-poly', 'seniorNurse'] },
    { id: uid('a'), tier: 'normal', kind: 'approval', title: 'Medicines awaiting approval', body: '{n} medicine lists are waiting.', vars: { n: 2 }, at: iso(-40), to: ['doctor', 'seniorNurse'] },
    { id: uid('a'), tier: 'normal', kind: 'bed', title: 'Bed {bed} is being cleaned', body: 'Next in queue: {name}.', vars: { bed: 9, name: 'Rokeya Begum' }, bedId: 'nb-9', at: iso(-70), to: ['manager'] },
    { id: uid('a'), tier: 'normal', kind: 'urgency', title: 'Urgency request: {name}', body: 'Asks for an earlier bed: {reason}', vars: { name: 'Rokeya Begum', reason: 'Weakness getting worse since morning.' }, at: iso(-55), to: ['manager'] },
    { id: uid('a'), tier: 'critical', kind: 'fall', title: 'Fall: Bed {bed}', vars: { bed: 5 }, patientId: '1089', bedId: 'nb-5', at: iso(-1560), to: ['s-rina'], ackBy: 's-rina', ackAt: iso(-1559), goingBy: 's-rina', goingAt: iso(-1559), closedAt: iso(-1550), outcome: 'none', outcomeNote: 'Found sitting on the floor beside the bed. No injury. Bed lowered.' },
  ]

  // ---- Shifts: this week published, next week a proposed plan (W58) ----
  const cur = shiftKindAt(new Date(now))
  const prev: ShiftKind = cur === 'morning' ? 'night' : cur === 'evening' ? 'morning' : 'evening'
  const startKind: Record<string, ShiftKind> = { 's-rina': cur, 's-poly': cur, 's-shahana': cur, 's-mitu': prev, 's-joba': nextKind(cur) }
  const shifts: Shift[] = []
  const today = new Date(now)
  if (cur === 'night' && today.getHours() < 8) today.setDate(today.getDate() - 1) // night shift belongs to the day it started
  for (const [sid, k0] of Object.entries(startKind)) {
    let k = k0
    for (let i = 0; i < 14; i++) {
      const d = new Date(today)
      d.setDate(d.getDate() + i)
      if (i > 0 && i % 3 === 0) k = nextKind(k)
      if (i > 0 && (i + sid.length) % 7 === 0) continue // a day off each week
      shifts.push({ id: uid('sh'), staffId: sid, date: ymd(d), kind: k, published: i < 7 })
    }
  }

  const handovers: Handover[] = [
    { id: uid('h'), from: 's-mitu', to: 's-rina', at: iso(-50), note: 'Bed 7 tried to get up alone at night, keep rails up. Bed 2 refused evening amlodipine, recheck BP.', pendingDoses: 4, admissions: 0, openAlerts: 1 },
  ]

  const queue: QueueEntry[] = [
    { id: uid('q'), name: 'Rokeya Begum', age: 68, sex: 'F', reason: 'Suspected stroke, left-sided weakness', priority: 'urgent', addedAt: iso(-300), addedBy: 's-salma', urgency: { reason: 'Weakness getting worse since morning.', at: iso(-55), status: 'pending' } },
    { id: uid('q'), name: 'Harun Mia', age: 52, sex: 'M', reason: 'Seizures, medicine review', priority: 'routine', addedAt: iso(-720), addedBy: 's-karim' },
    { id: uid('q'), name: 'Selina Akter', age: 45, sex: 'F', reason: 'Headache with vomiting', priority: 'routine', addedAt: iso(-1200), addedBy: 's-salma' },
  ]

  return { staff: STAFF, wards: WARDS, beds, patients, orders, doses, vitals, docs, notes, alerts, shifts, swaps: [] as import('./types').Swap[], handovers, queue }
}
