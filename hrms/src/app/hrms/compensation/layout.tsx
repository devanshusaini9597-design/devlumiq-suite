'use client';

import { PlanGate } from '@/components/hrms/PlanGate';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PlanGate feature="compensation">{children}</PlanGate>;
}
