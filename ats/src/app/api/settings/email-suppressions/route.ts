import { NextRequest, NextResponse } from 'next/server';
import { withOrgPermission } from '@/lib/with-permission';
import {
  listSuppressions,
  suppressEmail,
  liftSuppression,
} from '@/lib/email-suppression';

/**
 * GET /api/settings/email-suppressions — list org suppressions
 * POST — manually suppress an address
 * DELETE ?id= — lift a suppression
 */
export const GET = withOrgPermission('MANAGE_INTEGRATIONS', async (req: NextRequest, _ctx, session) => {
  const { searchParams } = new URL(req.url);
  const take = parseInt(searchParams.get('take') || '100', 10);
  const skip = parseInt(searchParams.get('skip') || '0', 10);
  const result = await listSuppressions(session.organizationId!, { take, skip });
  return NextResponse.json(result);
});

export const POST = withOrgPermission('MANAGE_INTEGRATIONS', async (req: NextRequest, _ctx, session) => {
  const body = await req.json();
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
  }
  await suppressEmail({
    email,
    reason: 'manual',
    source: 'admin',
    organizationId: session.organizationId!,
    details: { note: typeof body.note === 'string' ? body.note : undefined },
  });
  return NextResponse.json({ ok: true });
});

export const DELETE = withOrgPermission('MANAGE_INTEGRATIONS', async (req: NextRequest, _ctx, session) => {
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  const ok = await liftSuppression(id, session.organizationId!);
  if (!ok) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ ok: true });
});
