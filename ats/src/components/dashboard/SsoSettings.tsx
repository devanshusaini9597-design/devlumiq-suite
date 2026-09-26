'use client';

import { useEffect, useState } from 'react';
import { Loader2, Shield, Copy, Check, Save } from 'lucide-react';
import { useLocale } from '@/components/providers/LocaleProvider';

export default function SsoSettings() {
  const { t } = useLocale();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [entitled, setEntitled] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const [sp, setSp] = useState<{ entityId: string; acsUrl: string; metadataUrl: string } | null>(null);
  const [form, setForm] = useState({
    enabled: false,
    entryPoint: '',
    issuer: '',
    cert: '',
    emailAttribute: 'email',
    wantAssertionsSigned: true,
    hasCert: false,
  });

  useEffect(() => {
    fetch('/api/settings/sso', { credentials: 'include' })
      .then((r) => r.json())
      .then((json) => {
        setEntitled(!!json.entitled);
        setSp(json.sp || null);
        if (json.config) {
          setForm((f) => ({
            ...f,
            enabled: json.config.enabled,
            entryPoint: json.config.entryPoint || '',
            issuer: json.config.issuer || '',
            emailAttribute: json.config.emailAttribute || 'email',
            wantAssertionsSigned: json.config.wantAssertionsSigned !== false,
            hasCert: !!json.config.hasCert,
          }));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const copy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const save = async () => {
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/settings/sso', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          enabled: form.enabled,
          entryPoint: form.entryPoint,
          issuer: form.issuer,
          cert: form.cert || undefined,
          emailAttribute: form.emailAttribute,
          wantAssertionsSigned: form.wantAssertionsSigned,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || t('settings.sso.saveError'));
        return;
      }
      setMessage(t('settings.sso.saveSuccess'));
      setForm((f) => ({ ...f, hasCert: json.config?.hasCert || f.hasCert, cert: '' }));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 sm:p-8 shadow-[var(--shadow-card)] flex justify-center py-10">
        <Loader2 className="w-5 h-5 animate-spin text-stone-400" />
      </div>
    );
  }

  if (!entitled) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-200 bg-white p-6 sm:p-8 text-center shadow-[var(--shadow-card)]">
        <div className="w-12 h-12 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-center mx-auto mb-3">
          <Shield className="w-6 h-6 text-stone-300" />
        </div>
        <p className="text-sm font-bold text-stone-900">{t('settings.sso.notEntitledTitle')}</p>
        <p className="text-xs text-stone-500 mt-1.5 max-w-md mx-auto leading-relaxed">
          {t('settings.sso.notEntitledDesc')}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-5">
      <div className="flex items-center gap-3 mb-1">
        <div className="p-2.5 rounded-xl bg-stone-100">
          <Shield className="w-4 h-4 text-brand-600" />
        </div>
        <div>
          <h2 className="text-base font-bold text-stone-900">{t('settings.sso.title')}</h2>
          <p className="text-xs text-stone-500 mt-0.5">{t('settings.sso.subtitle')}</p>
        </div>
      </div>

      {sp && (
        <div className="rounded-xl bg-stone-50 border border-stone-200 p-4 space-y-2.5">
          <p className="font-bold text-stone-800 text-sm">{t('settings.sso.spDetails')}</p>
          <p className="text-xs text-stone-500">{t('settings.sso.spDetailsHint')}</p>
          {(
            [
              [t('settings.sso.entityId'), sp.entityId, 'entity'],
              [t('settings.sso.acsUrl'), sp.acsUrl, 'acs'],
              [t('settings.sso.metadata'), sp.metadataUrl, 'meta'],
            ] as const
          ).map(([label, value, key]) => (
            <div key={key} className="flex items-start gap-2">
              <span className="w-24 text-stone-500 flex-shrink-0 pt-1.5 text-xs font-semibold">{label}</span>
              <code className="flex-1 break-all bg-white border border-stone-100 rounded-lg px-2.5 py-1.5 text-xs text-stone-700">
                {value}
              </code>
              <button
                type="button"
                onClick={() => copy(String(value), key)}
                className="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50"
                title={t('settings.copy')}
              >
                {copied === key ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-stone-500" />}
              </button>
            </div>
          ))}
        </div>
      )}

      <label className="flex items-center justify-between py-2.5 px-1 cursor-pointer">
        <span className="text-sm font-medium text-stone-800">{t('settings.sso.enable')}</span>
        <button
          type="button"
          role="switch"
          aria-checked={form.enabled}
          onClick={() => setForm({ ...form, enabled: !form.enabled })}
          className={`relative w-11 h-6 rounded-full transition-colors ${form.enabled ? 'bg-brand-500' : 'bg-stone-200'}`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${
              form.enabled ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </label>

      <div>
        <label className="block text-sm font-semibold text-stone-700 mb-1.5">{t('settings.sso.idpSsoUrl')}</label>
        <input
          value={form.entryPoint}
          onChange={(e) => setForm({ ...form, entryPoint: e.target.value })}
          className="input-ats"
          placeholder="https://idp.example.com/sso/saml"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-stone-700 mb-1.5">{t('settings.sso.idpEntityId')}</label>
        <input
          value={form.issuer}
          onChange={(e) => setForm({ ...form, issuer: e.target.value })}
          className="input-ats"
          placeholder="https://idp.example.com/metadata"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-stone-700 mb-1.5">
          {t('settings.sso.certLabel')} {form.hasCert ? t('settings.sso.certSavedHint') : ''}
        </label>
        <textarea
          value={form.cert}
          onChange={(e) => setForm({ ...form, cert: e.target.value })}
          rows={4}
          className="input-ats font-mono text-xs"
          placeholder={'-----BEGIN CERTIFICATE-----\n...\n-----END CERTIFICATE-----'}
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-stone-700 mb-1.5">{t('settings.sso.emailAttribute')}</label>
        <input
          value={form.emailAttribute}
          onChange={(e) => setForm({ ...form, emailAttribute: e.target.value })}
          className="input-ats"
          placeholder="email"
        />
      </div>

      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-60"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {t('settings.sso.save')}
      </button>
      {message && <p className="text-sm text-emerald-700">{message}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <p className="text-xs text-stone-400 leading-relaxed">
        {t('settings.sso.footerNote')}{' '}
        <code className="bg-stone-100 px-1.5 py-0.5 rounded text-[11px]">/api/auth/sso/login?slug=YOUR_SLUG</code>
      </p>
    </div>
  );
}
