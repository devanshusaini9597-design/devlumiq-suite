import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { attachUnifiedSessionCookies } from '@/lib/platform-cookies';
import { signPlatformHandoff, safeAppNextPath } from '@/lib/platform-handoff';
import { cleanHttpUrl, clientAtsUrl, clientHrmsUrl, PRODUCTION_URLS } from '@/lib/platform-urls';

type AppId = 'ats' | 'hrms';

function publicAppUrl(app: AppId): string {
  if (app === 'ats') {
    return cleanHttpUrl(clientAtsUrl(), PRODUCTION_URLS.ats) || PRODUCTION_URLS.ats;
  }
  return cleanHttpUrl(clientHrmsUrl(), PRODUCTION_URLS.hrms) || PRODUCTION_URLS.hrms;
}

function destinationPath(app: AppId): string {
  return app === 'ats' ? '/dashboard' : '/hrms/dashboard';
}

async function probeReachable(baseUrl: string): Promise<{
  ok: boolean;
  httpStatus: number;
  code: 'OK' | 'NOT_FOUND' | 'UNAVAILABLE' | 'BAD_GATEWAY';
}> {
  const healthUrl = `${baseUrl.replace(/\/$/, '')}/api/health`;
  try {
    const res = await fetch(healthUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
      redirect: 'follow',
    });
    // ATS: 200; HRMS may return 207 when degraded but still serving
    if (res.ok || res.status === 207) return { ok: true, httpStatus: res.status, code: 'OK' };
    if (res.status === 404) return { ok: false, httpStatus: 404, code: 'NOT_FOUND' };
    if (res.status >= 500) return { ok: false, httpStatus: res.status, code: 'BAD_GATEWAY' };
    return { ok: false, httpStatus: res.status, code: 'UNAVAILABLE' };
  } catch {
    return { ok: false, httpStatus: 0, code: 'UNAVAILABLE' };
  }
}

export async function GET(request: NextRequest) {
  const user = await getPlatformSession();
  if (!user) {
    return NextResponse.json({ error: 'Sign in required', code: 'UNAUTHORIZED' }, { status: 401 });
  }
  if (user.role === 'SUPER_ADMIN' && !user.platformTenantId) {
    return NextResponse.json(
      { error: 'Open applications from a company workspace.', code: 'WORKSPACE_REQUIRED' },
      { status: 403 },
    );
  }

  const app = (request.nextUrl.searchParams.get('app') || '').toLowerCase() as AppId;
  if (app !== 'ats' && app !== 'hrms') {
    return NextResponse.json({ error: 'Unknown application', code: 'NOT_FOUND' }, { status: 404 });
  }

  const linked =
    app === 'ats'
      ? !!user.platformTenant?.atsOrgId
      : !!user.platformTenant?.hrmsCompanyId;
  if (!linked) {
    return NextResponse.json(
      {
        error: `${app.toUpperCase()} is not linked to this workspace yet.`,
        code: 'NOT_LINKED',
        app,
      },
      { status: 404 },
    );
  }

  if (app === 'ats' && !user.atsUserId) {
    return NextResponse.json(
      {
        error: 'Your portal user is not linked to an ATS account yet.',
        code: 'NOT_LINKED',
        app,
      },
      { status: 404 },
    );
  }
  if (app === 'hrms' && !user.hrmsAuthUserId) {
    return NextResponse.json(
      {
        error: 'Your portal user is not linked to an HRMS account yet.',
        code: 'NOT_LINKED',
        app,
      },
      { status: 404 },
    );
  }

  const baseUrl = publicAppUrl(app);
  if (!baseUrl) {
    return NextResponse.json(
      {
        error: `${app.toUpperCase()} URL is not configured.`,
        code: 'NOT_FOUND',
        app,
      },
      { status: 404 },
    );
  }

  const probe = await probeReachable(baseUrl);
  if (!probe.ok) {
    const status =
      probe.code === 'NOT_FOUND' ? 404 : probe.code === 'BAD_GATEWAY' ? 502 : 503;
    return NextResponse.json(
      {
        error:
          probe.code === 'NOT_FOUND'
            ? `${app.toUpperCase()} could not be found at the configured address.`
            : `${app.toUpperCase()} is temporarily unavailable. Please try again in a moment.`,
        code: probe.code,
        app,
        httpStatus: probe.httpStatus,
        baseUrl,
        healthUrl: `${baseUrl}/api/health`,
      },
      { status },
    );
  }

  const nextPath = safeAppNextPath(app, destinationPath(app));
  const forWorkspace = true;
  const atsRole =
    user.role === 'OWNER' || user.role === 'SUPER_ADMIN'
      ? 'OWNER'
      : 'ADMIN';
  const hrmsRole =
    user.role === 'OWNER' || user.role === 'SUPER_ADMIN'
      ? 'OWNER'
      : 'HR_ADMIN';

  let handoffToken: string;
  try {
    handoffToken = signPlatformHandoff(
      app === 'ats'
        ? {
            app: 'ats',
            email: user.email,
            name: user.name,
            role: atsRole,
            atsUserId: user.atsUserId!,
            organizationId: user.platformTenant?.atsOrgId ?? null,
            tokenVersion: user.tokenVersion,
          }
        : {
            app: 'hrms',
            email: user.email,
            name: user.name,
            role: hrmsRole,
            hrmsAuthUserId: user.hrmsAuthUserId!,
            tokenVersion: user.tokenVersion,
          },
    );
  } catch {
    return NextResponse.json(
      {
        error: 'Could not create a secure handoff. Check PLATFORM_SESSION_SECRET on the landing app.',
        code: 'BAD_GATEWAY',
        app,
      },
      { status: 502 },
    );
  }

  const handoffUrl = new URL('/api/auth/platform-handoff', `${baseUrl}/`);
  handoffUrl.searchParams.set('token', handoffToken);
  handoffUrl.searchParams.set('next', nextPath);

  const response = NextResponse.json({
    ok: true,
    app,
    url: handoffUrl.toString(),
    baseUrl,
    healthUrl: `${baseUrl}/api/health`,
    nextPath,
  });

  return attachUnifiedSessionCookies(response, user, { workspaceApps: forWorkspace });
}
