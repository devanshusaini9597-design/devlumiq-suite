/**
 * POST /api/platform/internal/plan-catalog
 * Receives Plan CMS limits from the landing control plane.
 */
import { NextRequest, NextResponse } from 'next/server';
import { setCatalogOverrides, getCatalogOverrides } from '@/lib/plan-catalog-runtime';

function assertServiceSecret(request: NextRequest): boolean {
  const secret = process.env.PLATFORM_SERVICE_SECRET;
  return Boolean(secret && request.headers.get('x-platform-service-secret') === secret);
}

export async function GET(request: NextRequest) {
  if (!assertServiceSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ plans: getCatalogOverrides() });
}

export async function POST(request: NextRequest) {
  if (!assertServiceSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const plans = (body.plans || {}) as Record<string, unknown>;
  const saved = setCatalogOverrides(plans as any);
  return NextResponse.json({ ok: true, plans: saved });
}
