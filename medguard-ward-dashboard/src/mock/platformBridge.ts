import { appendPlatformAudit, updatePlatformDB, type PlatformDB } from '@medguard/shared';
import type { Alert, Bed, BedEvent, Camera, Incident, QueueEntry, Staff } from './types';

export function publishDashboardActionToPlatform(
  action:
    | { type: 'mark-ready'; bedId: number; at: string; by: string }
    | { type: 'request-answer'; id: string; raise: boolean; answer: string; by: string; entry?: QueueEntry }
    | { type: 'assign'; bedId: number; entryId: string; at: string; by: string; entry?: QueueEntry }
    | { type: 'assign-beds'; beds: Record<string, number[]> }
    | { type: 'fall-ack'; id: string; at: string; by: string }
    | { type: 'fall-false'; id: string; at: string; by: string; reason: string }
    | { type: 'incident-resolve'; id: string; at: string; by: string; outcome: string; notes: string }
    | { type: 'camera-online'; id: string; online: boolean },
  userName: string,
) {
  updatePlatformDB((db) => {
    switch (action.type) {
      case 'mark-ready': {
        const rest = db.beds.filter((b) => !(b.wardKey === 'nb' && b.number === action.bedId));
        db.beds = [...rest, { wardKey: 'nb', number: action.bedId, status: 'ready', since: action.at }];
        appendPlatformAudit(db, {
          sourceApp: 'dashboard',
          who: action.by,
          action: 'Marked bed ready',
          target: `Bed ${action.bedId}`,
          at: action.at,
        });
        break;
      }
      case 'request-answer': {
        const target = db.queue.find((q) => q.id === action.id || (action.entry && q.name.toLowerCase() === action.entry.name.toLowerCase()));
        if (target?.urgencyRequest) {
          target.urgencyRequest.status = action.raise ? 'raised' : 'declined';
          target.urgencyRequest.answer = action.answer;
          target.urgencyRequest.answeredBy = action.by;
          if (action.raise) target.priority = target.priority === 'P3' ? 'P2' : 'P1';
        }
        const profileId = target?.profileId ?? (action.entry?.name.toLowerCase().includes('rahima') ? 'p-rahima' : 'p-rahima');
        const prevLink = db.hospitalLinks[profileId]?.hospital;
        if (prevLink && prevLink.state === 'waiting') {
          db.hospitalLinks[profileId] = {
            profileId,
            hospital: {
              ...prevLink,
              queuePosition: action.raise ? 1 : prevLink.queuePosition,
              urgency: {
                reason: prevLink.urgency?.reason ?? target?.urgencyRequest?.reason ?? 'Urgency review',
                sentAt: prevLink.urgency?.sentAt ?? new Date().toISOString(),
                answer: action.raise ? 'raised' : 'declined',
                answerNote: action.answer,
              },
            },
            updatedAt: new Date().toISOString(),
          };
        }
        appendPlatformAudit(db, {
          sourceApp: 'dashboard',
          who: action.by,
          action: action.raise ? 'Raised queue priority' : 'Declined urgency request',
          target: target?.name ?? action.entry?.name ?? action.id,
          details: action.answer,
        });
        break;
      }
      case 'assign': {
        const rest = db.beds.filter((b) => !(b.wardKey === 'nb' && b.number === action.bedId));
        db.beds = [
          ...rest,
          { wardKey: 'nb', number: action.bedId, status: 'reserved', since: action.at, reservedFor: action.entry?.name },
        ];
        db.queue = db.queue.filter((q) => q.id !== action.entryId && q.name.toLowerCase() !== action.entry?.name.toLowerCase());
        const profileId = action.entry?.name.toLowerCase().includes('rahima') ? 'p-rahima' : undefined;
        if (profileId) {
          db.hospitalLinks[profileId] = {
            profileId,
            hospital: {
              state: 'admitted',
              hospital: 'Shanti Hospital',
              ward: 'Neuro Ward B',
              bed: `Bed ${action.bedId}`,
              since: action.at,
            },
            updatedAt: action.at,
          };
        }
        appendPlatformAudit(db, {
          sourceApp: 'dashboard',
          who: action.by,
          action: 'Assigned bed from queue',
          target: `Bed ${action.bedId} → ${action.entry?.name ?? action.entryId}`,
          at: action.at,
        });
        break;
      }
      case 'assign-beds': {
        db.bedAssignments = { ...db.bedAssignments, ...action.beds };
        appendPlatformAudit(db, {
          sourceApp: 'dashboard',
          who: userName,
          action: 'Updated nurse bed assignments',
          target: 'Neuro Ward B',
        });
        break;
      }
      case 'fall-ack':
      case 'fall-false': {
        const f = db.falls.find((x) => x.id === action.id);
        if (f) {
          f.ackBy = action.by;
          f.ackAt = action.at;
          if (action.type === 'fall-false') {
            f.outcome = 'false';
            f.outcomeNote = action.reason;
            f.closedAt = action.at;
          }
        }
        appendPlatformAudit(db, {
          sourceApp: 'dashboard',
          who: action.by,
          action: action.type === 'fall-false' ? 'Marked fall false alarm' : 'Acknowledged escalated fall',
          target: f ? `Bed ${f.bedNumber}` : action.id,
          at: action.at,
        });
        break;
      }
      case 'incident-resolve': {
        const f = db.falls.find((x) => x.id === action.id);
        if (f) {
          f.closedAt = action.at;
          f.outcomeNote = action.notes;
          f.outcome = action.outcome.includes('false') ? 'false' : action.outcome.includes('injury') ? 'injury' : 'none';
        }
        break;
      }
      case 'camera-online': {
        db.cameraStatus[action.id] = action.online;
        break;
      }
    }
  });
}

