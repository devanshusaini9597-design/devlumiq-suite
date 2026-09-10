import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { changeOwnPassword } from '@/lib/platform-team';
import { attachUnifiedSessionCookies } from '@/lib/platform-cookies';
import { prisma } from '@/lib/blog-db';

export async function POST(request: NextRequest) {
  const session = await getPlatformSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const newPassword = String(body.newPassword || '');
    const currentPassword = body.currentPassword ? String(body.currentPassword) : undefined;
    const forced = session.mustChangePassword === true;

    const updated = await changeOwnPassword({
      userId: session.id,
      newPassword,
      currentPassword,
      skipCurrentCheck: forced,
    });

    const sessionUser = await prisma.platformUser.findUnique({
      where: { id: updated.id },
      include: { platformTenant: true },
    });
    if (!sessionUser) {
      return NextResponse.json({ error: 'Password updated but session refresh failed' }, { status: 500 });
    }

    const response = NextResponse.json({
      success: true,
      redirect: '/portal',
    });
    return attachUnifiedSessionCookies(response, sessionUser, { workspaceApps: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Could not change password' },
      { status: 400 },
    );
  }
}
