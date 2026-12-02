import { Plus, ScanEye } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DataTable, type Column } from '../../components/DataTable';
import { Field, SelectField } from '../../components/Field';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/States';
import { StatusChip } from '../../components/StatusChip';
import type { Camera } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { formatDateTime } from '../../utils/format';
import { useMockLoad } from '../../utils/hooks';

export function M5Cameras() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hospitals, wards, rooms, cameras, bedZones, dispatch, toast } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();

  const hospital = hospitals.find((h) => h.id === id) ?? hospitals[0];
  const hid = hospital?.id ?? '';
  const hospWards = wards.filter((w) => w.hospitalId === hid);
  const hospRooms = rooms.filter((r) => r.hospitalId === hid);
  const hospCameras = cameras.filter((c) => c.hospitalId === hid);

  const [addOpen, setAddOpen] = useState(false);
  const [camCode, setCamCode] = useState('');
  const [wardId, setWardId] = useState(hospWards[0]?.id ?? '');
  const [roomId, setRoomId] = useState(hospRooms[0]?.id ?? '');
  const [camErr, setCamErr] = useState('');
  const dlgRef = useRef<HTMLDialogElement>(null);
  const ids = useId();

  useEffect(() => {
    const dlg = dlgRef.current;
    if (!dlg) return;
    if (addOpen && !dlg.open) dlg.showModal();
    else if (!addOpen && dlg.open) dlg.close();
  }, [addOpen]);

  const wardName = (wid: string) => wards.find((w) => w.id === wid)?.name ?? wid;
  const roomName = (rid: string) => rooms.find((r) => r.id === rid)?.name ?? rid;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!camCode.trim()) {
      setCamErr('Enter a camera ID (e.g. CAM-05).');
      return;
    }
    const cleanId = camCode.trim().toUpperCase();
    dispatch({
      type: 'camera-add',
      camera: {
        id: cleanId,
        hospitalId: hid,
        wardId,
        roomId: roomId || hospRooms.find((r) => r.wardId === wardId)?.id || '',
        label: `${cleanId} · ${roomName(roomId)}`,
        online: true,
        lastEvent: 'Camera registered',
        lastEventAt: new Date().toISOString(),
      },
    });
    toast(`${cleanId} added`);
    setCamCode('');
    setAddOpen(false);
  };

  const columns: Column<Camera>[] = [
    {
      key: 'id',
      header: t('m5.col.camera'),
      sortValue: (c) => c.id,
      render: (c) => <span className="font-semibold tabular-nums text-ink-900">{c.label}</span>,
    },
    {
      key: 'location',
      header: t('m5.col.location'),
      sortValue: (c) => `${wardName(c.wardId)} ${roomName(c.roomId)}`,
      render: (c) => `${wardName(c.wardId)} · ${roomName(c.roomId)}`,
    },
    {
      key: 'status',
      header: t('m5.col.status'),
      sortValue: (c) => (c.online ? 'online' : 'offline'),
      render: (c) => <StatusChip status={c.online ? 'online' : 'offline'} />,
    },
    {
      key: 'lastEvent',
      header: t('m5.col.lastEvent'),
      sortValue: (c) => new Date(c.lastEventAt).getTime(),
      sortType: 'number',
      render: (c) => (
        <div>
          <div className="text-ink-900">{c.lastEvent}</div>
          <div className="text-xs text-ink-500 tabular-nums">{formatDateTime(c.lastEventAt)}</div>
        </div>
      ),
    },
    {
      key: 'beds',
      header: t('m5.col.beds'),
      render: (c) => {
        const count = bedZones.filter((z) => z.camId === c.id && z.bedId).length;
        return <span className="tabular-nums font-semibold">{count}</span>;
      },
    },
    {
      key: 'actions',
      header: t('m5.col.actions'),
      align: 'right',
      render: (c) => (
        <Link to={`/medguard/cameras/${c.id}/mapping`} className="btn-secondary h-9 px-3 text-sm">
          <ScanEye size={15} aria-hidden /> {t('m5.mapZones')}
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="M5"
        eyebrow={hospital?.name ?? t('area.medguard')}
        title={t('m5.title')}
        subtitle={t('m5.subtitle')}
        actions={
          <button
            type="button"
            onClick={() => {
              setWardId(hospWards[0]?.id ?? '');
              setRoomId(hospRooms.find((r) => r.wardId === hospWards[0]?.id)?.id ?? '');
              setCamErr('');
              setAddOpen(true);
            }}
            className="btn-primary"
          >
            <Plus size={18} aria-hidden /> {t('m5.addCamera')}
          </button>
        }
      />

      <div className="w-72">
        <SelectField
          label={t('m4.selectHospital')}
          value={hid}
          onChange={(e) => navigate(`/medguard/hospitals/${e.target.value}/cameras`)}
        >
          {hospitals.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name} ({h.city})
            </option>
          ))}
        </SelectField>
      </div>

      <DataTable
        rows={hospCameras}
        columns={columns}
        rowId={(c) => c.id}
        caption={t('m5.title')}
        loading={loading}
        error={error}
        onRetry={retry}
        searchText={(c) => `${c.id} ${c.label} ${wardName(c.wardId)} ${roomName(c.roomId)}`}
        empty={<EmptyState title={t('m5.empty')} />}
      />

      <dialog
        ref={dlgRef}
        closedby="closerequest"
        onCancel={(e) => {
          e.preventDefault();
          setAddOpen(false);
        }}
        aria-labelledby={`${ids}-title`}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-dialog border border-border-subtle bg-surface p-6 text-ink-900 shadow-float"
      >
        <form onSubmit={handleAdd} noValidate className="space-y-4">
          <h1 id={`${ids}-title`} className="text-xl font-semibold">
            {t('m5.addCamera')}
          </h1>
          <Field label={t('m5.col.camera')} error={camErr} value={camCode} onChange={(e) => { setCamCode(e.target.value); setCamErr(''); }} required />
          <SelectField
            label={t('a6.col.ward')}
            value={wardId}
            onChange={(e) => {
              const wid = e.target.value;
              setWardId(wid);
              setRoomId(hospRooms.find((r) => r.wardId === wid)?.id ?? '');
            }}
          >
            {hospWards.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </SelectField>
          <SelectField label={t('a6.room')} value={roomId} onChange={(e) => setRoomId(e.target.value)}>
            {hospRooms
              .filter((r) => r.wardId === wardId)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
          </SelectField>
          <div className="flex justify-between gap-4 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">
              {t('dialog.cancel')}
            </button>
            <button type="submit" className="btn-primary">
              {t('m5.addCamera')}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
