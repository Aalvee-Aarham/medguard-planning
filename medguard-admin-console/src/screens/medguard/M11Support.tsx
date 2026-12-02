import { KeyRound, Lock, Search, ShieldAlert, Unlock } from 'lucide-react';
import { useState } from 'react';
import { Field } from '../../components/Field';
import { Card, PageHeader } from '../../components/PageHeader';
import { ReasonDialog } from '../../components/ReasonDialog';
import { EmptyState } from '../../components/States';
import { StatusChip } from '../../components/StatusChip';
import { normaliseIdentifier } from '../../mock/auth';
import type { SupportAccount } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { formatDateTime } from '../../utils/format';

/**
 * M11 Support lookup: NEVER displays patient health data — account status, 2FA, and plan only.
 */
export function M11Support() {
  const { supportAccounts, dispatch, toast } = useStore();
  const t = useT();

  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialogOp, setDialogOp] = useState<{ account: SupportAccount; op: 'unlock' | 'lock' | 'reset2fa' } | null>(null);

  const selected = supportAccounts.find((a) => a.id === selectedId) ?? null;

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setSearched(true);
    const clean = normaliseIdentifier(query);
    if (!clean) {
      setSelectedId(null);
      return;
    }
    const found = supportAccounts.find(
      (a) =>
        a.phone === clean ||
        a.email.toLowerCase() === clean ||
        a.phone.includes(clean) ||
        a.email.toLowerCase().includes(clean),
    );
    setSelectedId(found?.id ?? null);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader screenId="M11" eyebrow={t('area.medguard')} title={t('m11.title')} subtitle={t('m11.subtitle')} />

      {/* Mandatory privacy banner */}
      <div role="status" className="flex items-center gap-3 rounded-card border border-warning-border bg-warning-bg px-5 py-4 text-warning-text">
        <ShieldAlert size={22} strokeWidth={1.75} aria-hidden className="shrink-0" />
        <p className="font-semibold">{t('m11.privacyBanner')}</p>
      </div>

      <Card>
        <search>
          <form onSubmit={handleLookup} className="flex flex-wrap items-end gap-4 p-5">
            <div className="min-w-72 flex-1">
              <Field
                label={t('m11.searchLabel')}
                help={t('m11.searchHelp')}
                name="lookup"
                type="search"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-primary h-12">
              <Search size={18} aria-hidden /> {t('m11.searchBtn')}
            </button>
          </form>
        </search>
      </Card>

      {searched && !selected && (
        <Card>
          <EmptyState title={t('m11.noMatch')} />
        </Card>
      )}

      {selected && (
        <Card
          title={selected.name}
          action={<StatusChip status={selected.status} />}
        >
          <div className="space-y-6 p-5">
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-ink-500">{t('a3.col.role')}</dt>
                <dd className="mt-0.5 font-semibold text-ink-900">{selected.roleLabel}</dd>
              </div>
              <div>
                <dt className="text-ink-500">{t('m8.col.hospital')}</dt>
                <dd className="mt-0.5 font-semibold text-ink-900">{selected.hospitalName}</dd>
              </div>
              <div>
                <dt className="text-ink-500">{t('m2.col.plan')}</dt>
                <dd className="mt-0.5 font-semibold text-ink-900">{t(`plan.${selected.plan}`)}</dd>
              </div>
              <div>
                <dt className="text-ink-500">{t('m11.twoFactor')}</dt>
                <dd className="mt-0.5 font-semibold text-ink-900">
                  {selected.twoFactorEnabled ? t('m11.twoFactorOn') : t('m11.twoFactorOff')}
                </dd>
              </div>
              <div>
                <dt className="text-ink-500">{t('a4.phone')}</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-ink-900">{selected.phone}</dd>
              </div>
              <div>
                <dt className="text-ink-500">{t('m11.lastLogin')}</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-ink-900">{formatDateTime(selected.lastLoginAt)}</dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-3 border-t border-border-subtle pt-4">
              {selected.status === 'locked' ? (
                <button
                  type="button"
                  onClick={() => setDialogOp({ account: selected, op: 'unlock' })}
                  className="btn-primary"
                >
                  <Unlock size={16} aria-hidden /> {t('m11.unlock')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setDialogOp({ account: selected, op: 'lock' })}
                  className="btn-danger"
                >
                  <Lock size={16} aria-hidden /> {t('m11.lock')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setDialogOp({ account: selected, op: 'reset2fa' })}
                className="btn-secondary"
              >
                <KeyRound size={16} aria-hidden /> {t('m11.reset2fa')}
              </button>
            </div>
          </div>
        </Card>
      )}

      <ReasonDialog
        open={!!dialogOp}
        title={
          dialogOp?.op === 'unlock'
            ? t('m11.unlockTitle', { name: dialogOp.account.name })
            : dialogOp?.op === 'lock'
              ? t('m11.lockTitle', { name: dialogOp.account.name })
              : t('m11.resetTitle', { name: dialogOp?.account.name ?? '' })
        }
        body={
          dialogOp?.op === 'unlock'
            ? t('m11.unlockBody')
            : dialogOp?.op === 'lock'
              ? t('m11.lockBody')
              : t('m11.resetBody')
        }
        actionLabel={
          dialogOp?.op === 'unlock'
            ? t('m11.unlock')
            : dialogOp?.op === 'lock'
              ? t('m11.lock')
              : t('m11.reset2fa')
        }
        destructive={dialogOp?.op === 'lock'}
        onCancel={() => setDialogOp(null)}
        onConfirm={(reason) => {
          if (!dialogOp) return;
          dispatch({ type: 'support-action', id: dialogOp.account.id, op: dialogOp.op, reason });
          toast(t('m11.doneToast', { name: dialogOp.account.name }));
          setDialogOp(null);
        }}
      />
    </div>
  );
}
