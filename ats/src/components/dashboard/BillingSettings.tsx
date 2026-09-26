'use client';

import { useEffect, useState } from 'react';
import {
  Loader2, CreditCard, ArrowUpRight, CheckCircle2, AlertTriangle, Calendar, Sparkles,
} from 'lucide-react';
import { formatPlanPrice } from '@/lib/billing-display';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useLocale } from '@/components/providers/LocaleProvider';

interface SubscriptionData {
  subscription: {
    id: string;
    plan: string;
    status: string;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    seats: number;
    stripeCustomerId: boolean;
  };
  limits: {
    seats: number;
    candidates: number;
    jobs: number;
    ai: boolean;
    api: boolean;
    customPipeline: boolean;
    advancedAnalytics: boolean;
    sso: boolean;
    whiteLabel: boolean;
    byok: boolean;
  };
  display: {
    name: string;
    priceMonthly: number;
    priceAnnual: number;
  };
}

const planColors: Record<string, string> = {
  FREE: 'bg-stone-100 text-stone-700 border-stone-200',
  STARTER: 'bg-teal-50 text-teal-800 border-teal-200',
  PRO: 'bg-brand-50 text-brand-800 border-brand-200',
  GROWTH: 'bg-sky-50 text-sky-800 border-sky-200',
  PROFESSIONAL: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  BUSINESS: 'bg-violet-50 text-violet-800 border-violet-200',
  ENTERPRISE: 'bg-violet-50 text-violet-800 border-violet-200',
};

