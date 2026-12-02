import { appendPlatformAudit, updatePlatformDB, type PlatformDB } from '@medguard/shared';
import type { AuditEntry, Bed, Camera, Drug, EmergencyAccess, ShiftRule, Staff, VitalConfig } from './types';

export function publishAdminChangeToPlatform(
  payload:
    | { type: 'staff-save'; staff: Staff; who: string }
    | { type: 'staff-deactivate'; staff: Staff; reason: string; who: string }
    | { type: 'staff-reactivate'; staff: Staff; who: string }
    | { type: 'bed-oos'; bed: Bed; outOfService: boolean; reason?: string; who: string }
    | { type: 'shift-rules-save'; rule: ShiftRule; who: string }
    | { type: 'vitals-save'; configs: VitalConfig[]; who: string }
    | { type: 'drug-save'; drug: Drug; who: string }
    | { type: 'camera-online'; cam: Camera; online: boolean; who: string }
    | { type: 'emergency-act'; eaId: string; decision: 'reviewed' | 'escalated'; note?: string; who: string },
) {
  updatePlatformDB((db) => {
    switch (payload.type) {
      case 'staff-save':
      case 'staff-reactivate': {
        const s = payload.staff;
        const roleMap: Record<Staff['role'], 'nurse' | 'doctor' | 'manager' | 'desk'> = {
          nurse: 'nurse',
          doctor: 'doctor',
          ward_manager: 'manager',
          admission_desk: 'desk',
        };
        const wardCodes = s.wards.map((w) => (w === 'W-2' ? 'ma' : 'nb'));
        const item = {
          id: s.id,
          name: s.name,
          short: s.role === 'nurse' ? (s.isSenior ? `Sister ${s.name.split(' ')[0]}` : `Nurse ${s.name.split(' ')[0]}`) : s.name,
          phone: s.phone,
          role: roleMap[s.role],
          isSenior: s.isSenior,
          tier: s.doctorTier,
          wards: wardCodes,
          status: payload.type === 'staff-reactivate' ? ('active' as const) : s.status,
        };
        db.staffOverrides = [item, ...db.staffOverrides.filter((x) => x.id !== s.id && x.phone !== s.phone)];
        appendPlatformAudit(db, {
          sourceApp: 'admin',
          who: payload.who,
          action: payload.type === 'staff-reactivate' ? 'Reactivated staff' : 'Saved staff profile',
          target: s.name,
        });
        break;
      }
      case 'staff-deactivate': {
        const s = payload.staff;
        db.staffOverrides = [
          {
            id: s.id,
            name: s.name,
            short: s.name,
            phone: s.phone,
            role: s.role === 'doctor' ? 'doctor' : s.role === 'ward_manager' ? 'manager' : s.role === 'admission_desk' ? 'desk' : 'nurse',
            wards: s.wards.map((w) => (w === 'W-2' ? 'ma' : 'nb')),
            status: 'deactivated',
          },
          ...db.staffOverrides.filter((x) => x.id !== s.id && x.phone !== s.phone),
        ];
        appendPlatformAudit(db, {
          sourceApp: 'admin',
          who: payload.who,
          action: 'Deactivated staff',
          target: s.name,
          details: payload.reason,
        });
        break;
      }
      case 'bed-oos': {
        const numMatch = /\d+/.exec(payload.bed.label);
        const num = numMatch ? Number(numMatch[0]) : 0;
        const wardKey: 'nb' | 'ma' = payload.bed.wardId === 'W-2' ? 'ma' : 'nb';
        if (num) {
          const rest = db.beds.filter((b) => !(b.wardKey === wardKey && b.number === num));
          db.beds = [
            ...rest,
            {
              wardKey,
              number: num,
              status: payload.outOfService ? 'oos' : 'ready',
              since: new Date().toISOString(),
              oosReason: payload.reason,
            },
          ];
        }
        appendPlatformAudit(db, {
          sourceApp: 'admin',
          who: payload.who,
          action: payload.outOfService ? 'Marked bed out of service' : 'Returned bed to service',
          target: payload.bed.label,
          details: payload.reason,
        });
        break;
      }
      case 'shift-rules-save': {
        const ratio = payload.rule.ratios.find((r) => r.wardId === 'W-1')?.patients ?? 6;
        db.shiftRules = {
          patientsPerNurse: ratio,
          minRestHours: payload.rule.minRestHours,
        };
        appendPlatformAudit(db, {
          sourceApp: 'admin',
          who: payload.who,
          action: 'Updated shift rules',
          target: `1:${ratio} · min ${payload.rule.minRestHours} h rest`,
        });
        break;
      }
      case 'vitals-save': {
        db.vitalsOverrides = payload.configs.map((c) => ({
          key: c.key,
          unit: c.unit,
          enabled: c.enabled,
          min: c.min,
          max: c.max,
        }));
        appendPlatformAudit(db, {
          sourceApp: 'admin',
          who: payload.who,
          action: 'Updated vitals ranges',
          target: `${payload.configs.filter((c) => c.enabled).length} vitals active`,
        });
        break;
      }
      case 'drug-save': {
        const d = payload.drug;
        db.formularyAdditions = [
          { id: d.id, brand: d.brand, generic: d.generic, strength: d.strength, form: d.form, active: d.active },
          ...db.formularyAdditions.filter((x) => x.id !== d.id),
        ];
        appendPlatformAudit(db, {
          sourceApp: 'admin',
          who: payload.who,
          action: 'Updated formulary',
          target: `${d.brand} (${d.generic})`,
        });
        break;
      }
      case 'camera-online': {
        db.cameraStatus[payload.cam.id] = payload.online;
        appendPlatformAudit(db, {
          sourceApp: 'admin',
          who: payload.who,
          action: payload.online ? 'Camera online' : 'Camera offline',
          target: payload.cam.id,
        });
        break;
      }
      case 'emergency-act': {
        const ev = db.emergencyEvents.find((x) => x.id === payload.eaId);
        if (ev) {
          ev.status = payload.decision;
          ev.reviewNote = payload.note;
          ev.reviewedBy = payload.who;
          ev.reviewedAt = new Date().toISOString();
        }
        appendPlatformAudit(db, {
          sourceApp: 'admin',
          who: payload.who,
          action: payload.decision === 'reviewed' ? 'Reviewed emergency access' : 'Escalated emergency access',
          target: payload.eaId,
          details: payload.note,
        });
        break;
      }
    }
  });
}

