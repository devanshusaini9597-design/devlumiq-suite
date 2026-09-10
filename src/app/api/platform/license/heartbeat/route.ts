/**
 * POST /api/platform/license/heartbeat
 * Public (license-key auth). Client installs phone home with aggregate metadata only.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/blog-db';
import { extractLicenseKeyFromRequest, hashLicenseKey } from '@/lib/vendor-license';

export async function POST(request: NextRequest) {
  const key = extractLicenseKeyFromRequest(request);
  if (!key || !key.startsWith('DLQ-')) {
    return NextResponse.json({ error: 'Missing or invalid license key' }, { status: 401 });
  }

  const license = await prisma.vendorLicense.findUnique({
    where: { keyHash: hashLicenseKey(key) },
    include: { installs: true },
  });
  if (!license) {
    return NextResponse.json({ error: 'Unknown license', status: 'INVALID' }, { status: 401 });
  }
  if (license.status === 'REVOKED') {
    return NextResponse.json({ error: 'License revoked', status: 'REVOKED' }, { status: 403 });
  }
  if (license.status === 'EXPIRED') {
    return NextResponse.json({ error: 'License expired', status: 'EXPIRED' }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const installId = String(body.installId || '').trim();
  const domain = String(body.domain || '').trim().toLowerCase().slice(0, 255);
  if (!installId || installId.length < 8) {
    return NextResponse.json({ error: 'installId required' }, { status: 400 });
  }
  if (!domain) {
    return NextResponse.json({ error: 'domain required' }, { status: 400 });
  }

  const existing = license.installs.find((i) => i.installId === installId);
  if (!existing && license.installs.length >= license.maxInstalls) {
    return NextResponse.json(
      {
        error: `Max installs reached (${license.maxInstalls})`,
        status: 'MAX_INSTALLS',
      },
      { status: 403 },
    );
  }

  const tenantCount = Math.max(0, Math.min(1_000_000, Number(body.tenantCount) || 0));
  const operatorEmail = body.operatorEmail
    ? String(body.operatorEmail).trim().toLowerCase().slice(0, 255)
    : null;
  const appVersion = body.appVersion ? String(body.appVersion).trim().slice(0, 64) : null;
  const now = new Date();

  const install = await prisma.vendorInstall.upsert({
    where: {
      licenseId_installId: { licenseId: license.id, installId },
    },
    create: {
      licenseId: license.id,
      installId,
      domain,
      operatorEmail,
      appVersion,
      tenantCount,
      lastSeenAt: now,
    },
    update: {
      domain,
      operatorEmail: operatorEmail ?? undefined,
      appVersion: appVersion ?? undefined,
      tenantCount,
      lastSeenAt: now,
    },
  });

  return NextResponse.json({
    ok: true,
    status: 'ACTIVE',
    license: {
      keyPrefix: license.keyPrefix,
      label: license.label,
      maxInstalls: license.maxInstalls,
    },
    install: {
      id: install.id,
      installId: install.installId,
      domain: install.domain,
      lastSeenAt: install.lastSeenAt.toISOString(),
    },
  });
}
