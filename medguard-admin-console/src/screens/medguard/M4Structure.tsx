import { BedDouble, DoorOpen, FolderTree, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SelectField } from '../../components/Field';
import { Card, PageHeader } from '../../components/PageHeader';
import { EmptyState, ErrorState, PageSkeleton } from '../../components/States';
import { StatusChip } from '../../components/StatusChip';
import type { BedType } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { useMockLoad } from '../../utils/hooks';

export function M4Structure() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hospitals, wards, rooms, beds, dispatch, toast } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();

  const hospital = hospitals.find((h) => h.id === id) ?? hospitals[0];
  const hid = hospital?.id ?? '';

  const [newWardName, setNewWardName] = useState('');
  const [roomInputs, setRoomInputs] = useState<Record<string, string>>({});
  const [bedInputs, setBedInputs] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<{ kind: 'ward' | 'room' | 'bed'; id: string; value: string } | null>(null);

  const hospWards = wards.filter((w) => w.hospitalId === hid);

  const handleAddWard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWardName.trim() || !hid) return;
    dispatch({
      type: 'ward-add',
      ward: { id: `W-${Date.now()}`, hospitalId: hid, name: newWardName.trim() },
    });
    setNewWardName('');
    toast(t('m4.savedToast'));
  };

  const handleAddRoom = (wardId: string) => {
    const name = (roomInputs[wardId] ?? '').trim();
    if (!name) return;
    dispatch({
      type: 'room-add',
      room: { id: `R-${Date.now()}`, hospitalId: hid, wardId, name },
    });
    setRoomInputs((p) => ({ ...p, [wardId]: '' }));
    toast(t('m4.savedToast'));
  };

  const handleAddBed = (wardId: string, roomId: string) => {
    const label = (bedInputs[roomId] ?? '').trim();
    if (!label) return;
    dispatch({
      type: 'bed-add',
      bed: { id: `B-${Date.now()}`, hospitalId: hid, wardId, roomId, label, type: 'general' as BedType, outOfService: false },
    });
    setBedInputs((p) => ({ ...p, [roomId]: '' }));
    toast(t('m4.savedToast'));
  };

  const saveRename = () => {
    if (!editing || !editing.value.trim()) {
      setEditing(null);
      return;
    }
    const v = editing.value.trim();
    if (editing.kind === 'ward') dispatch({ type: 'ward-rename', id: editing.id, name: v });
    if (editing.kind === 'room') dispatch({ type: 'room-rename', id: editing.id, name: v });
    if (editing.kind === 'bed') dispatch({ type: 'bed-rename', id: editing.id, label: v });
    setEditing(null);
    toast(t('m4.savedToast'));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="M4"
        eyebrow={hospital?.name ?? t('area.medguard')}
        title={t('m4.title')}
        subtitle={t('m4.subtitle')}
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="w-72">
          <SelectField
            label={t('m4.selectHospital')}
            value={hid}
            onChange={(e) => navigate(`/medguard/hospitals/${e.target.value}/structure`)}
          >
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} ({h.city})
              </option>
            ))}
          </SelectField>
        </div>

        <form onSubmit={handleAddWard} className="flex items-end gap-2">
          <input
            type="text"
            aria-label={t('m4.addWard')}
            placeholder={t('m4.wardPlaceholder')}
            value={newWardName}
            onChange={(e) => setNewWardName(e.target.value)}
            className="input h-10 w-60"
          />
          <button type="submit" className="btn-primary">
            <Plus size={16} aria-hidden /> {t('m4.addWard')}
          </button>
        </form>
      </div>

      {loading ? (
        <PageSkeleton />
      ) : error ? (
        <Card>
          <ErrorState onRetry={retry} />
        </Card>
      ) : hospWards.length === 0 ? (
        <Card>
          <EmptyState title={t('m4.emptyWards')} />
        </Card>
      ) : (
        <div className="space-y-4">
          {hospWards.map((w) => {
            const wardRooms = rooms.filter((r) => r.wardId === w.id);
            return (
              <Card
                key={w.id}
                title={
                  editing?.kind === 'ward' && editing.id === w.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        autoFocus
                        value={editing.value}
                        onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                        className="input h-9"
                      />
                      <button type="button" onClick={saveRename} className="btn-primary h-9 px-3 text-xs">
                        {t('form.save')}
                      </button>
                    </div>
                  ) : (
                    <span className="flex items-center gap-2">
                      <FolderTree size={18} className="text-primary-600" aria-hidden />
                      {w.name}
                    </span>
                  )
                }
                action={
                  <button
                    type="button"
                    onClick={() => setEditing({ kind: 'ward', id: w.id, value: w.name })}
                    className="btn-tertiary h-9 px-2.5 text-sm"
                  >
                    <Pencil size={14} aria-hidden /> {t('m4.rename')}
                  </button>
                }
              >
                <div className="space-y-4 p-5">
                  {wardRooms.map((r) => {
                    const roomBeds = beds.filter((b) => b.roomId === r.id);
                    return (
                      <div key={r.id} className="rounded-control border border-border-subtle bg-page p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2 font-semibold text-ink-900">
                            <DoorOpen size={18} className="text-primary-600" aria-hidden />
                            {editing?.kind === 'room' && editing.id === r.id ? (
                              <span className="flex items-center gap-2">
                                <input
                                  autoFocus
                                  value={editing.value}
                                  onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                                  className="input h-8 bg-surface"
                                />
                                <button type="button" onClick={saveRename} className="btn-primary h-8 px-3 text-xs">
                                  {t('form.save')}
                                </button>
                              </span>
                            ) : (
                              <>
                                <span>{r.name}</span>
                                <button
                                  type="button"
                                  aria-label={`${t('m4.rename')} ${r.name}`}
                                  onClick={() => setEditing({ kind: 'room', id: r.id, value: r.name })}
                                  className="btn-icon h-8 w-8"
                                >
                                  <Pencil size={14} aria-hidden />
                                </button>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              aria-label={`${t('m4.addBed')} ${r.name}`}
                              placeholder={t('m4.bedPlaceholder')}
                              value={bedInputs[r.id] ?? ''}
                              onChange={(e) => setBedInputs((p) => ({ ...p, [r.id]: e.target.value }))}
                              className="input h-9 w-40 bg-surface text-sm"
                            />
                            <button type="button" onClick={() => handleAddBed(w.id, r.id)} className="btn-secondary h-9 px-3 text-xs">
                              <Plus size={14} aria-hidden /> {t('m4.addBed')}
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {roomBeds.map((b) => (
                            <div
                              key={b.id}
                              className="inline-flex items-center gap-2 rounded-control border border-border-subtle bg-surface px-3 py-1.5 text-sm"
                            >
                              <BedDouble size={15} className="text-primary-600" aria-hidden />
                              {editing?.kind === 'bed' && editing.id === b.id ? (
                                <>
                                  <input
                                    autoFocus
                                    value={editing.value}
                                    onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                                    className="input h-7 w-24 px-2 text-xs"
                                  />
                                  <button type="button" onClick={saveRename} className="text-xs font-semibold text-primary-600">
                                    {t('form.save')}
                                  </button>
                                </>
                              ) : (
                                <>
                                  <span className="font-semibold tabular-nums">{b.label}</span>
                                  <button
                                    type="button"
                                    aria-label={`${t('m4.rename')} ${b.label}`}
                                    onClick={() => setEditing({ kind: 'bed', id: b.id, value: b.label })}
                                    className="text-ink-500 hover:text-primary-600"
                                  >
                                    <Pencil size={13} aria-hidden />
                                  </button>
                                </>
                              )}
                              {b.outOfService && <StatusChip status="oos" />}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      aria-label={`${t('m4.addRoom')} ${w.name}`}
                      placeholder={t('m4.roomPlaceholder')}
                      value={roomInputs[w.id] ?? ''}
                      onChange={(e) => setRoomInputs((p) => ({ ...p, [w.id]: e.target.value }))}
                      className="input h-10 w-52 text-sm"
                    />
                    <button type="button" onClick={() => handleAddRoom(w.id)} className="btn-secondary h-10 px-3 text-sm">
                      <Plus size={15} aria-hidden /> {t('m4.addRoom')}
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
