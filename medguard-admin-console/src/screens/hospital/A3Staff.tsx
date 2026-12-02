import { Plus, RotateCcw, Send, Star, UserMinus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable, type Column } from '../../components/DataTable';
import { PageHeader } from '../../components/PageHeader';
import { ReasonDialog } from '../../components/ReasonDialog';
import { EmptyState } from '../../components/States';
import { StatusChip } from '../../components/StatusChip';
import type { Staff, StaffRole, StaffStatus } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { useMockLoad } from '../../utils/hooks';

export function A3Staff() {
  const { activeHospital, staff, wards, dispatch, toast } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();

  const [roleFilter, setRoleFilter] = useState<'all' | StaffRole>('all');
  const [wardFilter, setWardFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StaffStatus>('all');
  const [deactivateTarget, setDeactivateTarget] = useState<Staff | null>(null);

  const hospWards = wards.filter((w) => w.hospitalId === activeHospital.id);
  const wardName = (id: string) => hospWards.find((w) => w.id === id)?.name ?? id;

  const filtered = useMemo(
    () =>
      staff.filter((s) => {
        if (s.hospitalId !== activeHospital.id) return false;
        if (roleFilter !== 'all' && s.role !== roleFilter) return false;
        if (wardFilter !== 'all' && !s.wards.includes(wardFilter)) return false;
        if (statusFilter !== 'all' && s.status !== statusFilter) return false;
        return true;
      }),
    [staff, activeHospital.id, roleFilter, wardFilter, statusFilter],
  );

  const columns: Column<Staff>[] = [
    {
      key: 'name',
      header: t('a3.col.name'),
      sortValue: (s) => s.name,
      render: (s) => (
        <div>
          <div className="flex items-center gap-2 font-semibold text-ink-900">
            <span>{s.name}</span>
            {s.isSenior && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-2 py-0.5 text-xs font-semibold text-primary-700">
                <Star size={12} aria-hidden /> {t('a3.senior')}
              </span>
            )}
          </div>
          <div className="text-xs text-ink-500 tabular-nums">{s.phone}</div>
        </div>
      ),
    },
    {
      key: 'role',
      header: t('a3.col.role'),
      sortValue: (s) => s.role,
      render: (s) => (
        <div>
          <span>{t(`role.${s.role}`)}</span>
          {s.role === 'doctor' && s.doctorTier && (
            <span className="ml-1.5 text-xs text-ink-500">({t(`tier.${s.doctorTier}`)})</span>
          )}
        </div>
      ),
    },
    {
      key: 'wards',
      header: t('a3.col.wards'),
      sortValue: (s) => s.wards.map(wardName).join(', '),
      render: (s) => <span className="text-ink-700">{s.wards.map(wardName).join(', ')}</span>,
    },
    {
      key: 'status',
      header: t('a3.col.status'),
      sortValue: (s) => s.status,
      render: (s) => <StatusChip status={s.status} />,
    },
    {
      key: 'actions',
      header: t('a3.col.actions'),
      align: 'right',
      render: (s) => (
        <div className="inline-flex items-center justify-end gap-1">
          <Link to={`/hospital/staff/${s.id}`} className="btn-tertiary h-9 px-2.5 text-sm">
            {t('a3.edit')}
          </Link>
          {s.status === 'invited' && (
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'staff-resend', id: s.id });
                toast(t('a3.resentToast', { name: s.name }));
              }}
              className="btn-tertiary h-9 px-2.5 text-sm"
            >
              <Send size={14} aria-hidden /> {t('a3.resend')}
            </button>
          )}
          {s.status !== 'deactivated' ? (
            <button
              type="button"
              onClick={() => setDeactivateTarget(s)}
              className="inline-flex h-9 items-center gap-1 rounded-control px-2.5 text-sm font-semibold text-danger-text hover:bg-danger-bg"
            >
              <UserMinus size={14} aria-hidden /> {t('a3.deactivate')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'staff-reactivate', id: s.id });
                toast(t('a3.reactivatedToast', { name: s.name }));
              }}
              className="btn-tertiary h-9 px-2.5 text-sm"
            >
              <RotateCcw size={14} aria-hidden /> {t('a3.reactivate')}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        screenId="A3"
        eyebrow={activeHospital.name}
        title={t('a3.title')}
        subtitle={t('a3.subtitle')}
        actions={
          <Link to="/hospital/staff/new" className="btn-primary">
            <Plus size={18} aria-hidden /> {t('a3.invite')}
          </Link>
        }
      />

      <DataTable
        rows={filtered}
        columns={columns}
        rowId={(s) => s.id}
        caption={t('a3.title')}
        loading={loading}
        error={error}
        onRetry={retry}
        searchText={(s) => `${s.name} ${s.phone} ${s.email ?? ''}`}
        empty={
          <EmptyState
            title={t('a3.empty')}
            action={
              <Link to="/hospital/staff/new" className="btn-primary">
                <Plus size={18} aria-hidden /> {t('a3.invite')}
              </Link>
            }
          />
        }
        filters={
          <>
            <label className="flex flex-col gap-1 text-sm font-semibold text-ink-700">
              {t('a3.filterRole')}
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | StaffRole)}
                className="input h-12 min-w-40"
              >
                <option value="all">{t('table.all')}</option>
                <option value="nurse">{t('role.nurse')}</option>
                <option value="doctor">{t('role.doctor')}</option>
                <option value="ward_manager">{t('role.ward_manager')}</option>
                <option value="admission_desk">{t('role.admission_desk')}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-ink-700">
              {t('a3.filterWard')}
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
              {t('a3.filterStatus')}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | StaffStatus)}
                className="input h-12 min-w-36"
              >
                <option value="all">{t('table.all')}</option>
                <option value="active">{t('status.active')}</option>
                <option value="invited">{t('status.invited')}</option>
                <option value="deactivated">{t('status.deactivated')}</option>
              </select>
            </label>
          </>
        }
      />

      {/* A5 Deactivate staff dialog */}
      <ReasonDialog
        open={!!deactivateTarget}
        title={t('a5.title', { name: deactivateTarget?.name ?? '' })}
        body={t('a5.body')}
        actionLabel={t('a5.action')}
        destructive
        onCancel={() => setDeactivateTarget(null)}
        onConfirm={(reason) => {
          if (!deactivateTarget) return;
          dispatch({ type: 'staff-deactivate', id: deactivateTarget.id, reason });
          toast(t('a5.doneToast', { name: deactivateTarget.name }));
          setDeactivateTarget(null);
        }}
      />
    </div>
  );
}
