import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronsUpDown, Search } from 'lucide-react';
import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useT } from '../state/store';
import { useEntrance } from '../utils/motion';
import { EmptyState, ErrorState, TableSkeleton } from './States';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  sortType?: 'text' | 'number';
  align?: 'left' | 'right';
}

interface Props<T> {
  rows: T[];
  columns: Column<T>[];
  rowId: (row: T) => string;
  onRowClick?: (row: T) => void;
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  filters?: ReactNode;
  pageSize?: number;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  empty?: ReactNode;
  caption: string;
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function DataTable<T>({
  rows,
  columns,
  rowId,
  onRowClick,
  searchText,
  searchPlaceholder,
  filters,
  pageSize = 10,
  loading,
  error,
  onRetry,
  empty,
  caption,
}: Props<T>) {
  const t = useT();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
  const [page, setPage] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const captionId = useId();
  const searchId = useId();

  useEntrance(bodyRef, 'tr', !loading && !error);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = q && searchText ? rows.filter((r) => searchText(r).toLowerCase().includes(q)) : rows;
    const col = sort ? columns.find((c) => c.key === sort.key) : undefined;
    if (sort && col?.sortValue) {
      const get = col.sortValue;
      const factor = sort.dir === 'asc' ? 1 : -1;
      list = [...list].sort((a, b) => {
        const x = get(a);
        const y = get(b);
        const cmp =
          col.sortType === 'number' || (typeof x === 'number' && typeof y === 'number')
            ? Number(x) - Number(y)
            : collator.compare(String(x), String(y));
        return factor * cmp;
      });
    }
    return list;
  }, [rows, query, sort, columns, searchText]);

  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const current = Math.min(page, pages - 1);
  const pageRows = visible.slice(current * pageSize, current * pageSize + pageSize);

  const toggleSort = (col: Column<T>) => {
    const nextDir: 'asc' | 'desc' = sort?.key === col.key && sort.dir === 'asc' ? 'desc' : 'asc';
    setSort({ key: col.key, dir: nextDir });
    setAnnouncement(
      t('table.sorted', {
        col: col.header,
        dir: nextDir === 'asc' ? t('table.asc') : t('table.desc'),
        count: visible.length,
      }),
    );
  };

  return (
    <div className="card-flat">
      {(searchText || filters) && (
        <search className="flex flex-wrap items-end gap-4 border-b border-border-subtle p-4">
          {searchText && (
            <div className="flex flex-col gap-1">
              <label htmlFor={searchId} className="text-sm font-semibold text-ink-700">
                {t('table.search')}
              </label>
              <div className="relative">
                <Search size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
                <input
                  id={searchId}
                  type="search"
                  name="q"
                  value={query}
                  placeholder={searchPlaceholder}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(0);
                  }}
                  className="input w-72 pl-10"
                />
              </div>
            </div>
          )}
          {filters}
        </search>
      )}

      {loading ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorState onRetry={onRetry ?? (() => {})} />
      ) : rows.length === 0 ? (
        empty ?? <EmptyState title={t('state.empty')} />
      ) : (
        <>
          <div role="status" className="visually-hidden">
            {announcement}
          </div>
          <div role="region" aria-labelledby={captionId} tabIndex={0} className="max-h-[560px] max-w-full overflow-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <caption id={captionId} className="sr-only">
                {caption}
              </caption>
              <thead className="sticky top-0 z-10 bg-surface shadow-bar">
                <tr>
                  {columns.map((c) => {
                    const active = sort?.key === c.key;
                    const Icon = !active ? ChevronsUpDown : sort.dir === 'asc' ? ChevronUp : ChevronDown;
                    return (
                      <th
                        key={c.key}
                        scope="col"
                        aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                        className={`h-12 font-semibold text-ink-700 ${c.sortValue ? '' : 'px-4'} ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                      >
                        {c.sortValue ? (
                          <button
                            type="button"
                            aria-description={t('table.sortable')}
                            onClick={() => toggleSort(c)}
                            className={`inline-flex h-12 w-full items-center gap-1.5 px-4 font-semibold hover:text-primary-600 ${
                              c.align === 'right' ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            <span>{c.header}</span>
                            <Icon size={16} aria-hidden className={active ? 'text-primary-600' : 'text-ink-500'} />
                          </button>
                        ) : (
                          c.header
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody ref={bodyRef}>
                {pageRows.map((row) => (
                  <tr
                    key={rowId(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`h-12 border-t border-border-subtle hover:bg-primary-50 ${onRowClick ? 'cursor-pointer' : ''}`}
                  >
                    {columns.map((c) => (
                      <td key={c.key} className={`px-4 py-2 ${c.align === 'right' ? 'text-right tabular-nums' : ''}`}>
                        {c.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {visible.length === 0 && <EmptyState title={t('table.noResults')} />}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle px-4 py-2.5 text-sm text-ink-700">
            <span className="tabular-nums">
              {t('table.showing', {
                from: visible.length ? current * pageSize + 1 : 0,
                to: Math.min(visible.length, (current + 1) * pageSize),
                total: visible.length,
              })}
            </span>
            <div className="flex items-center gap-1">
              <button type="button" aria-label={t('table.prev')} disabled={current === 0} onClick={() => setPage(current - 1)} className="btn-icon">
                <ChevronLeft size={18} aria-hidden />
              </button>
              {Array.from({ length: pages }, (_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-current={idx === current ? 'page' : undefined}
                  onClick={() => setPage(idx)}
                  className={`inline-flex h-9 min-w-9 items-center justify-center rounded-control px-2 text-sm font-semibold tabular-nums ${
                    idx === current ? 'bg-primary-100 text-primary-700' : 'text-ink-700 hover:bg-page'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
              <button
                type="button"
                aria-label={t('table.next')}
                disabled={current >= pages - 1}
                onClick={() => setPage(current + 1)}
                className="btn-icon"
              >
                <ChevronRight size={18} aria-hidden />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
