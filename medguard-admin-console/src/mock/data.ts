import type {
  AuditEntry,
  Bed,
  BedZone,
  BmdcCheck,
  Camera,
  Device,
  Drug,
  EmergencyAccess,
  Hospital,
  Invoice,
  PlanTier,
  Room,
  ServerInfo,
  ShiftRule,
  Staff,
  SupportAccount,
  VitalConfig,
  Ward,
} from './types';

const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

export const INITIAL_PLANS: PlanTier[] = [
  { id: 'starter', name: 'Starter', monthlyBdt: 18_000, maxWards: 2, maxBeds: 16 },
  { id: 'standard', name: 'Standard', monthlyBdt: 38_000, maxWards: 5, maxBeds: 45 },
  { id: 'enterprise', name: 'Enterprise', monthlyBdt: 75_000, maxWards: 15, maxBeds: 150 },
];

export const INITIAL_HOSPITALS: Hospital[] = [
  {
    id: 'H-1',
    name: 'Shanti Hospital',
    city: 'Dhaka',
    address: 'House 24, Road 7, Dhanmondi, Dhaka 1205',
    phone: '01711000010',
    plan: 'standard',
    status: 'active',
    health: 'healthy',
    renewalDate: '2026-12-31',
    consentEn:
      'I consent to Shanti Hospital and MedGuard AI recording my inpatient clinical profile, medication schedule, and bed-zone fall safety events during my stay. Camera monitoring captures fall events only and stores no continuous video.',
    consentBn:
      'আমি শান্তি হাসপাতাল ও মেডগার্ড এআই-কে আমার ভর্তি থাকাকালীন স্বাস্থ্য তথ্য, ওষুধের সময়সূচি এবং শয্যা-সুরক্ষা সতর্কতা সংরক্ষণের সম্মতি দিচ্ছি। ক্যামেরা শুধুমাত্র পড়ে যাওয়ার ঝুঁকি শনাক্ত করে; কোনো পূর্ণ ভিডিও সংরক্ষণ করে না।',
  },
  {
    id: 'H-2',
    name: 'Padma Medical Centre',
    city: 'Rajshahi',
    address: '112 Laxmipur Road, Rajshahi 6000',
    phone: '01711000030',
    plan: 'enterprise',
    status: 'active',
    health: 'healthy',
    renewalDate: '2027-01-15',
    consentEn:
      'I consent to Padma Medical Centre maintaining my electronic health profile and ward safety monitoring via MedGuard AI.',
    consentBn:
      'আমি পদ্মা মেডিকেল সেন্টারকে মেডগার্ড এআই-এর মাধ্যমে আমার স্বাস্থ্য তথ্য ও ওয়ার্ড নিরাপত্তা পর্যবেক্ষণের সম্মতি দিচ্ছি।',
  },
  {
    id: 'H-3',
    name: 'Sylhet Care Hospital',
    city: 'Sylhet',
    address: '45 Subhanighat Road, Sylhet 3100',
    phone: '01711000040',
    plan: 'starter',
    status: 'active',
    health: 'degraded',
    renewalDate: '2026-12-20',
    consentEn:
      'I consent to Sylhet Care Hospital recording inpatient care notes and safety alerts in MedGuard AI.',
    consentBn:
      'আমি সিলেট কেয়ার হাসপাতালকে মেডগার্ড এআই-তে আমার চিকিৎসা তথ্য ও নিরাপত্তা সতর্কতা সংরক্ষণের সম্মতি দিচ্ছি।',
  },
];

export const INITIAL_WARDS: Ward[] = [
  { id: 'W-1', hospitalId: 'H-1', name: 'Neuro Ward B' },
  { id: 'W-2', hospitalId: 'H-1', name: 'Medicine Ward A' },
  { id: 'W-3', hospitalId: 'H-2', name: 'ICU Ward 1' },
  { id: 'W-4', hospitalId: 'H-2', name: 'General Ward C' },
  { id: 'W-5', hospitalId: 'H-3', name: 'Observation Ward' },
];

