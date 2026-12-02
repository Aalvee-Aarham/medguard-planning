import { useState } from 'react';
import { Field } from '../../components/Field';
import { FormPage } from '../../components/FormPage';
import { Card, PageHeader } from '../../components/PageHeader';
import type { ShiftRule } from '../../mock/types';
import { useStore, useT } from '../../state/store';

export function A7ShiftRules() {
  const { activeHospital, wards, shiftRules, dispatch, toast } = useStore();
  const t = useT();
  const hid = activeHospital.id;
  const hospWards = wards.filter((w) => w.hospitalId === hid);

  const initial: ShiftRule = shiftRules.find((r) => r.hospitalId === hid) ?? {
    hospitalId: hid,
    shifts: [
      { id: 'SH-1', key: 'morning', start: '08:00', end: '14:00' },
      { id: 'SH-2', key: 'evening', start: '14:00', end: '20:00' },
      { id: 'SH-3', key: 'night', start: '20:00', end: '08:00' },
    ],
    ratios: hospWards.map((w) => ({ wardId: w.id, nurses: 1, patients: 6 })),
    minRestHours: 11,
  };

  const [rule, setRule] = useState<ShiftRule>(() => structuredClone(initial));
  const [dirty, setDirty] = useState(false);

  const updateSlot = (idx: number, field: 'start' | 'end', val: string) => {
    setDirty(true);
    setRule((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s, i) => (i === idx ? { ...s, [field]: val } : s)),
    }));
  };

  const updateRatio = (wardId: string, patients: number) => {
    setDirty(true);
    setRule((prev) => {
      const exists = prev.ratios.some((r) => r.wardId === wardId);
      const next = exists
        ? prev.ratios.map((r) => (r.wardId === wardId ? { ...r, patients } : r))
        : [...prev.ratios, { wardId, nurses: 1, patients }];
      return { ...prev, ratios: next };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setDirty(false);
    dispatch({ type: 'shift-rules-save', rule });
    toast(t('a7.saved'));
  };

  return (
    <div className="max-w-4xl">
      <PageHeader screenId="A7" eyebrow={activeHospital.name} title={t('a7.title')} subtitle={t('a7.subtitle')} />

      <FormPage
        dirty={dirty}
        onSave={handleSave}
        onReset={() => {
          setRule(structuredClone(initial));
          setDirty(false);
        }}
      >
        <Card title={t('a7.patternCard')}>
          <div className="divide-y divide-border-subtle">
            {rule.shifts.map((s, idx) => (
              <div key={s.id} className="grid grid-cols-1 items-end gap-4 p-5 sm:grid-cols-3">
                <div className="font-semibold text-ink-900">{t(`a7.shift.${s.key}`)}</div>
                <Field
                  label={t('a7.start')}
                  type="time"
                  value={s.start}
                  onChange={(e) => updateSlot(idx, 'start', e.target.value)}
                  className="tabular-nums"
                />
                <Field
                  label={t('a7.end')}
                  type="time"
                  value={s.end}
                  onChange={(e) => updateSlot(idx, 'end', e.target.value)}
                  className="tabular-nums"
                />
              </div>
            ))}
          </div>
        </Card>

        <Card title={t('a7.ratioCard')}>
          <div className="space-y-4 p-5">
            <p className="text-sm text-ink-700">{t('a7.ratioHelp')}</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {hospWards.map((w) => {
                const ratio = rule.ratios.find((r) => r.wardId === w.id)?.patients ?? 6;
                return (
                  <div key={w.id} className="rounded-control border border-border-subtle p-4">
                    <Field
                      label={`${w.name} · ${t('a7.patientsPerNurse')}`}
                      type="number"
                      min={1}
                      max={30}
                      prefix="1 :"
                      value={ratio}
                      onChange={(e) => updateRatio(w.id, Math.max(1, Number(e.target.value) || 1))}
                      className="tabular-nums"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        <Card title={t('a7.restCard')}>
          <div className="max-w-sm p-5">
            <Field
              label={t('a7.minRest')}
              type="number"
              min={4}
              max={24}
              suffix="h"
              value={rule.minRestHours}
              onChange={(e) => {
                setDirty(true);
                setRule((prev) => ({ ...prev, minRestHours: Math.max(4, Number(e.target.value) || 4) }));
              }}
              className="tabular-nums"
            />
          </div>
        </Card>
      </FormPage>
    </div>
  );
}
