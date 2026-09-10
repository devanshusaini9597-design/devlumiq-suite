import { NextRequest, NextResponse } from 'next/server';
import { refreshAtsDemoWorkspace } from '@/lib/refresh-demo-workspace';
import { safeEqual } from '@/lib/webhook-auth';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

function allowProdSeed(): boolean {
  const v = process.env.ALLOW_PROD_SEED?.trim().replace(/^["']|["']$/g, '').replace(/\r/g, '').toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}

function cleanSecret(value: string | undefined): string {
  return (value ?? '').trim().replace(/^["']|["']$/g, '').replace(/\r/g, '');
}

/**
 * POST /api/admin/seed-demo
 * Header: x-bootstrap-secret: <SUPER_ADMIN_BOOTSTRAP_SECRET>
 * Query-string secrets are rejected (they leak via access logs / Referer).
 * Refreshes demo workspace (jobs, candidates, etc.) on production Postgres.
 * Only touches devlumiq-demo — other tenants are preserved.
 */
export async function POST(request: NextRequest) {
  const bootstrapSecret = cleanSecret(process.env.SUPER_ADMIN_BOOTSTRAP_SECRET);
  const headerSecret = cleanSecret(request.headers.get('x-bootstrap-secret') ?? undefined);

  if (!bootstrapSecret || !headerSecret || !safeEqual(headerSecret, bootstrapSecret)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (!allowProdSeed()) {
    return NextResponse.json({ error: 'Production seeding is disabled' }, { status: 404 });
  }
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: 'DATABASE_URL is not configured' }, { status: 500 });
  }

  try {
    await refreshAtsDemoWorkspace();
    return NextResponse.json({
      ok: true,
      message: 'ATS demo workspace seeded (devlumiq-demo). Login: recruiter@demo.devlumiq.com / Demo@1234',
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Seed failed';
    console.error('[admin/seed-demo]', e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
