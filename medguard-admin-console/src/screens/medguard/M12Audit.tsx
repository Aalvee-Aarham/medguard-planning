import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable, type Column } from '../../components/DataTable';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/States';
import type { AuditEntry } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { downloadCsv, formatDateTime } from '../../utils/format';
import { useMockLoad } from '../../utils/hooks';

export function M12Audit() {
  const { audit, toast } = useStore();
  const t = useT();
  const { loading, error, retry } = useMockLoad();

  const [personFilter, setPersonFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');

  const scoped = useMemo(() => audit.filter((a) => a.scope === 'medguard'), [audit]);
  const people = useMemo(() => [...new Set(scoped.map((a) => a.who))], [scoped]);
  const actions = useMemo(() => [...new Set(scoped.map((a) => a.action))], [scoped]);

  const filtered = useMemo(
    () =>
      scoped.filter((a) => {
        if (personFilter !== 'all' && a.who !== personFilter) return false;
        if (actionFilter !== 'all' && a.action !== actionFilter) return false;
        return true;
      }),
    [scoped, personFilter, actionFilter],
  );

  const handleExport = () => {
    downloadCsv(
      `medguard-team-audit-${new Date().toISOString().slice(0, 10)}.csv`,
      [t('a11.col.time'), t('a11.col.who'), t('a11.col.action'), t('a11.col.target'), t('a11.col.details')],
      filtered.map((a) => [formatDateTime(a.at), a.who, a.action, a.target, a.details ?? '']),
    );
    toast(t('a11.exported'));
  };

  const columns: Column<AuditEntry>[] = [
    {
      key: 'at',
      header: t('a11.col.time'),
      sortValue: (a) => new Date(a.at).getTime(),
      sortType: 'number',
      render: (a) => <span className="whitespace-nowrap tabular-nums text-ink-700">{formatDateTime(a.at)}</span>,
    },
    {
      key: 'who',
      header: t('a11.col.who'),
      sortValue: (a) => a.who,
      render: (a) => <span className="font-semibold text-ink-900">{a.who}</span>,
    },
    {
      key: 'action',
      header: t('a11.col.action'),
      sortValue: (a) => a.action,
      render: (a) => a.action,
    },
    {
      key: 'target',
      header: t('a11.col.target'),
      sortValue: (a) => a.target,
      render: (a) => <span className="font-semibold text-ink-900">{a.target}</span>,
    },
    {
      key: 'details',
      header: t('a11.col.details'),
      render: (a) => <span className="text-ink-700">{a.details ?? '—'}</span>,
    },
  ];

  return (
    <div>
      <PageHeader
        screenId="M12"
        eyebrow={t('area.medguard')}
        title={t('m12.title')}
        subtitle={t('m12.subtitle')}
        actions={
          <button type="button" onClick={handleExport} disabled={filtered.length === 0} className="btn-secondary">
            <Download size={16} aria-hidden /> {t('a11.exportCsv')}
          </button>
        }
      />

      <DataTable
        rows={filtered}
        columns={columns}
        rowId={(a) => a.id}
        caption={t('m12.title')}
        loading={loading}
        error={error}
        onRetry={retry}
        searchText={(a) => `${a.who} ${a.action} ${a.target} ${a.details ?? ''}`}
        empty={<EmptyState title={t('m12.empty')} />}
        filters={
          <>
            <label className="flex flex-col gap-1 text-sm font-semibold text-ink-700">
              {t('a11.filterPerson')}
              <select value={personFilter} onChange={(e) => setPersonFilter(e.target.value)} className="input h-12 min-w-40">
                <option value="all">{t('table.all')}</option>
                {people.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-ink-700">
              {t('a11.filterAction')}
              <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} className="input h-12 min-w-44">
                <option value="all">{t('table.all')}</option>
                {actions.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </label>
          </>
        }
      />
    </div>
  );
}
