import { Download } from 'lucide-react';
import { DataTable, type Column } from '../../components/DataTable';
import { Card, PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/States';
import { StatusChip } from '../../components/StatusChip';
import type { Invoice } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { downloadCsv, formatBdt, formatDate } from '../../utils/format';
import { useMockLoad } from '../../utils/hooks';

export function A12Subscription() {
  const { activeHospital, wards, beds, invoices, planInfo } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();

  const hid = activeHospital.id;
  const plan = planInfo(activeHospital.plan);
  const wardCount = wards.filter((w) => w.hospitalId === hid).length;
  const bedCount = beds.filter((b) => b.hospitalId === hid).length;
  const hospInvoices = invoices.filter((i) => i.hospitalId === hid);

  const columns: Column<Invoice>[] = [
    {
      key: 'id',
      header: t('a12.col.invoice'),
      sortValue: (i) => i.id,
      render: (i) => <span className="font-semibold tabular-nums text-ink-900">{i.id}</span>,
    },
    {
      key: 'period',
      header: t('a12.col.period'),
      sortValue: (i) => i.period,
      render: (i) => i.period,
    },
    {
      key: 'amount',
      header: t('a12.col.amount'),
      align: 'right',
      sortValue: (i) => i.amountBdt,
      sortType: 'number',
      render: (i) => <span className="font-semibold tabular-nums">{formatBdt(i.amountBdt)}</span>,
    },
    {
      key: 'dueDate',
      header: t('a12.col.due'),
      sortValue: (i) => i.dueDate,
      render: (i) => <span className="tabular-nums">{formatDate(i.dueDate)}</span>,
    },
    {
      key: 'status',
      header: t('a12.col.status'),
      sortValue: (i) => i.status,
      render: (i) => <StatusChip status={i.status} />,
    },
    {
      key: 'actions',
      header: t('a3.col.actions'),
      align: 'right',
      render: (i) => (
        <button
          type="button"
          onClick={() =>
            downloadCsv(
              `${i.id}.csv`,
              ['Invoice', 'Hospital', 'Plan', 'Period', 'Amount BDT', 'Due Date', 'Status'],
              [[i.id, activeHospital.name, i.plan, i.period, i.amountBdt, i.dueDate, i.status]],
            )
          }
          className="btn-tertiary h-9 px-2.5 text-sm"
        >
          <Download size={14} aria-hidden /> {t('a12.downloadReceipt')}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader screenId="A12" eyebrow={activeHospital.name} title={t('a12.title')} subtitle={t('a12.subtitle')} />

      {plan && (
        <Card title={t('a12.planCard')} action={<StatusChip status={activeHospital.status} />}>
          <div className="grid grid-cols-1 gap-6 p-5 sm:grid-cols-4">
            <div>
              <div className="text-sm text-ink-500">{t('m2.col.plan')}</div>
              <div className="mt-1 text-xl font-semibold text-ink-900">{t(`plan.${plan.id}`)}</div>
              <div className="text-sm text-ink-500 tabular-nums">
                {t('a2.renewal', { date: formatDate(activeHospital.renewalDate) })}
              </div>
            </div>
            <div>
              <div className="text-sm text-ink-500">{t('a12.monthlyFee')}</div>
              <div className="mt-1 text-xl font-semibold tabular-nums text-ink-900">{formatBdt(plan.monthlyBdt)}</div>
            </div>
            <div>
              <div className="text-sm text-ink-500">{t('a12.wardsCovered')}</div>
              <div className="mt-1 text-xl font-semibold tabular-nums text-ink-900">
                {wardCount} / {plan.maxWards}
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-primary-50">
                <div
                  className="h-full bg-primary-600"
                  style={{ width: `${Math.min(100, Math.round((wardCount / plan.maxWards) * 100))}%` }}
                />
              </div>
            </div>
            <div>
              <div className="text-sm text-ink-500">{t('a12.bedsCovered')}</div>
              <div className="mt-1 text-xl font-semibold tabular-nums text-ink-900">
                {bedCount} / {plan.maxBeds}
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-primary-50">
                <div
                  className="h-full bg-primary-600"
                  style={{ width: `${Math.min(100, Math.round((bedCount / plan.maxBeds) * 100))}%` }}
                />
              </div>
            </div>
          </div>
        </Card>
      )}

      <DataTable
        rows={hospInvoices}
        columns={columns}
        rowId={(i) => i.id}
        caption={t('a12.title')}
        loading={loading}
        error={error}
        onRetry={retry}
        empty={<EmptyState title={t('a12.empty')} />}
      />
    </div>
  );
}
