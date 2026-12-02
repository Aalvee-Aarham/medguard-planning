import { useEffect, useState } from 'react';
import { Field, SelectField } from '../../components/Field';
import { FormPage } from '../../components/FormPage';
import { Card, PageHeader } from '../../components/PageHeader';
import type { VitalConfig } from '../../mock/types';
import { useStore, useT } from '../../state/store';

export function A8Vitals() {
  const { activeHospital, wards, vitals, dispatch, toast } = useStore();
  const t = useT();
  const hid = activeHospital.id;
  const hospWards = wards.filter((w) => w.hospitalId === hid);

  const [wardId, setWardId] = useState(hospWards[0]?.id ?? '');
  const [configs, setConfigs] = useState<VitalConfig[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const existing = vitals.filter((v) => v.hospitalId === hid && v.wardId === wardId);
    if (existing.length > 0) {
      setConfigs(structuredClone(existing));
    } else if (wardId) {
      setConfigs([
        { id: `V-${wardId}-1`, hospitalId: hid, wardId, key: 'bp_sys', unit: 'mmHg', enabled: true, min: 90, max: 140 },
        { id: `V-${wardId}-2`, hospitalId: hid, wardId, key: 'bp_dia', unit: 'mmHg', enabled: true, min: 60, max: 90 },
        { id: `V-${wardId}-3`, hospitalId: hid, wardId, key: 'hr', unit: 'bpm', enabled: true, min: 60, max: 100 },
        { id: `V-${wardId}-4`, hospitalId: hid, wardId, key: 'spo2', unit: '%', enabled: true, min: 94, max: 100 },
        { id: `V-${wardId}-5`, hospitalId: hid, wardId, key: 'temp', unit: '°C', enabled: true, min: 36.1, max: 37.5 },
        { id: `V-${wardId}-6`, hospitalId: hid, wardId, key: 'rr', unit: '/min', enabled: false, min: 12, max: 20 },
        { id: `V-${wardId}-7`, hospitalId: hid, wardId, key: 'glucose', unit: 'mmol/L', enabled: false, min: 4.0, max: 7.8 },
      ]);
    } else {
      setConfigs([]);
    }
    setErrors({});
    setDirty(false);
  }, [hid, wardId, vitals]);

  const updateVital = (id: string, patch: Partial<VitalConfig>) => {
    setDirty(true);
    setErrors((e) => ({ ...e, [id]: '' }));
    setConfigs((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErr: Record<string, string> = {};
    for (const c of configs) {
      if (c.enabled && c.min >= c.max) {
        nextErr[c.id] = t('a8.rangeErr');
      }
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    setDirty(false);
    dispatch({ type: 'vitals-save', hospitalId: hid, wardId, configs });
    toast(t('a8.saved'));
  };

  return (
    <div className="max-w-4xl">
      <PageHeader screenId="A8" eyebrow={activeHospital.name} title={t('a8.title')} subtitle={t('a8.subtitle')} />

      <div className="mb-6 max-w-xs">
        <SelectField label={t('a8.wardSelect')} value={wardId} onChange={(e) => setWardId(e.target.value)}>
          {hospWards.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </SelectField>
      </div>

      <FormPage dirty={dirty} onSave={handleSave}>
        <Card>
          <div className="divide-y divide-border-subtle">
            {configs.map((v) => (
              <div key={v.id} className="grid grid-cols-1 items-start gap-4 p-5 md:grid-cols-12">
                <label className="flex cursor-pointer items-center gap-3 pt-2 md:col-span-5">
                  <input
                    type="checkbox"
                    checked={v.enabled}
                    onChange={(e) => updateVital(v.id, { enabled: e.target.checked })}
                    className="h-5 w-5 accent-primary-600"
                  />
                  <span className="font-semibold text-ink-900">{t(`a8.vital.${v.key}`)}</span>
                </label>
                <div className="md:col-span-3">
                  <Field
                    label={t('a8.min')}
                    type="number"
                    step="0.1"
                    disabled={!v.enabled}
                    suffix={v.unit}
                    error={errors[v.id]}
                    value={v.min}
                    onChange={(e) => updateVital(v.id, { min: Number(e.target.value) })}
                    className="tabular-nums"
                  />
                </div>
                <div className="md:col-span-3">
                  <Field
                    label={t('a8.max')}
                    type="number"
                    step="0.1"
                    disabled={!v.enabled}
                    suffix={v.unit}
                    value={v.max}
                    onChange={(e) => updateVital(v.id, { max: Number(e.target.value) })}
                    className="tabular-nums"
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </FormPage>
    </div>
  );
}
