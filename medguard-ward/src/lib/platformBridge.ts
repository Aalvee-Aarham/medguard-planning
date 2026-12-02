import {
  appendPlatformAudit,
  readPlatformDB,
  updatePlatformDB,
  type PlatformDB,
} from '@medguard/shared';
import type { AppState } from '../state/init';
import type { Alert, Bed, MedOrder, Patient } from '../mock/types';

export function publishQrAccessToPlatform(staffShort: string, profileId: string, patientName: string) {
  const at = new Date().toISOString();
  updatePlatformDB((db) => {
    db.accessEvents.unshift({
      id: `plat-acc-${Date.now().toString(36)}`,
      profileId,
      who: `${staffShort}, Shanti Hospital`,
      action: 'viewed',
      at,
      reason: `Admitted ${patientName} via QR scan`,
    });
    appendPlatformAudit(db, {
      sourceApp: 'ward',
      who: staffShort,
      action: 'Scanned Health Profile QR',
      target: patientName,
      at,
    });
  });
}

export function publishEmergencyAccessToPlatform(params: {
  staffId: string;
  staffName: string;
  patientId: string;
  patientName: string;
  reason: string;
}) {
  const at = new Date().toISOString();
  const profileId = params.patientId === '1042' || params.patientName.toLowerCase().includes('rahima') ? 'p-rahima' : 'p-rahima';
  updatePlatformDB((db) => {
    db.emergencyEvents.unshift({
      id: `EMG-${Date.now().toString(36)}`,
      profileId,
      patientId: params.patientId,
      patientName: params.patientName,
      hospitalName: 'Shanti Hospital',
      wardName: 'Neuro Ward B',
      staffId: params.staffId,
      staffName: params.staffName,
      reason: params.reason,
      at,
      status: 'pending',
    });
    appendPlatformAudit(db, {
      sourceApp: 'ward',
      who: params.staffName,
      action: 'Emergency access opened',
      target: `${params.patientName} (ID ${params.patientId})`,
      details: params.reason,
      at,
    });
  });
}

export function publishAdmissionToPlatform(params: {
  bedNumber: number;
  wardId: string;
  patient: Patient;
  staffName: string;
}) {
  const at = new Date().toISOString();
  const wardKey: 'nb' | 'ma' = params.wardId === 'ma' ? 'ma' : 'nb';
  const profileId = params.patient.id === '1042' || params.patient.name.toLowerCase().includes('rahima') ? 'p-rahima' : undefined;
  updatePlatformDB((db) => {
    const restBeds = db.beds.filter((b) => !(b.wardKey === wardKey && b.number === params.bedNumber));
    db.beds = [
      ...restBeds,
      {
        wardKey,
        number: params.bedNumber,
        status: 'occupied',
        since: at,
        patientId: params.patient.id,
        patientName: params.patient.name,
      },
    ];
    db.admissions.unshift({
      id: `adm-${Date.now().toString(36)}`,
      bedNumber: params.bedNumber,
      wardKey,
      patientId: params.patient.id,
      profileId,
      name: params.patient.name,
      age: params.patient.age,
      sex: params.patient.sex,
      allergies: params.patient.allergies,
      diagnosis: params.patient.diagnosis,
      attending: params.patient.attending,
      access: params.patient.access,
      admittedAt: at,
    });
    if (profileId) {
      db.hospitalLinks[profileId] = {
        profileId,
        hospital: {
          state: 'admitted',
          hospital: 'Shanti Hospital',
          ward: wardKey === 'ma' ? 'Medicine Ward A' : 'Neuro Ward B',
          bed: `Bed ${params.bedNumber}`,
          since: at,
          patientId: params.patient.id,
        },
        updatedAt: at,
      };
    }
    appendPlatformAudit(db, {
      sourceApp: 'ward',
      who: params.staffName,
      action: 'Patient admitted',
      target: `Bed ${params.bedNumber} · ${params.patient.name}`,
      at,
    });
  });
}

export function publishDischargeToPlatform(params: {
  patient: Patient;
  bedNumber: number;
  wardId: string;
  summary: string;
  orders: { order: MedOrder; days: number }[];
  sendToProfile: boolean;
  signedBy: string;
  reason: string;
}) {
  const at = new Date().toISOString();
  const wardKey: 'nb' | 'ma' = params.wardId === 'ma' ? 'ma' : 'nb';
  const profileId = params.patient.id === '1042' || params.patient.name.toLowerCase().includes('rahima') ? 'p-rahima' : undefined;
  updatePlatformDB((db) => {
    const restBeds = db.beds.filter((b) => !(b.wardKey === wardKey && b.number === params.bedNumber));
    db.beds = [
      ...restBeds,
      {
        wardKey,
        number: params.bedNumber,
        status: 'cleaning',
        since: at,
      },
    ];
    db.discharges.unshift({
      id: `dc-${Date.now().toString(36)}`,
      patientId: params.patient.id,
      profileId,
      patientName: params.patient.name,
      hospital: 'Shanti Hospital',
      ward: wardKey === 'ma' ? 'Medicine Ward A' : 'Neuro Ward B',
      bedNumber: params.bedNumber,
      from: params.patient.admittedAt,
      to: at,
      summary: params.summary,
      medicines: params.orders.map(({ order, days }) => ({
        drug: order.drug,
        dose: order.dose,
        unit: order.unit,
        route: order.route,
        freq: order.freq,
        times: order.times,
        days,
      })),
      sendToProfile: params.sendToProfile,
      signedBy: params.signedBy,
      at,
    });
    if (profileId) {
      db.hospitalLinks[profileId] = {
        profileId,
        hospital: null,
        updatedAt: at,
      };
    }
    appendPlatformAudit(db, {
      sourceApp: 'ward',
      who: params.signedBy,
      action: 'Patient discharged',
      target: `Bed ${params.bedNumber} · ${params.patient.name}`,
      details: params.reason,
      at,
    });
  });
}