export const INITIAL_ROOMS: Room[] = [
  { id: 'R-1', hospitalId: 'H-1', wardId: 'W-1', name: 'Room N-201' },
  { id: 'R-2', hospitalId: 'H-1', wardId: 'W-1', name: 'Room N-202' },
  { id: 'R-3', hospitalId: 'H-1', wardId: 'W-2', name: 'Room M-101' },
  { id: 'R-4', hospitalId: 'H-1', wardId: 'W-2', name: 'Room M-102' },
  { id: 'R-5', hospitalId: 'H-2', wardId: 'W-3', name: 'Room ICU-1' },
  { id: 'R-6', hospitalId: 'H-2', wardId: 'W-4', name: 'Room G-301' },
  { id: 'R-7', hospitalId: 'H-3', wardId: 'W-5', name: 'Room O-101' },
];

export const INITIAL_BEDS: Bed[] = [
  // Neuro Ward B: 10 beds (Bed 1..10)
  ...Array.from({ length: 5 }, (_, i) => ({
    id: `B-${i + 1}`,
    hospitalId: 'H-1',
    wardId: 'W-1',
    roomId: 'R-1',
    label: `Bed ${i + 1}`,
    type: (i === 0 ? 'icu' : 'general') as Bed['type'],
    outOfService: false,
  })),
  ...Array.from({ length: 5 }, (_, i) => ({
    id: `B-${i + 6}`,
    hospitalId: 'H-1',
    wardId: 'W-1',
    roomId: 'R-2',
    label: `Bed ${i + 6}`,
    type: (i === 4 ? 'observation' : 'general') as Bed['type'],
    outOfService: false,
  })),
  // Medicine Ward A: 12 beds (Bed 11..22)
  ...Array.from({ length: 6 }, (_, i) => ({
    id: `B-${i + 11}`,
    hospitalId: 'H-1',
    wardId: 'W-2',
    roomId: 'R-3',
    label: `Bed ${i + 11}`,
    type: 'general' as Bed['type'],
    outOfService: false,
  })),
  ...Array.from({ length: 6 }, (_, i) => ({
    id: `B-${i + 17}`,
    hospitalId: 'H-1',
    wardId: 'W-2',
    roomId: 'R-4',
    label: `Bed ${i + 17}`,
    type: (i >= 4 ? 'private' : 'general') as Bed['type'],
    outOfService: i === 5,
    oosReason: i === 5 ? 'Oxygen wall valve maintenance' : undefined,
  })),
  // H-2 & H-3 beds
  { id: 'B-23', hospitalId: 'H-2', wardId: 'W-3', roomId: 'R-5', label: 'Bed I-1', type: 'icu', outOfService: false },
  { id: 'B-24', hospitalId: 'H-2', wardId: 'W-3', roomId: 'R-5', label: 'Bed I-2', type: 'icu', outOfService: false },
  { id: 'B-25', hospitalId: 'H-2', wardId: 'W-4', roomId: 'R-6', label: 'Bed G-1', type: 'general', outOfService: false },
  { id: 'B-26', hospitalId: 'H-3', wardId: 'W-5', roomId: 'R-7', label: 'Bed O-1', type: 'observation', outOfService: false },
  { id: 'B-27', hospitalId: 'H-3', wardId: 'W-5', roomId: 'R-7', label: 'Bed O-2', type: 'observation', outOfService: false },
];

