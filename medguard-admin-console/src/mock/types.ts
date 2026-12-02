export type Area = 'hospital' | 'medguard';
export type Lang = 'en' | 'bn';

export type PlanId = 'starter' | 'standard' | 'enterprise';
export type HospitalStatus = 'active' | 'onboarding' | 'suspended';
export type HealthStatus = 'healthy' | 'degraded' | 'critical';

export interface Hospital {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  logoDataUrl?: string;
  plan: PlanId;
  status: HospitalStatus;
  health: HealthStatus;
  renewalDate: string;
  consentEn: string;
  consentBn: string;
}

export interface Ward {
  id: string;
  hospitalId: string;
  name: string;
}

export interface Room {
  id: string;
  hospitalId: string;
  wardId: string;
  name: string;
}

export type BedType = 'general' | 'icu' | 'observation' | 'private';

export interface Bed {
  id: string;
  hospitalId: string;
  wardId: string;
  roomId: string;
  label: string;
  type: BedType;
  outOfService: boolean;
  oosReason?: string;
}

export type StaffRole = 'nurse' | 'doctor' | 'ward_manager' | 'admission_desk';
export type DoctorTier = 'consultant' | 'mo' | 'intern';
export type StaffStatus = 'active' | 'invited' | 'deactivated';

export interface Staff {
  id: string;
  hospitalId: string;
  name: string;
  phone: string;
  email?: string;
  role: StaffRole;
  doctorTier?: DoctorTier;
  isSenior?: boolean;
  wards: string[];
  status: StaffStatus;
  deactivatedReason?: string;
  invitedAt?: string;
}

export interface ShiftSlot {
  id: string;
  key: 'morning' | 'evening' | 'night';
  start: string;
  end: string;
}

export interface WardRatio {
  wardId: string;
  nurses: number;
  patients: number;
}

export interface ShiftRule {
  hospitalId: string;
  shifts: ShiftSlot[];
  ratios: WardRatio[];
  minRestHours: number;
}

export interface VitalConfig {
  id: string;
  hospitalId: string;
  wardId: string;
  key: 'bp_sys' | 'bp_dia' | 'hr' | 'spo2' | 'temp' | 'rr' | 'glucose';
  unit: string;
  enabled: boolean;
  min: number;
  max: number;
}

export type DrugForm = 'Tablet' | 'Capsule' | 'Injection' | 'Syrup' | 'Inhaler' | 'Drops';

export interface Drug {
  id: string;
  hospitalId?: string;
  brand: string;
  generic: string;
  strength: string;
  form: DrugForm;
  manufacturer?: string;
  source: 'base' | 'hospital';
  active: boolean;
}

export interface Camera {
  id: string;
  hospitalId: string;
  wardId: string;
  roomId: string;
  label: string;
  online: boolean;
  lastEvent: string;
  lastEventAt: string;
}

export interface BedZone {
  id: string;
  camId: string;
  bedId: string;
  /** Coordinates on 800 x 450 camera canvas */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ServerInfo {
  hospitalId: string;
  cpuLoad: number;
  memoryLoad: number;
  storageUsedGb: number;
  storageTotalGb: number;
  aiModelVersion: string;
  lastSyncAt: string;
}

export interface Device {
  id: string;
  hospitalId: string;
  label: string;
  kind: 'shared' | 'personal' | 'tablet';
  assignedTo: string;
  appVersion: string;
  lastSeenAt: string;
  status: 'active' | 'revoked';
  revokeReason?: string;
}

export type EmergencyStatus = 'pending' | 'reviewed' | 'escalated';

export interface EmergencyAccess {
  id: string;
  hospitalId: string;
  staffName: string;
  staffRole: StaffRole;
  patientName: string;
  patientId: string;
  wardName: string;
  bedLabel: string;
  reason: string;
  at: string;
  status: EmergencyStatus;
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface AuditEntry {
  id: string;
  scope: Area;
  hospitalId?: string;
  who: string;
  action: string;
  target: string;
  details?: string;
  at: string;
}

export interface PlanTier {
  id: PlanId;
  name: string;
  monthlyBdt: number;
  maxWards: number;
  maxBeds: number;
}

export type InvoiceStatus = 'paid' | 'due' | 'overdue';

export interface Invoice {
  id: string;
  hospitalId: string;
  plan: PlanId;
  period: string;
  amountBdt: number;
  dueDate: string;
  status: InvoiceStatus;
}

export type BmdcStatus = 'passed' | 'failed' | 'pending';

export interface BmdcCheck {
  id: string;
  hospitalId: string;
  doctorName: string;
  bmdcNo: string;
  checkedAt: string;
  status: BmdcStatus;
  failureReason?: string;
  verifiedBy?: string;
}

export type SupportAccountStatus = 'verified' | 'locked' | 'deactivated';

export interface SupportAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleLabel: string;
  hospitalName: string;
  plan: PlanId;
  status: SupportAccountStatus;
  twoFactorEnabled: boolean;
  lastLoginAt: string;
}

export interface AuthUser {
  id: string;
  area: Area;
  name: string;
  email: string;
  phone: string;
  roleLabel: string;
  hospitalId?: string;
}

export type MaintenanceMode = 'off' | 'scheduled' | 'now';