export function applyPlatformToAdminSlice(
  cur: { emergencyAccess: EmergencyAccess[]; audit: AuditEntry[] },
  db: PlatformDB,
): { emergencyAccess: EmergencyAccess[]; audit: AuditEntry[] } | null {
  let changed = false;
  const emergencyAccess = [...cur.emergencyAccess];
  const audit = [...cur.audit];

  for (const em of db.emergencyEvents) {
    if (!emergencyAccess.some((e) => e.id === em.id)) {
      emergencyAccess.unshift({
        id: em.id,
        hospitalId: 'H-1',
        staffName: em.staffName,
        staffRole: 'doctor',
        patientName: em.patientName,
        patientId: em.patientId,
        wardName: em.wardName,
        bedLabel: 'Admitting',
        reason: em.reason,
        at: em.at,
        status: em.status,
        reviewNote: em.reviewNote,
        reviewedBy: em.reviewedBy,
        reviewedAt: em.reviewedAt,
      });
      changed = true;
    }
  }

  for (const au of db.audit) {
    if (au.sourceApp !== 'admin' && !audit.some((x) => x.id === au.id)) {
      audit.unshift({
        id: au.id,
        scope: 'hospital',
        hospitalId: 'H-1',
        who: `${au.who} (${au.sourceApp})`,
        action: au.action,
        target: au.target,
        details: au.details,
        at: au.at,
      });
      changed = true;
    }
  }

  return changed ? { emergencyAccess, audit: audit.slice(0, 200) } : null;
}
