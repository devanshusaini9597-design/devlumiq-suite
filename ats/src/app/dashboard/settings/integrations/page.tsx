'use client';

import { Suspense } from 'react';
import { Loader2, Link2 } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import IntegrationsManager from '@/components/dashboard/IntegrationsManager';
import HrmsSyncCard from '@/components/dashboard/HrmsSyncCard';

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
          <div className="flex justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-stone-400" />
          </div>
        }
      >
        <div className="space-y-6">
          <HrmsSyncCard />
          <IntegrationsManager returnUrl="/dashboard/settings/integrations" />
        </div>
      </Suspense>
    </PageShell>
  );
}