export function syncFallsToPlatform(s: AppState) {
  const openOrRecentFalls = s.alerts.filter((a) => a.kind === 'fall' && Date.now() - new Date(a.at).getTime() < 2 * 3600_000);
  if (!openOrRecentFalls.length) return;
  updatePlatformDB((db) => {
    for (const a of openOrRecentFalls) {
      const bed = s.beds.find((b) => b.id === a.bedId);
      const pt = s.patients.find((p) => p.id === a.patientId);
      const existing = db.falls.find((f) => f.id === a.id);
      const bedNo = bed?.number ?? Number(a.vars?.bed ?? 7);
      const camId = bedNo <= 5 ? 'CAM-01' : 'CAM-02';
      const next = {
        id: a.id,
        bedNumber: bedNo,
        patientId: a.patientId,
        patientName: pt?.name ?? 'Rahima Begum',
        cameraId: camId,
        at: a.at,
        escalatedAt: a.escalatedAt,
        ackBy: a.goingBy ?? a.ackBy,
        ackAt: a.goingAt ?? a.ackAt,
        outcome: a.outcome,
        outcomeNote: a.outcomeNote,
        closedAt: a.closedAt,
      };
      if (existing) Object.assign(existing, next);
      else db.falls.unshift(next);
    }
    if (db.falls.length > 40) db.falls.length = 40;
  });
}

export function applyPlatformToWardState(draft: AppState, db: PlatformDB = readPlatformDB()): boolean {
  let changed = false;

  // 1. Sync bed statuses from Dashboard / Admin (ready, cleaning, oos, occupied)
  for (const sb of db.beds) {
    const local = draft.beds.find((b) => b.wardId === sb.wardKey && b.number === sb.number);
    if (!local) continue;
    const mappedStatus: Bed['status'] = sb.status === 'oos' ? 'out' : sb.status === 'reserved' ? 'ready' : sb.status;
    if (local.status !== mappedStatus || (mappedStatus !== 'occupied' && local.patientId)) {
      local.status = mappedStatus;
      if (mappedStatus !== 'occupied') local.patientId = undefined;
      else if (sb.patientId) local.patientId = sb.patientId;
      changed = true;
    }
  }

  // 2. Nurse bed assignments from Dashboard D13
  for (const [sid, bedNos] of Object.entries(db.bedAssignments)) {
    const st = draft.staff.find((x) => x.id === sid);
    if (st && JSON.stringify(st.beds ?? []) !== JSON.stringify(bedNos)) {
      st.beds = [...bedNos];
      changed = true;
    }
  }

  // 3. Camera online/offline from Admin M5 / Dashboard D4
  // (Stored for display/status checks; keep beds synced)

  // 4. Staff status/additions from Admin A4/A5
  for (const ov of db.staffOverrides) {
    if (ov.status === 'deactivated') {
      const idx = draft.staff.findIndex((x) => x.id === ov.id || x.phone === ov.phone);
      if (idx !== -1 && ov.id !== draft.session.userId) {
        draft.staff.splice(idx, 1);
        changed = true;
      }
    } else {
      const existing = draft.staff.find((x) => x.id === ov.id || x.phone === ov.phone);
      if (!existing) {
        draft.staff.push({
          id: ov.id,
          name: ov.name,
          short: ov.short,
          role: ov.role,
          isSenior: ov.isSenior,
          tier: ov.tier,
          wards: ov.wards,
          beds: ov.beds,
          phone: ov.phone,
        });
        changed = true;
      }
    }
  }

  // 5. Fall acknowledgements from Dashboard
  for (const pf of db.falls) {
    const al: Alert | undefined = draft.alerts.find((a) => a.id === pf.id);
    if (al && pf.ackAt && !al.goingAt) {
      al.goingBy = pf.ackBy ?? 's-habib';
      al.goingAt = pf.ackAt;
      al.ackBy = pf.ackBy ?? 's-habib';
      al.ackAt = pf.ackAt;
      if (pf.closedAt) {
        al.closedAt = pf.closedAt;
        al.outcome = pf.outcome;
        al.outcomeNote = pf.outcomeNote;
      }
      changed = true;
    }
  }

  // 6. Queue updates from Health Profile / Dashboard
  for (const sq of db.queue) {
    if (!draft.queue.some((q) => q.id === sq.id || q.name.toLowerCase() === sq.name.toLowerCase())) {
      draft.queue.push({
        id: sq.id,
        name: sq.name,
        age: sq.age,
        sex: sq.sex,
        reason: sq.reason,
        priority: sq.priority === 'P1' ? 'emergency' : sq.priority === 'P2' ? 'urgent' : 'routine',
        addedAt: sq.bookedAt,
        addedBy: 's-salma',
        urgency: sq.urgencyRequest ? { reason: sq.urgencyRequest.reason, at: sq.urgencyRequest.at, status: sq.urgencyRequest.status === 'open' ? 'pending' : sq.urgencyRequest.status } : undefined,
      });
      changed = true;
    }
  }

  return changed;
}
