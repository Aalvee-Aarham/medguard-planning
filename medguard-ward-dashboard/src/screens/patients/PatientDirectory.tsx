// D20 Patient directory: every patient on the ward, searchable; a row opens the read-only profile.
import { Hourglass, TriangleAlert } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Chip } from '../../components/Chips';
import { DataTable, type Column } from '../../components/DataTable';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/States';
import { BedChip, PatientAvatar, RISK_TONE } from '../../components/Patient';
import { useT } from '../../state/store';
import { useMockLoad } from '../../utils/hooks';
import { usePatients, type PatientRow } from './usePatients';

type Filter = 'all' | 'inBed' | 'highRisk' | 'awaiting';
const FILTERS: Filter[] = ['all', 'inBed', 'highRisk', 'awaiting'];
const match: Record<Filter, (p: PatientRow) => boolean> = {
  all: () => true,
  inBed: (p) => p.bed !== undefined,
  highRisk: (p) => p.bed !== undefined && p.fallRisk === 'high',
  awaiting: (p) => p.pending.length > 0,
};

export function PatientDirectory() {
  const t = useT();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { loading, error, retry } = useMockLoad();
  const patients = usePatients();

  const filter: Filter = FILTERS.includes(params.get('filter') as Filter) ? (params.get('filter') as Filter) : 'all';
  // Sorted by bed (W13); discharged patients last.
  const rows = patients.filter(match[filter]).sort((a, b) => (a.bed ?? 99) - (b.bed ?? 99));
  const inBed = patients.filter((p) => p.bed !== undefined).length;

  const columns: Column<PatientRow>[] = [
    {
      key: 'name', header: t('beds.col.patient'), sortValue: (p) => p.name,
      render: (p) => (
        <span className="flex items-center gap-3">
          <PatientAvatar name={p.name} size={40} />
          <span>
            <span className="block whitespace-nowrap font-semibold">{p.name}</span>
            <span className="block whitespace-nowrap text-sm text-ink-500 tabular-nums">{p.id} · {t('bedDetail.age', { age: p.age, sex: t(`sex.${p.sex}`) })}</span>
          </span>
        </span>
      ),
    },
    { key: 'bed', header: t('beds.col.bed'), sortValue: (p) => p.bed ?? 99, render: (p) => <BedChip bedId={p.bed} small /> },
    {
      key: 'allergies', header: t('patient.col.allergies'),
      render: (p) => p.allergies.length
        ? <Chip tone="danger" icon={TriangleAlert}>{p.allergies.join(', ')}</Chip>
        : <span className="text-ink-700">{t('patient.noneKnown')}</span>,
    },
    { key: 'risk', header: t('patient.col.fallRisk'), sortValue: (p) => ['high', 'medium', 'low'].indexOf(p.fallRisk), render: (p) => <Chip tone={RISK_TONE[p.fallRisk]} icon={TriangleAlert}>{t(`fallRisk.${p.fallRisk}`)}</Chip> },
    { key: 'summary', header: t('patient.col.diagnosis'), render: (p) => <span className="text-ink-700">{p.summary}</span> },
    {
      key: 'next', header: t('patient.col.nextDose'), sortValue: (p) => p.next?.time ?? '99',
      render: (p) => (
        <span className="flex flex-col items-start gap-1">
          {p.next ? <span className="whitespace-nowrap tabular-nums"><span className="font-semibold">{p.next.time}</span> · {p.next.drug}</span> : <span className="text-ink-500">—</span>}
          {p.pending.length > 0 && <Chip tone="warning" icon={Hourglass}>{t('patient.awaiting', { n: p.pending.length })}</Chip>}
        </span>
      ),
    },
  ];

  const pill = (active: boolean) =>
    `inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${active ? 'border-primary-600 bg-primary-100 text-primary-700' : 'border-border-subtle bg-surface text-ink-700 hover:border-primary-600'}`;

  return (
    <>
      <PageHeader title={t('screen.D20.title')} subtitle={t('patient.subtitle', { n: inBed, total: patients.length })} />
      <DataTable
        caption={t('screen.D20.title')}
        rows={rows}
        columns={columns}
        rowId={(p) => p.id}
        onRowClick={(p) => navigate(`/patients/${p.id}`)}
        loading={loading}
        error={error}
        onRetry={retry}
        searchText={(p) => `${p.name} ${p.id} ${p.bed ?? ''} ${t('common.bed', { n: p.bed ?? '' })} ${p.summary}`}
        empty={
          <EmptyState
            title={t('patient.empty')}
            body={t('patient.emptyBody')}
            action={filter !== 'all' ? <button type="button" onClick={() => setParams({}, { replace: true })} className="btn-secondary">{t('patient.showAll')}</button> : undefined}
          />
        }
        filters={
          <div role="group" aria-label={t('patient.filter')} className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setParams(f === 'all' ? {} : { filter: f }, { replace: true })} className={pill(filter === f)}>
                {t(`patient.filter.${f}`)} <span className="tabular-nums">{patients.filter(match[f]).length}</span>
              </button>
            ))}
          </div>
        }
      />
    </>
  );
}
