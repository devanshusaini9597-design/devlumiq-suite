'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { planHasFeature, type PlanFeature, type PlanKey } from '@/lib/plans';
import { UpgradePrompt } from './UpgradePrompt';

interface PlanGateProps {
  feature: PlanFeature;
  children: ReactNode;
}

/**
 * Client-side module gate — SELF_HOSTED / grandfathered tenants always pass.
 * SAAS tenants see UpgradePrompt when the plan lacks the feature.
 */
export function PlanGate({ feature, children }: PlanGateProps) {
  const [plan, setPlan] = useState<PlanKey | null>(null);
  const [unlocked, setUnlocked] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/billing/status', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return;
        setPlan((data?.plan as PlanKey) ?? 'ENTERPRISE');
        // SELF_HOSTED (or missing mode) = full access. Only SAAS is gated.
        const mode = String(data?.billingMode ?? 'SELF_HOSTED').toUpperCase();
        setUnlocked(mode !== 'SAAS' || Boolean(data?.entitlementsUnlocked));
      })
      .catch(() => {
        if (!cancelled) {
          // Fail open so self-hosted buyers are never blocked by a transient API blip
          setUnlocked(true);
          setPlan('ENTERPRISE');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[280px]">
        <Loader2 className="w-6 h-6 animate-spin text-stone-400" />
      </div>
    );
  }

  if (!unlocked && !planHasFeature(plan, feature)) {
    return <UpgradePrompt feature={feature} />;
  }

  return <>{children}</>;
}
