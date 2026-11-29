// Patient identity pieces shared by D7, D20 and D21 (theme: "Patient identity header").
import { CircleCheck, LogOut, ShieldPlus, TriangleAlert } from 'lucide-react';
import type { Patient } from '../mock/types';
import { useT } from '../state/store';
import { Chip, type Tone } from './Chips';

export const RISK_TONE: Record<Patient['fallRisk'], Tone> = { high: 'danger', medium: 'warning', low: 'neutral' };

const initials = (name: string) => name.split(' ').map((w) => w[0]).join('').slice(0, 2);

/** Initials in a circle. The mock has no photos; the real app shows the patient's photo here. */
export function PatientAvatar({ name, size = 48 }: { name: string; size?: 40 | 48 }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-700"
    >
      {initials(name)}
    </span>
  );
}

/** Allergies are always shown. "No known allergies" is written, never left blank (safety rule 5). */
export function AllergyStrip({ allergies, compact }: { allergies: string[]; compact?: boolean }) {
  const t = useT();
  const pad = compact ? 'px-3 py-1 text-sm' : 'px-3 py-2';
  return allergies.length ? (
    <p className={`flex items-center gap-2 rounded-control border border-danger-border bg-danger-bg font-semibold text-danger-text ${pad}`}>
      <TriangleAlert size={20} aria-hidden className="shrink-0" /> {t('bedDetail.allergies', { list: allergies.join(', ') })}
    </p>
  ) : (
    <p className={`flex items-center gap-2 rounded-control border border-border-subtle bg-neutral-bg font-semibold text-neutral-text ${pad}`}>
      <CircleCheck size={20} aria-hidden className="shrink-0" /> {t('bedDetail.noAllergies')}
    </p>
  );
}

/** Large bed chip (identity header), or "Discharged" when the patient is no longer in a bed. `small` is for tables. */
export function BedChip({ bedId, small }: { bedId?: number; small?: boolean }) {
  const t = useT();
  if (bedId === undefined) return <Chip tone="neutral" icon={LogOut}>{t('patient.discharged')}</Chip>;
  if (small) return <span className="whitespace-nowrap font-semibold tabular-nums">{t('common.bed', { n: bedId })}</span>;
  return (
    <span className="inline-flex h-10 items-center rounded-control border-2 border-primary-600 px-3 text-lg font-bold tabular-nums text-primary-700">
      {t('common.bed', { n: bedId })}
    </span>
  );
}

/**
 * Photo, full name, age and sex, bed chip, patient ID, then the allergy strip directly below.
 * `passport`: a deep-blue record card (used on the D20 profile); the allergy strip
 * stays right under it on a white background, so it is never hidden or tinted.
 */
export function PatientHeader({ patient, bedId, sticky, passport }: { patient: Patient; bedId?: number; sticky?: boolean; passport?: boolean }) {
  const t = useT();
  if (passport) {
    return (
      <div className="space-y-3">
        <div className="passport rounded-[24px] p-6">
          <div aria-hidden className="passport-lines absolute inset-0 -z-10" />
          <p className="flex items-center gap-2 text-sm font-semibold text-white/90">
            <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15"><ShieldPlus size={18} strokeWidth={1.75} /></span>
            {t('patient.passport')}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-5">
            <span aria-hidden className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white text-xl font-bold text-primary-700 shadow-[0_8px_20px_-8px_rgba(15,27,45,0.5)]">
              {initials(patient.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[26px] font-bold leading-8 tracking-tight">{patient.name}</p>
              <p className="mt-1 text-white/85 tabular-nums">
                {t('bedDetail.age', { age: patient.age, sex: t(`sex.${patient.sex}`) })} · {patient.id}
              </p>
            </div>
            {bedId === undefined ? (
              <span className="rounded-xl bg-white/15 px-3 py-2 font-semibold">{t('patient.discharged')}</span>
            ) : (
              <span className="rounded-xl bg-white px-4 py-2 text-xl font-bold tabular-nums text-primary-700">{t('common.bed', { n: bedId })}</span>
            )}
          </div>
        </div>
        <AllergyStrip allergies={patient.allergies} />
      </div>
    );
  }
  return (
    <div className={`space-y-3 card-soft p-4 ${sticky ? 'sticky top-20 z-10 shadow-bar' : ''}`}>
      <div className="flex flex-wrap items-center gap-4">
        <PatientAvatar name={patient.name} />
        <div className="min-w-0 flex-1">
          <p className="text-xl font-semibold leading-7">{patient.name}</p>
          <p className="text-sm text-ink-700 tabular-nums">
            {t('bedDetail.age', { age: patient.age, sex: t(`sex.${patient.sex}`) })} · {patient.id}
          </p>
        </div>
        <BedChip bedId={bedId} />
      </div>
      <AllergyStrip allergies={patient.allergies} />
    </div>
  );
}
