'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CreditCard,
  Crown,
  Loader2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  PortalNoticeModal,
  usePortal,
} from '@/components/portal/PortalShell';
import {
  EntSkeleton,
  EntToastStack,
  extractRequestId,
  useEntToasts,
} from '@/components/enterprise/EntKit';
import OpsHRail from '@/components/ops/OpsHRail';
import { formatSeatLimit, formatSeatUsage, prettyPlan, prettyStatus, seatEntitlementLabel } from '@/lib/portal-format';
import { usePortalT } from '@/lib/portal-i18n';

interface BillingView {
  plan: string;
  status: string;
  seatLimit: number | null;
  seatsUsed: number | null;
  renewsAt: string | null;
  hasSubscription: boolean;
}

interface TeamMember {
  id: string;
  email: string;
  name: string;
  isOwner: boolean;
}

interface PlanRow {
  plan: string;
  name: string;
  description: string;
  monthlyPrice: number;
  priceLabel?: string;
  checkoutReady?: boolean;
}

export default function PortalBillingPage() {
  const { session, setMeta } = usePortal();
  const pt = usePortalT();
  const { toasts, pushToast, dismissToast } = useEntToasts();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncedAt, setSyncedAt] = useState<Date | null>(null);
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);
  const [billing, setBilling] = useState<BillingView>({
    plan: 'FREE',
    status: 'active',
    seatLimit: 5,
    seatsUsed: null,
    renewsAt: null,
    hasSubscription: false,
  });
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [ownerMember, setOwnerMember] = useState<TeamMember | null>(null);
  const [iAmOwner, setIAmOwner] = useState(false);

  const load = useCallback(async (tenantId: string, soft = false) => {
    if (soft) setRefreshing(true);
    else setLoading(true);
    try {
      const [billRes, plansRes, teamRes] = await Promise.all([
        fetch(`/api/platform/billing?tenantId=${encodeURIComponent(tenantId)}`, { cache: 'no-store' }),
        fetch('/api/platform/billing?action=plans', { cache: 'no-store' }),
        fetch('/api/platform/team', { cache: 'no-store' }),
      ]);
      const billData = await billRes.json().catch(() => ({}));
      const plansData = await plansRes.json().catch(() => ({}));
      const teamData = await teamRes.json().catch(() => ({}));

      const limits = billData.limits || {};
      setBilling({
        plan: billData.billing?.plan || billData.subscription?.plan || billData.plan || 'FREE',
        status: (billData.billing?.status || billData.subscription?.status || billData.status || 'active').toLowerCase(),
        seatLimit: billData.billing?.seatLimit ?? billData.seatLimit ?? limits.maxUsers ?? null,
        seatsUsed: billData.billing?.seatsUsed ?? billData.seatsUsed ?? null,
        renewsAt: billData.billing?.renewsAt || billData.renewsAt
          ? new Date(billData.billing?.renewsAt || billData.renewsAt).toLocaleDateString()
          : null,
        hasSubscription: !!billData.hasSubscription,
      });

      setPlans(
        (plansData.plans || []).map(
          (p: {
            plan: string;
            name: string;
            description: string;
            monthlyPrice: number;
            priceLabel?: string;
            checkoutReady?: boolean;
          }) => ({
            plan: p.plan,
            name: p.name,
            description: p.description,
            monthlyPrice: p.monthlyPrice,
            priceLabel: p.priceLabel,
            checkoutReady: p.checkoutReady,
          }),
        ),
      );

      const members: TeamMember[] = teamData.team?.members || [];
      const meId = teamData.me?.id;
      const owner = members.find((m) => m.isOwner) || null;
      setOwnerMember(owner);
      setIAmOwner(!!members.find((m) => m.id === meId && m.isOwner));
      setSyncedAt(new Date());
    } catch {
      setNotice({
        title: pt('billing.loadErrorTitle'),
        body: pt('billing.loadErrorBody'),
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [pt]);

  useEffect(() => {
    if (session?.tenantId) void load(session.tenantId);
    else if (session) setLoading(false);
  }, [session, load]);

  const requestUpgrade = useCallback(async (plan: string) => {
    if (!session?.tenantId) return;
    if (!iAmOwner) {
      pushToast(
        pt('billing.ownerRequiredToast'),
        { title: pt('billing.ownerRequiredTitle'), tone: 'warn' },
      );
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/platform/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create-checkout',
          tenantId: session.tenantId,
          plan,
          billingCycle: 'monthly',
          email: session.email,
          tenantName: session.tenantName || 'Organization',
        }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      await fetch('/api/platform/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'request-upgrade',
          tenantId: session.tenantId,
          plan,
        }),
      }).catch(() => null);
      pushToast(
        data.message || pt('billing.upgradeRequestedBody', { plan }),
        { title: pt('billing.upgradeRequested'), tone: 'ok', requestId },
      );
    } catch {
      pushToast(pt('billing.upgradeFailedBody'), {
        title: pt('billing.upgradeFailed'),
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  }, [session, iAmOwner, pushToast, pt]);

  // After /register?plan=STARTER → /portal/billing?upgrade=STARTER
  useEffect(() => {
    if (!session?.tenantId || loading || !iAmOwner) return;
    try {
      const upgrade = new URLSearchParams(window.location.search).get('upgrade')?.toUpperCase();
      if (!upgrade || !['STARTER', 'PRO', 'ENTERPRISE'].includes(upgrade)) return;
      if (billing.plan === upgrade) return;
      const url = new URL(window.location.href);
      url.searchParams.delete('upgrade');
      window.history.replaceState({}, '', url.pathname + url.search);
      void requestUpgrade(upgrade);
    } catch { /* ignore */ }
  }, [session?.tenantId, loading, iAmOwner, billing.plan, requestUpgrade]);

  useEffect(() => {
    setMeta({
      title: pt('enterprise.billing.title'),
      subtitle: syncedAt
        ? pt('billing.subtitleUpdated', { time: syncedAt.toLocaleTimeString() })
        : pt('billing.subtitle'),
      refreshing,
      onRefresh: () => session?.tenantId && void load(session.tenantId, true),
      healthLabel: prettyPlan(billing.plan),
      healthTone: billing.status === 'active' ? 'ok' : 'warn',
    });
  }, [setMeta, syncedAt, refreshing, session, load, billing.plan, billing.status, pt]);

  return (
    <>
      <EntToastStack toasts={toasts} onDismiss={dismissToast} variant="ws" />
      <PortalNoticeModal
        open={!!notice}
        title={notice?.title || ''}
        body={notice?.body || ''}
        onClose={() => setNotice(null)}
      />

      {!session.tenantId ? (
        <div className="ops-alert ops-alert-warn">
          {pt('billing.noTenant')}
        </div>
      ) : loading ? (
        <div className="ops-card p-5">
          <EntSkeleton rows={8} />
        </div>
      ) : (
        <div className="space-y-5" data-tour="portal-billing">
          <OpsHRail className="mb-1" label={pt('billing.statusCards')}>
            {[
              {
                icon: CreditCard,
                value: prettyPlan(billing.plan),
                label: pt('billing.currentPlan'),
                hint: billing.hasSubscription ? pt('billing.activeSub') : pt('billing.noPaidSub'),
                bar: 'ops-kpi-bar-teal',
              },
              {
                icon: ShieldCheck,
                value: prettyStatus(billing.status),
                label: pt('billing.billingStatus'),
                hint: billing.renewsAt
                  ? pt('billing.periodEndsShort', { date: billing.renewsAt })
                  : pt('billing.renewalNotScheduled'),
                bar: 'ops-kpi-bar-sky',
              },
              {
                icon: Users,
                value:
                  billing.seatsUsed != null
                    ? formatSeatUsage(billing.seatsUsed, billing.seatLimit)
                    : formatSeatLimit(billing.seatLimit),
                label: pt('enterprise.billing.seatLimit'),
                hint: seatEntitlementLabel(billing.seatLimit),
                bar: 'ops-kpi-bar-violet',
              },
              {
                icon: Crown,
                value: ownerMember?.name || pt('enterprise.billing.resolving'),
                label: pt('billing.billingOwner'),
                hint: ownerMember?.email || pt('billing.ownerControls'),
                bar: 'ops-kpi-bar-amber',
              },
            ].map((s) => (
              <div key={s.label} className={`ops-card ops-posture-item ops-lift ${s.bar}`}>
                <div className="ops-icon-tile shrink-0">
                  <s.icon className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className="text-base sm:text-lg font-semibold tracking-tight break-words leading-snug"
                    style={{ color: 'var(--ops-fg)', overflowWrap: 'anywhere' }}
                  >
                    {s.value}
                  </p>
                  <p className="text-[12px] font-medium mt-0.5 leading-snug" style={{ color: 'var(--ops-fg)' }}>
                    {s.label}
                  </p>
                  <p className="text-[11px] mt-0.5 leading-snug break-words" style={{ color: 'var(--ops-fg-subtle)' }}>
                    {s.hint}
                  </p>
                </div>
              </div>
            ))}
          </OpsHRail>

          <div className="ops-alert ops-alert-warn text-xs">
            <span className="font-semibold">{pt('enterprise.billing.ownerLabel')} </span>
            {ownerMember
              ? `${ownerMember.name} (${ownerMember.email})`
              : pt('enterprise.billing.resolving')}
            . {pt('enterprise.billing.ownerOnly')}
          </div>

          <div>
            <div className="mb-3">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                {pt('billing.availablePlans')}
              </h3>
              <p className="text-xs mt-1" style={{ color: 'var(--ops-fg-muted)' }}>
                {pt('billing.availablePlansDesc')}
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {plans
                .filter((p) => p.plan !== 'FREE')
                .map((p) => (
                  <div key={p.plan} className={`ops-card p-5 flex flex-col ops-lift ${billing.plan === p.plan ? 'ops-kpi-bar-teal' : ''}`}>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <div className="ops-icon-tile shrink-0">
                          <CreditCard className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                        </div>
                        <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                          {p.name}
                        </h3>
                      </div>
                      {billing.plan === p.plan && (
                        <span className="ops-badge ops-badge-ok">{pt('billing.current')}</span>
                      )}
                    </div>
                    <p className="text-xs flex-1 leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
                      {p.description}
                    </p>
                    <p className="text-sm mt-3 mb-3 font-semibold" style={{ color: 'var(--ops-fg)' }}>
                      {p.monthlyPrice === 0
                        ? pt('billing.free')
                        : p.priceLabel || `${p.monthlyPrice.toLocaleString('mk-MK')} ${pt('billing.perMonth')}`}
                    </p>
                    <button
                      type="button"
                      disabled={saving || billing.plan === p.plan}
                      onClick={() => void requestUpgrade(p.plan)}
                      className="w-full inline-flex items-center justify-center gap-2 ops-btn ops-btn-primary text-xs font-semibold disabled:opacity-40"
                    >
                      {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {billing.plan === p.plan
                        ? pt('billing.currentPlan')
                        : p.checkoutReady
                          ? pt('billing.upgradeTo', { name: p.name })
                          : pt('billing.request', { name: p.name })}
                    </button>
                  </div>
                ))}
            </div>
          </div>

          <p className="text-xs text-center" style={{ color: 'var(--ops-fg-subtle)' }}>
            {pt('billing.footerNote')}
          </p>
        </div>
      )}
    </>
  );
}
