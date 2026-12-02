import { RefreshCw, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable, type Column } from '../../components/DataTable';
import { PageHeader } from '../../components/PageHeader';
import { ReasonDialog } from '../../components/ReasonDialog';
import { EmptyState } from '../../components/States';
import { StatusChip } from '../../components/StatusChip';
import type { BmdcCheck, BmdcStatus } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { formatDateTime } from '../../utils/format';
import { useMockLoad } from '../../utils/hooks';

export function M10Bmdc() {
  const { bmdcChecks, hospitals, dispatch, toast } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();

  const [statusFilter, setStatusFilter] = useState<'all' | BmdcStatus>('all');
  const [overrideTarget, setOverrideTarget] = useState<BmdcCheck | null>(null);

  const hospName = (hid: string) => hospitals.find((h) => h.id === hid)?.name ?? hid;

  const filtered = useMemo(
    () => bmdcChecks.filter((b) => statusFilter === 'all' || b.status === statusFilter),
    [bmdcChecks, statusFilter],
  );

  const columns: Column<BmdcCheck>[] = [
    {
      key: 'doctor',
      header: t('m10.col.doctor'),
      sortValue: (b) => b.doctorName,
      render: (b) => (
        <div>
          <div className="font-semibold text-ink-900">{b.doctorName}</div>
          <div className="text-xs text-ink-500">{hospName(b.hospitalId)}</div>
        </div>
      ),
    },
    {
      key: 'bmdc',
      header: t('m10.col.bmdc'),
      sortValue: (b) => b.bmdcNo,
      render: (b) => <span className="font-semibold tabular-nums">{b.bmdcNo}</span>,
    },
    {
      key: 'checkedAt',
      header: t('m10.col.checked'),
      sortValue: (b) => new Date(b.checkedAt).getTime(),
      sortType: 'number',
      render: (b) => <span className="tabular-nums text-ink-700">{formatDateTime(b.checkedAt)}</span>,
    },
    {
      key: 'status',
      header: t('m10.col.result'),
      sortValue: (b) => b.status,
      render: (b) => <StatusChip status={b.status} />,
    },
    {
      key: 'notes',
      header: t('m10.col.notes'),
      render: (b) => <span className="text-ink-700">{b.failureReason ?? '—'}</span>,
    },
    {
      key: 'actions',
      header: t('a3.col.actions'),
      align: 'right',
      render: (b) =>
        b.status !== 'passed' ? (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'bmdc-rerun', id: b.id });
                toast(t('m10.rerunToast', { doctor: b.doctorName }));
              }}
              className="btn-secondary h-9 px-2.5 text-xs"
            >
              <RefreshCw size={14} aria-hidden /> {t('m10.rerun')}
            </button>
            <button
              type="button"
              onClick={() => setOverrideTarget(b)}
              className="btn-tertiary h-9 px-2.5 text-xs"
            >
              <ShieldCheck size={14} aria-hidden /> {t('m10.override')}
            </button>
          </div>
        ) : (
          <span className="text-xs text-ink-500">{b.verifiedBy}</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader screenId="M10" eyebrow={t('area.medguard')} title={t('m10.title')} subtitle={t('m10.subtitle')} />

      <DataTable
        rows={filtered}
        columns={columns}
        rowId={(b) => b.id}
        caption={t('m10.title')}
        loading={loading}
        error={error}
        onRetry={retry}
        searchText={(b) => `${b.doctorName} ${b.bmdcNo} ${hospName(b.hospitalId)}`}
        empty={<EmptyState title={t('state.empty')} />}
        filters={
          <label className="flex flex-col gap-1 text-sm font-semibold text-ink-700">
            {t('m10.col.result')}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | BmdcStatus)}
              className="input h-12 min-w-40"
            >
              <option value="all">{t('table.all')}</option>
              <option value="passed">{t('status.passed')}</option>
              <option value="failed">{t('status.failed')}</option>
              <option value="pending">{t('status.pending')}</option>
            </select>
          </label>
        }
      />

      <ReasonDialog
        open={!!overrideTarget}
        title={t('m10.overrideTitle', { doctor: overrideTarget?.doctorName ?? '' })}
        body={t('m10.overrideBody', { bmdc: overrideTarget?.bmdcNo ?? '' })}
        actionLabel={t('m10.override')}
        onCancel={() => setOverrideTarget(null)}
        onConfirm={(reason) => {
          if (!overrideTarget) return;
          dispatch({ type: 'bmdc-override', id: overrideTarget.id, reason });
          toast(t('m10.overrideToast', { doctor: overrideTarget.doctorName }));
          setOverrideTarget(null);
        }}
      />
    </div>
  );
}
