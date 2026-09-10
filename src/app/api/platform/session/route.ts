import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { attachUnifiedSessionCookies } from '@/lib/platform-cookies';
import { getClientIp } from '@/lib/rate-limit';
import { isIpAllowedForTenant, touchPlatformUserSession } from '@/lib/platform-sessions';

export async function GET(request: NextRequest) {
  const user = await getPlatformSession();
  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  if (user.platformTenantId && user.role !== 'SUPER_ADMIN') {
    const ip = getClientIp(request);
    const allowed = await isIpAllowedForTenant(user.platformTenantId, ip);
    if (!allowed) {
      return NextResponse.json(
        {
          authenticated: false,
          error: 'Your IP address is not on this workspace allowlist.',
          code: 'IP_NOT_ALLOWED',
          clientIp: ip,
        },
        { status: 403 },
      );
    }
  }

  void touchPlatformUserSession(user.currentSessionId);

  const response = NextResponse.json({
    authenticated: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: user.platformTenantId,
      tenantName: user.platformTenant?.name ?? null,
      atsOrgId: user.platformTenant?.atsOrgId ?? null,
      hrmsCompanyId: user.platformTenant?.hrmsCompanyId ?? null,
      mustChangePassword: !!(
        user.mustChangePassword ||
        (user.inviteToken &&
          user.inviteTokenExpiry &&
          user.inviteTokenExpiry > new Date())
      ),
      sessionId: user.currentSessionId ?? null,
    },
  });

  const forWorkspace = user.role !== 'SUPER_ADMIN' || !!user.platformTenantId;
  return attachUnifiedSessionCookies(response, user, {
    workspaceApps: forWorkspace,
    sessionId: user.currentSessionId ?? null,
  });
}
