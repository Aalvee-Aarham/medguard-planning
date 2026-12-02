import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable, type Column } from '../../components/DataTable';
import { PageHeader } from '../../components/PageHeader';
import { ReasonDialog } from '../../components/ReasonDialog';
import { EmptyState } from '../../components/States';
import { StatusChip } from '../../components/StatusChip';
import type { EmergencyAccess, EmergencyStatus } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { formatDateTime } from '../../utils/format';
import { useMockLoad } from '../../utils/hooks';

export function A10EmergencyAccess() {
  const { activeHospital, emergencyAccess, dispatch, toast } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();

  const [statusFilter, setStatusFilter] = useState<'all' | EmergencyStatus>('all');
  const [dialogState, setDialogState] = useState<{ item: EmergencyAccess; mode: 'reviewed' | 'escalated' } | null>(null);

  const filtered = useMemo(
    () =>
      emergencyAccess.filter((e) => {
        if (e.hospitalId !== activeHospital.id) return false;
        if (statusFilter !== 'all' && e.status !== statusFilter) return false;
        return true;
      }),
    [emergencyAccess, activeHospital.id, statusFilter],
  );

  const columns: Column<EmergencyAccess>[] = [
    {
      key: 'staff',
      header: t('a10.col.staff'),
      sortValue: (e) => e.staffName,
      render: (e) => (
        <div>
          <div className="font-semibold text-ink-900">{e.staffName}</div>
          <div className="text-xs text-ink-500">{t(`role.${e.staffRole}`)}</div>
        </div>
      ),
    },
    {
      key: 'patient',
      header: t('a10.col.patient'),
      sortValue: (e) => e.patientName,
      render: (e) => (
        <div>
          <div className="font-semibold text-ink-900">
            {e.patientName} <span className="font-normal tabular-nums text-ink-500">(ID {e.patientId})</span>
          </div>
          <div className="text-xs text-ink-500">
            {e.wardName} · {e.bedLabel}
          </div>
        </div>
      ),
    },
    {
      key: 'reason',
      header: t('a10.col.reason'),
      render: (e) => <p className="max-w-md text-ink-700">{e.reason}</p>,
    },
    {
      key: 'time',
      header: t('a10.col.time'),
      sortValue: (e) => new Date(e.at).getTime(),
      sortType: 'number',
      render: (e) => <span className="whitespace-nowrap tabular-nums text-ink-700">{formatDateTime(e.at)}</span>,
    },
    {
      key: 'status',
      header: t('a10.col.status'),
      sortValue: (e) => e.status,
      render: (e) => (
        <div>
          <StatusChip status={e.status} />
          {e.reviewNote && <div className="mt-1 text-xs text-ink-500">{e.reviewNote}</div>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: t('a10.col.actions'),
      align: 'right',
      render: (e) =>
        e.status === 'pending' ? (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDialogState({ item: e, mode: 'reviewed' })}
              className="btn-secondary h-9 px-3 text-sm"
            >
              <CheckCircle2 size={14} aria-hidden /> {t('a10.markReviewed')}
            </button>
            <button
              type="button"
              onClick={() => setDialogState({ item: e, mode: 'escalated' })}
              className="inline-flex h-9 items-center gap-1 rounded-control bg-danger-bg px-3 text-sm font-semibold text-danger-text hover:bg-danger-border/30"
            >
              <ShieldAlert size={14} aria-hidden /> {t('a10.escalate')}
            </button>
          </div>
        ) : (
          <span className="text-xs text-ink-500">{e.reviewedBy}</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader screenId="A10" eyebrow={activeHospital.name} title={t('a10.title')} subtitle={t('a10.subtitle')} />

      <DataTable
        rows={filtered}
        columns={columns}
        rowId={(e) => e.id}
        caption={t('a10.title')}
        loading={loading}
        error={error}
        onRetry={retry}
        searchText={(e) => `${e.staffName} ${e.patientName} ${e.patientId} ${e.reason}`}
        empty={<EmptyState title={t('a10.empty')} />}
        filters={
          <label className="flex flex-col gap-1 text-sm font-semibold text-ink-700">
            {t('a10.col.status')}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | EmergencyStatus)}
              className="input h-12 min-w-40"
            >
              <option value="all">{t('table.all')}</option>
              <option value="pending">{t('status.pending')}</option>
              <option value="reviewed">{t('status.reviewed')}</option>
              <option value="escalated">{t('status.escalated')}</option>
            </select>
          </label>
        }
      />

      <ReasonDialog
        open={!!dialogState}
        title={
          dialogState?.mode === 'escalated'
            ? t('a10.escalateTitle')
            : t('a10.reviewTitle')
        }
        body={
          dialogState
            ? t(dialogState.mode === 'escalated' ? 'a10.escalateBody' : 'a10.reviewBody', {
                staff: dialogState.item.staffName,
                patient: dialogState.item.patientName,
                pid: dialogState.item.patientId,
              })
            : ''
        }
        actionLabel={dialogState?.mode === 'escalated' ? t('a10.escalate') : t('a10.markReviewed')}
        destructive={dialogState?.mode === 'escalated'}
        reasonOptional={dialogState?.mode === 'reviewed'}
        onCancel={() => setDialogState(null)}
        onConfirm={(note) => {
          if (!dialogState) return;
          dispatch({
            type: 'emergency-act',
            id: dialogState.item.id,
            decision: dialogState.mode,
            note: note || undefined,
          });
          toast(t(dialogState.mode === 'escalated' ? 'a10.escalatedToast' : 'a10.reviewedToast'));
          setDialogState(null);
        }}
      />
    </div>
  );
}
