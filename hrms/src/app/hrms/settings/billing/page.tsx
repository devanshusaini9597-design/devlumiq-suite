'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  CreditCard, CheckCircle2, AlertTriangle, Loader2,
  Zap, Building2, Crown, Users, Calendar, ArrowUpRight,
  RefreshCw, ShieldCheck, Sparkles,
} from 'lucide-react';
import { api, toastError } from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';
import { formatPlanPrice, HRMS_PLAN_PRICES } from '@/lib/billing-display';

// ── Types ────────────────────────────────────────────────────────────────────

interface BillingStatus {
  plan: 'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE';
  status: 'ACTIVE' | 'PAST_DUE' | 'CANCELED' | 'TRIALING';
  seats: number;
  usedSeats: number;
  maxHrAdmins: number;
  usedHrAdmins: number;
  maxStorageMb: number;
  storageUsedMb: number;
  gracePeriodEndsAt: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  stripeConfigured: boolean;
  prices: {
    starter: string | null;
    pro: string | null;
    enterprise: string | null;
  };
}

interface BillingInvoice {
  id: string;
  number: string | null;
  status: string | null;
  amountDue: number;
  amountPaid: number;
  currency: string;
  created: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  hostedInvoiceUrl: string | null;
  invoicePdf: string | null;
  receiptUrl: string | null;
}

// ── Plan definitions ─────────────────────────────────────────────────────────

const PLANS = [
  {
    key: 'FREE',
    name: 'Free',
    price: HRMS_PLAN_PRICES.FREE,
    seats: 10,
    icon: Zap,
    color: 'text-stone-600',
    bg: 'bg-stone-50',
    border: 'border-stone-200',
    badge: 'bg-stone-100 text-stone-700',
    features: [
      'Up to 10 employees',
      'Core HR modules',
      'Attendance & leave tracking',
      '1 HR admin seat',
      'Email support',
    ],
    priceKey: null as null,
  },
  {
    key: 'STARTER',
    name: 'Starter',
    price: HRMS_PLAN_PRICES.STARTER,
    seats: 25,
    icon: Building2,
    color: 'text-teal-600',
    bg: 'bg-teal-50',
    border: 'border-teal-300',
    badge: 'bg-teal-100 text-teal-700',
    features: [
      'Up to 25 employees',
      'All Free features',
      'Training & assets',
      'Onboarding workflows',
      '2 HR admin seats',
      'Priority support',
    ],
    priceKey: 'starter' as const,
  },
  {
    key: 'PRO',
    name: 'Pro',
    price: HRMS_PLAN_PRICES.PRO,
    seats: 100,
    icon: Sparkles,
    color: 'text-brand-600',
    bg: 'bg-brand-50',
    border: 'border-brand-300',
    badge: 'bg-brand-100 text-brand-700',
    popular: true,
    features: [
      'Up to 100 employees',
      'All Starter features',
      'Payroll & payslips',
      'Performance & compensation',
      'Recruitment module',
      'Analytics & audit logs',
      'ATS ↔ HRMS sync',
    ],
    priceKey: 'pro' as const,
  },
  {
    key: 'ENTERPRISE',
    name: 'Enterprise',
    price: HRMS_PLAN_PRICES.ENTERPRISE,
    seats: 999,
    icon: Crown,
    color: 'text-violet-600',
    bg: 'bg-violet-50',
    border: 'border-violet-300',
    badge: 'bg-violet-100 text-violet-700',
    features: [
      'Unlimited employees',
      'All Pro features',
      'SSO (cross-app login)',
      'Custom workflows',
      'Dedicated support',
      'SLA guarantee',
      'White-label ready',
    ],
    priceKey: 'enterprise' as const,
  },
] as const;

// ── Helper components ─────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: BillingStatus['status'] }) {
  const map = {
    ACTIVE: { label: 'Active', cls: 'bg-green-100 text-green-700' },
    TRIALING: { label: 'Trialing', cls: 'bg-blue-100 text-blue-700' },
    PAST_DUE: { label: 'Past due', cls: 'bg-amber-100 text-amber-700' },
    CANCELED: { label: 'Canceled', cls: 'bg-red-100 text-red-700' },
  };
  const { label, cls } = map[status] ?? map.ACTIVE;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      {label}
    </span>
  );
}

