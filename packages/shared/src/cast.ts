import type { PlatformAppId } from './prefs';

export const APP_PATHS: Record<PlatformAppId, string> = {
  profile: '/profile/',
  ward: '/ward/',
  dashboard: '/dashboard/',
  admin: '/admin/',
};

export interface CanonicalStaffMember {
  id: string;
  name: string;
  short: string;
  phone: string;
  email?: string;
  role: 'nurse' | 'doctor' | 'manager' | 'desk' | 'hospital_admin' | 'medguard_team';
  isSenior?: boolean;
  tier?: 'consultant' | 'mo' | 'intern';
  wards: string[];
  beds?: number[];
}

/**
 * Single unified directory across all 4 MedGuard apps so phone logins never collide.
 */
export const CANONICAL_HOSPITAL = {
  id: 'H-1',
  name: 'Shanti Hospital',
  fullName: 'Shanti Hospital, Dhaka',
};

export const CANONICAL_WARDS = [
  { id: 'W-1', wardKey: 'nb', dashKey: 'neuro-b', name: 'Neuro Ward B', totalBeds: 10 },
  { id: 'W-2', wardKey: 'ma', dashKey: 'medicine-a', name: 'Medicine Ward A', totalBeds: 12 },
] as const;

export const CANONICAL_STAFF: CanonicalStaffMember[] = [
  { id: 's-rina', name: 'Rina Akter', short: 'Nurse Rina', phone: '01711000001', role: 'nurse', wards: ['nb'], beds: [1, 2, 3, 4, 5, 7] },
  { id: 's-poly', name: 'Poly Saha', short: 'Nurse Poly', phone: '01711000002', role: 'nurse', wards: ['nb'], beds: [6, 8, 9, 10] },
  { id: 's-mitu', name: 'Mitu Das', short: 'Nurse Mitu', phone: '01711000003', role: 'nurse', wards: ['nb'], beds: [1, 2, 3, 4, 5, 7] },
  { id: 's-joba', name: 'Joba Roy', short: 'Nurse Joba', phone: '01711000004', role: 'nurse', wards: ['nb'], beds: [1, 2, 3, 4, 5, 7] },
  { id: 's-shahana', name: 'Shahana Parvin', short: 'Sister Shahana', phone: '01711000005', role: 'nurse', isSenior: true, wards: ['nb'] },
  { id: 's-karim', name: 'Dr. Karim Hossain', short: 'Dr. Karim', phone: '01711000006', role: 'doctor', tier: 'consultant', wards: ['nb', 'ma'] },
  { id: 's-nusrat', name: 'Dr. Nusrat Jahan', short: 'Dr. Nusrat', phone: '01711000007', role: 'doctor', tier: 'mo', wards: ['nb'] },
  { id: 's-tanvir', name: 'Dr. Tanvir Ahmed', short: 'Dr. Tanvir', phone: '01711000008', role: 'doctor', tier: 'intern', wards: ['nb'] },
  { id: 's-habib', name: 'Habib Rahman', short: 'Habib Rahman', phone: '01711000009', role: 'manager', wards: ['nb', 'ma'] },
  { id: 's-salma', name: 'Salma Khatun', short: 'Salma Khatun', phone: '01711000012', role: 'desk', wards: ['nb'] },
  { id: 'USR-H1', name: 'Farhana Haque', short: 'Farhana Haque', phone: '01711000010', email: 'farhana@shantihospital.org', role: 'hospital_admin', wards: ['nb', 'ma'] },
  { id: 'USR-M1', name: 'Sabbir Ahmed', short: 'Sabbir Ahmed', phone: '01711000020', email: 'sabbir@medguard.ai', role: 'medguard_team', wards: [] },
  { id: 'USR-M2', name: 'Tania Islam', short: 'Tania Islam', phone: '01711000021', email: 'tania@medguard.ai', role: 'medguard_team', wards: [] },
];

