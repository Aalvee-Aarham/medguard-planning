import { Ban, Cpu, HardDrive, MemoryStick, RefreshCw, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DataTable, type Column } from '../../components/DataTable';
import { SelectField } from '../../components/Field';
import { Card, PageHeader } from '../../components/PageHeader';
import { ReasonDialog } from '../../components/ReasonDialog';
import { EmptyState } from '../../components/States';
import { StatTile } from '../../components/StatTile';
import { StatusChip } from '../../components/StatusChip';
import type { Device } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { formatDateTime } from '../../utils/format';
import { useMockLoad } from '../../utils/hooks';

export function M7Infra() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hospitals, servers, devices, dispatch, toast } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();

  const hospital = hospitals.find((h) => h.id === id) ?? hospitals[0];
  const hid = hospital?.id ?? '';
  const server = servers.find((s) => s.hospitalId === hid);
  const hospDevices = devices.filter((d) => d.hospitalId === hid);
  const [revokeTarget, setRevokeTarget] = useState<Device | null>(null);

  const columns: Column<Device>[] = [
    {
      key: 'label',
      header: t('m7.col.device'),
      sortValue: (d) => d.label,
      render: (d) => (
        <div>
          <div className="font-semibold text-ink-900">{d.label}</div>
          <div className="text-xs text-ink-500 tabular-nums">{d.id}</div>
        </div>
      ),
    },
    {
      key: 'kind',
      header: t('m7.col.kind'),
      sortValue: (d) => d.kind,
      render: (d) => t(`m7.deviceKind.${d.kind}`),
    },
    {
      key: 'assigned',
      header: t('m7.col.assigned'),
      sortValue: (d) => d.assignedTo,
      render: (d) => d.assignedTo,
    },
    {
      key: 'version',
      header: t('m7.col.version'),
      sortValue: (d) => d.appVersion,
      render: (d) => <span className="tabular-nums">{d.appVersion}</span>,
    },
    {
      key: 'lastSeen',
      header: t('m7.col.lastSeen'),
      sortValue: (d) => new Date(d.lastSeenAt).getTime(),
      sortType: 'number',
      render: (d) => <span className="tabular-nums text-ink-700">{formatDateTime(d.lastSeenAt)}</span>,
    },
    {
      key: 'status',
      header: t('m7.col.status'),
      sortValue: (d) => d.status,
      render: (d) => <StatusChip status={d.status} />,
    },
    {
      key: 'actions',
      header: t('a3.col.actions'),
      align: 'right',
      render: (d) =>
        d.status === 'active' ? (
          <button
            type="button"
            onClick={() => setRevokeTarget(d)}
            className="inline-flex h-9 items-center gap-1 rounded-control px-2.5 text-sm font-semibold text-danger-text hover:bg-danger-bg"
          >
            <Ban size={14} aria-hidden /> {t('m7.revoke')}
          </button>
        ) : (
          <span className="text-xs text-ink-500">{d.revokeReason}</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="M7"
        eyebrow={hospital?.name ?? t('area.medguard')}
        title={t('m7.title')}
        subtitle={t('m7.subtitle')}
        actions={
          <button
            type="button"
            onClick={() => {
              dispatch({ type: 'server-sync', hospitalId: hid });
              toast(t('m7.syncToast', { hospital: hospital?.name ?? '' }));
            }}
            className="btn-secondary"
          >
            <RefreshCw size={16} aria-hidden /> {t('m7.syncNow')}
          </button>
        }
      />

      <div className="w-72">
        <SelectField
          label={t('m4.selectHospital')}
          value={hid}
          onChange={(e) => navigate(`/medguard/hospitals/${e.target.value}/infra`)}
        >
          {hospitals.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name} ({h.city})
            </option>
          ))}
        </SelectField>
      </div>

      {server && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile
            label={t('m7.cpu')}
            value={`${server.cpuLoad}%`}
            tone={server.cpuLoad > 75 ? 'warning' : 'neutral'}
            icon={Cpu}
          />
          <StatTile
            label={t('m7.memory')}
            value={`${server.memoryLoad}%`}
            tone={server.memoryLoad > 80 ? 'warning' : 'neutral'}
            icon={MemoryStick}
          />
          <StatTile
            label={t('m7.storage')}
            value={`${server.storageUsedGb}/${server.storageTotalGb} GB`}
            tone={server.storageUsedGb / server.storageTotalGb > 0.85 ? 'warning' : 'neutral'}
            icon={HardDrive}
          />
          <StatTile
            label={t('m7.model')}
            value={server.aiModelVersion}
            trend={`${t('m7.lastSync')}: ${formatDateTime(server.lastSyncAt)}`}
            icon={Sparkles}
          />
        </div>
      )}

      <Card title={t('m7.devicesTitle')}>
        <DataTable
          rows={hospDevices}
          columns={columns}
          rowId={(d) => d.id}
          caption={t('m7.devicesTitle')}
          loading={loading}
          error={error}
          onRetry={retry}
          searchText={(d) => `${d.label} ${d.assignedTo} ${d.id}`}
          empty={<EmptyState title={t('state.empty')} />}
        />
      </Card>

      <ReasonDialog
        open={!!revokeTarget}
        title={t('m7.revokeTitle', { device: revokeTarget?.label ?? '' })}
        body={t('m7.revokeBody')}
        actionLabel={t('m7.revoke')}
        destructive
        onCancel={() => setRevokeTarget(null)}
        onConfirm={(reason) => {
          if (!revokeTarget) return;
          dispatch({ type: 'device-revoke', id: revokeTarget.id, reason });
          toast(`${revokeTarget.label} revoked`);
          setRevokeTarget(null);
        }}
      />
    </div>
  );
}
