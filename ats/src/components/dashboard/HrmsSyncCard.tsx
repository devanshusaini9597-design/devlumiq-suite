'use client';

import { useState } from 'react';
import { Loader2, RefreshCw, Users, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useLocale } from '@/components/providers/LocaleProvider';

interface ResyncResult {
  total: number;
  synced: number;
  failed: number;
}

/** ATS → HRMS hire backfill / re-sync card (tenant-scoped API). */
export default function HrmsSyncCard({ className = '' }: { className?: string }) {
  const { t } = useLocale();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResyncResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runResync = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/integrations/hrms/resync', {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('settings.hrmsSync.resyncFailed'));
      } else {
        setResult({ total: data.total, synced: data.synced, failed: data.failed });
      }
    } catch {
      setError(t('settings.hrmsSync.networkError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`rounded-2xl border border-stone-200/80 bg-white p-6 shadow-[var(--shadow-card)] ${className}`}>
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 text-white shadow-lg shadow-brand-500/20">
          <Users className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-stone-900">{t('settings.hrmsSync.title')}</h3>
          <p className="mt-1 text-sm text-stone-500 leading-relaxed">
            {t('settings.hrmsSync.descBefore')}{' '}
            <span className="font-semibold text-stone-700">{t('settings.hrmsSync.hired')}</span>
            {t('settings.hrmsSync.descAfter')}
          </p>

          <button
            type="button"
            onClick={() => void runResync()}
            disabled={loading}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {loading ? t('settings.hrmsSync.syncing') : t('settings.hrmsSync.syncButton')}
          </button>

          {result && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-1.5 font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {t('settings.hrmsSync.synced', { count: String(result.synced) })}
              </span>
              {result.failed > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 border border-red-100 px-3 py-1.5 font-semibold text-red-700">
                  <AlertTriangle className="h-4 w-4" />
                  {t('settings.hrmsSync.failed', { count: String(result.failed) })}
                </span>
              )}
              <span className="text-stone-500 text-xs font-medium">
                {t('settings.hrmsSync.ofTotal', { total: String(result.total) })}
              </span>
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 border border-red-100 px-3.5 py-2.5 text-sm text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
