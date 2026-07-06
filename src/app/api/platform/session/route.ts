import { NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';

export async function GET() {
  const user = await getPlatformSession();
  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  return NextResponse.json({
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
    },
  });
}
