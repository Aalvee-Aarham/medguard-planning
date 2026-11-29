// D21 Approvals: medicine lines waiting for the senior nurse, oldest first (Ward app W33),
// and the approve screen (W34): prescription image beside each extracted line; approve, edit or reject per line;
// allergy-conflict warning. Only for a manager who is also the senior nurse (see app/access.ts).
import { Camera, CircleCheck, CircleX, Hourglass, Keyboard, Pencil, ScanSearch, TriangleAlert, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Chip } from '../../components/Chips';
import { Card, PageHeader } from '../../components/PageHeader';
import { PatientHeader } from '../../components/Patient';
import { ReasonDialog } from '../../components/ReasonDialog';
import { EmptyState, ErrorState, Skeleton } from '../../components/States';
import { PATIENTS } from '../../mock/data';
import { allergyConflict, freqText, LOW_CONFIDENCE } from '../../mock/medicines';
import type { MedLine, MedOrder, Patient } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { formatTime } from '../../utils/format';
import { useAgo, useMockLoad } from '../../utils/hooks';
import { PrescriptionImage } from './PrescriptionImage';

const pendingIn = (o: MedOrder) => o.lines.filter((l) => l.status === 'pending').length;

type Dialog = { kind: 'reject' } | { kind: 'conflict'; edit?: { dose: string; frequency: string } } | null;

