import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/blog-db';
import { attachUnifiedSessionCookies } from '@/lib/platform-cookies';
import { provisionUnifiedTenant } from '@/lib/platform-provision';
import { getAtsUrl, getHrmsUrl } from '@/lib/platform-urls';
import { getClientIp, rateLimit } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const limited = rateLimit(`register-bundle:${ip}`, 8, 60 * 60 * 1000);
    if (!limited.success) {
      return NextResponse.json({ error: 'Too many registration attempts. Try again later.' }, { status: 429 });
    }

    const { companyName, email, password, firstName, lastName, plan, atsPlan, hrmsPlan } = await request.json();

    if (!companyName || !email || !password || !firstName || !lastName) {
      return NextResponse.json(
        { error: 'Organization name, work email, password, first name, and last name are required.' },
        { status: 400 },
      );
    }

    if (String(companyName).trim().length < 2) {
      return NextResponse.json({ error: 'Please provide a valid organization name.' }, { status: 400 });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      return NextResponse.json({ error: 'Please provide a valid work email address.' }, { status: 400 });
    }

    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
    }

    // Self-serve signup must always start on FREE. Paid plans are activated only
    // via Stripe checkout / webhooks or Platform Super Admin plan override.
    // Ignoring client-supplied plan/atsPlan/hrmsPlan closes a billing bypass.
    void plan; void atsPlan; void hrmsPlan;
    const { ensurePlatformSchema } = await import('@/lib/ensure-platform-schema');
    await ensurePlatformSchema();

    const result = await provisionUnifiedTenant({
      companyName,
      email,
      password,
      firstName,
      lastName,
      atsPlan: 'FREE',
      hrmsPlan: 'FREE',
    });

    const user = await prisma.platformUser.findUnique({
      where: { id: result.platformUserId },
      include: { platformTenant: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'Registration succeeded but session failed.' }, { status: 500 });
    }

    const atsUrl = getAtsUrl();
    const hrmsUrl = getHrmsUrl();

    const response = NextResponse.json({
      success: true,
      partial: false,
      message: `${companyName.trim()} is ready. Your ATS and HRMS workspaces are provisioned and linked.`,
      redirect: '/portal',
      ats: { url: atsUrl },
      hrms: { url: hrmsUrl },
    });

    return attachUnifiedSessionCookies(response, user, { workspaceApps: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'We could not complete registration.';
    console.error('[register-bundle]', error);
    const lower = message.toLowerCase();
    const title =
      lower.includes('email') && (lower.includes('already') || lower.includes('exists') || lower.includes('operator'))
        ? 'Work email unavailable'
        : lower.includes('password')
          ? 'Password requirements'
          : lower.includes('organization') || lower.includes('company')
            ? 'Organization details'
            : lower.includes('reach') || lower.includes('online') || lower.includes('configured')
              ? 'Service unavailable'
              : 'Unable to create workspace';
    return NextResponse.json({ error: message, title }, { status: 400 });
  }
}