export interface DemoPersona {
  id: string;
  name: string;
  roleLabelEn: string;
  roleLabelBn: string;
  app: PlatformAppId;
  path: string;
  phoneOrEmail: string;
  noteEn: string;
  noteBn: string;
  launchState: {
    app: PlatformAppId;
    userId: string;
    role?: string;
    area?: 'hospital' | 'medguard';
    profileId?: string;
  };
}

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: 'demo-rina',
    name: 'Nurse Rina Akter',
    roleLabelEn: 'Staff Nurse · Neuro Ward B',
    roleLabelBn: 'স্টাফ নার্স · নিউরো ওয়ার্ড বি',
    app: 'ward',
    path: '/ward/home',
    phoneOrEmail: '01711000001',
    noteEn: 'Dose checklist, Bed 7 Insulin, fall alarms, Bangla voice',
    noteBn: 'ওষুধের তালিকা, বেড ৭ ইনসুলিন, ফল অ্যালার্ম, বাংলা ভয়েস',
    launchState: { app: 'ward', userId: 's-rina', role: 'staffNurse' },
  },
  {
    id: 'demo-shahana',
    name: 'Sister Shahana Parvin',
    roleLabelEn: 'Senior Nurse · Approvals & Emergency',
    roleLabelBn: 'সিনিয়র নার্স · অনুমোদন ও জরুরি',
    app: 'ward',
    path: '/ward/home',
    phoneOrEmail: '01711000005',
    noteEn: 'Approve AI-read meds, handle escalations, emergency access',
    noteBn: 'AI-পড়া ওষুধ অনুমোদন ও জরুরি অ্যাক্সেস',
    launchState: { app: 'ward', userId: 's-shahana', role: 'seniorNurse' },
  },
  {
    id: 'demo-karim',
    name: 'Dr. Karim Hossain',
    roleLabelEn: 'Consultant · Ward & Private Chamber',
    roleLabelBn: 'কনসালট্যান্ট · ওয়ার্ড ও চেম্বার',
    app: 'ward',
    path: '/ward/home',
    phoneOrEmail: '01711000006',
    noteEn: 'Approve prescriptions, sign discharge, BMDC A-12345',
    noteBn: 'প্রেসক্রিপশন অনুমোদন ও ছুটি স্বাক্ষর',
    launchState: { app: 'ward', userId: 's-karim', role: 'doctor' },
  },
  {
    id: 'demo-arif',
    name: 'Arif Hasan & Rahima Begum',
    roleLabelEn: 'Patient & Family Caregiver',
    roleLabelBn: 'রোগী ও পরিবারের অভিভাবক',
    app: 'profile',
    path: '/profile/home',
    phoneOrEmail: '01711000000',
    noteEn: 'Rahima’s Health Profile, Penicillin alert, QR pass, reminders',
    noteBn: 'রহিমা বেগমের প্রোফাইল, QR পাস ও ওষুধের রিমাইন্ডার',
    launchState: { app: 'profile', userId: 'acc-arif', profileId: 'p-rahima' },
  },
  {
    id: 'demo-habib',
    name: 'Habib Rahman',
    roleLabelEn: 'Ward Manager · Control Room',
    roleLabelBn: 'ওয়ার্ড ম্যানেজার · কন্ট্রোল রুম',
    app: 'dashboard',
    path: '/dashboard/',
    phoneOrEmail: '01711000009',
    noteEn: 'Live bed board, camera wall, queue ranking, shift plan',
    noteBn: 'লাইভ বেড বোর্ড, ক্যামেরা ওয়াল, কিউ ও শিফট',
    launchState: { app: 'dashboard', userId: 'u-habib', role: 'manager' },
  },
  {
    id: 'demo-salma',
    name: 'Salma Khatun',
    roleLabelEn: 'Admission Desk · Waiting Queue',
    roleLabelBn: 'অ্যাডমিশন ডেস্ক · অপেক্ষমাণ তালিকা',
    app: 'dashboard',
    path: '/dashboard/queue',
    phoneOrEmail: '01711000012',
    noteEn: 'Add patients to queue by QR, match freed beds',
    noteBn: 'QR দিয়ে কিউতে রোগী যুক্ত ও বেড বরাদ্দ',
    launchState: { app: 'dashboard', userId: 'u-salma', role: 'desk' },
  },
  {
    id: 'demo-farhana',
    name: 'Farhana Haque',
    roleLabelEn: 'Hospital Admin · Shanti Hospital',
    roleLabelBn: 'হাসপাতাল অ্যাডমিন · শান্তি হাসপাতাল',
    app: 'admin',
    path: '/admin/hospital',
    phoneOrEmail: '01711000010',
    noteEn: 'Staff roles, beds, shift rules, vitals, emergency audit',
    noteBn: 'স্টাফ, বেড, শিফট নিয়ম, ভাইটাল ও অডিট লগ',
    launchState: { app: 'admin', userId: 'USR-H1', area: 'hospital' },
  },
  {
    id: 'demo-sabbir',
    name: 'Sabbir Ahmed',
    roleLabelEn: 'MedGuard Team · Ops & Cameras',
    roleLabelBn: 'মেডগার্ড টিম · অপারেশনস',
    app: 'admin',
    path: '/admin/medguard',
    phoneOrEmail: '01711000020',
    noteEn: 'Hospital onboarding, camera bed-zone mapping, base formulary',
    noteBn: 'হাসপাতাল অনবোর্ডিং ও ক্যামেরা বেড-জোন ম্যাপিং',
    launchState: { app: 'admin', userId: 'USR-M1', area: 'medguard' },
  },
];
