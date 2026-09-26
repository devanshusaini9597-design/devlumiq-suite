'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Loader2, Key, Trash2, Save, AlertTriangle, CheckCircle2, Eye, EyeOff, Shield,
} from 'lucide-react';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useLocale } from '@/components/providers/LocaleProvider';

interface KeyRecord {
  id: string;
  provider: string;
  maskedKey: string;
  isActive: boolean;
  updatedAt: string;
}

const PROVIDER_IDS = ['openai', 'twilio', 'smtp', 'sendgrid', 'judge0', 'vapid', 'recall', 'ses'] as const;

export default function ApiKeyManager() {
  const { t } = useLocale();
  const [keys, setKeys] = useState<KeyRecord[]>([]);
  const [providers, setProviders] = useState<string[]>([]);
  const [hints, setHints] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteProvider, setDeleteProvider] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loadError, setLoadError] = useState('');

  const providerMeta = useMemo(() => {
    const meta: Record<string, { label: string; description: string }> = {};
    for (const id of PROVIDER_IDS) {
      meta[id] = {
        label: id === 'vapid' ? t('settings.apiKeys.providerLabel.vapid') : id === 'openai' ? 'OpenAI' : id === 'twilio' ? 'Twilio' : id === 'smtp' ? 'SMTP' : id === 'sendgrid' ? 'SendGrid' : id === 'judge0' ? 'Judge0' : id === 'recall' ? 'Recall.ai' : id === 'ses' ? 'Amazon SES' : id,
        description: t(`settings.apiKeys.provider.${id}`),
      };
    }
    return meta;
  }, [t]);

  const prettyProvider = (id: string) =>
    providerMeta[id]?.label || id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  const fetchKeys = async () => {
    setLoadError('');
    try {
      const res = await fetch('/api/settings/api-keys', { credentials: 'include' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoadError(json.error || t('settings.apiKeys.loadError'));
        return;
      }
      setKeys(json.keys || []);
      setProviders(json.providers || []);
      setHints(json.hints || {});
    } catch {
      setLoadError(t('settings.apiKeys.networkError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchKeys();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const usedProviders = useMemo(() => new Set(keys.map((k) => k.provider)), [keys]);
  const availableProviders = providers.filter((p) => !usedProviders.has(p));

  const providerOptions = useMemo(
    () =>
      availableProviders.map((p) => ({
        value: p,
        label: prettyProvider(p),
        description: providerMeta[p]?.description,
        icon: <Key className="w-3.5 h-3.5" />,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [availableProviders, providerMeta],
  );

  const handleSave = async () => {
    setError('');
    setSuccess('');
    if (!selectedProvider) {
      setError(t('settings.apiKeys.selectProviderError'));
      return;
    }
    if (!apiKeyInput || apiKeyInput.length < 8) {
      setError(t('settings.apiKeys.invalidKeyError'));
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/settings/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ provider: selectedProvider, apiKey: apiKeyInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || t('settings.apiKeys.saveFailed'));
        return;
      }
      setSuccess(t('settings.apiKeys.saved', { provider: prettyProvider(selectedProvider) }));
      setApiKeyInput('');
      setSelectedProvider('');
      setShowKey(false);
      await fetchKeys();
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteProvider) return;
    setDeleting(true);
    try {
      const res = await fetch('/api/settings/api-keys', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ provider: deleteProvider }),
      });
      if (res.ok) await fetchKeys();
      else {
        const json = await res.json().catch(() => ({}));
        setError(json.error || t('settings.apiKeys.removeFailed'));
      }
    } finally {
      setDeleting(false);
      setDeleteProvider(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-32 gap-2 text-sm text-stone-500">
        <Loader2 className="w-5 h-5 animate-spin text-stone-400" />
        {t('settings.apiKeys.loading')}
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
        <span>{loadError}</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-stone-200 bg-stone-50/80 px-4 py-3 flex items-start gap-3">
        <div className="p-2 rounded-lg bg-white border border-stone-200">
          <Shield className="w-4 h-4 text-brand-600" />
        </div>
        <div>
          <p className="text-sm font-semibold text-stone-800">{t('settings.apiKeys.vaultTitle')}</p>
          <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">
            {t('settings.apiKeys.vaultDesc')}
          </p>
        </div>
      </div>

      {keys.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-stone-900">{t('settings.apiKeys.storedTitle')}</h3>
          {keys.map((k) => (
            <div
              key={k.id}
              className="flex items-center justify-between gap-3 p-4 rounded-xl bg-white border border-stone-200 shadow-sm"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center flex-shrink-0">
                  <Key className="w-4 h-4 text-brand-600" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-stone-900 truncate">{prettyProvider(k.provider)}</p>
                  <p className="text-xs text-stone-500 font-mono truncate">{k.maskedKey}</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    {t('settings.apiKeys.updated', { date: new Date(k.updatedAt).toLocaleString() })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {k.isActive ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded-lg">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {t('settings.apiKeys.active')}
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold text-stone-500 bg-stone-100 px-2 py-1 rounded-lg">
                    {t('settings.apiKeys.inactive')}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteProvider(k.provider)}
                  className="p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors border border-transparent hover:border-red-100"
                  title={t('settings.apiKeys.removeTitle')}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {availableProviders.length > 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-stone-900">{t('settings.apiKeys.addTitle')}</h3>
            <p className="text-xs text-stone-500 mt-0.5">{t('settings.apiKeys.addDesc')}</p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">{t('settings.apiKeys.provider')}</label>
            <PremiumSelect
              value={selectedProvider}
              onChange={(v) => {
                setSelectedProvider(v);
                setError('');
                setSuccess('');
              }}
              options={providerOptions}
              placeholder={t('settings.apiKeys.selectProvider')}
              allowEmpty
              emptyLabel={t('settings.apiKeys.selectProvider')}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">{t('settings.apiKeys.secret')}</label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => {
                  setApiKeyInput(e.target.value);
                  setError('');
                  setSuccess('');
                }}
                placeholder={t('settings.apiKeys.secretPlaceholder')}
                className="input-ats input-icon-right font-mono text-sm"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-600 rounded-lg"
                aria-label={showKey ? t('settings.apiKeys.hideKey') : t('settings.apiKeys.showKey')}
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {selectedProvider && hints[selectedProvider] && (
              <p className="mt-1.5 text-xs text-stone-500 leading-relaxed">{hints[selectedProvider]}</p>
            )}
          </div>

          {error && (
            <p className="text-xs text-red-600 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              {error}
            </p>
          )}
          {success && (
            <p className="text-xs text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {success}
            </p>
          )}

          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white bg-brand-600 hover:bg-brand-700 shadow-sm disabled:opacity-70"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? t('settings.apiKeys.saving') : t('settings.apiKeys.saveCredential')}
          </button>
        </div>
      ) : keys.length > 0 ? (
        <p className="text-sm text-stone-500">{t('settings.apiKeys.allProvidersHaveKeys')}</p>
      ) : (
        <p className="text-sm text-stone-500">{t('settings.apiKeys.noProviders')}</p>
      )}

      <ConfirmModal
        open={!!deleteProvider}
        title={t('settings.apiKeys.removeConfirmTitle')}
        description={t('settings.apiKeys.removeConfirmDesc', {
          provider: prettyProvider(deleteProvider || ''),
        })}
        confirmLabel={t('settings.apiKeys.removeConfirm')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        loading={deleting}
        onClose={() => !deleting && setDeleteProvider(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