export function applyPlatformToDashboardSlice(
  cur: {
    beds: Bed[];
    bedEvents: BedEvent[];
    queue: QueueEntry[];
    staff: Staff[];
    cameras: Camera[];
    incidents: Incident[];
    alerts: Alert[];
    alarmId: string | null;
  },
  db: PlatformDB,
) {
  let changed = false;
  let beds = cur.beds;
  const bedEvents = [...cur.bedEvents];
  let queue = cur.queue;
  let staff = cur.staff;
  let cameras = cur.cameras;
  const incidents = [...cur.incidents];
  const alerts = [...cur.alerts];
  let alarmId = cur.alarmId;

  // 1. Beds from Ward & Admin
  for (const sb of db.beds) {
    if (sb.wardKey !== 'nb') continue;
    const idx = beds.findIndex((b) => b.id === sb.number);
    if (idx === -1) continue;
    const prev = beds[idx];
    if (prev.status !== sb.status || prev.patientId !== sb.patientId || prev.reservedFor !== sb.reservedFor) {
      if (beds === cur.beds) beds = [...cur.beds];
      beds[idx] = {
        ...prev,
        status: sb.status,
        since: sb.since,
        patientId: sb.status === 'occupied' ? sb.patientId ?? prev.patientId : undefined,
        reservedFor: sb.reservedFor,
      };
      if (sb.status === 'cleaning' && prev.status === 'occupied') {
        bedEvents.push({ id: `be-plat-${sb.number}-${sb.since}`, bedId: sb.number, at: sb.since, kind: 'discharged', by: 'Ward doctor' });
        alerts.unshift({
          id: `plat-dc-${sb.number}-${sb.since}`,
          tier: 'normal',
          kind: 'bed',
          bedId: sb.number,
          at: sb.since,
          acknowledged: false,
          title: { key: 'alert.discharged.title', vars: { bed: sb.number } },
          detail: { key: 'alert.discharged.detail', vars: { patient: prev.patientId ?? 'Patient' } },
        });
      }
      changed = true;
    }
  }

  // 2. Queue & Urgency Requests from Health Profile
  for (const sq of db.queue) {
    const existingIdx = queue.findIndex((q) => q.id === sq.id || q.name.toLowerCase() === sq.name.toLowerCase());
    if (existingIdx === -1) {
      if (queue === cur.queue) queue = [...cur.queue];
      queue.push({
        id: sq.id,
        name: sq.name,
        age: sq.age,
        priority: sq.priority,
        source: sq.source === 'Emergency' ? 'emergency' : sq.source === 'Referral' ? 'referral' : 'opd',
        bookedAt: sq.bookedAt,
        bedType: sq.bedType === 'ICU' ? 'ICU' : 'General',
        urgencyRequest: sq.urgencyRequest,
        override: sq.override,
      });
      if (sq.urgencyRequest?.status === 'open') {
        alerts.unshift({
          id: `plat-req-${sq.id}`,
          tier: 'normal',
          kind: 'request',
          at: sq.urgencyRequest.at,
          acknowledged: false,
          title: { key: 'alert.request.title', vars: { name: sq.name } },
          detail: { key: 'alert.requestNew.detail', vars: { priority: sq.priority } },
        });
      }
      changed = true;
    } else if (sq.urgencyRequest && !queue[existingIdx].urgencyRequest) {
      if (queue === cur.queue) queue = [...cur.queue];
      queue[existingIdx] = { ...queue[existingIdx], urgencyRequest: sq.urgencyRequest };
      alerts.unshift({
        id: `plat-req-${sq.id}`,
        tier: 'normal',
        kind: 'request',
        at: sq.urgencyRequest.at,
        acknowledged: false,
        title: { key: 'alert.request.title', vars: { name: sq.name } },
        detail: { key: 'alert.requestNew.detail', vars: { priority: sq.priority } },
      });
      changed = true;
    }
  }

  // 3. Escalated falls from Ward W42 -> full-screen FallAlarm & Incident D16/D17
  for (const pf of db.falls) {
    const incIdx = incidents.findIndex((i) => i.id === pf.id);
    if (incIdx === -1 && (pf.escalatedAt || !pf.closedAt)) {
      const timeline: Incident['timeline'] = [{ step: 'sent', at: pf.at, by: pf.cameraId }];
      if (pf.escalatedAt) timeline.push({ step: 'escalated', at: pf.escalatedAt, by: 'Ward Manager' });
      if (pf.ackAt) timeline.push({ step: 'acknowledged', at: pf.ackAt, by: pf.ackBy ?? 'Nurse' });
      if (pf.closedAt) timeline.push({ step: 'resolved', at: pf.closedAt, by: pf.ackBy ?? 'Nurse', note: pf.outcomeNote });
      incidents.unshift({
        id: pf.id,
        kind: 'fall',
        bedId: pf.bedNumber,
        patient: pf.patientName,
        at: pf.at,
        status: pf.closedAt ? 'resolved' : 'open',
        managerAlarm: !!pf.escalatedAt,
        timeline,
        outcome: pf.outcome === 'false' ? 'outcome.falseAlarm' : pf.outcome === 'injury' ? 'outcome.injury' : pf.outcome === 'none' ? 'outcome.noInjury' : undefined,
        notes: pf.outcomeNote,
      });
      if (pf.escalatedAt && !pf.ackAt && !pf.closedAt) {
        alarmId = pf.id;
      }
      if (!alerts.some((a) => a.id === `alert-${pf.id}`)) {
        alerts.unshift({
          id: `alert-${pf.id}`,
          tier: 'critical',
          kind: 'fall',
          bedId: pf.bedNumber,
          at: pf.at,
          acknowledged: !!pf.ackAt,
          acknowledgedBy: pf.ackBy,
          title: { key: 'alert.fall.title', vars: { bed: pf.bedNumber } },
          detail: { key: 'alert.fallOpen.detail', vars: { patient: pf.patientName } },
        });
      }
      changed = true;
    } else if (incIdx !== -1) {
      const inc = incidents[incIdx];
      if (pf.escalatedAt && !inc.managerAlarm && !pf.ackAt) {
        incidents[incIdx] = {
          ...inc,
          managerAlarm: true,
          timeline: [...inc.timeline, { step: 'escalated', at: pf.escalatedAt, by: 'Ward Manager' }],
        };
        alarmId = pf.id;
        changed = true;
      }
      if (pf.ackAt && !inc.timeline.some((s) => s.step === 'acknowledged')) {
        const secs = Math.max(1, Math.round((new Date(pf.ackAt).getTime() - new Date(inc.at).getTime()) / 1000));
        incidents[incIdx] = {
          ...incidents[incIdx],
          responseSecs: secs,
          status: pf.closedAt ? 'resolved' : incidents[incIdx].status,
          timeline: [
            ...incidents[incIdx].timeline,
            { step: 'acknowledged', at: pf.ackAt, by: pf.ackBy },
            ...(pf.closedAt ? [{ step: 'resolved' as const, at: pf.closedAt, by: pf.ackBy, note: pf.outcomeNote }] : []),
          ],
        };
        if (alarmId === pf.id) alarmId = null;
        changed = true;
      }
    }
  }

  // 4. Camera online overrides from Admin Console M5
  for (const [camId, online] of Object.entries(db.cameraStatus)) {
    const idx = cameras.findIndex((c) => c.id === camId);
    if (idx !== -1 && cameras[idx].online !== online) {
      if (cameras === cur.cameras) cameras = [...cur.cameras];
      cameras[idx] = { ...cameras[idx], online, offlineSince: online ? undefined : new Date().toISOString() };
      changed = true;
    }
  }

  // 5. Staff additions/deactivations from Admin Console
  for (const ov of db.staffOverrides) {
    if (ov.status === 'deactivated') {
      const next = staff.filter((s) => s.id !== ov.id && s.name !== ov.name);
      if (next.length !== staff.length) {
        staff = next;
        changed = true;
      }
    } else if (!staff.some((s) => s.id === ov.id || s.name === ov.name) && (ov.role === 'nurse' || ov.role === 'doctor')) {
      staff = [
        ...staff,
        {
          id: ov.id,
          name: ov.name,
          role: ov.isSenior ? 'senior' : ov.role,
          beds: ov.beds ?? [],
          openTasks: 0,
          overdue: 0,
        },
      ];
      changed = true;
    }
  }

  return changed ? { beds, bedEvents, queue, staff, cameras, incidents, alerts: alerts.slice(0, 50), alarmId } : null;
}
