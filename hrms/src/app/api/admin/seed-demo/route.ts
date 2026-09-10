import { NextRequest, NextResponse } from 'next/server';
import { main as seedHrmsDemo } from '../../../../../prisma/seed';
import { timingSafeEqual } from 'crypto';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

function allowProdSeed(): boolean {
  const v = process.env.ALLOW_PROD_SEED?.trim().replace(/^["']|["']$/g, '').toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}

function cleanSecret(value: string | undefined): string {
  return (value ?? '').trim().replace(/^["']|["']$/g, '').replace(/\r\n/g, '');
}

/**
 * Seeds full HRMS demo workspace (~200 employees, payroll, leave, etc.).
 * Header: x-bootstrap-secret (query secrets are rejected — they leak in logs).
 * Requires ALLOW_PROD_SEED=true on the deployment.
 */
export async function POST(request: NextRequest) {
  const bootstrapSecret = cleanSecret(process.env.SUPER_ADMIN_BOOTSTRAP_SECRET);
  const headerSecret = cleanSecret(request.headers.get('x-bootstrap-secret') ?? undefined);

  if (!bootstrapSecret || !headerSecret) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  try {
    const a = Buffer.from(headerSecret);
    const b = Buffer.from(bootstrapSecret);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (!allowProdSeed()) {
    return NextResponse.json({ error: 'Production seeding is disabled' }, { status: 404 });
  }
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: 'DATABASE_URL is not configured' }, { status: 500 });
  }

  try {
    await seedHrmsDemo();
    return NextResponse.json({
      ok: true,
      message: 'HRMS demo workspace seeded (devlumiq-demo). Login: hradmin@demo.devlumiq.com / Demo@1234',
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Seed failed';
    console.error('[admin/seed-demo]', e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
