// D20 read-only profile: identity header + allergy strip (sticky), summary and medicines.
// The dashboard never edits a patient; nurses and doctors do that in the Ward app.
import { Eye, Hourglass, Lock, Sparkles, TriangleAlert } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Chip } from '../../components/Chips';
import { Card, PageHeader } from '../../components/PageHeader';
import { PatientHeader, RISK_TONE } from '../../components/Patient';
import { EmptyState, ErrorState, Skeleton } from '../../components/States';
import { canSee } from '../../app/access';
import { DOCTOR } from '../../mock/data';
import { allergyConflict, freqText } from '../../mock/medicines';
import { useStore, useT } from '../../state/store';
import { formatDate, formatTime } from '../../utils/format';
import { useAgo, useMockLoad } from '../../utils/hooks';
import { usePatients } from './usePatients';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-baseline gap-1 px-4 py-3 sm:grid-cols-[160px_1fr] sm:gap-4">
      <dt className="text-sm text-ink-500">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function PatientProfile() {
  const { bedEvents, cameraEvents, role } = useStore();
  const t = useT();
  const ago = useAgo();
  const { patientId } = useParams();
  const { loading, error, retry } = useMockLoad();
  const patient = usePatients().find((p) => p.id === patientId);
  const back = { to: '/patients', label: t('screen.D20.title') };

  if (!patient) {
    return (
      <>
        <PageHeader title={t('patient.notFound')} back={back} />
        <Card><EmptyState title={t('patient.notFound')} body={t('patient.notFoundBody')} /></Card>
      </>
    );
  }

  const admitted = bedEvents.filter((e) => e.kind === 'admitted' && e.patient === patient.name).sort((a, b) => b.at.localeCompare(a.at))[0];
  const discharged = bedEvents.filter((e) => e.kind === 'discharged' && e.patient === patient.name).sort((a, b) => b.at.localeCompare(a.at))[0];
  const visit = patient.bed === undefined ? undefined
    : cameraEvents.filter((e) => e.kind === 'visit' && e.bedId === patient.bed).sort((a, b) => b.at.localeCompare(a.at))[0];
  const canApprove = canSee(role, 'approvals');

  return (
    <>
      <PageHeader
        back={back}
        title={patient.name}
        subtitle={<span className="inline-flex items-center gap-2"><Lock size={16} aria-hidden /> {t('patient.readOnly')}</span>}
      />

      {loading ? (
        <div role="status" aria-label={t('state.loading')} className="space-y-6">
          <Skeleton className="h-32" />
          <Skeleton className="h-64" />
        </div>
      ) : error ? (
        <Card><ErrorState onRetry={retry} /></Card>
      ) : (
        <div className="space-y-6">
          <PatientHeader patient={patient} bedId={patient.bed} passport />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <Card title={t('patient.summary')} className="xl:col-span-5 self-start">
              <dl className="divide-y divide-border-subtle">
                <Row label={t('patient.col.diagnosis')}><span className="font-semibold">{patient.summary}</span></Row>
                <Row label={t('patient.col.fallRisk')}><Chip tone={RISK_TONE[patient.fallRisk]} icon={TriangleAlert}>{t(`fallRisk.${patient.fallRisk}`)}</Chip></Row>
                <Row label={t('patient.doctor')}>{DOCTOR}</Row>
                <Row label={t('patient.admitted')}>
                  {admitted ? <span className="tabular-nums">{formatDate(admitted.at)}, {formatTime(admitted.at)} · {t('common.ago', { time: ago(admitted.at) })}</span> : '—'}
                </Row>
                {patient.bed === undefined && (
                  <Row label={t('patient.dischargedAt')}>
                    {discharged ? <span className="tabular-nums">{formatDate(discharged.at)}, {formatTime(discharged.at)}</span> : t('patient.dischargedToday')}
                  </Row>
                )}
                <Row label={t('patient.col.nextDose')}>
                  {patient.next ? <span className="tabular-nums"><span className="font-semibold">{patient.next.time}</span> · {patient.next.drug}</span> : '—'}
                </Row>
                <Row label={t('patient.lastVisit')}>
                  {visit ? (
                    <span className="block">
                      <span className="flex items-center gap-2 tabular-nums"><Eye size={16} aria-hidden className="text-ink-500" /> {formatTime(visit.at)} · {t('common.ago', { time: ago(visit.at) })}</span>
                      {visit.staff && <span className="block text-sm text-ink-700">{visit.staff}</span>}
                    </span>
                  ) : '—'}
                </Row>
              </dl>
            </Card>

            <Card title={t('patient.meds')} className="xl:col-span-7 self-start">
              {patient.bed === undefined ? (
                <p className="p-4 text-ink-700">{t('patient.medsStopped')}</p>
              ) : (
                <>
                  <table className="w-full border-collapse text-left">
                    <caption className="sr-only">{t('patient.meds')}</caption>
                    <thead>
                      <tr className="h-12 border-b border-border-subtle text-sm text-ink-700">
                        <th scope="col" className="px-4 font-semibold">{t('patient.med.drug')}</th>
                        <th scope="col" className="whitespace-nowrap px-4 font-semibold">{t('patient.med.dose')}</th>
                        <th scope="col" className="px-4 font-semibold">{t('patient.med.times')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {patient.meds.map((m) => (
                        <tr key={m.drug + m.dose} className="h-14 border-b border-border-subtle">
                          <th scope="row" className="px-4 py-2 font-semibold">
                            {m.drug}
                            {/* Status sits under the name, so the table fits at 1280 px. */}
                            {m.newLine && <span className="mt-1 block"><Chip tone="success" icon={Sparkles}>{t('patient.newApproved')}</Chip></span>}
                          </th>
                          <td className="whitespace-nowrap px-4 tabular-nums">{m.dose} · {m.route}</td>
                          <td className="px-4 tabular-nums">{m.times.join(', ')}</td>
                        </tr>
                      ))}
                      {patient.pending.map(({ line }) => {
                        const clash = allergyConflict(line.drug, patient);
                        return (
                          <tr key={line.id} className="h-14 border-b border-border-subtle bg-warning-bg/40">
                            <th scope="row" className="px-4 py-2 font-semibold">
                              {line.drug}
                              <span className="mt-1 block"><Chip tone="warning" icon={Hourglass}>{t('patient.awaitingOne')}</Chip></span>
                              {clash && <span className="mt-1 flex items-center gap-1 whitespace-nowrap text-sm font-semibold text-danger-text"><TriangleAlert size={16} aria-hidden /> {t('approval.conflictShort', { allergy: clash })}</span>}
                            </th>
                            <td className="whitespace-nowrap px-4 tabular-nums">{line.dose} · {line.route}</td>
                            <td className="px-4 tabular-nums">{freqText(t, line.frequency)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {!patient.meds.length && !patient.pending.length && <p className="p-4 text-ink-700">{t('patient.noMeds')}</p>}
                  {patient.pending.length > 0 && (
                    <div className="flex items-center justify-between gap-4 p-4">
                      <p className="text-sm text-ink-700">{t(canApprove ? 'patient.pendingHint' : 'patient.pendingHintOther')}</p>
                      {canApprove && (
                        <Link to={`/approvals?order=${patient.pending[0].order.id}`} className="btn-primary shrink-0">{t('patient.review')}</Link>
                      )}
                    </div>
                  )}
                </>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
