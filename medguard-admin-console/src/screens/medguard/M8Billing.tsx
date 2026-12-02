import { CheckCircle2, Pencil } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { DataTable, type Column } from '../../components/DataTable';
import { Field } from '../../components/Field';
import { Card, PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/States';
import { StatusChip } from '../../components/StatusChip';
import type { Invoice, PlanTier } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { formatBdt, formatDate } from '../../utils/format';
import { useMockLoad } from '../../utils/hooks';

export function M8Billing() {
  const { plans, invoices, hospitals, dispatch, toast } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();

  const [editPlan, setEditPlan] = useState<PlanTier | null>(null);
  const [price, setPrice] = useState(0);
  const [maxBeds, setMaxBeds] = useState(0);
  const [maxWards, setMaxWards] = useState(0);
  const dlgRef = useRef<HTMLDialogElement>(null);
  const ids = useId();

  useEffect(() => {
    const dlg = dlgRef.current;
    if (!dlg) return;
    if (editPlan && !dlg.open) dlg.showModal();
    else if (!editPlan && dlg.open) dlg.close();
  }, [editPlan]);

  const hospName = (hid: string) => hospitals.find((h) => h.id === hid)?.name ?? hid;

  const openPlan = (p: PlanTier) => {
    setEditPlan(p);
    setPrice(p.monthlyBdt);
    setMaxBeds(p.maxBeds);
    setMaxWards(p.maxWards);
  };

  const savePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPlan) return;
    dispatch({
      type: 'plan-update',
      plan: { ...editPlan, monthlyBdt: price, maxBeds, maxWards },
    });
    toast(`${editPlan.name} plan updated`);
    setEditPlan(null);
  };

  const columns: Column<Invoice>[] = [
    {
      key: 'id',
      header: t('a12.col.invoice'),
      sortValue: (i) => i.id,
      render: (i) => <span className="font-semibold tabular-nums">{i.id}</span>,
    },
    {
      key: 'hospital',
      header: t('m8.col.hospital'),
      sortValue: (i) => hospName(i.hospitalId),
      render: (i) => <span className="font-semibold text-ink-900">{hospName(i.hospitalId)}</span>,
    },
    {
      key: 'plan',
      header: t('m2.col.plan'),
      sortValue: (i) => i.plan,
      render: (i) => t(`plan.${i.plan}`),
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
      key: 'due',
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
      render: (i) =>
        i.status !== 'paid' ? (
          <button
            type="button"
            onClick={() => {
              dispatch({ type: 'invoice-paid', id: i.id });
              toast(t('m8.paidToast', { id: i.id }));
            }}
            className="btn-secondary h-9 px-3 text-sm"
          >
            <CheckCircle2 size={14} aria-hidden /> {t('m8.markPaid')}
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader screenId="M8" eyebrow={t('area.medguard')} title={t('m8.title')} subtitle={t('m8.subtitle')} />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {plans.map((p) => (
          <Card
            key={p.id}
            title={t(`plan.${p.id}`)}
            action={
              <button type="button" onClick={() => openPlan(p)} className="btn-tertiary h-9 px-2 text-sm">
                <Pencil size={14} aria-hidden /> {t('a9.edit')}
              </button>
            }
          >
            <div className="space-y-2 p-5">
              <div className="text-2xl font-bold tabular-nums text-primary-700">{formatBdt(p.monthlyBdt)}</div>
              <div className="text-sm text-ink-700">{t('m8.maxWards', { n: p.maxWards })}</div>
              <div className="text-sm text-ink-700">{t('m8.maxBeds', { n: p.maxBeds })}</div>
            </div>
          </Card>
        ))}
      </div>

      <DataTable
        rows={invoices}
        columns={columns}
        rowId={(i) => i.id}
        caption={t('m8.invoicesTitle')}
        loading={loading}
        error={error}
        onRetry={retry}
        searchText={(i) => `${i.id} ${hospName(i.hospitalId)} ${i.period}`}
        empty={<EmptyState title={t('a12.empty')} />}
      />

      <dialog
        ref={dlgRef}
        closedby="closerequest"
        onCancel={(e) => {
          e.preventDefault();
          setEditPlan(null);
        }}
        aria-labelledby={`${ids}-title`}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-dialog border border-border-subtle bg-surface p-6 text-ink-900 shadow-float"
      >
        <form onSubmit={savePlan} className="space-y-4">
          <h1 id={`${ids}-title`} className="text-xl font-semibold">
            {editPlan?.name}
          </h1>
          <Field label={t('a12.monthlyFee')} type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="tabular-nums" />
          <Field label={t('a12.wardsCovered')} type="number" value={maxWards} onChange={(e) => setMaxWards(Number(e.target.value))} className="tabular-nums" />
          <Field label={t('a12.bedsCovered')} type="number" value={maxBeds} onChange={(e) => setMaxBeds(Number(e.target.value))} className="tabular-nums" />
          <div className="flex justify-between gap-4 pt-2">
            <button type="button" onClick={() => setEditPlan(null)} className="btn-secondary">
              {t('dialog.cancel')}
            </button>
            <button type="submit" className="btn-primary">
              {t('form.save')}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
