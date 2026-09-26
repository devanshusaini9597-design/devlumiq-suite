'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { PortalFrame } from '@/components/portal/PortalShell';

export default function PortalLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '';
  if (pathname.startsWith('/portal/change-password') || pathname.startsWith('/portal/open')) {
    return children;
  }
  return <PortalFrame>{children}</PortalFrame>;
}
