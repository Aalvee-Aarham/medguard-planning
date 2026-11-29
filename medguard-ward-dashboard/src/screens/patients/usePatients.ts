// Joins the mock patients with live store data: current bed, medicines, approvals waiting.
import { useMemo } from 'react';
import { PATIENTS } from '../../mock/data';
import { ACTIVE_MEDS, nextTime } from '../../mock/medicines';
import type { MedLine, MedOrder, Patient } from '../../mock/types';
import { useStore } from '../../state/store';
import { useNow } from '../../utils/hooks';

export interface Med {
  drug: string;
  dose: string;
  route: string;
  times: string[];
  /** Approved from an order today (not part of the earlier schedule). */
  newLine?: MedLine;
}

export interface PatientRow extends Patient {
  /** Current bed from the bed board; undefined once discharged. */
  bed?: number;
  meds: Med[];
  pending: { order: MedOrder; line: MedLine }[];
  next?: { time: string; drug: string };
}

export function usePatients(): PatientRow[] {
  const { beds, orders } = useStore();
  const now = useNow(60_000);
  return useMemo(() => {
    const at = new Date(now);
    return PATIENTS.map((p) => {
      const bed = beds.find((b) => b.patientId === p.id)?.id;
      const mine = orders.filter((o) => o.patientId === p.id);
      const approved = mine.flatMap((o) => o.lines.filter((l) => l.status === 'approved'));
      // Medicines stop at discharge.
      const meds: Med[] = bed === undefined ? [] : [
        ...(ACTIVE_MEDS[p.id] ?? []),
        ...approved.map((l) => ({ drug: l.drug, dose: l.dose, route: l.route, times: l.times, newLine: l })),
      ];
      const pending = bed === undefined ? [] : mine.flatMap((o) => o.lines.filter((l) => l.status === 'pending').map((line) => ({ order: o, line })));
      const soonest = meds
        .map((m) => ({ time: nextTime(m.times, at), drug: m.drug }))
        .filter((m): m is { time: string; drug: string } => !!m.time)
        .sort((a, b) => order(a.time, at) - order(b.time, at))[0];
      return { ...p, bed, meds, pending, next: soonest };
    });
  }, [beds, orders, now]);
}

/** Minutes from now until "HH:MM", wrapping past midnight, so the soonest dose sorts first. */
function order(time: string, now: Date) {
  const mins = Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  const cur = now.getHours() * 60 + now.getMinutes();
  return (mins - cur + 1440) % 1440;
}