export const INITIAL_STAFF: Staff[] = [
  { id: 'ST-1', hospitalId: 'H-1', name: 'Rina Akter', phone: '01711000001', role: 'nurse', isSenior: false, wards: ['W-1'], status: 'active' },
  { id: 'ST-2', hospitalId: 'H-1', name: 'Mitu Das', phone: '01711000003', role: 'nurse', isSenior: false, wards: ['W-1'], status: 'active' },
  { id: 'ST-3', hospitalId: 'H-1', name: 'Shahana Parvin', phone: '01711000005', role: 'nurse', isSenior: true, wards: ['W-1', 'W-2'], status: 'active' },
  { id: 'ST-4', hospitalId: 'H-1', name: 'Dr. Karim Hossain', phone: '01711000006', email: 'karim@shantihospital.org', role: 'doctor', doctorTier: 'consultant', wards: ['W-1'], status: 'active' },
  { id: 'ST-5', hospitalId: 'H-1', name: 'Dr. Nusrat Jahan', phone: '01711000007', email: 'nusrat@shantihospital.org', role: 'doctor', doctorTier: 'mo', wards: ['W-2'], status: 'active' },
  { id: 'ST-6', hospitalId: 'H-1', name: 'Dr. Tanvir Ahmed', phone: '01711000008', role: 'doctor', doctorTier: 'intern', wards: ['W-2'], status: 'active' },
  { id: 'ST-7', hospitalId: 'H-1', name: 'Habib Rahman', phone: '01711000009', role: 'ward_manager', wards: ['W-1', 'W-2'], status: 'active' },
  { id: 'ST-8', hospitalId: 'H-1', name: 'Salma Khatun', phone: '01711000012', role: 'admission_desk', wards: ['W-2'], status: 'active' },
];

export const INITIAL_SHIFT_RULES: ShiftRule[] = [
  {
    hospitalId: 'H-1',
    shifts: [
      { id: 'SH-1', key: 'morning', start: '08:00', end: '14:00' },
      { id: 'SH-2', key: 'evening', start: '14:00', end: '20:00' },
      { id: 'SH-3', key: 'night', start: '20:00', end: '08:00' },
    ],
    ratios: [
      { wardId: 'W-1', nurses: 1, patients: 6 },
      { wardId: 'W-2', nurses: 1, patients: 8 },
    ],
    minRestHours: 11,
  },
];

const defaultVitalsForWard = (hospitalId: string, wardId: string): VitalConfig[] => [
  { id: `V-${wardId}-1`, hospitalId, wardId, key: 'bp_sys', unit: 'mmHg', enabled: true, min: 90, max: 140 },
  { id: `V-${wardId}-2`, hospitalId, wardId, key: 'bp_dia', unit: 'mmHg', enabled: true, min: 60, max: 90 },
  { id: `V-${wardId}-3`, hospitalId, wardId, key: 'hr', unit: 'bpm', enabled: true, min: 60, max: 100 },
  { id: `V-${wardId}-4`, hospitalId, wardId, key: 'spo2', unit: '%', enabled: true, min: 94, max: 100 },
  { id: `V-${wardId}-5`, hospitalId, wardId, key: 'temp', unit: '°C', enabled: true, min: 36.1, max: 37.5 },
  { id: `V-${wardId}-6`, hospitalId, wardId, key: 'rr', unit: '/min', enabled: wardId === 'W-1', min: 12, max: 20 },
  { id: `V-${wardId}-7`, hospitalId, wardId, key: 'glucose', unit: 'mmol/L', enabled: false, min: 4.0, max: 7.8 },
];

export const INITIAL_VITALS: VitalConfig[] = [
  ...defaultVitalsForWard('H-1', 'W-1'),
  ...defaultVitalsForWard('H-1', 'W-2'),
];

