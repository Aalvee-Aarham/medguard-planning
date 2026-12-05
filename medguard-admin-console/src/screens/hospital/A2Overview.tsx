import { ArrowRight, BedDouble, Camera, CreditCard, FolderKanban, ShieldAlert, Users } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, PageHeader } from '../../components/PageHeader';
import { ErrorState, PageSkeleton } from '../../components/States';
import { StatTile } from '../../components/StatTile';
import { StatusChip } from '../../components/StatusChip';
import { useStore, useT } from '../../state/store';
import { formatBdt, formatDate, formatDateTime } from '../../utils/format';
import { useMockLoad } from '../../utils/hooks';
import { useEntrance, useMotionOk } from '../../utils/motion';

export function A2Overview() {
  const { activeHospital, wards, beds, staff, cameras, emergencyAccess, audit, planInfo } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();
  const motionOk = useMotionOk();
  const tilesRef = useRef<HTMLDivElement>(null);
  useEntrance(tilesRef, '[data-tile]', !loading && !error);

  const hid = activeHospital.id;
  const hospWards = wards.filter((w) => w.hospitalId === hid);
  const hospBeds = beds.filter((b) => b.hospitalId === hid);
  const oosBeds = hospBeds.filter((b) => b.outOfService).length;
  const hospStaff = staff.filter((s) => s.hospitalId === hid);
  const activeStaff = hospStaff.filter((s) => s.status === 'active').length;
  const invitedStaff = hospStaff.filter((s) => s.status === 'invited').length;
  const hospCameras = cameras.filter((c) => c.hospitalId === hid);
  const onlineCams = hospCameras.filter((c) => c.online).length;
  const offlineCams = hospCameras.length - onlineCams;
  const pendingEa = emergencyAccess.filter((e) => e.hospitalId === hid && e.status === 'pending');
  const hospAudit = audit.filter((a) => a.scope === 'hospital' && (!a.hospitalId || a.hospitalId === hid)).slice(0, 5);
  const plan = planInfo(activeHospital.plan);

  const chartData = hospWards.map((w) => {
    const wb = hospBeds.filter((b) => b.wardId === w.id);
    return {
      name: w.name,
      inService: wb.filter((b) => !b.outOfService).length,
      oos: wb.filter((b) => b.outOfService).length,
    };
  });

  return (
    <div>
      <PageHeader hero screenId="A2" eyebrow={activeHospital.name} title={t('a2.title')} subtitle={t('a2.subtitle')} />

      {loading ? (
        <PageSkeleton />
      ) : error ? (
        <Card>
          <ErrorState onRetry={retry} />
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Pending emergency-access callout */}
          {pendingEa.length > 0 && (
            <div role="status" className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-warning-border bg-warning-bg px-5 py-4">
              <div className="flex items-start gap-3">
                <ShieldAlert size={22} strokeWidth={1.75} aria-hidden className="mt-0.5 shrink-0 text-warning-text" />
                <div>
                  <h2 className="font-semibold text-warning-text">{t('a2.pendingEmergency')}</h2>
                  <p className="text-sm text-ink-700">
                    {t('a2.pendingEmergencyDesc', { n: pendingEa.length })} · {pendingEa[0].patientName} (ID {pendingEa[0].patientId})
                  </p>
                </div>
              </div>
              <Link to="/hospital/emergency-access" className="btn-primary">
                {t('a2.reviewNow')} <ArrowRight size={16} aria-hidden />
              </Link>
            </div>
          )}

          <div ref={tilesRef} className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            <div data-tile>
              <StatTile label={t('a2.wards')} value={hospWards.length} icon={FolderKanban} to="/hospital/beds" />
            </div>
            <div data-tile>
              <StatTile
                label={t('a2.beds')}
                value={hospBeds.length}
                trend={t('a2.bedsTrend', { oos: oosBeds })}
                icon={BedDouble}
                to="/hospital/beds"
              />
            </div>
            <div data-tile>
              <StatTile
                label={t('a2.staff')}
                value={activeStaff}
                trend={t('a2.staffTrend', { invited: invitedStaff })}
                icon={Users}
                to="/hospital/staff"
              />
            </div>
            <div data-tile>
              <StatTile
                label={t('a2.cameras')}
                value={`${onlineCams}/${hospCameras.length}`}
                trend={offlineCams > 0 ? t('a2.camerasOffline', { n: offlineCams }) : undefined}
                tone={offlineCams > 0 ? 'warning' : 'neutral'}
                icon={Camera}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card
              title={t('a2.bedMix')}
              className="lg:col-span-7"
              action={
                <Link to="/hospital/beds" className="text-sm font-semibold text-primary-600 hover:underline">
                  {t('nav.beds')} →
                </Link>
              }
            >
              <div className="h-64 p-5">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E3E9F1" />
                    <XAxis dataKey="name" tick={{ fill: '#475467', fontSize: 13 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#475467', fontSize: 13 }} />
                    <Tooltip />
                    <Bar dataKey="inService" name={t('status.inService')} fill="#1D5FBF" radius={[6, 6, 0, 0]} isAnimationActive={motionOk} />
                    <Bar dataKey="oos" name={t('status.oos')} fill="#7B8BA1" radius={[6, 6, 0, 0]} isAnimationActive={motionOk} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card
              title={t('a2.planCard')}
              className="lg:col-span-5"
              action={
                <Link to="/hospital/subscription" className="text-sm font-semibold text-primary-600 hover:underline">
                  {t('a2.manageSub')} →
                </Link>
              }
            >
              <div className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-control bg-primary-50 text-primary-600">
                      <CreditCard size={20} aria-hidden />
                    </span>
                    <div>
                      <div className="font-semibold text-ink-900">{t(`plan.${activeHospital.plan}`)}</div>
                      <div className="text-sm text-ink-500 tabular-nums">
                        {t('a2.renewal', { date: formatDate(activeHospital.renewalDate) })}
                      </div>
                    </div>
                  </div>
                  <StatusChip status="active" />
                </div>

                {plan && (
                  <div className="space-y-2 rounded-control border border-border-subtle bg-page p-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-ink-700">{t('a12.monthlyFee')}</span>
                      <span className="font-semibold tabular-nums">{formatBdt(plan.monthlyBdt)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-700">{t('a12.wardsCovered')}</span>
                      <span className="font-semibold tabular-nums">
                        {hospWards.length} / {plan.maxWards}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-700">{t('a12.bedsCovered')}</span>
                      <span className="font-semibold tabular-nums">
                        {hospBeds.length} / {plan.maxBeds}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>

          <Card
            title={t('a2.recentAudit')}
            action={
              <Link to="/hospital/audit" className="text-sm font-semibold text-primary-600 hover:underline">
                {t('a2.viewAudit')} →
              </Link>
            }
          >
            {hospAudit.length === 0 ? (
              <p className="p-5 text-sm text-ink-500">{t('a11.empty')}</p>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {hospAudit.map((entry) => (
                  <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                    <div>
                      <span className="font-semibold text-ink-900">{entry.action}</span>
                      <span className="text-ink-700"> · {entry.target}</span>
                      {entry.details && <span className="text-ink-500"> ({entry.details})</span>}
                    </div>
                    <span className="text-xs text-ink-500 tabular-nums">
                      {entry.who} · {formatDateTime(entry.at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
