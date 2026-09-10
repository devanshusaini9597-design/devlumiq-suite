'use client';

import { Suspense, useState } from 'react';
import { Loader2, Link2, RefreshCw, Users, CheckCircle2, AlertTriangle } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import IntegrationsManager from '@/components/dashboard/IntegrationsManager';

interface ResyncResult {
  total: number;
  synced: number;
  failed: number;
}

function HrmsSyncCard() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResyncResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runResync = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/integrations/hrms/resync', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Re-sync failed.');
      } else {
        setResult({ total: data.total, synced: data.synced, failed: data.failed });
      }
    } catch {
      setError('Network error while contacting the server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Users className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-semibold text-stone-900">ATS &rarr; HRMS employee sync</h3>
          <p className="mt-1 text-sm text-stone-500">
            When a candidate is marked <span className="font-medium text-stone-700">Hired</span>, a draft
            employee is created automatically in HRMS. Use this to back-fill hires made before the connection
            was configured, or to retry after HRMS was temporarily unavailable. It is safe to run any time
            &mdash; existing employees are never duplicated.
          </p>

          <button
            onClick={runResync}
            disabled={loading}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-800 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {loading ? 'Syncing hired candidates…' : 'Back-fill / re-sync hired candidates'}
          </button>

          {result && (
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {result.synced} synced
              </span>
              {result.failed > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 font-medium text-red-700">
                  <AlertTriangle className="h-4 w-4" />
                  {result.failed} failed
                </span>
              )}
              <span className="text-stone-500">of {result.total} hired total</span>
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function IntegrationsSettingsPage() {
  return (
    <PageShell>
      <PageHeader
        icon={Link2}
        title="Integrations"
        subtitle="Connect once with OAuth or paste API credentials. Tokens stay encrypted for your organization."
      />
      <Suspense
        fallback={
          <div className="flex items-center justify-center py-20 text-stone-500">
            <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
          </div>
        }
      >
        <IntegrationsManager returnUrl="/dashboard/settings/integrations" />
      </Suspense>
      <HrmsSyncCard />
    </PageShell>
  );
}