function LineCard({ order, line, index, patient, active, onActive }: {
  order: MedOrder; line: MedLine; index: number; patient?: Patient; active: boolean; onActive: (id: string) => void;
}) {
  const { dispatch, user, logAudit, toast, serverDown } = useStore();
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [dose, setDose] = useState(line.dose);
  const [frequency, setFrequency] = useState(line.frequency);
  const [checked, setChecked] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);

  const clash = allergyConflict(line.drug, patient);
  const unsure = line.confidence !== undefined && line.confidence < LOW_CONFIDENCE;
  const name = `${line.drug} ${line.dose}`;
  const blocked = serverDown;

  const decide = (status: 'approved' | 'rejected', reason?: string, edit?: { dose: string; frequency: string }) => {
    dispatch({ type: 'line-decide', orderId: order.id, lineId: line.id, status, by: user.name, at: new Date().toISOString(), reason, edit });
    const changed = edit && (edit.dose !== line.dose || edit.frequency !== line.frequency);
    const what = changed ? `${line.drug} ${line.dose} → ${edit!.dose}, ${edit!.frequency}` : name;
    logAudit(`${status === 'approved' ? 'Approved' : 'Rejected'} ${what} for ${patient?.name} (${order.id})`, reason ?? '');
    toast(t(status === 'approved' ? 'approval.approvedToast' : 'approval.rejectedToast', { drug: line.drug, patient: patient?.name ?? '' }));
    setDialog(null);
    setEditing(false);
  };

  const approve = (edit?: { dose: string; frequency: string }) => {
    if (clash) setDialog({ kind: 'conflict', edit });
    else decide('approved', undefined, edit);
  };

  const done = line.status !== 'pending';

  return (
    <li
      onMouseEnter={() => onActive(line.id)}
      onFocusCapture={() => onActive(line.id)}
      className={`rounded-[20px] border bg-surface p-4 shadow-[0_14px_32px_-18px_rgba(23,76,153,0.28)] ${active ? 'border-primary-600 ring-2 ring-primary-100' : 'border-border-subtle'}`}
    >
      <div className="flex items-start gap-3">
        <span aria-hidden className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-surface">{index + 1}</span>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-lg font-semibold">
              <span className="sr-only">{t('approval.lineN', { n: index + 1 })}: </span>
              {line.drug} <span className="tabular-nums">{line.dose}</span> <span className="font-normal text-ink-700">· {line.route}</span>
            </p>
            {line.status === 'approved' && <Chip tone="success" icon={CircleCheck}>{t('approval.status.approved')}</Chip>}
            {line.status === 'rejected' && <Chip tone="danger" icon={CircleX}>{t('approval.status.rejected')}</Chip>}
            {!done && <Chip tone="warning" icon={Hourglass}>{t('patient.awaitingOne')}</Chip>}
          </div>
          <p className="text-ink-700 tabular-nums">{freqText(t, line.frequency)} · {line.times.join(', ')}</p>

          {clash && (
            <p role={done ? undefined : 'alert'} className="flex items-start gap-2 rounded-control border border-danger-border bg-danger-bg px-3 py-2 font-semibold text-danger-text">
              <TriangleAlert size={20} aria-hidden className="mt-0.5 shrink-0" />
              {t('approval.conflict', { drug: line.drug, allergy: clash, patient: patient?.name ?? '' })}
            </p>
          )}
          {!done && unsure && (
            <p className="flex items-start gap-2 rounded-control border border-warning-border bg-warning-bg px-3 py-2 text-sm font-semibold text-warning-text">
              <ScanSearch size={20} aria-hidden className="shrink-0" />
              {t('approval.unsure', { pct: Math.round((line.confidence ?? 0) * 100) })}
            </p>
          )}

          {done ? (
            <div className="text-sm text-ink-700">
              <p className="tabular-nums">{t(line.status === 'approved' ? 'approval.approvedBy' : 'approval.rejectedBy', { name: line.decidedBy ?? '', time: formatTime(line.decidedAt ?? '') })}</p>
              {line.editedFrom && <p>{t('approval.editedFrom', { was: line.editedFrom })}</p>}
              {line.reason && <p className="italic">“{line.reason}”</p>}
            </div>
          ) : editing ? (
            <form
              className="space-y-3 rounded-control bg-neutral-bg p-3"
              onSubmit={(e) => { e.preventDefault(); if (dose.trim() && frequency.trim()) approve({ dose: dose.trim(), frequency: frequency.trim() }); }}
            >
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold">{t('approval.dose')}</span>
                  <input value={dose} onChange={(e) => setDose(e.target.value)} required className="input w-full" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold">{t('approval.frequency')}</span>
                  <input value={frequency} onChange={(e) => setFrequency(e.target.value)} required className="input w-full" />
                </label>
              </div>
              <p className="text-sm text-ink-500">{t('approval.editHelp')}</p>
              <div className="flex justify-between gap-2">
                <button type="button" onClick={() => { setEditing(false); setDose(line.dose); setFrequency(line.frequency); }} className="btn-secondary">{t('dialog.cancel')}</button>
                <button type="submit" disabled={blocked} className="btn-primary">{t('approval.saveApprove')}</button>
              </div>
            </form>
          ) : (
            <>
              {unsure && (
                <label className="flex h-10 cursor-pointer items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="h-5 w-5 accent-primary-600" />
                  {t('approval.checked')}
                </label>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={blocked || (unsure && !checked)}
                  title={blocked ? t('common.paused') : unsure && !checked ? t('approval.checkFirst') : undefined}
                  onClick={() => approve()}
                  className="btn-primary"
                >
                  <CircleCheck size={16} aria-hidden /> {t('approval.approve')}
                </button>
                <button type="button" disabled={blocked} onClick={() => setEditing(true)} className="btn-secondary px-3"><Pencil size={16} aria-hidden /> {t('approval.edit')}</button>
                <button type="button" disabled={blocked} onClick={() => setDialog({ kind: 'reject' })} className="btn-secondary px-3 text-danger-text"><CircleX size={16} aria-hidden /> {t('approval.reject')}</button>
              </div>
            </>
          )}
        </div>
      </div>

      <ReasonDialog
        open={dialog?.kind === 'reject'}
        title={t('approval.rejectTitle', { drug: name })}
        body={t('approval.rejectBody', { nurse: order.submittedBy })}
        actionLabel={t('approval.reject')}
        destructive
        reasonLabel={t('approval.rejectReason')}
        onConfirm={(r) => decide('rejected', r)}
        onCancel={() => setDialog(null)}
      />
      <ReasonDialog
        open={dialog?.kind === 'conflict'}
        title={t('approval.conflictTitle')}
        body={t('approval.conflict', { drug: line.drug, allergy: clash ?? '', patient: patient?.name ?? '' })}
        actionLabel={t('approval.approveAnyway')}
        destructive
        reasonLabel={t('approval.conflictReason')}
        onConfirm={(r) => decide('approved', r, dialog?.kind === 'conflict' ? dialog.edit : undefined)}
        onCancel={() => setDialog(null)}
      />
    </li>
  );
}

function OrderView({ order, nextOrder, onNext }: { order: MedOrder; nextOrder?: MedOrder; onNext: () => void }) {
  const t = useT();
  const ago = useAgo();
  const { beds } = useStore();
  const patient = PATIENTS.find((p) => p.id === order.patientId);
  const [active, setActive] = useState(order.lines[0]?.id);
  const [zoom, setZoom] = useState(false);
  const left = pendingIn(order);

  const bed = beds.find((b) => b.patientId === order.patientId)?.id;
  return (
    <div className="space-y-6">
      {patient && <PatientHeader patient={patient} bedId={bed} />}
      <p className="flex flex-wrap items-center gap-2 text-ink-700">
        {order.source === 'photo' ? <Camera size={16} aria-hidden /> : <Keyboard size={16} aria-hidden />}
        {t(order.source === 'photo' ? 'approval.fromPhoto' : 'approval.fromTyped', { nurse: order.submittedBy, time: ago(order.submittedAt) })}
        <span aria-hidden>·</span>
        {t('approval.prescriber', { name: order.prescriber })}
        <span aria-hidden>·</span>
        <span className="tabular-nums">{order.id}</span>
      </p>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card
          title={t(order.source === 'photo' ? 'approval.image' : 'approval.typed')}
          action={order.source === 'photo' && (
            <button
              type="button"
              onClick={() => setZoom((z) => !z)}
              aria-pressed={zoom}
              aria-label={t(zoom ? 'approval.zoomOut' : 'approval.zoomIn')}
              title={t(zoom ? 'approval.zoomOut' : 'approval.zoomIn')}
              className="btn-secondary shrink-0 whitespace-nowrap px-3"
            >
              {zoom ? <ZoomOut size={16} aria-hidden /> : <ZoomIn size={16} aria-hidden />}
              {/* Icon only on narrower screens, so the card title stays on one line. */}
              <span aria-hidden className="hidden 2xl:inline">{t(zoom ? 'approval.zoomOut' : 'approval.zoomIn')}</span>
            </button>
          )}
          className="xl:col-span-5 self-start 2xl:sticky 2xl:top-20"
        >
          {order.source === 'photo' ? (
            <div className={`p-2 ${zoom ? 'max-h-[70vh] overflow-auto' : ''}`}>
              <div style={zoom ? { width: '170%' } : undefined}>
                <PrescriptionImage order={order} patient={patient} active={active} label={t('approval.imageLabel', { doctor: order.prescriber, n: order.lines.length })} />
              </div>
            </div>
          ) : (
            <div className="space-y-2 p-4">
              <p className="flex items-center gap-2 font-semibold"><Keyboard size={20} aria-hidden /> {t('approval.noImage')}</p>
              <p className="text-sm text-ink-700">{t('approval.noImageBody', { nurse: order.submittedBy, doctor: order.prescriber })}</p>
            </div>
          )}
        </Card>

        <div className="xl:col-span-7 space-y-3">
          <p className="text-sm font-semibold text-ink-700" aria-live="polite">
            {left ? t('approval.leftInOrder', { n: left, total: order.lines.length }) : t('approval.orderDone')}
          </p>
          <ol className="space-y-3">
            {order.lines.map((l, i) => (
              <LineCard key={l.id} order={order} line={l} index={i} patient={patient} active={active === l.id} onActive={setActive} />
            ))}
          </ol>
          {/* Every line decided: offer the next prescription here, where the last click was, instead of jumping away. */}
          {left === 0 && (
            <div className="flex items-center justify-between gap-4 rounded-card border border-success-border bg-success-bg p-4">
              <p className="flex items-center gap-2 font-semibold text-success-text"><CircleCheck size={20} aria-hidden /> {t('approval.orderDone')}</p>
              {nextOrder && (
                <button type="button" onClick={onNext} className="btn-primary">
                  {t('approval.next', { name: PATIENTS.find((p) => p.id === nextOrder.patientId)?.name ?? '' })}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function Approvals() {
  const { orders } = useStore();
  const t = useT();
  const ago = useAgo();
  const [params, setParams] = useSearchParams();
  const { loading, error, retry } = useMockLoad();

  const sorted = [...orders].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  const waiting = sorted.filter((o) => pendingIn(o) > 0);
  const done = sorted.filter((o) => pendingIn(o) === 0);
  const lines = waiting.reduce((n, o) => n + pendingIn(o), 0);
  const selected = orders.find((o) => o.id === params.get('order')) ?? waiting[0];

  const select = (id: string) => setParams({ order: id }, { replace: true });
  // Keep the open prescription in the URL, so finishing its last line does not jump to another one.
  const pinned = params.get('order');
  useEffect(() => {
    if (!pinned && waiting[0]) setParams({ order: waiting[0].id }, { replace: true });
  }, [pinned, waiting, setParams]);
  const nextOrder = waiting.find((o) => o.id !== selected?.id);

  const item = (o: MedOrder) => {
    const p = PATIENTS.find((x) => x.id === o.patientId);
    const n = pendingIn(o);
    const current = o.id === selected?.id;
    return (
      <li key={o.id}>
        <button
          type="button"
          onClick={() => select(o.id)}
          aria-current={current ? 'true' : undefined}
          className={`w-full rounded-control border px-3 py-3 text-left ${current ? 'border-primary-600 bg-primary-50' : 'border-transparent hover:bg-neutral-bg'}`}
        >
          <span className="flex items-center justify-between gap-2">
            <span className="font-semibold">{p?.name}</span>
            <span className="text-sm tabular-nums text-ink-700">{t('common.bed', { n: o.bedId })}</span>
          </span>
          <span className="mt-1 flex items-center justify-between gap-2 text-sm text-ink-700">
            <span className="inline-flex items-center gap-1">
              {o.source === 'photo' ? <Camera size={14} aria-hidden /> : <Keyboard size={14} aria-hidden />}
              <span className="tabular-nums">{t('common.ago', { time: ago(o.submittedAt) })}</span>
            </span>
            {n > 0
              ? <span className="font-semibold text-warning-text tabular-nums">{t('approval.nWaiting', { n })}</span>
              : <span className="inline-flex items-center gap-1 text-success-text"><CircleCheck size={14} aria-hidden /> {t('approval.done')}</span>}
          </span>
        </button>
      </li>
    );
  };

  return (
    <>
      <PageHeader title={t('screen.D21.title')} subtitle={lines ? t('approval.subtitle', { n: lines, orders: waiting.length }) : t('approval.subtitleNone')} />
      {loading ? (
        <div role="status" aria-label={t('state.loading')} className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr] 2xl:grid-cols-[280px_1fr]">
          <Skeleton className="h-64" />
          <Skeleton className="h-96" />
        </div>
      ) : error ? (
        <Card><ErrorState onRetry={retry} /></Card>
      ) : !orders.length ? (
        <Card><EmptyState title={t('approval.empty')} body={t('approval.emptyBody')} /></Card>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[240px_1fr] 2xl:grid-cols-[280px_1fr]">
          <nav aria-label={t('approval.queue')} className="space-y-4 card-soft p-3">
            <div>
              <h2 className="px-1 pb-2 text-sm font-semibold text-ink-700">{t('approval.waitingHeading', { n: waiting.length })}</h2>
              {waiting.length ? <ul className="space-y-1">{waiting.map(item)}</ul> : <p className="px-1 text-sm text-ink-700">{t('approval.allDone')}</p>}
            </div>
            {done.length > 0 && (
              <div className="border-t border-border-subtle pt-3">
                <h2 className="px-1 pb-2 text-sm font-semibold text-ink-700">{t('approval.doneHeading')}</h2>
                <ul className="space-y-1">{done.map(item)}</ul>
              </div>
            )}
          </nav>
          {selected ? (
            <OrderView key={selected.id} order={selected} nextOrder={nextOrder} onNext={() => nextOrder && select(nextOrder.id)} />
          ) : (
            <Card>
              <EmptyState
                title={t('approval.empty')}
                body={t('approval.emptyBody')}
                action={<Link to="/patients?filter=inBed" className="btn-secondary">{t('approval.toPatients')}</Link>}
              />
            </Card>
          )}
        </div>
      )}
    </>
  );
}

