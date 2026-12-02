import {
  appendPlatformAudit,
  readPlatformDB,
  updatePlatformDB,
  type PlatformDB,
} from '@medguard/shared';
import type { Medicine, Profile, RecordItem } from '../mock/types';

function matchesProfile(profile: Profile, candidateProfileId?: string, candidatePatientId?: string, candidateName?: string) {
  if (candidateProfileId && candidateProfileId === profile.id) return true;
  if (profile.id === 'p-rahima' && candidatePatientId === '1042') return true;
  if (candidateName && candidateName.toLowerCase() === profile.name.toLowerCase()) return true;
  return false;
}

export function publishQrTokenToPlatform(profile: Profile, items: RecordItem[], token: string, issuedAt: number, expiresAt: number) {
  const allergies = items
    .filter((i) => i.profileId === profile.id && i.section === 'allergies')
    .map((i) => ({ name: i.title, reaction: i.detail }));
  const conds = items
    .filter((i) => i.profileId === profile.id && i.section === 'conditions')
    .map((i) => i.title);
  const age = Math.max(1, new Date().getFullYear() - new Date(profile.dob).getFullYear());
  updatePlatformDB((db) => {
    db.qrTokens = [
      {
        token,
        profileId: profile.id,
        name: profile.name,
        age,
        sex: (profile.sex === 'male' ? 'M' : 'F') as 'M' | 'F',
        allergies,
        diagnosis: conds.join(', ') || 'General check-up',
        issuedAt: new Date(issuedAt).toISOString(),
        expiresAt: new Date(expiresAt).toISOString(),
      },
      ...db.qrTokens.filter((q) => q.profileId !== profile.id),
    ].slice(0, 10);
  });
}

export function publishUrgencyToPlatform(profile: Profile, reason: string) {
  const at = new Date().toISOString();
  const age = Math.max(1, new Date().getFullYear() - new Date(profile.dob).getFullYear());
  updatePlatformDB((db) => {
    const existing = db.queue.find((q) => q.profileId === profile.id || q.name.toLowerCase() === profile.name.toLowerCase());
    if (existing) {
      existing.urgencyRequest = { reason, at, status: 'open' };
    } else {
      db.queue.unshift({
        id: `q-hp-${profile.id}`,
        profileId: profile.id,
        name: profile.name,
        age,
        sex: (profile.sex === 'male' ? 'M' : 'F') as 'M' | 'F',
        reason: profile.hospital?.ward ? `${profile.hospital.ward} admission request` : 'Hospital bed request',
        priority: 'P2',
        source: 'OPD',
        bookedAt: at,
        bedType: 'General',
        urgencyRequest: { reason, at, status: 'open' },
      });
    }
    db.hospitalLinks[profile.id] = {
      profileId: profile.id,
      hospital: {
        state: 'waiting',
        hospital: profile.hospital?.hospital ?? 'Shanti Hospital',
        ward: profile.hospital?.ward ?? 'Neuro Ward B',
        since: profile.hospital?.since ?? at,
        queuePosition: profile.hospital?.queuePosition ?? 2,
        urgency: { reason, sentAt: at },
      },
      updatedAt: at,
    };
    appendPlatformAudit(db, {
      sourceApp: 'profile',
      who: profile.name,
      action: 'Sent urgency review request',
      target: profile.hospital?.ward ?? 'Neuro Ward B',
      details: reason,
      at,
    });
  });
}

