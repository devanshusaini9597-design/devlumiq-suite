/**
 * GET /api/platform/workspace
 * Tenant portal dashboard — health, seats, plan, apps, integrations, activity.
 */
import { NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { getWorkspaceDashboard } from '@/lib/platform-workspace';

export async function GET() {
  const user = await getPlatformSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role === 'SUPER_ADMIN' && !user.platformTenantId) {
    return NextResponse.json({ error: 'No company workspace is linked to this account yet.' }, { status: 403 });
  }
  if (!user.platformTenantId) {
    return NextResponse.json({
      authenticated: true,
      workspace: null,
      message: 'No workspace linked to this account yet.',
    });
  }

  try {
    const workspace = await getWorkspaceDashboard(user.platformTenantId);
    return NextResponse.json({ authenticated: true, workspace });
  } catch (e) {
    console.error('[platform/workspace]', e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to load workspace' },
      { status: 500 },
    );
  }
}