export default function BillingSettings() {
  const { t } = useLocale();
  const [data, setData] = useState<SubscriptionData | null>(null);
  const [usage, setUsage] = useState<{
    periodKey: string;
    quotas: Record<string, number>;
    usage: Record<string, number>;
    stripe?: {
      hasSubscription?: boolean;
      metersConfigured?: Record<string, boolean>;
      reportAll?: boolean;
    };
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [upgradePlan, setUpgradePlan] = useState<{ id: string; priceId: string; name: string } | null>(null);

  const fetchSub = async () => {
    const [res, usageRes] = await Promise.all([
      fetch('/api/billing/subscription', { credentials: 'include' }),
      fetch('/api/billing/usage', { credentials: 'include' }),
    ]);
    if (res.ok) setData(await res.json());
    if (usageRes.ok) setUsage(await usageRes.json());
    setLoading(false);
  };

  useEffect(() => {
    void fetchSub();
  }, []);

  const handleUpgrade = async (priceId: string) => {
    setActionError('');
    setActionLoading('upgrade');
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ priceId }),
      });
      const json = await res.json();
      if (json.url) {
        window.location.href = json.url;
        return;
      }
      setActionError(json.error || t('settings.billing.checkoutError'));
    } finally {
      setActionLoading(null);
      setUpgradePlan(null);
    }
  };

  const handlePortal = async () => {
    setActionError('');
    setActionLoading('portal');
    try {
      const res = await fetch('/api/billing/portal', {
        method: 'POST',
        credentials: 'include',
      });
      const json = await res.json();
      if (json.url) {
        window.location.href = json.url;
        return;
      }
      setActionError(json.error || t('settings.billing.portalError'));
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48 gap-2 text-sm text-stone-500">
        <Loader2 className="w-6 h-6 animate-spin text-stone-400" />
        {t('settings.billing.loading')}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 mt-0.5" />
        {t('settings.billing.loadError')}
      </div>
    );
  }

  const sub = data.subscription;
  const limits = data.limits;
  const isFree = sub.plan === 'FREE';
  const isTrialing = sub.status === 'TRIALING';
  const unlimited = t('settings.billing.unlimited');

  const featureList = [
    { label: t('settings.billing.feature.seats'), value: limits.seats === -1 ? unlimited : `${limits.seats}` },
    { label: t('settings.billing.feature.candidates'), value: limits.candidates === -1 ? unlimited : `${limits.candidates}` },
    { label: t('settings.billing.feature.jobs'), value: limits.jobs === -1 ? unlimited : `${limits.jobs}` },
    { label: t('settings.billing.feature.ai'), value: limits.ai },
    { label: t('settings.billing.feature.api'), value: limits.api },
    { label: t('settings.billing.feature.customPipeline'), value: limits.customPipeline },
    { label: t('settings.billing.feature.advancedAnalytics'), value: limits.advancedAnalytics },
    { label: t('settings.billing.feature.sso'), value: limits.sso },
    { label: t('settings.billing.feature.whiteLabel'), value: limits.whiteLabel },
    { label: t('settings.billing.feature.byok'), value: limits.byok },
  ];

  const priceIds: Record<string, string | undefined> = {
    STARTER: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER,
    PRO: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO,
    ENTERPRISE: process.env.NEXT_PUBLIC_STRIPE_PRICE_ENTERPRISE,
  };

  const statusLabel = sub.status.replace(/_/g, ' ').toLowerCase();
  const meterLabels: Record<string, string> = {
    ai_calls: t('settings.billing.meter.ai_calls'),
    sms_sends: t('settings.billing.meter.sms_sends'),
    api_calls: t('settings.billing.meter.api_calls'),
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-stone-200 bg-gradient-to-br from-white via-white to-brand-50/40 p-6 sm:p-7 shadow-[var(--shadow-card)]">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-brand-50 border border-brand-100">
              <CreditCard className="w-5 h-5 text-brand-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900">{t('settings.billing.currentTitle')}</h2>
              <p className="text-xs text-stone-500 mt-0.5">{t('settings.billing.currentDesc')}</p>
            </div>
          </div>
          <span
            className={`inline-flex items-center self-start px-3 py-1.5 rounded-xl text-xs font-bold border ${
              planColors[sub.plan] ?? 'bg-stone-100 text-stone-700 border-stone-200'
            }`}
          >
            {data.display.name}
            {data.display.priceMonthly > 0 && (
              <span className="ml-1.5 font-semibold opacity-80">
                · {formatPlanPrice(data.display.priceMonthly)}{t('settings.billing.perMonth')}
              </span>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm mb-5">
          <span className="inline-flex items-center gap-1.5">
            {sub.status === 'ACTIVE' || isTrialing ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            )}
            <span className="font-medium text-stone-800 capitalize">{statusLabel}</span>
          </span>
          {sub.cancelAtPeriodEnd && (
            <span className="text-amber-700 text-xs font-semibold bg-amber-50 border border-amber-100 px-2 py-1 rounded-lg">
              {t('settings.billing.cancelsAtPeriodEnd')}
            </span>
          )}
          {sub.currentPeriodEnd && (
            <span className="text-stone-500 flex items-center gap-1.5 text-xs sm:ml-auto">
              <Calendar className="w-3.5 h-3.5" />
              {t('settings.billing.renews', {
                date: new Date(sub.currentPeriodEnd).toLocaleDateString(undefined, { dateStyle: 'medium' }),
              })}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {featureList.map((f) => (
            <div
              key={f.label}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white/80 border border-stone-100 text-sm"
            >
              <span className="text-stone-600">{f.label}</span>
              <span className="font-semibold text-stone-900">
                {typeof f.value === 'boolean' ? (
                  f.value ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <span className="text-stone-300">—</span>
                  )
                ) : (
                  f.value
                )}
              </span>
            </div>
          ))}
        </div>

        {usage && (
          <div className="mt-5 rounded-xl border border-stone-200 bg-white p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-brand-600" />
              <h3 className="text-xs font-bold uppercase tracking-wide text-stone-500">
                {t('settings.billing.meteredUsage', { period: usage.periodKey })}
              </h3>
            </div>
            {(['ai_calls', 'sms_sends', 'api_calls'] as const).map((m) => {
              const used = usage.usage[m] ?? 0;
              const limit = usage.quotas[m] ?? 0;
              const label = meterLabels[m] || m.replace(/_/g, ' ');
              const meterOn = usage.stripe?.metersConfigured?.[m];
              const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
              return (
                <div key={m}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-stone-600 capitalize">
                      {label}
                      {meterOn ? (
                        <span className="ml-1.5 text-[10px] uppercase tracking-wide text-teal-700 font-semibold">
                          {t('settings.billing.stripeMeter')}
                        </span>
                      ) : null}
                    </span>
                    <span className="font-semibold text-stone-900 tabular-nums">
                      {used}
                      {limit === -1 ? ' / ∞' : ` / ${limit}`}
                    </span>
                  </div>
                  {limit > 0 && (
                    <div className="h-1.5 rounded-full bg-stone-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          pct >= 90 ? 'bg-amber-500' : 'bg-brand-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-7 shadow-[var(--shadow-card)]">
        <h2 className="text-base font-bold text-stone-900 mb-1">{t('settings.billing.actionsTitle')}</h2>
        <p className="text-xs text-stone-500 mb-4">{t('settings.billing.actionsDesc')}</p>
        <div className="flex flex-wrap gap-3">
          {isFree ? (
            <>
              {priceIds.STARTER && (
                <button
                  type="button"
                  onClick={() =>
                    setUpgradePlan({
                      id: 'STARTER',
                      priceId: priceIds.STARTER!,
                      name: t('settings.billing.plan.starter'),
                    })
                  }
                  disabled={!!actionLoading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white bg-brand-600 hover:bg-brand-700 shadow-sm disabled:opacity-70"
                >
                  <CreditCard className="w-4 h-4" />
                  {t('settings.billing.upgradeStarter')}
                </button>
              )}
              {priceIds.PRO && (
                <button
                  type="button"
                  onClick={() =>
                    setUpgradePlan({ id: 'PRO', priceId: priceIds.PRO!, name: t('settings.billing.plan.pro') })
                  }
                  disabled={!!actionLoading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-stone-700 bg-stone-50 border border-stone-200 hover:bg-stone-100 disabled:opacity-70"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  {t('settings.billing.upgradePro')}
                </button>
              )}
              {!priceIds.STARTER && !priceIds.PRO && (
                <p className="text-sm text-stone-500">
                  {t('settings.billing.pricesNotConfigured')}
                </p>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => void handlePortal()}
              disabled={!!actionLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white bg-brand-600 hover:bg-brand-700 shadow-sm disabled:opacity-70"
            >
              {actionLoading === 'portal' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CreditCard className="w-4 h-4" />
              )}
              {t('settings.billing.manageBilling')}
            </button>
          )}
        </div>
        {actionError && (
          <p className="mt-3 text-sm text-red-600 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            {actionError}
          </p>
        )}
      </div>

      <ConfirmModal
        open={!!upgradePlan}
        title={t('settings.billing.upgradeTitle', { name: upgradePlan?.name || t('settings.billing.thisPlan') })}
        description={t('settings.billing.upgradeDesc')}
        confirmLabel={t('settings.billing.continueCheckout')}
        cancelLabel={t('common.cancel')}
        variant="primary"
        loading={actionLoading === 'upgrade'}
        onClose={() => !actionLoading && setUpgradePlan(null)}
        onConfirm={() => {
          if (upgradePlan) void handleUpgrade(upgradePlan.priceId);
        }}
      />
    </div>
  );
}