export function applyPlatformToHealthProfileState(
  draft: {
    profiles: Profile[];
    accessLog: { id: string; profileId: string; who: string; action: 'viewed' | 'edited' | 'added' | 'emergency' | 'shared' | 'revoked'; at: string; reason?: string; emergencyId?: string }[];
    notifications: { id: string; kind: 'reminder' | 'processed' | 'access' | 'emergency' | 'hospital' | 'queue' | 'invite' | 'subscription' | 'missed'; title: string; body: string; at: string; read: boolean; link?: string; tier: 'high' | 'normal' }[];
    admissions: { id: string; profileId: string; hospital: string; ward: string; bed: string; from: string; to?: string; summary: string; medicines: string[]; results: string[]; source: { kind: 'self' | 'doctor' | 'hospital' | 'ai'; by: string; at: string } }[];
    medicines: Medicine[];
  },
  db: PlatformDB = readPlatformDB(),
) {
  let changed = false;

  // 1. HospitalLink updates (admitted, waiting urgency responses)
  for (const p of draft.profiles) {
    const ov = db.hospitalLinks[p.id];
    if (ov) {
      const prevUrgencyAns = p.hospital?.urgency?.answer;
      const nextUrgencyAns = ov.hospital?.urgency?.answer;
      const prevState = p.hospital?.state;
      const nextState = ov.hospital?.state;
      if (JSON.stringify(p.hospital ?? null) !== JSON.stringify(ov.hospital ?? null)) {
        p.hospital = ov.hospital ? structuredClone(ov.hospital) : undefined;
        changed = true;
        if (nextUrgencyAns && nextUrgencyAns !== prevUrgencyAns) {
          draft.notifications.unshift({
            id: `plat-urg-${ov.updatedAt}`,
            kind: 'queue',
            title: nextUrgencyAns === 'raised' ? 'Queue priority raised' : 'Queue priority update',
            body: ov.hospital?.urgency?.answerNote || (nextUrgencyAns === 'raised' ? 'Ward staff raised your priority.' : 'Ward staff reviewed your request.'),
            at: ov.updatedAt,
            read: false,
            link: '/home',
            tier: 'normal',
          });
        } else if (nextState === 'admitted' && prevState !== 'admitted') {
          draft.notifications.unshift({
            id: `plat-adm-state-${ov.updatedAt}`,
            kind: 'hospital',
            title: `Admitted to ${ov.hospital?.hospital ?? 'Shanti Hospital'}`,
            body: `${ov.hospital?.ward ?? 'Neuro Ward B'} · ${ov.hospital?.bed ?? ''}`,
            at: ov.updatedAt,
            read: false,
            link: '/home',
            tier: 'normal',
          });
        }
      }
    }
  }

  // 2. Emergency access events (Ward W26 -> Health Profile H51)
  for (const em of db.emergencyEvents) {
    const p = draft.profiles.find((pr) => matchesProfile(pr, em.profileId, em.patientId, em.patientName));
    if (!p) continue;
    if (!draft.accessLog.some((l) => l.emergencyId === em.id)) {
      draft.accessLog.unshift({
        id: `plat-log-${em.id}`,
        profileId: p.id,
        who: `${em.staffName}, ${em.hospitalName}`,
        action: 'emergency',
        at: em.at,
        reason: em.reason,
        emergencyId: em.id,
      });
      draft.notifications.unshift({
        id: `plat-notif-${em.id}`,
        kind: 'emergency',
        title: `Emergency access to ${p.name.split(' ')[0]}’s profile`,
        body: `${em.hospitalName}, ${em.staffName}. Reason: ${em.reason}`,
        at: em.at,
        read: false,
        link: `/share/emergency/${em.id}`,
        tier: 'high',
      });
      changed = true;
    }
  }

  // 3. Standard QR / Ward access log events
  for (const ae of db.accessEvents) {
    const p = draft.profiles.find((pr) => matchesProfile(pr, ae.profileId));
    if (!p) continue;
    if (!draft.accessLog.some((l) => l.id === ae.id)) {
      draft.accessLog.unshift({
        id: ae.id,
        profileId: p.id,
        who: ae.who,
        action: ae.action,
        at: ae.at,
        reason: ae.reason,
        emergencyId: ae.emergencyId,
      });
      draft.notifications.unshift({
        id: `plat-ae-${ae.id}`,
        kind: 'access',
        title: `${ae.who} opened ${p.name.split(' ')[0]}’s profile`,
        body: ae.reason ?? 'Opened via QR code at hospital admission.',
        at: ae.at,
        read: false,
        link: '/share/log',
        tier: 'high',
      });
      changed = true;
    }
  }

  // 4. Discharges from Ward W49 -> Admissions + Take-home medicines + Clear active stay
  for (const dc of db.discharges) {
    const p = draft.profiles.find((pr) => matchesProfile(pr, dc.profileId, dc.patientId, dc.patientName));
    if (!p) continue;
    const admId = `plat-adm-${dc.id}`;
    if (!draft.admissions.some((a) => a.id === admId)) {
      draft.admissions.unshift({
        id: admId,
        profileId: p.id,
        hospital: dc.hospital,
        ward: dc.ward,
        bed: `Bed ${dc.bedNumber}`,
        from: dc.from,
        to: dc.to,
        summary: dc.summary,
        medicines: dc.medicines.map((m) => `${m.drug} ${m.dose} ${m.unit}`),
        results: [],
        source: { kind: 'hospital', by: dc.hospital, at: dc.at },
      });
      if (dc.sendToProfile) {
        dc.medicines.forEach((m, idx) => {
          const medId = `plat-med-${dc.id}-${idx}`;
          if (!draft.medicines.some((x) => x.id === medId)) {
            draft.medicines.unshift({
              id: medId,
              profileId: p.id,
              name: m.drug,
              dose: `${m.dose} ${m.unit}`,
              times: m.times.length ? m.times : ['08:00'],
              food: 'after',
              prescribedBy: dc.signedBy,
              start: dc.at,
              current: true,
              source: { kind: 'hospital', by: dc.hospital, at: dc.at },
              reminder: { on: true, days: [0, 1, 2, 3, 4, 5, 6], durationDays: m.days || 14, sound: 'Chime', tellCaregivers: true },
            });
          }
        });
      }
      if (p.hospital?.state === 'admitted') {
        p.hospital = undefined;
      }
      draft.notifications.unshift({
        id: `plat-dc-${dc.id}`,
        kind: 'hospital',
        title: 'Discharge summary added',
        body: `${dc.hospital} added ${p.name.split(' ')[0]}’s stay records and take-home medicines.`,
        at: dc.at,
        read: false,
        link: `/admissions/${admId}`,
        tier: 'normal',
      });
      changed = true;
    }
  }

  return changed;
}
