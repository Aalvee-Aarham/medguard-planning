import { AlertCircle, Info, UserMinus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Field, SelectField } from '../../components/Field';
import { FormPage } from '../../components/FormPage';
import { Card, PageHeader } from '../../components/PageHeader';
import { ReasonDialog } from '../../components/ReasonDialog';
import { normaliseIdentifier } from '../../mock/auth';
import type { DoctorTier, Staff, StaffRole } from '../../mock/types';
import { useStore, useT } from '../../state/store';

export function A4StaffForm() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const { activeHospital, staff, wards, dispatch, toast } = useStore();
  const t = useT();

  const existing = !isNew ? staff.find((s) => s.id === id) : undefined;
  const hospWards = wards.filter((w) => w.hospitalId === activeHospital.id);

  const [name, setName] = useState(existing?.name ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [role, setRole] = useState<StaffRole>(existing?.role ?? 'nurse');
  const [doctorTier, setDoctorTier] = useState<DoctorTier>(existing?.doctorTier ?? 'mo');
  const [isSenior, setIsSenior] = useState(existing?.isSenior ?? false);
  const [selectedWards, setSelectedWards] = useState<string[]>(existing?.wards ?? (hospWards[0] ? [hospWards[0].id] : []));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  const toggleWard = (wid: string) => {
    setDirty(true);
    setErrors((e) => ({ ...e, wards: '' }));
    setSelectedWards((prev) => (prev.includes(wid) ? prev.filter((x) => x !== wid) : [...prev, wid]));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = t('a4.nameErr');
    const cleanPhone = normaliseIdentifier(phone);
    if (!/^01\d{9}$/.test(cleanPhone)) next.phone = t('a4.phoneErr');
    if (selectedWards.length === 0) next.wards = t('a4.wardsErr');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const cleanPhone = normaliseIdentifier(phone);
    const nextStaff: Staff = {
      id: existing?.id ?? `ST-${Date.now()}`,
      hospitalId: activeHospital.id,
      name: name.trim(),
      phone: cleanPhone,
      email: email.trim() || undefined,
      role,
      doctorTier: role === 'doctor' ? doctorTier : undefined,
      isSenior: role === 'nurse' ? isSenior : undefined,
      wards: selectedWards,
      status: existing?.status ?? 'invited',
      invitedAt: isNew ? new Date().toISOString() : existing?.invitedAt,
    };
    setDirty(false);
    dispatch({ type: 'staff-save', staff: nextStaff, isNew });
    toast(t(isNew ? 'a4.invitedToast' : 'a4.updatedToast', { name: nextStaff.name }));
    window.setTimeout(() => navigate('/hospital/staff'), 0);
  };

  return (
    <div className="max-w-3xl">
      <PageHeader
        screenId="A4"
        eyebrow={activeHospital.name}
        title={isNew ? t('a4.titleNew') : t('a4.titleEdit')}
        subtitle={t('a4.subtitle')}
        back={{ to: '/hospital/staff', label: t('a4.back') }}
      />

      <FormPage
        dirty={dirty}
        saveLabel={isNew ? t('a4.sendInvite') : t('form.save')}
        onSave={handleSave}
        extraAction={
          existing && existing.status !== 'deactivated' ? (
            <button
              type="button"
              onClick={() => setDeactivateOpen(true)}
              className="btn-danger"
            >
              <UserMinus size={16} aria-hidden /> {t('a3.deactivate')}
            </button>
          ) : undefined
        }
      >
        <Card title={t('a4.sectionIdentity')}>
          <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field
                label={t('a4.name')}
                error={errors.name}
                name="name"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setDirty(true);
                  setErrors((er) => ({ ...er, name: '' }));
                }}
              />
            </div>
            <Field
              label={t('a4.phone')}
              help={t('a4.phoneHelp')}
              error={errors.phone}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              prefix="+88"
              required
              className="tabular-nums"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setDirty(true);
                setErrors((er) => ({ ...er, phone: '' }));
              }}
            />
            <Field
              label={t('a4.email')}
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setDirty(true);
              }}
            />
          </div>
        </Card>

        <Card title={t('a4.sectionRole')}>
          <div className="space-y-5 p-5">
            <SelectField
              label={t('a4.role')}
              name="role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value as StaffRole);
                setDirty(true);
              }}
            >
              <option value="nurse">{t('role.nurse')}</option>
              <option value="doctor">{t('role.doctor')}</option>
              <option value="ward_manager">{t('role.ward_manager')}</option>
              <option value="admission_desk">{t('role.admission_desk')}</option>
            </SelectField>

            {role === 'doctor' && (
              <div className="space-y-3">
                <SelectField
                  label={t('a4.doctorTier')}
                  name="doctorTier"
                  value={doctorTier}
                  onChange={(e) => {
                    setDoctorTier(e.target.value as DoctorTier);
                    setDirty(true);
                  }}
                >
                  <option value="consultant">{t('tier.consultant')}</option>
                  <option value="mo">{t('tier.mo')}</option>
                  <option value="intern">{t('tier.intern')}</option>
                </SelectField>
                {doctorTier === 'intern' && (
                  <p className="flex items-center gap-2 rounded-control border border-primary-100 bg-primary-50 px-3 py-2 text-sm text-primary-700">
                    <Info size={16} aria-hidden className="shrink-0" /> {t('a4.internNote')}
                  </p>
                )}
              </div>
            )}

            {role === 'nurse' && (
              <label className="flex cursor-pointer items-start gap-3 rounded-control border border-border-subtle p-4 hover:bg-page">
                <input
                  type="checkbox"
                  checked={isSenior}
                  onChange={(e) => {
                    setIsSenior(e.target.checked);
                    setDirty(true);
                  }}
                  className="mt-1 h-5 w-5 accent-primary-600"
                />
                <span>
                  <span className="block font-semibold text-ink-900">{t('a4.seniorFlag')}</span>
                  <span className="block text-sm text-ink-500">{t('a4.seniorHelp')}</span>
                </span>
              </label>
            )}
          </div>
        </Card>

        <Card title={t('a4.sectionWards')}>
          <fieldset className="p-5">
            <legend className="sr-only">{t('a4.sectionWards')}</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {hospWards.map((w) => (
                <label
                  key={w.id}
                  className="flex h-12 cursor-pointer items-center gap-3 rounded-control border border-border-subtle px-4 hover:bg-page"
                >
                  <input
                    type="checkbox"
                    checked={selectedWards.includes(w.id)}
                    onChange={() => toggleWard(w.id)}
                    className="h-5 w-5 accent-primary-600"
                  />
                  <span className="font-semibold text-ink-900">{w.name}</span>
                </label>
              ))}
            </div>
            {errors.wards && (
              <p role="alert" className="mt-2 flex items-center gap-1 text-sm text-danger-text">
                <AlertCircle size={16} aria-hidden /> {errors.wards}
              </p>
            )}
          </fieldset>
        </Card>
      </FormPage>

      <ReasonDialog
        open={deactivateOpen}
        title={t('a5.title', { name: existing?.name ?? '' })}
        body={t('a5.body')}
        actionLabel={t('a5.action')}
        destructive
        onCancel={() => setDeactivateOpen(false)}
        onConfirm={(reason) => {
          if (!existing) return;
          setDeactivateOpen(false);
          setDirty(false);
          dispatch({ type: 'staff-deactivate', id: existing.id, reason });
          toast(t('a5.doneToast', { name: existing.name }));
          navigate('/hospital/staff');
        }}
      />
    </div>
  );
}
