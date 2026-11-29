// Medicines for D20 profiles and D21 Approvals. Drug names stay as written on the prescription (plan rule 12).
import { minsAgo } from './data';
import type { ActiveMed, MedLine, MedOrder, Patient } from './types';

/** What each patient is already on (approved earlier). */
export const ACTIVE_MEDS: Record<string, ActiveMed[]> = {
  'P-1001': [
    { drug: 'Paracetamol', dose: '1 g', route: 'Oral', times: ['08:00', '14:00', '20:00'] },
    { drug: 'Propranolol', dose: '40 mg', route: 'Oral', times: ['08:00', '20:00'] },
  ],
  'P-1002': [
    { drug: 'Aspirin', dose: '75 mg', route: 'Oral', times: ['08:00'] },
    { drug: 'Atorvastatin', dose: '20 mg', route: 'Oral', times: ['22:00'] },
    { drug: 'Amlodipine', dose: '5 mg', route: 'Oral', times: ['08:00'] },
  ],
  'P-1004': [
    { drug: 'Levetiracetam', dose: '500 mg', route: 'Oral', times: ['08:00', '20:00'] },
  ],
  'P-1005': [
    { drug: 'Levodopa + Carbidopa', dose: '100/25 mg', route: 'Oral', times: ['06:00', '12:00', '18:00'] },
  ],
  'P-1007': [
    { drug: 'Insulin', dose: '10 units', route: 'SC', times: ['07:30', '19:30'] },
    { drug: 'Amlodipine', dose: '5 mg', route: 'Oral', times: ['08:00'] },
  ],
  'P-1008': [
    { drug: 'Quetiapine', dose: '25 mg', route: 'Oral', times: ['21:00'] },
    { drug: 'Donepezil', dose: '5 mg', route: 'Oral', times: ['21:00'] },
  ],
  'P-1009': [
    { drug: 'Enoxaparin', dose: '40 mg', route: 'SC', times: ['18:00'] },
    { drug: 'Pregabalin', dose: '75 mg', route: 'Oral', times: ['08:00', '20:00'] },
  ],
  'P-1006': [],
};

/** Which allergy a drug belongs to, for the allergy-conflict warning. Mock list; the real one is a drug database. */
const DRUG_CLASS: Record<string, string> = {
  amoxicillin: 'Penicillin', 'co-amoxiclav': 'Penicillin', flucloxacillin: 'Penicillin', penicillin: 'Penicillin',
  'co-trimoxazole': 'Sulfa', sulfasalazine: 'Sulfa',
  aspirin: 'Aspirin', ibuprofen: 'Ibuprofen', diclofenac: 'Ibuprofen',
};

/** The patient's allergy that this drug clashes with, if any. */
export function allergyConflict(drug: string, patient: Patient | undefined): string | undefined {
  if (!patient) return undefined;
  const key = drug.trim().toLowerCase();
  const cls = DRUG_CLASS[key] ?? Object.entries(DRUG_CLASS).find(([name]) => key.startsWith(name))?.[1];
  return patient.allergies.find((a) => a.toLowerCase() === cls?.toLowerCase() || a.toLowerCase() === key);
}

/** AI readings below this are marked "check against the image". */
export const LOW_CONFIDENCE = 0.75;

const line = (id: string, drug: string, dose: string, route: string, frequency: string, times: string[], confidence?: number): MedLine => ({
  id, drug, dose, route, frequency, times, confidence, status: 'pending',
});

/** Waiting for the senior nurse or doctor, oldest first (W33). */
export const initialOrders = (): MedOrder[] => [
  {
    id: 'RX-301', patientId: 'P-1007', bedId: 7, source: 'photo',
    prescriber: 'Dr. Karim Hossain', submittedBy: 'Nurse Rina Akter', submittedAt: minsAgo(95),
    lines: [
      line('RX-301-1', 'Clopidogrel', '75 mg', 'Oral', 'Once daily', ['08:00'], 0.97),
      line('RX-301-2', 'Atorvastatin', '40 mg', 'Oral', 'At night', ['22:00'], 0.94),
      line('RX-301-3', 'Amoxicillin', '500 mg', 'Oral', '3 times daily', ['08:00', '14:00', '22:00'], 0.91),
      { ...line('RX-301-4', 'Omeprazole', '20 mg', 'Oral', 'Before breakfast', ['07:30'], 0.62), asWritten: '40 mg' },
    ],
  },
  {
    id: 'RX-302', patientId: 'P-1005', bedId: 5, source: 'photo',
    prescriber: 'Dr. Karim Hossain', submittedBy: 'Nurse Rina Akter', submittedAt: minsAgo(40),
    lines: [
      line('RX-302-1', 'Pramipexole', '0.25 mg', 'Oral', '3 times daily', ['08:00', '14:00', '20:00'], 0.88),
      line('RX-302-2', 'Domperidone', '10 mg', 'Oral', 'Before meals', ['07:30', '13:30', '19:30'], 0.71),
    ],
  },
  {
    id: 'RX-303', patientId: 'P-1009', bedId: 9, source: 'typed',
    prescriber: 'Dr. Karim Hossain', submittedBy: 'Nurse Mitu Das', submittedAt: minsAgo(15),
    lines: [
      line('RX-303-1', 'Paracetamol', '500 mg', 'Oral', 'Every 6 hours if needed', ['06:00', '12:00', '18:00', '00:00']),
    ],
  },
];

/** The next time today (or tomorrow) from a list of "HH:MM" times. */
export function nextTime(times: string[], now = new Date()): string | undefined {
  if (!times.length) return undefined;
  const mins = now.getHours() * 60 + now.getMinutes();
  const sorted = [...times].sort();
  return sorted.find((t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) >= mins) ?? sorted[0];
}

/** Common frequencies, shown in the user's language. Anything else (typed by the approver) shows as written. */
const FREQ_KEY: Record<string, string> = {
  'Once daily': 'freq.once', 'Twice daily': 'freq.twice', '3 times daily': 'freq.three', 'At night': 'freq.night',
  'Before breakfast': 'freq.beforeBreakfast', 'Before meals': 'freq.beforeMeals', 'Every 6 hours if needed': 'freq.prn6',
};
export const freqText = (t: (key: string) => string, frequency: string) => (FREQ_KEY[frequency] ? t(FREQ_KEY[frequency]) : frequency);
