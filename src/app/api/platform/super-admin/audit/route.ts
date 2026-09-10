/**
 * GET /api/platform/super-admin/audit
 *   Query: tenantId?, action?, page?, limit?
 *
 * Unified, persistent operator audit trail across ATS + HRMS. SUPER_ADMIN only.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { listAudit } from '@/lib/platform-audit';

export async function GET(request: NextRequest) {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const sp = new URL(request.url).searchParams;
  const result = await listAudit({
    tenantId: sp.get('tenantId') || undefined,
    action: sp.get('action') || undefined,
    page: parseInt(sp.get('page') || '1', 10),
    limit: parseInt(sp.get('limit') || '50', 10),
  });

  return NextResponse.json(result);
}
