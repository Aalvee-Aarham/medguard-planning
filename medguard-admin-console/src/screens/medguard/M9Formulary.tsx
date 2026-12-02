import { Pencil, Plus } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { DataTable, type Column } from '../../components/DataTable';
import { Field, SelectField } from '../../components/Field';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/States';
import type { Drug, DrugForm } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { useMockLoad } from '../../utils/hooks';

const FORMS: DrugForm[] = ['Tablet', 'Capsule', 'Injection', 'Syrup', 'Inhaler', 'Drops'];

export function M9Formulary() {
  const { drugs, dispatch, toast } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();

  const baseDrugs = useMemo(() => drugs.filter((d) => d.source === 'base'), [drugs]);

  const [editing, setEditing] = useState<Drug | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [brand, setBrand] = useState('');
  const [generic, setGeneric] = useState('');
  const [strength, setStrength] = useState('');
  const [form, setForm] = useState<DrugForm>('Tablet');
  const [manufacturer, setManufacturer] = useState('');
  const [err, setErr] = useState('');

  const dlgRef = useRef<HTMLDialogElement>(null);
  const ids = useId();

  useEffect(() => {
    const dlg = dlgRef.current;
    if (!dlg) return;
    if (modalOpen && !dlg.open) dlg.showModal();
    else if (!modalOpen && dlg.open) dlg.close();
  }, [modalOpen]);

  const openModal = (d: Drug | null) => {
    setEditing(d);
    setBrand(d?.brand ?? '');
    setGeneric(d?.generic ?? '');
    setStrength(d?.strength ?? '');
    setForm(d?.form ?? 'Tablet');
    setManufacturer(d?.manufacturer ?? '');
    setErr('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim() || !generic.trim() || !strength.trim()) {
      setErr('Fill in brand, generic, and strength.');
      return;
    }
    const next: Drug = {
      id: editing?.id ?? `DR-${Date.now()}`,
      brand: brand.trim(),
      generic: generic.trim(),
      strength: strength.trim(),
      form,
      manufacturer: manufacturer.trim() || undefined,
      source: 'base',
      active: true,
    };
    dispatch({ type: 'drug-save', drug: next, isNew: !editing, scope: 'medguard' });
    toast(t('m9.saved'));
    setModalOpen(false);
  };

  const columns: Column<Drug>[] = [
    { key: 'brand', header: t('a9.col.brand'), sortValue: (d) => d.brand, render: (d) => <span className="font-semibold text-ink-900">{d.brand}</span> },
    { key: 'generic', header: t('a9.col.generic'), sortValue: (d) => d.generic, render: (d) => d.generic },
    { key: 'strength', header: t('a9.col.strength'), sortValue: (d) => d.strength, render: (d) => <span className="tabular-nums">{d.strength}</span> },
    { key: 'form', header: t('a9.col.form'), sortValue: (d) => d.form, render: (d) => d.form },
    { key: 'manufacturer', header: t('m9.col.manufacturer'), sortValue: (d) => d.manufacturer ?? '', render: (d) => d.manufacturer ?? '—' },
    {
      key: 'actions',
      header: t('a3.col.actions'),
      align: 'right',
      render: (d) => (
        <button type="button" onClick={() => openModal(d)} className="btn-tertiary h-9 px-2.5 text-sm">
          <Pencil size={14} aria-hidden /> {t('a9.edit')}
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        screenId="M9"
        eyebrow={t('area.medguard')}
        title={t('m9.title')}
        subtitle={t('m9.subtitle')}
        actions={
          <button type="button" onClick={() => openModal(null)} className="btn-primary">
            <Plus size={18} aria-hidden /> {t('m9.addDrug')}
          </button>
        }
      />

      <DataTable
        rows={baseDrugs}
        columns={columns}
        rowId={(d) => d.id}
        caption={t('m9.title')}
        loading={loading}
        error={error}
        onRetry={retry}
        searchText={(d) => `${d.brand} ${d.generic} ${d.strength} ${d.manufacturer ?? ''}`}
        empty={<EmptyState title={t('state.empty')} />}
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
        <form onSubmit={handleSave} noValidate className="space-y-4">
          <h1 id={`${ids}-title`} className="text-xl font-semibold">
            {editing ? t('a9.edit') : t('m9.addDrug')}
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
          <Field label={t('m9.col.manufacturer')} value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} />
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
    </div>
  );
}
