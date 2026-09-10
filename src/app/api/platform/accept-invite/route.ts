import { NextRequest, NextResponse } from 'next/server';
import { acceptInvite, getInvitePreview } from '@/lib/platform-team';
import { clearUnifiedSessionCookies } from '@/lib/platform-cookies';
import { rateLimit, getClientIp } from '@/lib/rate-limit';

function inviteErrorMessage(code: string) {
  if (code === 'expired') {
    return 'This invitation has expired. Ask your workspace owner to send a new invite from Team settings.';
  }
  if (code === 'inactive') {
    return 'This account is inactive. Contact your workspace owner for help.';
  }
  if (code === 'missing') {
    return 'No invitation token was provided. Open the full link from your invitation.';
  }
  return 'This invitation is not valid. Ask your workspace owner to send a new invite from Team settings.';
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token') || '';
  const result = await getInvitePreview(token);
  if ('error' in result) {
    return NextResponse.json(
      { error: inviteErrorMessage(result.error || 'not_found'), code: result.error },
      { status: 404 },
    );
  }
  return NextResponse.json({ invite: result.invite });
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const limited = rateLimit(`accept-invite:${ip}`, 20, 60 * 60 * 1000);
    if (!limited.success) {
      return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
    }

    const body = await request.json();
    const token = String(body.token || '');
    const password = String(body.password || '');
    const name = body.name ? String(body.name) : undefined;
    if (!token || !password) {
      return NextResponse.json({ error: 'Invitation token and password are required' }, { status: 400 });
    }

    const user = await acceptInvite({ token, password, name });
    const email = encodeURIComponent(user.email);

    // Enterprise flow: activate → workspace login (no auto session).
    // Clear any leftover Owner/demo cookies so the invitee must sign in fresh.
    const response = NextResponse.json({
      success: true,
      redirect: `/login?redirect=/portal&activated=1&email=${email}`,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
    return clearUnifiedSessionCookies(response);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Could not activate invitation' },
      { status: 400 },
    );
  }
}
