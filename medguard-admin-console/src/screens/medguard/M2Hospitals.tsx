import { BedDouble, Camera, FileCheck2, FolderTree, Hospital as HospitalIcon, Plus, Server } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DataTable, type Column } from '../../components/DataTable';
import { Card, PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/States';
import { StatTile } from '../../components/StatTile';
import { StatusChip } from '../../components/StatusChip';
import type { Hospital } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { useMockLoad } from '../../utils/hooks';
import { useEntrance, useMotionOk } from '../../utils/motion';

export function M2Hospitals() {
  const { hospitals, beds, cameras, bmdcChecks, servers } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();
  const motionOk = useMotionOk();
  const tilesRef = useRef<HTMLDivElement>(null);
  useEntrance(tilesRef, '[data-tile]', !loading && !error);

  const onlineCams = cameras.filter((c) => c.online).length;
  const bmdcIssues = bmdcChecks.filter((b) => b.status !== 'passed').length;

  const chartData = hospitals.map((h) => {
    const hc = cameras.filter((c) => c.hospitalId === h.id);
    const srv = servers.find((s) => s.hospitalId === h.id);
    return {
      name: h.name.split(' ')[0],
      online: hc.filter((c) => c.online).length,
      offline: hc.filter((c) => !c.online).length,
      cpu: srv?.cpuLoad ?? 0,
    };
  });

  const columns: Column<Hospital>[] = [
    {
      key: 'name',
      header: t('m2.col.name'),
      sortValue: (h) => h.name,
      render: (h) => (
        <div>
          <div className="font-semibold text-ink-900">{h.name}</div>
          <div className="text-xs text-ink-500">{h.phone}</div>
        </div>
      ),
    },
    {
      key: 'city',
      header: t('m2.col.city'),
      sortValue: (h) => h.city,
      render: (h) => h.city,
    },
    {
      key: 'plan',
      header: t('m2.col.plan'),
      sortValue: (h) => h.plan,
      render: (h) => (
        <span className="inline-flex rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-700">
          {t(`plan.${h.plan}`)}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('m2.col.status'),
      sortValue: (h) => h.status,
      render: (h) => <StatusChip status={h.status} />,
    },
    {
      key: 'health',
      header: t('m2.col.health'),
      sortValue: (h) => h.health,
      render: (h) => <StatusChip status={h.health} />,
    },
    {
      key: 'cameras',
      header: t('m2.col.cameras'),
      render: (h) => {
        const hc = cameras.filter((c) => c.hospitalId === h.id);
        const on = hc.filter((c) => c.online).length;
        return (
          <span className="tabular-nums text-ink-700">
            {on} / {hc.length}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: t('m2.col.actions'),
      align: 'right',
      render: (h) => (
        <div className="inline-flex items-center gap-1">
          <Link to={`/medguard/hospitals/${h.id}/structure`} className="btn-tertiary h-9 px-2 text-xs">
            <FolderTree size={14} aria-hidden /> {t('m2.structure')}
          </Link>
          <Link to={`/medguard/hospitals/${h.id}/cameras`} className="btn-tertiary h-9 px-2 text-xs">
            <Camera size={14} aria-hidden /> {t('m2.cameras')}
          </Link>
          <Link to={`/medguard/hospitals/${h.id}/infra`} className="btn-tertiary h-9 px-2 text-xs">
            <Server size={14} aria-hidden /> {t('m2.infra')}
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="M2"
        eyebrow={t('area.medguard')}
        title={t('m2.title')}
        subtitle={t('m2.subtitle')}
        actions={
          <Link to="/medguard/onboard" className="btn-primary">
            <Plus size={18} aria-hidden /> {t('m2.onboard')}
          </Link>
        }
      />

      <div ref={tilesRef} className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <div data-tile>
          <StatTile label={t('m2.totalHospitals')} value={hospitals.length} icon={HospitalIcon} />
        </div>
        <div data-tile>
          <StatTile label={t('m2.totalBeds')} value={beds.length} icon={BedDouble} />
        </div>
        <div data-tile>
          <StatTile
            label={t('m2.camerasOnline')}
            value={`${onlineCams}/${cameras.length}`}
            tone={onlineCams < cameras.length ? 'warning' : 'neutral'}
            icon={Camera}
          />
        </div>
        <div data-tile>
          <StatTile
            label={t('m2.bmdcIssues')}
            value={bmdcIssues}
            tone={bmdcIssues > 0 ? 'warning' : 'neutral'}
            icon={FileCheck2}
            to="/medguard/bmdc"
          />
        </div>
      </div>

      <DataTable
        rows={hospitals}
        columns={columns}
        rowId={(h) => h.id}
        caption={t('m2.title')}
        loading={loading}
        error={error}
        onRetry={retry}
        searchText={(h) => `${h.name} ${h.city} ${h.plan} ${h.phone}`}
        empty={
          <EmptyState
            title={t('m2.empty')}
            action={
              <Link to="/medguard/onboard" className="btn-primary">
                <Plus size={18} aria-hidden /> {t('m2.onboard')}
              </Link>
            }
          />
        }
      />

      {!loading && !error && hospitals.length > 0 && (
        <Card title={t('m2.healthChart')}>
          <div className="h-60 p-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E9F1" />
                <XAxis dataKey="name" tick={{ fill: '#475467', fontSize: 13 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#475467', fontSize: 13 }} />
                <Tooltip />
                <Bar dataKey="online" name={t('status.online')} fill="#1D5FBF" radius={[6, 6, 0, 0]} isAnimationActive={motionOk} />
                <Bar dataKey="offline" name={t('status.offline')} fill="#B42318" radius={[6, 6, 0, 0]} isAnimationActive={motionOk} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  );
}
