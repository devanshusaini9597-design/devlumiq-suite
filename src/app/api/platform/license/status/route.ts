/**
 * GET /api/platform/license/status
 * Super Admin on a client install: reports local license config + optional hub check.
 */
import { NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { getClientLicenseConfig, hashLicenseKey, isVendorHubMode } from '@/lib/vendor-license';
import { prisma } from '@/lib/blog-db';

export async function GET() {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const cfg = getClientLicenseConfig();
  if (cfg.vendorMode) {
    const [active, installs] = await Promise.all([
      prisma.vendorLicense.count({ where: { status: 'ACTIVE' } }),
      prisma.vendorInstall.count(),
    ]);
    return NextResponse.json({
      mode: 'vendor_hub',
      vendorMode: true,
      status: 'VENDOR_HUB',
      summary: { activeLicenses: active, installs },
    });
  }

  if (!cfg.licenseKey) {
    return NextResponse.json({
      mode: 'unlicensed',
      vendorMode: false,
      status: 'NONE',
      message: 'No PLATFORM_LICENSE_KEY set (OK for vendor hub or open demos).',
    });
  }

  if (!cfg.hubUrl) {
    return NextResponse.json({
      mode: 'client',
      vendorMode: false,
      status: 'MISCONFIGURED',
      message: 'PLATFORM_VENDOR_HUB_URL is required when PLATFORM_LICENSE_KEY is set.',
      keyPrefix: cfg.licenseKey.slice(0, 8),
      installId: cfg.installId || null,
    });
  }

  try {
    const res = await fetch(`${cfg.hubUrl}/api/platform/license/heartbeat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-platform-license-key': cfg.licenseKey,
      },
      body: JSON.stringify({
        installId: cfg.installId || hashLicenseKey(cfg.licenseKey).slice(0, 24),
        domain: process.env.NEXT_PUBLIC_LANDING_URL || 'unknown',
        operatorEmail: session.email,
        tenantCount: await prisma.platformTenant.count().catch(() => 0),
        appVersion: process.env.npm_package_version || '1.0.0',
      }),
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({
        mode: 'client',
        vendorMode: false,
        status: data.status || 'INVALID',
        message: data.error || 'License check failed',
        keyPrefix: cfg.licenseKey.slice(0, 8),
        installId: cfg.installId || null,
      });
    }
    return NextResponse.json({
      mode: 'client',
      vendorMode: false,
      status: 'ACTIVE',
      keyPrefix: data.license?.keyPrefix || cfg.licenseKey.slice(0, 8),
      label: data.license?.label || null,
      installId: cfg.installId || null,
      hub: cfg.hubUrl,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Hub unreachable';
    return NextResponse.json({
      mode: 'client',
      vendorMode: false,
      status: 'HUB_UNREACHABLE',
      message: msg,
      keyPrefix: cfg.licenseKey.slice(0, 8),
      installId: cfg.installId || null,
    });
  }
}