export const INITIAL_DRUGS: Drug[] = [
  { id: 'DR-1', brand: 'Napa', generic: 'Paracetamol', strength: '500 mg', form: 'Tablet', manufacturer: 'Beximco', source: 'base', active: true },
  { id: 'DR-2', brand: 'Seclo', generic: 'Omeprazole', strength: '20 mg', form: 'Capsule', manufacturer: 'Square', source: 'base', active: true },
  { id: 'DR-3', brand: 'Azithrocin', generic: 'Azithromycin', strength: '500 mg', form: 'Tablet', manufacturer: 'Beximco', source: 'base', active: true },
  { id: 'DR-4', brand: 'Actrapid', generic: 'Human Insulin', strength: '100 IU/mL', form: 'Injection', manufacturer: 'Novo Nordisk', source: 'base', active: true },
  { id: 'DR-5', brand: 'Monas', generic: 'Montelukast', strength: '10 mg', form: 'Tablet', manufacturer: 'ACME', source: 'base', active: true },
  { id: 'DR-6', brand: 'Ceftriaxone-S', generic: 'Ceftriaxone', strength: '1 g', form: 'Injection', manufacturer: 'Square', source: 'base', active: true },
  { id: 'DR-7', hospitalId: 'H-1', brand: 'Neurobion Forte', generic: 'Vitamin B1 + B6 + B12', strength: '100 mg', form: 'Tablet', manufacturer: 'Merck', source: 'hospital', active: true },
  { id: 'DR-8', hospitalId: 'H-1', brand: 'Levera', generic: 'Levetiracetam', strength: '500 mg', form: 'Tablet', manufacturer: 'Incepta', source: 'hospital', active: true },
];

export const INITIAL_CAMERAS: Camera[] = [
  { id: 'CAM-01', hospitalId: 'H-1', wardId: 'W-2', roomId: 'R-3', label: 'CAM-01 · Room M-101', online: true, lastEvent: 'Bed exit cleared', lastEventAt: minsAgo(14) },
  { id: 'CAM-02', hospitalId: 'H-1', wardId: 'W-1', roomId: 'R-2', label: 'CAM-02 · Room N-202', online: true, lastEvent: 'Visit seen by camera', lastEventAt: minsAgo(6) },
  { id: 'CAM-03', hospitalId: 'H-2', wardId: 'W-3', roomId: 'R-5', label: 'CAM-03 · ICU-1', online: true, lastEvent: 'Quiet period', lastEventAt: minsAgo(25) },
  { id: 'CAM-04', hospitalId: 'H-3', wardId: 'W-5', roomId: 'R-7', label: 'CAM-04 · Obs-101', online: false, lastEvent: 'Stream timeout', lastEventAt: hoursAgo(2) },
];

export const INITIAL_BED_ZONES: BedZone[] = [
  { id: 'Z-1', camId: 'CAM-02', bedId: 'B-6', x: 75, y: 120, w: 190, h: 210 },
  { id: 'Z-2', camId: 'CAM-02', bedId: 'B-7', x: 305, y: 120, w: 190, h: 210 },
  { id: 'Z-3', camId: 'CAM-02', bedId: 'B-8', x: 535, y: 120, w: 190, h: 210 },
  { id: 'Z-4', camId: 'CAM-01', bedId: 'B-11', x: 90, y: 130, w: 200, h: 200 },
  { id: 'Z-5', camId: 'CAM-01', bedId: 'B-12', x: 330, y: 130, w: 200, h: 200 },
];

export const INITIAL_SERVERS: ServerInfo[] = [
  { hospitalId: 'H-1', cpuLoad: 34, memoryLoad: 58, storageUsedGb: 184, storageTotalGb: 512, aiModelVersion: 'v2.4.1-fall', lastSyncAt: minsAgo(2) },
  { hospitalId: 'H-2', cpuLoad: 42, memoryLoad: 64, storageUsedGb: 310, storageTotalGb: 1024, aiModelVersion: 'v2.4.1-fall', lastSyncAt: minsAgo(1) },
  { hospitalId: 'H-3', cpuLoad: 78, memoryLoad: 81, storageUsedGb: 224, storageTotalGb: 256, aiModelVersion: 'v2.3.8-fall', lastSyncAt: hoursAgo(2) },
];

