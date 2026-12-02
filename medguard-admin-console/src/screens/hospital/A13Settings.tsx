import { Building2, Lock, Upload } from 'lucide-react';
import { useState } from 'react';
import { Field, TextareaField } from '../../components/Field';
import { FormPage } from '../../components/FormPage';
import { Card, PageHeader } from '../../components/PageHeader';
import { useStore, useT } from '../../state/store';

export function A13Settings() {
  const { activeHospital, dispatch, toast } = useStore();
  const t = useT();

  const [name, setName] = useState(activeHospital.name);
  const [address, setAddress] = useState(activeHospital.address);
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(activeHospital.logoDataUrl);
  const [consentEn, setConsentEn] = useState(activeHospital.consentEn);
  const [consentBn, setConsentBn] = useState(activeHospital.consentBn);
  const [logoErr, setLogoErr] = useState('');
  const [dirty, setDirty] = useState(false);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setLogoErr('File exceeds 2 MB.');
      return;
    }
    setLogoErr('');
    const reader = new FileReader();
    reader.onload = () => {
      setLogoDataUrl(String(reader.result));
      setDirty(true);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setDirty(false);
    dispatch({
      type: 'hospital-settings-save',
      hospital: {
        ...activeHospital,
        name: name.trim(),
        address: address.trim(),
        logoDataUrl,
        consentEn: consentEn.trim(),
        consentBn: consentBn.trim(),
      },
    });
    toast(t('a13.saved'));
  };

  return (
    <div className="max-w-4xl">
      <PageHeader screenId="A13" eyebrow={activeHospital.name} title={t('a13.title')} subtitle={t('a13.subtitle')} />

      <FormPage dirty={dirty} onSave={handleSave}>
        <Card title={t('a13.profileCard')}>
          <div className="space-y-5 p-5">
            <Field
              label={t('a13.hospitalName')}
              name="hospitalName"
              autoComplete="organization"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setDirty(true);
              }}
            />

            <div>
              <span className="block text-sm font-semibold text-ink-900">{t('a13.logo')}</span>
              <p className="mt-0.5 text-sm text-ink-500">{t('a13.logoHelp')}</p>
              <div className="mt-2 flex flex-wrap items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-card border border-border-subtle bg-page">
                  {logoDataUrl ? (
                    <img src={logoDataUrl} alt={`${name} logo`} className="h-full w-full object-contain" />
                  ) : (
                    <Building2 size={28} className="text-primary-600" aria-hidden />
                  )}
                </div>
                <label className="btn-secondary cursor-pointer">
                  <Upload size={16} aria-hidden /> {t('a13.uploadLogo')}
                  <input type="file" accept="image/png,image/jpeg,image/svg+xml" onChange={onFile} className="sr-only" />
                </label>
                {logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setLogoDataUrl(undefined);
                      setDirty(true);
                    }}
                    className="btn-tertiary"
                  >
                    {t('a13.clearLogo')}
                  </button>
                )}
              </div>
              {logoErr && <p role="alert" className="mt-1 text-sm text-danger-text">{logoErr}</p>}
            </div>

            <TextareaField
              label={t('a13.address')}
              name="address"
              autoComplete="street-address"
              rows={3}
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                setDirty(true);
              }}
            />
          </div>
        </Card>

        <Card title={t('a13.consentCard')}>
          <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-2">
            <TextareaField
              label={t('a13.consentEn')}
              rows={5}
              value={consentEn}
              onChange={(e) => {
                setConsentEn(e.target.value);
                setDirty(true);
              }}
            />
            <TextareaField
              label={t('a13.consentBn')}
              lang="bn"
              rows={5}
              value={consentBn}
              onChange={(e) => {
                setConsentBn(e.target.value);
                setDirty(true);
              }}
            />
          </div>
        </Card>

        <Card title={t('a13.retentionCard')}>
          <div className="flex items-start gap-3 bg-primary-50/50 p-5 text-sm text-ink-700">
            <Lock size={20} aria-hidden className="mt-0.5 shrink-0 text-primary-600" />
            <ul className="space-y-1.5">
              <li>{t('a13.retentionLine1')}</li>
              <li>{t('a13.retentionLine2')}</li>
            </ul>
          </div>
        </Card>
      </FormPage>
    </div>
  );
}
