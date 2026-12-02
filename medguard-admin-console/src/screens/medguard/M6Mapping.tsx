import { CheckCircle2, Play, Plus, Trash2, XCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SelectField } from '../../components/Field';
import { FormPage } from '../../components/FormPage';
import { Card, PageHeader } from '../../components/PageHeader';
import { StatusChip } from '../../components/StatusChip';
import type { BedZone } from '../../mock/types';
import { useStore, useT } from '../../state/store';

const VIEW_W = 800;
const VIEW_H = 450;

export function M6Mapping() {
  const { camId } = useParams();
  const navigate = useNavigate();
  const { cameras, wards, rooms, beds, bedZones, dispatch, toast } = useStore();
  const t = useT();

  const camera = cameras.find((c) => c.id === camId) ?? cameras[0];
  const activeCamId = camera?.id ?? '';
  const ward = wards.find((w) => w.id === camera?.wardId);
  const room = rooms.find((r) => r.id === camera?.roomId);
  const roomBeds = beds.filter((b) => b.hospitalId === camera?.hospitalId && b.wardId === camera?.wardId);

  const [zones, setZones] = useState<BedZone[]>([]);
  const [dirty, setDirty] = useState(false);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; reasonKey: string }> | null>(null);
  const [draft, setDraft] = useState<{ startX: number; startY: number; x: number; y: number; w: number; h: number } | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    setZones(structuredClone(bedZones.filter((z) => z.camId === activeCamId)));
    setDirty(false);
    setTestResults(null);
  }, [activeCamId, bedZones]);

  const toSvgPoint = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const x = Math.max(0, Math.min(VIEW_W, ((clientX - rect.left) / rect.width) * VIEW_W));
    const y = Math.max(0, Math.min(VIEW_H, ((clientY - rect.top) / rect.height) * VIEW_H));
    return { x: Math.round(x), y: Math.round(y) };
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toSvgPoint(e.clientX, e.clientY);
    setDraft({ startX: pt.x, startY: pt.y, x: pt.x, y: pt.y, w: 0, h: 0 });
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draft) return;
    const pt = toSvgPoint(e.clientX, e.clientY);
    const x = Math.min(draft.startX, pt.x);
    const y = Math.min(draft.startY, pt.y);
    const w = Math.abs(pt.x - draft.startX);
    const h = Math.abs(pt.y - draft.startY);
    setDraft({ ...draft, x, y, w, h });
  };

  const finishDraw = () => {
    if (!draft) return;
    if (draft.w >= 24 && draft.h >= 24) {
      const next: BedZone = {
        id: `Z-${Date.now()}`,
        camId: activeCamId,
        bedId: '',
        x: draft.x,
        y: draft.y,
        w: draft.w,
        h: draft.h,
      };
      setZones((prev) => [...prev, next]);
      setDirty(true);
      setTestResults(null);
    }
    setDraft(null);
  };

  const addKeyboardZone = () => {
    const offset = (zones.length % 4) * 35;
    const next: BedZone = {
      id: `Z-${Date.now()}`,
      camId: activeCamId,
      bedId: '',
      x: 100 + offset,
      y: 120 + (offset % 70),
      w: 170,
      h: 190,
    };
    setZones((prev) => [...prev, next]);
    setDirty(true);
    setTestResults(null);
  };

  const runTestDetection = () => {
    const results: Record<string, { ok: boolean; reasonKey: string }> = {};
    for (const z of zones) {
      if (!z.bedId) {
        results[z.id] = { ok: false, reasonKey: 'm6.testFailUnlinked' };
      } else if (z.w < 60 || z.h < 60) {
        results[z.id] = { ok: false, reasonKey: 'm6.testFailSize' };
      } else {
        results[z.id] = { ok: true, reasonKey: 'm6.testPass' };
      }
    }
    setTestResults(results);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setDirty(false);
    dispatch({ type: 'zones-save', camId: activeCamId, zones });
    toast(t('m6.savedToast', { cam: camera?.id ?? '' }));
  };

  const bedLabel = (bedId: string) => roomBeds.find((b) => b.id === bedId)?.label ?? '';

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="M6"
        eyebrow={`${camera?.id ?? ''} · ${ward?.name ?? ''} · ${room?.name ?? ''}`}
        title={t('m6.title')}
        subtitle={t('m6.subtitle')}
        back={{ to: `/medguard/hospitals/${camera?.hospitalId ?? 'H-1'}/cameras`, label: t('m6.backCameras') }}
        actions={camera && <StatusChip status={camera.online ? 'online' : 'offline'} />}
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="w-72">
          <SelectField
            label={t('m6.selectCamera')}
            value={activeCamId}
            onChange={(e) => navigate(`/medguard/cameras/${e.target.value}/mapping`)}
          >
            {cameras.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </SelectField>
        </div>
        <button type="button" onClick={addKeyboardZone} className="btn-secondary">
          <Plus size={16} aria-hidden /> {t('m6.addBoxKeyboard')}
        </button>
      </div>

      <FormPage dirty={dirty} saveLabel={t('m6.saveMapping')} onSave={handleSave}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="overflow-hidden lg:col-span-8">
            <div className="border-b border-border-subtle px-4 py-3 text-sm text-ink-700">{t('m6.drawHelp')}</div>
            <div className="relative bg-ink-900/5 p-4">
              {/* Plain <svg> over a clean architectural room floor/camera view (PLAN.md §2) */}
              <svg
                ref={svgRef}
                viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={finishDraw}
                onPointerCancel={() => setDraft(null)}
                className="w-full cursor-crosshair touch-none rounded-control border border-border-input bg-[#E9EFF7] select-none"
                aria-label="Camera bed-zone drawing canvas"
              >
                {/* Simulated room floor & 3 clinical bed silhouettes (purely geometric, no baked text) */}
                <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="#EEF3FA" />
                <line x1="0" y1="82" x2={VIEW_W} y2="82" stroke="#C7D5E8" strokeWidth="2" />
                {[85, 315, 545].map((bx, i) => (
                  <g key={i}>
                    <rect x={bx} y="135" width="170" height="180" rx="10" fill="#FFFFFF" stroke="#B6C6DC" strokeWidth="2" />
                    <rect x={bx + 18} y="148" width="134" height="36" rx="6" fill="#D6E6FB" />
                    <rect x={bx + 18} y="196" width="134" height="102" rx="6" fill="#F5F8FC" />
                  </g>
                ))}

                {zones.map((z, idx) => {
                  const res = testResults?.[z.id];
                  const stroke = res ? (res.ok ? '#067647' : '#B42318') : '#1D5FBF';
                  const fill = res
                    ? res.ok
                      ? 'rgba(6, 118, 71, 0.14)'
                      : 'rgba(180, 35, 24, 0.14)'
                    : 'rgba(29, 95, 191, 0.14)';
                  const label = bedLabel(z.bedId) || t('m6.boxLabel', { n: idx + 1 });
                  return (
                    <g key={z.id}>
                      <rect x={z.x} y={z.y} width={z.w} height={z.h} rx="6" fill={fill} stroke={stroke} strokeWidth="2.5" />
                      <rect x={z.x} y={Math.max(0, z.y - 24)} width="128" height="24" rx="4" fill={stroke} />
                      <text x={z.x + 8} y={Math.max(16, z.y - 7)} fill="#FFFFFF" fontSize="13" fontWeight="600">
                        {label}
                      </text>
                    </g>
                  );
                })}

                {draft && (
                  <rect
                    x={draft.x}
                    y={draft.y}
                    width={draft.w}
                    height={draft.h}
                    rx="6"
                    fill="rgba(29, 95, 191, 0.18)"
                    stroke="#1D5FBF"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />
                )}
              </svg>
            </div>
          </Card>

          <Card
            title={t('m6.zonesPanel')}
            className="lg:col-span-4"
            action={
              <button type="button" onClick={runTestDetection} disabled={zones.length === 0} className="btn-secondary h-9 px-3 text-xs">
                <Play size={14} aria-hidden /> {t('m6.runTest')}
              </button>
            }
          >
            <div className="space-y-4 p-4">
              {zones.length === 0 ? (
                <p className="text-sm text-ink-500">{t('m6.noZones')}</p>
              ) : (
                zones.map((z, idx) => {
                  const res = testResults?.[z.id];
                  return (
                    <div key={z.id} className="rounded-control border border-border-subtle bg-page p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-ink-900">{t('m6.boxLabel', { n: idx + 1 })}</span>
                        <div className="flex items-center gap-2">
                          {res && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                                res.ok ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'
                              }`}
                            >
                              {res.ok ? <CheckCircle2 size={13} aria-hidden /> : <XCircle size={13} aria-hidden />}
                              {res.ok ? '✓' : '✕'}
                            </span>
                          )}
                          <button
                            type="button"
                            aria-label={`${t('m6.deleteZone')} ${idx + 1}`}
                            onClick={() => {
                              setZones((prev) => prev.filter((item) => item.id !== z.id));
                              setDirty(true);
                              setTestResults(null);
                            }}
                            className="btn-icon h-8 w-8 text-danger-text hover:bg-danger-bg"
                          >
                            <Trash2 size={15} aria-hidden />
                          </button>
                        </div>
                      </div>

                      <div className="mt-2">
                        <select
                          aria-label={`${t('m6.boxLabel', { n: idx + 1 })} ${t('m6.linkBed')}`}
                          value={z.bedId}
                          onChange={(e) => {
                            const bedId = e.target.value;
                            setZones((prev) => prev.map((item) => (item.id === z.id ? { ...item, bedId } : item)));
                            setDirty(true);
                            setTestResults(null);
                          }}
                          className="input h-10 w-full bg-surface text-sm"
                        >
                          <option value="">{t('m6.unassigned')}</option>
                          {roomBeds.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.label} ({t(`bedType.${b.type}`)})
                            </option>
                          ))}
                        </select>
                      </div>

                      {res && (
                        <p className={`mt-1.5 text-xs font-semibold ${res.ok ? 'text-success-text' : 'text-danger-text'}`}>
                          {res.ok ? '✓' : '✕'} {t(res.reasonKey)}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      </FormPage>
    </div>
  );
}