export const INITIAL_DEVICES: Device[] = [
  { id: 'DEV-101', hospitalId: 'H-1', label: 'Neuro B Nursing Station PC', kind: 'shared', assignedTo: 'Neuro Ward B', appVersion: '1.4.0', lastSeenAt: minsAgo(3), status: 'active' },
  { id: 'DEV-102', hospitalId: 'H-1', label: 'Medicine A Tablet #2', kind: 'tablet', assignedTo: 'Medicine Ward A', appVersion: '1.4.0', lastSeenAt: minsAgo(12), status: 'active' },
  { id: 'DEV-103', hospitalId: 'H-1', label: 'Dr. Karim Phone', kind: 'personal', assignedTo: 'Dr. Karim Hossain', appVersion: '1.4.0', lastSeenAt: hoursAgo(1), status: 'active' },
  { id: 'DEV-201', hospitalId: 'H-2', label: 'ICU Desk Terminal', kind: 'shared', assignedTo: 'ICU Ward 1', appVersion: '1.4.0', lastSeenAt: minsAgo(5), status: 'active' },
  { id: 'DEV-301', hospitalId: 'H-3', label: 'Obs Ward Tablet', kind: 'tablet', assignedTo: 'Observation Ward', appVersion: '1.3.9', lastSeenAt: hoursAgo(2), status: 'active' },
];

export const INITIAL_EMERGENCY_ACCESS: EmergencyAccess[] = [
  {
    id: 'EA-1',
    hospitalId: 'H-1',
    staffName: 'Dr. Karim Hossain',
    staffRole: 'doctor',
    patientName: 'Rahima Begum',
    patientId: '1042',
    wardName: 'Neuro Ward B',
    bedLabel: 'Bed 7',
    reason: 'Sudden drop in consciousness; family not reachable to share prior medications.',
    at: minsAgo(38),
    status: 'pending',
  },
  {
    id: 'EA-2',
    hospitalId: 'H-1',
    staffName: 'Shahana Parvin',
    staffRole: 'nurse',
    patientName: 'Abdul Karim',
    patientId: '1038',
    wardName: 'Medicine Ward A',
    bedLabel: 'Bed 12',
    reason: 'Acute breathing distress during night shift; verified allergy list before nebulizer.',
    at: daysAgo(1),
    status: 'reviewed',
    reviewNote: 'Confirmed night-shift escalation in ward log.',
    reviewedBy: 'Farhana Haque',
    reviewedAt: hoursAgo(18),
  },
];

export const INITIAL_AUDIT: AuditEntry[] = [
  { id: 'AUD-1', scope: 'hospital', hospitalId: 'H-1', who: 'Farhana Haque', action: 'Updated vitals range', target: 'Neuro Ward B · BP Systolic', details: '90–140 mmHg', at: hoursAgo(3) },
  { id: 'AUD-2', scope: 'hospital', hospitalId: 'H-1', who: 'Farhana Haque', action: 'Marked bed out of service', target: 'Medicine Ward A · Bed 22', details: 'Oxygen wall valve maintenance', at: daysAgo(1) },
  { id: 'AUD-3', scope: 'hospital', hospitalId: 'H-1', who: 'Farhana Haque', action: 'Reviewed emergency access', target: 'Rahima / Abdul Karim (ID 1038)', details: 'Confirmed night-shift escalation in ward log.', at: hoursAgo(18) },
  { id: 'AUD-4', scope: 'hospital', hospitalId: 'H-1', who: 'Farhana Haque', action: 'Invited staff', target: 'Dr. Tanvir Ahmed (Intern)', details: 'Medicine Ward A', at: daysAgo(3) },
  { id: 'AUD-5', scope: 'medguard', hospitalId: 'H-1', who: 'Tania Islam', action: 'Updated bed-zone mapping', target: 'CAM-02 · Room N-202', details: 'Mapped Bed 6, Bed 7, Bed 8', at: daysAgo(2) },
  { id: 'AUD-6', scope: 'medguard', hospitalId: 'H-3', who: 'Sabbir Ahmed', action: 'Flagged server sync delay', target: 'Sylhet Care Hospital', details: 'Last sync > 2 hours', at: hoursAgo(2) },
  { id: 'AUD-7', scope: 'medguard', who: 'Sabbir Ahmed', action: 'Added base drug', target: 'Monas (Montelukast 10 mg)', details: 'Tablet · ACME', at: daysAgo(5) },
];

