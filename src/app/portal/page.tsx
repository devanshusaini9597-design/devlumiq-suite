'use client';

import { Suspense } from 'react';
import WorkspaceDashboard from '@/components/portal/WorkspaceDashboard';
import { PortalLoading } from '@/components/portal/PortalShell';

export default function PortalPage() {
  return (
    <Suspense fallback={<PortalLoading />}>
      <WorkspaceDashboard />
    </Suspense>
  );
}
