import type { RoleKey, Staff } from '../mock/types'

// PLAN.md section 8 / WARD_APP_UIUX.md section 9 (proposed default). Hide what a role can't do.
export type Action =
  | 'viewProfiles' | 'fullProfile' | 'admit' | 'emergency' | 'approve' | 'order' | 'orderDraft' | 'stopHold'
  | 'giveDose' | 'camera' | 'similar' | 'discharge' | 'transfer' | 'queueAdd' | 'queuePriority' | 'planShifts'
  | 'command' | 'nurseShifts' | 'manager'

const ALL: RoleKey[] = ['staffNurse', 'seniorNurse', 'doctor', 'intern', 'manager', 'desk']
const CLIN: RoleKey[] = ['staffNurse', 'seniorNurse', 'doctor', 'intern']

export const PERMS: Record<Action, RoleKey[]> = {
  viewProfiles: ALL,
  fullProfile: ['staffNurse', 'seniorNurse', 'doctor', 'intern', 'manager'], // desk: name + bed only
  admit: CLIN,
  emergency: ['seniorNurse', 'doctor'],
  approve: ['seniorNurse', 'doctor'], // + manager with the senior-nurse flag, see can()
  order: ['doctor'],
  orderDraft: ['intern'],
  stopHold: ['doctor'],
  giveDose: CLIN, // also covers record vitals
  camera: ['staffNurse', 'seniorNurse', 'manager'],
  similar: CLIN,
  discharge: ['doctor'],
  transfer: ['seniorNurse', 'doctor', 'manager'],
  queueAdd: ['doctor', 'manager', 'desk'],
  queuePriority: ['doctor', 'manager'],
  planShifts: ['manager'],
  command: CLIN, // commands mostly record doses and vitals
  nurseShifts: ['staffNurse', 'seniorNurse'],
  manager: ['manager'],
}

export function roleKey(s: Staff): RoleKey {
  if (s.role === 'nurse') return s.isSenior ? 'seniorNurse' : 'staffNurse'
  if (s.role === 'doctor') return s.tier === 'intern' ? 'intern' : 'doctor'
  return s.role
}

export function can(s: Staff | undefined, a: Action): boolean {
  if (!s) return false
  if (a === 'approve' && s.role === 'manager' && s.isSenior) return true
  return PERMS[a].includes(roleKey(s))
}

export const ROLE_LABEL: Record<RoleKey, string> = {
  staffNurse: 'Staff nurse',
  seniorNurse: 'Senior nurse',
  doctor: 'Doctor',
  intern: 'Intern',
  manager: 'Ward manager',
  desk: 'Admission desk',
}