export const INITIAL_INVOICES: Invoice[] = [
  { id: 'INV-2026-11-H1', hospitalId: 'H-1', plan: 'standard', period: 'Nov 2026', amountBdt: 38_000, dueDate: '2026-11-10', status: 'paid' },
  { id: 'INV-2026-12-H1', hospitalId: 'H-1', plan: 'standard', period: 'Dec 2026', amountBdt: 38_000, dueDate: '2026-12-10', status: 'due' },
  { id: 'INV-2026-12-H2', hospitalId: 'H-2', plan: 'enterprise', period: 'Dec 2026', amountBdt: 75_000, dueDate: '2026-12-05', status: 'paid' },
  { id: 'INV-2026-11-H3', hospitalId: 'H-3', plan: 'starter', period: 'Nov 2026', amountBdt: 18_000, dueDate: '2026-11-15', status: 'overdue' },
];

export const INITIAL_BMDC_CHECKS: BmdcCheck[] = [
  { id: 'BMDC-1', hospitalId: 'H-1', doctorName: 'Dr. Karim Hossain', bmdcNo: 'A-41820', checkedAt: daysAgo(4), status: 'passed' },
  { id: 'BMDC-2', hospitalId: 'H-1', doctorName: 'Dr. Nusrat Jahan', bmdcNo: 'A-68314', checkedAt: daysAgo(4), status: 'passed' },
  { id: 'BMDC-3', hospitalId: 'H-1', doctorName: 'Dr. Tanvir Ahmed', bmdcNo: 'T-11904', checkedAt: hoursAgo(6), status: 'pending', failureReason: 'Provisional intern registry check queued' },
  { id: 'BMDC-4', hospitalId: 'H-3', doctorName: 'Dr. Rezaul Karim', bmdcNo: 'A-39012', checkedAt: daysAgo(1), status: 'failed', failureReason: 'BMDC renewal date expired in registry' },
];

export const INITIAL_SUPPORT_ACCOUNTS: SupportAccount[] = [
  {
    id: 'SUP-1',
    name: 'Farhana Haque',
    email: 'farhana@shantihospital.org',
    phone: '01711000010',
    roleLabel: 'Hospital admin',
    hospitalName: 'Shanti Hospital',
    plan: 'standard',
    status: 'verified',
    twoFactorEnabled: true,
    lastLoginAt: hoursAgo(1),
  },
  {
    id: 'SUP-2',
    name: 'Rina Akter',
    email: 'rina.akter@shantihospital.org',
    phone: '01712000101',
    roleLabel: 'Nurse',
    hospitalName: 'Shanti Hospital',
    plan: 'standard',
    status: 'verified',
    twoFactorEnabled: true,
    lastLoginAt: minsAgo(22),
  },
  {
    id: 'SUP-3',
    name: 'Dr. Rezaul Karim',
    email: 'rezaul@sylhetcare.org',
    phone: '01711000045',
    roleLabel: 'Doctor (Consultant)',
    hospitalName: 'Sylhet Care Hospital',
    plan: 'starter',
    status: 'locked',
    twoFactorEnabled: false,
    lastLoginAt: daysAgo(2),
  },
  {
    id: 'SUP-4',
    name: 'Shahana Parvin',
    email: 'shahana@shantihospital.org',
    phone: '01712000103',
    roleLabel: 'Senior nurse',
    hospitalName: 'Shanti Hospital',
    plan: 'standard',
    status: 'verified',
    twoFactorEnabled: true,
    lastLoginAt: minsAgo(45),
  },
];
