/**
 * POST /api/platform/license/heartbeat-proxy
 * Server-side proxy so the license key never ships to the browser.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { getClientLicenseConfig } from '@/lib/vendor-license';
import { prisma } from '@/lib/blog-db';

export async function POST(request: NextRequest) {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const cfg = getClientLicenseConfig();
  if (cfg.vendorMode || !cfg.licenseKey || !cfg.hubUrl) {
    return new NextResponse(null, { status: 204 });
  }

  const body = await request.json().catch(() => ({}));
  const tenantCount =
    typeof body.tenantCount === 'number'
      ? body.tenantCount
      : await prisma.platformTenant.count().catch(() => 0);

  const domain =
    process.env.NEXT_PUBLIC_LANDING_URL?.replace(/^https?:\/\//, '').replace(/\/$/, '') ||
    request.headers.get('host') ||
    'unknown';

  try {
    const res = await fetch(`${cfg.hubUrl}/api/platform/license/heartbeat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-platform-license-key': cfg.licenseKey,
      },
      body: JSON.stringify({
        installId: cfg.installId || `fallback-${cfg.licenseKey.slice(-12)}`,
        domain,
        operatorEmail: body.operatorEmail || session.email,
        tenantCount,
        appVersion: process.env.npm_package_version || '1.0.0',
      }),
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Hub unreachable';
    return NextResponse.json({ error: msg, status: 'HUB_UNREACHABLE' }, { status: 502 });
  }
}
