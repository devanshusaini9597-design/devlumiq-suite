'use client';

import Link from 'next/link';
import { Zap, Lock } from 'lucide-react';
import { minimumPlanForFeature, type PlanFeature } from '@/lib/plans';

interface UpgradePromptProps {
  feature: PlanFeature;
  title?: string;
  description?: string;
  compact?: boolean;
}

/** In-app upgrade CTA when a gated module/feature is hit */
export function UpgradePrompt({
  feature,
  title,
  description,
  compact = false,
}: UpgradePromptProps) {
  const required = minimumPlanForFeature(feature);
  if (compact) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
        <p className="text-sm text-amber-900">
          <Lock className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />
          {title ?? `Requires ${required} plan`}
        </p>
        <Link
          href="/hrms/settings/billing"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 px-3 py-1.5 rounded-lg"
        >
          <Zap className="w-3.5 h-3.5" /> Upgrade
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto my-16 text-center px-4">
      <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto mb-4">
        <Lock className="w-6 h-6 text-amber-600" />
      </div>
      <h2 className="text-xl font-bold text-stone-900">
        {title ?? 'Upgrade to unlock this module'}
      </h2>
      <p className="text-sm text-stone-500 mt-2">
        {description ??
          `This feature is available on the ${required} plan and above. Upgrade anytime from Billing — Stripe handles prorating.`}
      </p>
      <Link
        href="/hrms/settings/billing"
        className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold shadow-lg shadow-teal-200"
      >
        <Zap className="w-4 h-4" /> View plans & upgrade
      </Link>
    </div>
  );
}
