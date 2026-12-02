import { Ban, CheckCircle2, Plus } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { DataTable, type Column } from '../../components/DataTable';
import { Field, SelectField } from '../../components/Field';
import { PageHeader } from '../../components/PageHeader';
import { ReasonDialog } from '../../components/ReasonDialog';
import { EmptyState } from '../../components/States';
import { StatusChip } from '../../components/StatusChip';
import type { Bed, BedType } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { useMockLoad } from '../../utils/hooks';

export function A6Beds() {
  const { activeHospital, wards, rooms, beds, dispatch, toast } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();

  const hid = activeHospital.id;
  const hospWards = wards.filter((w) => w.hospitalId === hid);
  const hospRooms = rooms.filter((r) => r.hospitalId === hid);

  const [wardFilter, setWardFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | BedType>('all');
  const [oosTarget, setOosTarget] = useState<Bed | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [newWardId, setNewWardId] = useState(hospWards[0]?.id ?? '');
  const [newRoomId, setNewRoomId] = useState(hospRooms[0]?.id ?? '');
  const [newLabel, setNewLabel] = useState('');
  const [newType, setNewType] = useState<BedType>('general');
  const [addError, setAddError] = useState('');

  const addDlgRef = useRef<HTMLDialogElement>(null);
  const addIds = useId();

  useEffect(() => {
    const dlg = addDlgRef.current;
    if (!dlg) return;
    if (addOpen && !dlg.open) dlg.showModal();
    else if (!addOpen && dlg.open) dlg.close();
  }, [addOpen]);

  const wardName = (id: string) => hospWards.find((w) => w.id === id)?.name ?? id;
  const roomName = (id: string) => hospRooms.find((r) => r.id === id)?.name ?? id;

  const filtered = useMemo(
    () =>
      beds.filter((b) => {
        if (b.hospitalId !== hid) return false;
        if (wardFilter !== 'all' && b.wardId !== wardFilter) return false;
        if (typeFilter !== 'all' && b.type !== typeFilter) return false;
        return true;
      }),
    [beds, hid, wardFilter, typeFilter],
  );

  const roomsForNewWard = hospRooms.filter((r) => r.wardId === newWardId);

  const handleAddBed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) {
      setAddError(t('a6.bedLabelErr'));
      return;
    }
    const bed: Bed = {
      id: `B-${Date.now()}`,
      hospitalId: hid,
      wardId: newWardId,
      roomId: newRoomId || roomsForNewWard[0]?.id || '',
      label: newLabel.trim(),
      type: newType,
      outOfService: false,
    };
    dispatch({ type: 'bed-add', bed });
    toast(t('a6.addedDone', { bed: bed.label }));
    setNewLabel('');
    setAddError('');
    setAddOpen(false);
  };

  const columns: Column<Bed>[] = [
    {
      key: 'label',
      header: t('a6.col.bed'),
      sortValue: (b) => b.label,
      render: (b) => <span className="font-semibold tabular-nums text-ink-900">{b.label}</span>,
    },
    {
      key: 'ward',
      header: t('a6.col.ward'),
      sortValue: (b) => wardName(b.wardId),
      render: (b) => wardName(b.wardId),
    },
    {
      key: 'room',
      header: t('a6.col.room'),
      sortValue: (b) => roomName(b.roomId),
      render: (b) => roomName(b.roomId),
    },
    {
      key: 'type',
      header: t('a6.col.type'),
      sortValue: (b) => b.type,
      render: (b) => (
        <select
          aria-label={`${b.label} ${t('a6.col.type')}`}
          value={b.type}
          onChange={(e) => dispatch({ type: 'bed-type', id: b.id, bedType: e.target.value as BedType })}
          className="h-9 rounded-control border border-border-input bg-surface px-2.5 text-sm"
        >
          <option value="general">{t('bedType.general')}</option>
          <option value="icu">{t('bedType.icu')}</option>
          <option value="observation">{t('bedType.observation')}</option>
          <option value="private">{t('bedType.private')}</option>
        </select>
      ),
    },
    {
      key: 'status',
      header: t('a6.col.status'),
      sortValue: (b) => (b.outOfService ? 'oos' : 'inService'),
      render: (b) => (
        <div>
          <StatusChip status={b.outOfService ? 'oos' : 'inService'} />
          {b.outOfService && b.oosReason && <div className="mt-0.5 text-xs text-ink-500">{b.oosReason}</div>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: t('a6.col.actions'),
      align: 'right',
      render: (b) =>
        b.outOfService ? (
          <button
            type="button"
            onClick={() => {
              dispatch({ type: 'bed-oos', id: b.id, outOfService: false });
              toast(t('a6.returnedDone', { bed: b.label }));
            }}
            className="btn-tertiary h-9 px-2.5 text-sm"
          >
            <CheckCircle2 size={14} aria-hidden /> {t('a6.returnService')}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setOosTarget(b)}
            className="inline-flex h-9 items-center gap-1 rounded-control px-2.5 text-sm font-semibold text-danger-text hover:bg-danger-bg"
          >
            <Ban size={14} aria-hidden /> {t('a6.markOos')}
          </button>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        screenId="A6"
        eyebrow={activeHospital.name}
        title={t('a6.title')}
        subtitle={t('a6.subtitle')}
        actions={
          <button
            type="button"
            onClick={() => {
              setNewWardId(hospWards[0]?.id ?? '');
              setNewRoomId(hospRooms.find((r) => r.wardId === hospWards[0]?.id)?.id ?? '');
              setAddError('');
              setAddOpen(true);
            }}
            className="btn-primary"
          >
            <Plus size={18} aria-hidden /> {t('a6.addBed')}
          </button>
        }
      />

      <DataTable
        rows={filtered}
        columns={columns}
        rowId={(b) => b.id}
        caption={t('a6.title')}
        loading={loading}
        error={error}
        onRetry={retry}
        searchText={(b) => `${b.label} ${wardName(b.wardId)} ${roomName(b.roomId)}`}
        empty={<EmptyState title={t('a6.empty')} />}
        filters={
          <>
            <label className="flex flex-col gap-1 text-sm font-semibold text-ink-700">
              {t('a6.col.ward')}
              <select value={wardFilter} onChange={(e) => setWardFilter(e.target.value)} className="input h-12 min-w-44">
                <option value="all">{t('table.all')}</option>
                {hospWards.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-ink-700">
              {t('a6.col.type')}
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | BedType)}
                className="input h-12 min-w-36"
              >
                <option value="all">{t('table.all')}</option>
                <option value="general">{t('bedType.general')}</option>
                <option value="icu">{t('bedType.icu')}</option>
                <option value="observation">{t('bedType.observation')}</option>
                <option value="private">{t('bedType.private')}</option>
              </select>
            </label>
          </>
        }
      />

      <ReasonDialog
        open={!!oosTarget}
        title={t('a6.oosTitle', { bed: oosTarget?.label ?? '' })}
        body={t('a6.oosBody')}
        actionLabel={t('a6.oosAction')}
        destructive
        onCancel={() => setOosTarget(null)}
        onConfirm={(reason) => {
          if (!oosTarget) return;
          dispatch({ type: 'bed-oos', id: oosTarget.id, outOfService: true, reason });
          toast(t('a6.oosDone', { bed: oosTarget.label }));
          setOosTarget(null);
        }}
      />

      <dialog
        ref={addDlgRef}
        closedby="closerequest"
        onCancel={(e) => {
          e.preventDefault();
          setAddOpen(false);
        }}
        aria-labelledby={`${addIds}-title`}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-dialog border border-border-subtle bg-surface p-6 text-ink-900 shadow-float"
      >
        <form onSubmit={handleAddBed} noValidate className="space-y-4">
          <h1 id={`${addIds}-title`} className="text-xl font-semibold">
            {t('a6.addTitle')}
          </h1>
          <SelectField
            label={t('a6.col.ward')}
            value={newWardId}
            onChange={(e) => {
              const wid = e.target.value;
              setNewWardId(wid);
              setNewRoomId(hospRooms.find((r) => r.wardId === wid)?.id ?? '');
            }}
          >
            {hospWards.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </SelectField>
          <SelectField label={t('a6.room')} value={newRoomId} onChange={(e) => setNewRoomId(e.target.value)}>
            {roomsForNewWard.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </SelectField>
          <Field
            label={t('a6.bedLabel')}
            error={addError}
            value={newLabel}
            onChange={(e) => {
              setNewLabel(e.target.value);
              setAddError('');
            }}
            required
          />
          <SelectField label={t('a6.col.type')} value={newType} onChange={(e) => setNewType(e.target.value as BedType)}>
            <option value="general">{t('bedType.general')}</option>
            <option value="icu">{t('bedType.icu')}</option>
            <option value="observation">{t('bedType.observation')}</option>
            <option value="private">{t('bedType.private')}</option>
          </SelectField>
          <div className="flex justify-between gap-4 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">
              {t('dialog.cancel')}
            </button>
            <button type="submit" className="btn-primary">
              {t('a6.addBed')}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