function UsageBar({ used, total, label = 'employees' }: { used: number; total: number; label?: string }) {
  const pct = total === 0 ? 0 : Math.min(100, Math.round((used / total) * 100));
  const color = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-teal-500';
  const totalLabel = total === 999 ? '∞' : total;
  return (
    <div>
      <div className="flex justify-between text-xs text-stone-500 mb-1">
        <span>{used} of {totalLabel === '∞' ? '∞' : totalLabel} {label}</span>
        <span>{totalLabel === '∞' ? '∞' : `${pct}%`}</span>
      </div>
      <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function HrmsBillingPage() {
  const { t } = useLocale();
  const searchParams = useSearchParams();
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [invoices, setInvoices] = useState<BillingInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Show Stripe redirect result
  useEffect(() => {
    if (searchParams.get('success') === 'true') {
      setToast({ type: 'success', msg: 'Subscription updated successfully!' });
    } else if (searchParams.get('canceled') === 'true') {
      setToast({ type: 'error', msg: 'Checkout canceled — no changes made.' });
    }
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [searchParams]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, invoicesRes] = await Promise.all([
        fetch('/api/billing/status', { credentials: 'include' }),
        fetch('/api/billing/invoices', { credentials: 'include' }),
      ]);
      if (statusRes.ok) setBilling(await statusRes.json());
      if (invoicesRes.ok) {
        const data = await invoicesRes.json();
        setInvoices(data.invoices ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleUpgrade = async (priceKey: 'starter' | 'pro' | 'enterprise') => {
    if (!billing) return;
    const priceId = billing.prices[priceKey];
    if (!priceId) {
      toastError('Not configured', 'Stripe price ID not set for this plan. Add it to your .env');
      return;
    }
    setActionLoading('upgrade-' + priceKey);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ priceId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toastError('Checkout failed', data.error ?? 'Unknown error');
        setActionLoading(null);
      }
    } catch {
      toastError('Checkout failed', 'Network error');
      setActionLoading(null);
    }
  };

  const handlePortal = async () => {
    setActionLoading('portal');
    try {
      const res = await fetch('/api/billing/portal', {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toastError('Portal unavailable', data.error ?? 'No Stripe customer found');
        setActionLoading(null);
      }
    } catch {
      toastError('Portal unavailable', 'Network error');
      setActionLoading(null);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-7 h-7 animate-spin text-stone-400" />
      </div>
    );
  }

  if (!billing) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
        <p className="text-stone-600">Could not load billing information.</p>
        <button onClick={load} className="mt-4 text-sm text-teal-600 hover:underline flex items-center gap-1 mx-auto">
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  const currentPlan = PLANS.find(p => p.key === billing.plan) ?? PLANS[0];
  const isFree = billing.plan === 'FREE';
  const hasStripeCustomer = billing.stripeConfigured && !isFree;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">

      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-sm font-medium ${
          toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {toast.type === 'success'
            ? <CheckCircle2 className="w-4 h-4" />
            : <AlertTriangle className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Subscription & Billing</h1>
        <p className="text-sm text-stone-500 mt-1">Manage your HRMS plan, seats, and payment details.</p>
      </div>

      {/* PAST_DUE dunning banner */}
      {billing.status === 'PAST_DUE' && (
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Payment past due</p>
            <p className="mt-0.5 text-amber-700">
              Your last payment failed.
              {billing.gracePeriodEndsAt ? (
                <>
                  {' '}Access continues until{' '}
                  <strong>
                    {new Date(billing.gracePeriodEndsAt).toLocaleDateString('en-GB', {
                      day: 'numeric', month: 'long', year: 'numeric',
                    })}
                  </strong>
                  . Update your payment method to avoid interruption.
                </>
              ) : (
                <> Update your payment method in the billing portal to restore your subscription.</>
              )}
            </p>
            {hasStripeCustomer && (
              <button
                onClick={handlePortal}
                disabled={actionLoading === 'portal'}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 underline hover:no-underline"
              >
                {actionLoading === 'portal'
                  ? <Loader2 className="w-3 h-3 animate-spin" />
                  : <CreditCard className="w-3 h-3" />}
                Update payment method
              </button>
            )}
          </div>
        </div>
      )}

      {/* Stripe not configured notice */}
      {!billing.stripeConfigured && (
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Stripe not configured</p>
            <p className="mt-0.5 text-amber-700">
              Add <code className="font-mono bg-amber-100 px-1 rounded">STRIPE_SECRET_KEY</code>,{' '}
              <code className="font-mono bg-amber-100 px-1 rounded">STRIPE_HRMS_PRICE_STARTER</code> (and PRO / ENTERPRISE)
              to your <code className="font-mono bg-amber-100 px-1 rounded">.env.local</code> to enable paid plans.
            </p>
          </div>
        </div>
      )}

      {/* Current plan card */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-xl ${currentPlan.bg} flex items-center justify-center`}>
              <currentPlan.icon className={`w-5 h-5 ${currentPlan.color}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-stone-900">{currentPlan.name} Plan</h2>
                <StatusBadge status={billing.status} />
              </div>
              {billing.currentPeriodEnd && (
                <p className="text-xs text-stone-500 mt-0.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {billing.cancelAtPeriodEnd ? 'Cancels' : 'Renews'} on{' '}
                  {new Date(billing.currentPeriodEnd).toLocaleDateString('en-GB', {
                    day: 'numeric', month: 'long', year: 'numeric',
                  })}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasStripeCustomer && (
              <button
                onClick={handlePortal}
                disabled={actionLoading === 'portal'}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl border border-stone-200 bg-white hover:bg-stone-50 transition-colors disabled:opacity-60"
              >
                {actionLoading === 'portal'
                  ? <Loader2 className="w-4 h-4 animate-spin" />
                  : <CreditCard className="w-4 h-4" />}
                Manage billing
              </button>
            )}
            <button
              onClick={load}
              disabled={loading}
              className="p-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 transition-colors"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 text-stone-500 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Seat usage */}
        <div className="pt-2 border-t border-stone-100">
          <div className="flex items-center gap-2 mb-3 text-sm font-medium text-stone-700">
            <Users className="w-4 h-4" />
            Employee seats
          </div>
          <UsageBar used={billing.usedSeats} total={billing.seats === 999 ? 999 : billing.seats} />
        </div>

        <div className="pt-2 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2 text-sm font-medium text-stone-700">
              <ShieldCheck className="w-4 h-4" />
              HR admin seats
            </div>
            <UsageBar used={billing.usedHrAdmins} total={billing.maxHrAdmins} label="HR admins" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2 text-sm font-medium text-stone-700">
              <Building2 className="w-4 h-4" />
              Storage
            </div>
            <UsageBar used={billing.storageUsedMb} total={billing.maxStorageMb} label="MB" />
          </div>
        </div>

        {/* Current plan features */}
        <div className="pt-2 border-t border-stone-100 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {currentPlan.features.map(f => (
            <div key={f} className="flex items-center gap-1.5 text-xs text-stone-600">
              <CheckCircle2 className={`w-3.5 h-3.5 flex-shrink-0 ${currentPlan.color}`} />
              {f}
            </div>
          ))}
        </div>
      </div>

      {/* Plan cards */}
      <div>
        <h2 className="text-base font-semibold text-stone-800 mb-4">Change plan</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PLANS.map(plan => {
            const isCurrent = plan.key === billing.plan;
            const isDowngrade = PLANS.findIndex(p => p.key === plan.key) < PLANS.findIndex(p => p.key === billing.plan);
            const PlanIcon = plan.icon;
            const loadKey = plan.priceKey ? 'upgrade-' + plan.priceKey : null;

            return (
              <div
                key={plan.key}
                className={`relative rounded-2xl border-2 p-5 flex flex-col gap-4 transition-all ${
                  isCurrent
                    ? `${plan.border} ${plan.bg}`
                    : 'border-stone-200 bg-white hover:border-stone-300 hover:shadow-sm'
                }`}
              >
                {'popular' in plan && plan.popular && !isCurrent && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-brand-600 text-white text-[10px] font-bold rounded-full uppercase tracking-wide whitespace-nowrap">
                    Most popular
                  </div>
                )}

                {isCurrent && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-stone-900 text-white text-[10px] font-bold rounded-full uppercase tracking-wide whitespace-nowrap flex items-center gap-1">
                    <ShieldCheck className="w-2.5 h-2.5" /> Current plan
                  </div>
                )}

                <div>
                  <div className={`w-9 h-9 rounded-xl ${plan.bg} flex items-center justify-center mb-3`}>
                    <PlanIcon className={`w-4.5 h-4.5 ${plan.color}`} />
                  </div>
                  <p className="font-bold text-stone-900">{plan.name}</p>
                  <p className="text-2xl font-extrabold text-stone-900 mt-1">
                    {formatPlanPrice(plan.price)}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {plan.seats === 999 ? 'Unlimited employees' : `Up to ${plan.seats} employees`}
                  </p>
                </div>

                <ul className="space-y-1.5 flex-1">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-start gap-1.5 text-xs text-stone-600">
                      <CheckCircle2 className={`w-3.5 h-3.5 flex-shrink-0 mt-0.5 ${plan.color}`} />
                      {f}
                    </li>
                  ))}
                </ul>

                {isCurrent ? (
                  <div className={`text-center text-xs font-semibold py-2 rounded-xl ${plan.badge}`}>
                    Your current plan
                  </div>
                ) : plan.key === 'FREE' ? (
                  <button
                    disabled
                    className="text-center text-xs font-medium py-2 rounded-xl border border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed"
                  >
                    {isDowngrade ? 'Downgrade via portal' : 'Current'}
                  </button>
                ) : (
                  <button
                    onClick={() => plan.priceKey && handleUpgrade(plan.priceKey)}
                    disabled={!billing.stripeConfigured || !!actionLoading}
                    className={`flex items-center justify-center gap-1.5 text-sm font-semibold py-2.5 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                      'popular' in plan && plan.popular
                        ? 'bg-brand-600 text-white hover:bg-brand-700'
                        : `border-2 ${plan.border} ${plan.color} hover:${plan.bg}`
                    }`}
                  >
                    {actionLoading === loadKey ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        {isDowngrade ? 'Downgrade' : 'Upgrade'}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <p className="text-xs text-stone-400 mt-3 text-center">
          To downgrade to Free, cancel your subscription from the billing portal. Changes take effect at end of billing period.
        </p>
      </div>

      {/* Invoices / Receipts */}
      {billing.stripeConfigured && (
        <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-stone-800">Invoices & receipts</h2>
            <p className="text-xs text-stone-500 mt-0.5">Download past invoices and payment receipts from Stripe.</p>
          </div>

          {invoices.length === 0 ? (
            <p className="text-sm text-stone-500 py-4 text-center">No invoices yet.</p>
          ) : (
            <div className="overflow-x-auto -mx-2">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-stone-100 text-left text-xs text-stone-500">
                    <th className="px-2 py-2 font-medium">Invoice</th>
                    <th className="px-2 py-2 font-medium">Date</th>
                    <th className="px-2 py-2 font-medium">Amount</th>
                    <th className="px-2 py-2 font-medium">Status</th>
                    <th className="px-2 py-2 font-medium text-right">Links</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="border-b border-stone-50 last:border-0">
                      <td className="px-2 py-3 font-medium text-stone-800">
                        {inv.number ?? inv.id.slice(-8)}
                      </td>
                      <td className="px-2 py-3 text-stone-600">
                        {inv.created
                          ? new Date(inv.created).toLocaleDateString('en-GB', {
                              day: 'numeric', month: 'short', year: 'numeric',
                            })
                          : '—'}
                      </td>
                      <td className="px-2 py-3 text-stone-600">
                        {(inv.amountPaid / 100).toLocaleString(undefined, {
                          style: 'currency',
                          currency: inv.currency || 'MKD',
                        })}
                      </td>
                      <td className="px-2 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          inv.status === 'paid'
                            ? 'bg-green-100 text-green-700'
                            : inv.status === 'open'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-stone-100 text-stone-600'
                        }`}>
                          {inv.status ?? 'unknown'}
                        </span>
                      </td>
                      <td className="px-2 py-3 text-right space-x-2 whitespace-nowrap">
                        {inv.hostedInvoiceUrl && (
                          <a
                            href={inv.hostedInvoiceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-teal-600 hover:underline text-xs font-medium"
                          >
                            View
                          </a>
                        )}
                        {inv.invoicePdf && (
                          <a
                            href={inv.invoicePdf}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-teal-600 hover:underline text-xs font-medium"
                          >
                            PDF
                          </a>
                        )}
                        {inv.receiptUrl && (
                          <a
                            href={inv.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-teal-600 hover:underline text-xs font-medium"
                          >
                            Receipt
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Footer info */}
      <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 text-xs text-stone-500 space-y-1">
        <p className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-500 flex-shrink-0" />
          Payments are processed securely by Stripe. We never store your card details.
        </p>
        <p className="flex items-center gap-1.5">
          <CreditCard className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
          MKD (Macedonian Denar) and all major currencies are supported — configure your currency in your Stripe dashboard.
        </p>
      </div>
    </div>
  );
}
