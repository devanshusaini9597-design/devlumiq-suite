'use client';

import { usePathname } from 'next/navigation';
import CursorSpotlight from '@/app/components/CursorSpotlight';
import AbstractBackground from '@/app/components/AbstractBackground';

/** Authenticated / install surfaces — no marketing chrome */
const APP_PREFIXES = ['/super-admin', '/setup', '/portal', '/accept-invite', '/login', '/admin', '/forgot-password', '/reset-password'];

export default function ConditionalMarketingChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  const isAppShell = APP_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (isAppShell) {
    return <div className="relative w-full min-w-0 min-h-screen bg-[#0b1220]">{children}</div>;
  }

  return (
    <CursorSpotlight>
      <div className="relative overflow-x-clip w-full min-w-0">
        <AbstractBackground />
        {children}
      </div>
    </CursorSpotlight>
  );
}
