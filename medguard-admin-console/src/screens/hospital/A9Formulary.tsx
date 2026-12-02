import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { DataTable, type Column } from '../../components/DataTable';
import { Field, SelectField } from '../../components/Field';
import { PageHeader } from '../../components/PageHeader';
import { ReasonDialog } from '../../components/ReasonDialog';
import { EmptyState } from '../../components/States';
import type { Drug, DrugForm } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { useMockLoad } from '../../utils/hooks';

const FORMS: DrugForm[] = ['Tablet', 'Capsule', 'Injection', 'Syrup', 'Inhaler', 'Drops'];

export function A9Formulary() {
  const { activeHospital, drugs, dispatch, toast } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();
  const hid = activeHospital.id;

  const [tab, setTab] = useState<'hospital' | 'base'>('hospital');
  const [editing, setEditing] = useState<Drug | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<Drug | null>(null);

  const [brand, setBrand] = useState('');
  const [generic, setGeneric] = useState('');
  const [strength, setStrength] = useState('');
  const [form, setForm] = useState<DrugForm>('Tablet');
  const [err, setErr] = useState('');

  const dlgRef = useRef<HTMLDialogElement>(null);
  const ids = useId();

  useEffect(() => {
    const dlg = dlgRef.current;
    if (!dlg) return;
    if (modalOpen && !dlg.open) dlg.showModal();
    else if (!modalOpen && dlg.open) dlg.close();
  }, [modalOpen]);

  const openModal = (drug: Drug | null) => {
    setEditing(drug);
    setBrand(drug?.brand ?? '');
    setGeneric(drug?.generic ?? '');
    setStrength(drug?.strength ?? '');
    setForm(drug?.form ?? 'Tablet');
    setErr('');
    setModalOpen(true);
  };

  const rows = useMemo(
    () =>
      tab === 'hospital'
        ? drugs.filter((d) => d.source === 'hospital' && d.hospitalId === hid)
        : drugs.filter((d) => d.source === 'base'),
    [drugs, tab, hid],
  );

  const handleSaveDrug = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim() || !generic.trim() || !strength.trim()) {
      setErr('Fill in brand, generic name, and strength.');
      return;
    }
    const next: Drug = {
      id: editing?.id ?? `DR-${Date.now()}`,
      hospitalId: hid,
      brand: brand.trim(),
      generic: generic.trim(),
      strength: strength.trim(),
      form,
      source: 'hospital',
      active: true,
    };
    dispatch({ type: 'drug-save', drug: next, isNew: !editing, scope: 'hospital' });
    toast(t('a9.saved'));
    setModalOpen(false);
  };

  const columns: Column<Drug>[] = [
    {
      key: 'brand',
      header: t('a9.col.brand'),
      sortValue: (d) => d.brand,
      render: (d) => <span className="font-semibold text-ink-900">{d.brand}</span>,
    },
    {
      key: 'generic',
      header: t('a9.col.generic'),
      sortValue: (d) => d.generic,
      render: (d) => d.generic,
    },
    {
      key: 'strength',
      header: t('a9.col.strength'),
      sortValue: (d) => d.strength,
      render: (d) => <span className="tabular-nums">{d.strength}</span>,
    },
    {
      key: 'form',
      header: t('a9.col.form'),
      sortValue: (d) => d.form,
      render: (d) => d.form,
    },
    {
      key: 'source',
      header: t('a9.col.source'),
      render: (d) => (
        <span className="inline-flex rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-700">
          {d.source === 'hospital' ? t('a9.sourceHospital') : t('a9.sourceBase')}
        </span>
      ),
    },
    ...(tab === 'hospital'
      ? [
          {
            key: 'actions',
            header: t('a3.col.actions'),
            align: 'right' as const,
            render: (d: Drug) => (
              <div className="inline-flex items-center gap-1">
                <button type="button" onClick={() => openModal(d)} className="btn-tertiary h-9 px-2.5 text-sm">
                  <Pencil size={14} aria-hidden /> {t('a9.edit')}
                </button>
                <button
                  type="button"
                  onClick={() => setRemoveTarget(d)}
                  className="inline-flex h-9 items-center gap-1 rounded-control px-2.5 text-sm font-semibold text-danger-text hover:bg-danger-bg"
                >
                  <Trash2 size={14} aria-hidden /> {t('a9.remove')}
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div>
      <PageHeader
        screenId="A9"
        eyebrow={activeHospital.name}
        title={t('a9.title')}
        subtitle={t('a9.subtitle')}
        actions={
          <button type="button" onClick={() => openModal(null)} className="btn-primary">
            <Plus size={18} aria-hidden /> {t('a9.addDrug')}
          </button>
        }
      />

      <div role="tablist" className="mb-4 flex gap-2">
        {(['hospital', 'base'] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`h-10 rounded-control px-4 text-sm font-semibold transition-colors ${
              tab === k ? 'bg-primary-100 text-primary-700' : 'border border-border-subtle bg-surface text-ink-700 hover:bg-page'
            }`}
          >
            {k === 'hospital' ? t('a9.tabHospital') : t('a9.tabBase')}
          </button>
        ))}
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        rowId={(d) => d.id}
        caption={t('a9.title')}
        loading={loading}
        error={error}
        onRetry={retry}
        searchText={(d) => `${d.brand} ${d.generic} ${d.strength} ${d.form}`}
        empty={<EmptyState title={t('a9.empty')} />}
      />

      <dialog
        ref={dlgRef}
        closedby="closerequest"
        onCancel={(e) => {
          e.preventDefault();
          setModalOpen(false);
        }}
        aria-labelledby={`${ids}-title`}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-dialog border border-border-subtle bg-surface p-6 text-ink-900 shadow-float"
      >
        <form onSubmit={handleSaveDrug} noValidate className="space-y-4">
          <h1 id={`${ids}-title`} className="text-xl font-semibold">
            {editing ? t('a9.edit') : t('a9.addDrug')}
          </h1>
          <Field label={t('a9.col.brand')} value={brand} onChange={(e) => setBrand(e.target.value)} required />
          <Field label={t('a9.col.generic')} value={generic} onChange={(e) => setGeneric(e.target.value)} required />
          <Field label={t('a9.col.strength')} value={strength} onChange={(e) => setStrength(e.target.value)} required />
          <SelectField label={t('a9.col.form')} value={form} onChange={(e) => setForm(e.target.value as DrugForm)}>
            {FORMS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </SelectField>
          {err && <p role="alert" className="text-sm text-danger-text">{err}</p>}
          <div className="flex justify-between gap-4 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              {t('dialog.cancel')}
            </button>
            <button type="submit" className="btn-primary">
              {t('form.save')}
            </button>
          </div>
        </form>
      </dialog>

      <ReasonDialog
        open={!!removeTarget}
        title={t('a9.removeTitle', { brand: removeTarget?.brand ?? '' })}
        body={t('a9.removeBody')}
        actionLabel={t('a9.remove')}
        destructive
        onCancel={() => setRemoveTarget(null)}
        onConfirm={(reason) => {
          if (!removeTarget) return;
          dispatch({ type: 'drug-remove', id: removeTarget.id, reason });
          toast(t('a9.saved'));
          setRemoveTarget(null);
        }}
      />
    </div>
  );
}
