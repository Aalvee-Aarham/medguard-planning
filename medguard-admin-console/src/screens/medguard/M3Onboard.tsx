import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Field, TextareaField } from '../../components/Field';
import { Card, PageHeader } from '../../components/PageHeader';
import { normaliseIdentifier } from '../../mock/auth';
import type { Hospital, Invoice, PlanId, Staff } from '../../mock/types';
import { useStore, useT } from '../../state/store';
import { formatBdt } from '../../utils/format';

export function M3Onboard() {
  const { plans, dispatch, toast } = useStore();
  const t = useT();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [createdHospital, setCreatedHospital] = useState<Hospital | null>(null);

  const [hospName, setHospName] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [address, setAddress] = useState('');
  const [hospPhone, setHospPhone] = useState('');

  const [plan, setPlan] = useState<PlanId>('standard');

  const [adminName, setAdminName] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminEmail, setAdminEmail] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);

  const goStep = (next: 1 | 2 | 3 | 4) => {
    setErrors({});
    setStep(next);
    window.setTimeout(() => stepHeadingRef.current?.focus(), 0);
  };

  const nextFrom1 = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (hospName.trim().length < 3) err.hospName = 'Enter the hospital name.';
    if (city.trim().length < 2) err.city = 'Enter the city.';
    if (!/^01\d{9}$/.test(normaliseIdentifier(hospPhone))) err.hospPhone = t('a4.phoneErr');
    setErrors(err);
    if (Object.keys(err).length === 0) goStep(2);
  };

  const submitAll = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (adminName.trim().length < 2) err.adminName = t('a4.nameErr');
    const cleanAdminPhone = normaliseIdentifier(adminPhone);
    if (!/^01\d{9}$/.test(cleanAdminPhone)) err.adminPhone = t('a4.phoneErr');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail.trim())) err.adminEmail = 'Enter a valid email address.';
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    const hid = `H-${Date.now().toString().slice(-4)}`;
    const selectedPlan = plans.find((p) => p.id === plan) ?? plans[1];
    const hospital: Hospital = {
      id: hid,
      name: hospName.trim(),
      city: city.trim(),
      address: address.trim() || `${city.trim()}, Bangladesh`,
      phone: normaliseIdentifier(hospPhone),
      plan,
      status: 'onboarding',
      health: 'healthy',
      renewalDate: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
      consentEn: `I consent to ${hospName.trim()} and MedGuard AI recording inpatient safety and clinical records.`,
      consentBn: `আমি ${hospName.trim()} ও মেডগার্ড এআই-কে আমার ভর্তি সংক্রান্ত তথ্য সংরক্ষণের সম্মতি দিচ্ছি।`,
    };
    const admin: Staff = {
      id: `ST-${Date.now()}`,
      hospitalId: hid,
      name: adminName.trim(),
      phone: cleanAdminPhone,
      email: adminEmail.trim(),
      role: 'ward_manager',
      wards: [],
      status: 'invited',
      invitedAt: new Date().toISOString(),
    };
    const invoice: Invoice = {
      id: `INV-${Date.now().toString().slice(-6)}`,
      hospitalId: hid,
      plan,
      period: 'Dec 2026',
      amountBdt: selectedPlan.monthlyBdt,
      dueDate: new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10),
      status: 'due',
    };

    dispatch({ type: 'onboard-hospital', hospital, admin, invoice });
    setCreatedHospital(hospital);
    toast(t('m3.doneTitle', { name: hospital.name }));
    goStep(4);
  };

  const steps = [
    { n: 1, label: t('m3.step1') },
    { n: 2, label: t('m3.step2') },
    { n: 3, label: t('m3.step3') },
    { n: 4, label: t('m3.step4') },
  ] as const;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader screenId="M3" eyebrow={t('area.medguard')} title={t('m3.title')} subtitle={t('m3.subtitle')} />

      <nav aria-label="Progress">
        <ol className="grid grid-cols-4 gap-2">
          {steps.map((s) => {
            const current = s.n === step;
            const done = s.n < step;
            return (
              <li
                key={s.n}
                aria-current={current ? 'step' : undefined}
                className={`rounded-control border px-3 py-2.5 text-xs font-semibold ${
                  current
                    ? 'border-primary-600 bg-primary-50 text-primary-700'
                    : done
                      ? 'border-success-border bg-success-bg text-success-text'
                      : 'border-border-subtle bg-surface text-ink-500'
                }`}
              >
                {s.label}
              </li>
            );
          })}
        </ol>
      </nav>

      {step === 1 && (
        <Card>
          <form onSubmit={nextFrom1} noValidate className="space-y-5 p-6">
            <h2 ref={stepHeadingRef} tabIndex={-1} className="text-lg font-semibold focus:outline-none">
              {t('m3.step1')}
            </h2>
            <Field
              label={t('m3.hospitalName')}
              error={errors.hospName}
              required
              value={hospName}
              onChange={(e) => setHospName(e.target.value)}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={t('m3.city')} error={errors.city} required value={city} onChange={(e) => setCity(e.target.value)} />
              <Field
                label={t('m3.phone')}
                error={errors.hospPhone}
                prefix="+88"
                type="tel"
                required
                className="tabular-nums"
                value={hospPhone}
                onChange={(e) => setHospPhone(e.target.value)}
              />
            </div>
            <TextareaField label={t('m3.address')} rows={3} value={address} onChange={(e) => setAddress(e.target.value)} />
            <div className="flex justify-end">
              <button type="submit" className="btn-primary">
                {t('m3.next')} <ArrowRight size={16} aria-hidden />
              </button>
            </div>
          </form>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              goStep(3);
            }}
            className="space-y-5 p-6"
          >
            <h2 ref={stepHeadingRef} tabIndex={-1} className="text-lg font-semibold focus:outline-none">
              {t('m3.step2')}
            </h2>
            <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <legend className="sr-only">{t('m3.step2')}</legend>
              {plans.map((p) => (
                <label
                  key={p.id}
                  className={`flex cursor-pointer flex-col rounded-card border p-4 transition-colors ${
                    plan === p.id ? 'border-2 border-primary-600 bg-primary-50/50' : 'border-border-subtle bg-surface hover:bg-page'
                  }`}
                >
                  <input
                    type="radio"
                    name="plan"
                    checked={plan === p.id}
                    onChange={() => setPlan(p.id)}
                    className="sr-only"
                  />
                  <span className="font-semibold text-ink-900">{t(`plan.${p.id}`)}</span>
                  <span className="mt-2 text-xl font-bold tabular-nums text-primary-700">{formatBdt(p.monthlyBdt)}</span>
                  <span className="mt-2 text-xs text-ink-700">{t('m8.maxWards', { n: p.maxWards })}</span>
                  <span className="text-xs text-ink-700">{t('m8.maxBeds', { n: p.maxBeds })}</span>
                </label>
              ))}
            </fieldset>
            <div className="flex justify-between">
              <button type="button" onClick={() => goStep(1)} className="btn-secondary">
                <ArrowLeft size={16} aria-hidden /> {t('m3.prev')}
              </button>
              <button type="submit" className="btn-primary">
                {t('m3.next')} <ArrowRight size={16} aria-hidden />
              </button>
            </div>
          </form>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <form onSubmit={submitAll} noValidate className="space-y-5 p-6">
            <h2 ref={stepHeadingRef} tabIndex={-1} className="text-lg font-semibold focus:outline-none">
              {t('m3.step3')}
            </h2>
            <Field label={t('m3.adminName')} error={errors.adminName} required value={adminName} onChange={(e) => setAdminName(e.target.value)} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label={t('m3.adminPhone')}
                error={errors.adminPhone}
                prefix="+88"
                type="tel"
                required
                className="tabular-nums"
                value={adminPhone}
                onChange={(e) => setAdminPhone(e.target.value)}
              />
              <Field
                label={t('m3.adminEmail')}
                error={errors.adminEmail}
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
              />
            </div>
            <div className="flex justify-between">
              <button type="button" onClick={() => goStep(2)} className="btn-secondary">
                <ArrowLeft size={16} aria-hidden /> {t('m3.prev')}
              </button>
              <button type="submit" className="btn-primary">
                {t('m3.create')}
              </button>
            </div>
          </form>
        </Card>
      )}

      {step === 4 && createdHospital && (
        <Card>
          <div className="space-y-5 p-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-bg text-success-text">
              <CheckCircle2 size={28} aria-hidden />
            </span>
            <h2 ref={stepHeadingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
              {t('m3.doneTitle', { name: createdHospital.name })}
            </h2>
            <p className="mx-auto max-w-md text-ink-700">
              {t('m3.doneBody', { admin: adminName, phone: normaliseIdentifier(adminPhone) })}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link to={`/medguard/hospitals/${createdHospital.id}/structure`} className="btn-primary">
                {t('m3.goStructure')}
              </Link>
              <Link to={`/medguard/hospitals/${createdHospital.id}/cameras`} className="btn-secondary">
                {t('m3.goCameras')}
              </Link>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
