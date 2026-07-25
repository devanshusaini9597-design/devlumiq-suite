import { NextRequest, NextResponse } from 'next/server';
import { withOrg } from '@/lib/with-permission';
import { getUsageSummary } from '@/lib/usage-meter';

/** GET /api/billing/usage — current-period metered usage */
export const GET = withOrg(async (_req: NextRequest, _ctx, session) => {
  const summary = await getUsageSummary(session.organizationId!);
  return NextResponse.json(summary);
});
