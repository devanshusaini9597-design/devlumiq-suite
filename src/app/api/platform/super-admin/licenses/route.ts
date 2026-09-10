/**
 * GET  /api/platform/super-admin/licenses — list licenses + installs
 * POST /api/platform/super-admin/licenses — create license (returns plaintext key once)
 */
import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';
import { generateLicenseKey, isVendorHubMode } from '@/lib/vendor-license';
import { recordAudit } from '@/lib/platform-audit';

export async function GET() {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (!isVendorHubMode()) {
    return NextResponse.json({
      vendorMode: false,
      licenses: [],
      summary: { active: 0, revoked: 0, installs: 0, online24h: 0 },
    });
  }

  const licenses = await prisma.vendorLicense.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      installs: { orderBy: { lastSeenAt: 'desc' } },
    },
  });

  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const installs = licenses.flatMap((l) => l.installs);
  const summary = {
    active: licenses.filter((l) => l.status === 'ACTIVE').length,
    revoked: licenses.filter((l) => l.status === 'REVOKED').length,
    installs: installs.length,
    online24h: installs.filter((i) => i.lastSeenAt.getTime() >= dayAgo).length,
  };

  return NextResponse.json({
    vendorMode: true,
    summary,
    licenses: licenses.map((l) => ({
      id: l.id,
      keyPrefix: l.keyPrefix,
      label: l.label,
      clientName: l.clientName,
      clientEmail: l.clientEmail,
      status: l.status,
      maxInstalls: l.maxInstalls,
      notes: l.notes,
      createdAt: l.createdAt.toISOString(),
      revokedAt: l.revokedAt?.toISOString() ?? null,
      installs: l.installs.map((i) => ({
        id: i.id,
        installId: i.installId,
        domain: i.domain,
        operatorEmail: i.operatorEmail,
        appVersion: i.appVersion,
        tenantCount: i.tenantCount,
        lastSeenAt: i.lastSeenAt.toISOString(),
        createdAt: i.createdAt.toISOString(),
      })),
    })),
  });
}

export async function POST(request: NextRequest) {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (!isVendorHubMode()) {
    return NextResponse.json(
      { error: 'Set PLATFORM_VENDOR_MODE=true on this hub to issue licenses.' },
      { status: 400 },
    );
  }

  const body = await request.json().catch(() => ({}));
  const label = String(body.label || '').trim();
  if (!label) {
    return NextResponse.json({ error: 'label is required' }, { status: 400 });
  }

  const maxInstalls = Math.max(1, Math.min(50, Number(body.maxInstalls) || 1));
  const { key, keyPrefix, keyHash } = generateLicenseKey();

  const license = await prisma.vendorLicense.create({
    data: {
      keyHash,
      keyPrefix,
      label,
      clientName: body.clientName ? String(body.clientName).trim() : null,
      clientEmail: body.clientEmail ? String(body.clientEmail).trim().toLowerCase() : null,
      maxInstalls,
      notes: body.notes ? String(body.notes).trim() : null,
      status: 'ACTIVE',
    },
  });

  await recordAudit({
    action: 'LICENSE_CREATE',
    actor: session,
    metadata: { licenseId: license.id, keyPrefix, label },
  });

  return NextResponse.json({
    id: license.id,
    key, // shown once
    keyPrefix,
    label: license.label,
    clientName: license.clientName,
    clientEmail: license.clientEmail,
    maxInstalls: license.maxInstalls,
    status: license.status,
    createdAt: license.createdAt.toISOString(),
    message: 'Copy this license key now — it will not be shown again.',
  });
}
