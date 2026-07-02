import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/register-bundle
 *
 * Unified registration endpoint that provisions a tenant in BOTH
 * the ATS and HRMS apps under one company name + email.
 *
 * This solves the architectural gap where a user had to register
 * separately in each app. Now the landing site handles it in one step.
 *
 * Flow:
 *   1. Register in ATS → get orgId + userId + token
 *   2. Register in HRMS → get hrmsOrgId + userId + token
 *   3. Link them via the ATS→HRMS sync endpoint (sets atsOrgId on HRMS org)
 *   4. Return both tokens + login URLs
 *
 * Body: { companyName, email, password, firstName, lastName }
 */
export async function POST(request: NextRequest) {
  const ATS_URL  = process.env.NEXT_PUBLIC_ATS_URL  || process.env.ATS_INTERNAL_URL  || 'http://localhost:3001';
  const HRMS_URL = process.env.NEXT_PUBLIC_HRMS_URL || process.env.HRMS_INTERNAL_URL || 'http://localhost:3002';
  const BUNDLE_LINK_SECRET = process.env.HRMS_SYNC_SECRET || '';

  try {
    const { companyName, email, password, firstName, lastName } = await request.json();

    // ── Validation ────────────────────────────────────────────────────────────
    if (!companyName || !email || !password || !firstName || !lastName) {
      return NextResponse.json(
        { error: 'companyName, email, password, firstName, and lastName are required.' },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters.' },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 });
    }

    const name = `${firstName} ${lastName}`.trim();

    // ── Step 1: Register in ATS ───────────────────────────────────────────────
    const atsRegRes = await fetch(`${ATS_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ companyName, email, password, name }),
    });

    let atsData: any;
    try {
      atsData = await atsRegRes.json();
    } catch {
      return NextResponse.json(
        { error: 'ATS registration failed: invalid response from ATS server.' },
        { status: 502 }
      );
    }

    if (!atsRegRes.ok) {
      return NextResponse.json(
        { error: `ATS registration failed: ${atsData?.error || atsData?.message || 'Unknown error'}` },
        { status: atsRegRes.status }
      );
    }

    const atsOrgId   = atsData?.organization?.id || atsData?.orgId || null;
    const atsUserId  = atsData?.user?.id          || atsData?.userId || null;

    // ── Step 2: Register in HRMS ──────────────────────────────────────────────
    const hrmsRegRes = await fetch(`${HRMS_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ companyName, email, password, name }),
    });

    let hrmsData: any;
    try {
      hrmsData = await hrmsRegRes.json();
    } catch {
      // ATS registered but HRMS failed — still return ATS success with a warning
      return NextResponse.json({
        success: true,
        partial: true,
        warning: 'ATS registration succeeded but HRMS registration failed. You can register for HRMS separately.',
        ats: {
          loginUrl: `${ATS_URL}/login`,
          orgId: atsOrgId,
        },
        hrms: null,
      });
    }

    if (!hrmsRegRes.ok) {
      return NextResponse.json({
        success: true,
        partial: true,
        warning: `ATS registration succeeded. HRMS registration failed: ${hrmsData?.error || 'Unknown error'}. You can register for HRMS separately.`,
        ats: {
          loginUrl: `${ATS_URL}/login`,
          orgId: atsOrgId,
        },
        hrms: null,
      });
    }

    const hrmsOrgId  = hrmsData?.organization?.id || hrmsData?.orgId || null;

    // ── Step 3: Link ATS org → HRMS org ──────────────────────────────────────
    // This sets atsOrgId on the HRMS organization so the hired→employee sync
    // knows which HRMS org to create employee records in.
    if (atsOrgId && hrmsOrgId && BUNDLE_LINK_SECRET) {
      try {
        await fetch(`${HRMS_URL}/api/hrms/sync/link-org`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-sync-secret': BUNDLE_LINK_SECRET,
          },
          body: JSON.stringify({ hrmsOrgId, atsOrgId }),
        });
      } catch {
        // Non-fatal — the apps are registered, linking can be done manually
        console.warn('[bundle-register] Failed to link ATS→HRMS orgs, continuing.');
      }
    }

    // ── Step 4: Return success ────────────────────────────────────────────────
    return NextResponse.json({
      success: true,
      partial: false,
      message: `Welcome to Workflow.mk! Your ATS and HRMS accounts have been created for ${companyName}.`,
      ats: {
        loginUrl: `${ATS_URL}/login`,
        orgId: atsOrgId,
        userId: atsUserId,
      },
      hrms: {
        loginUrl: `${HRMS_URL}/login`,
        orgId: hrmsOrgId,
      },
    });

  } catch (error: any) {
    console.error('[bundle-register] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Bundle registration failed: ' + error.message },
      { status: 500 }
    );
  }
}
