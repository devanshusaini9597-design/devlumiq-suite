'use client';

import { Suspense } from 'react';
import WorkspaceDashboard from '@/components/portal/WorkspaceDashboard';
import { EntSkeleton } from '@/components/enterprise/EntKit';

export default function PortalPage() {
  return (
    <Suspense fallback={<EntSkeleton rows={8} />}>
      <WorkspaceDashboard />
    </Suspense>
  );
}
