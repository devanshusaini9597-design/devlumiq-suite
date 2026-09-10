/**
 * GET/POST /api/platform/team — list, invite, transfer, edit, deactivate, remove, resend.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import {
  inviteTenantAdmin,
  listTeam,
  removeMember,
  resendInvite,
  setMemberActive,
  transferOwnership,
  updateMember,
} from '@/lib/platform-team';

export async function GET() {
  const user = await getPlatformSession();
  if (!user?.platformTenantId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const team = await listTeam(user.platformTenantId);
    return NextResponse.json({
      team,
      me: {
        id: user.id,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword ?? false,
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to load team' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const user = await getPlatformSession();
  if (!user?.platformTenantId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const action = String(body.action || '');

    if (action === 'transfer-ownership') {
      const toUserId = String(body.toUserId || '');
      if (!toUserId) {
        return NextResponse.json({ error: 'toUserId required' }, { status: 400 });
      }
      const team = await transferOwnership({
        platformTenantId: user.platformTenantId,
        actorUserId: user.id,
        toUserId,
      });
      return NextResponse.json({ success: true, team });
    }

    if (action === 'invite-admin') {
      const email = String(body.email || '');
      const name = String(body.name || '');
      if (!email || !name) {
        return NextResponse.json({ error: 'name and email are required' }, { status: 400 });
      }
      const result = await inviteTenantAdmin({
        platformTenantId: user.platformTenantId,
        actorUserId: user.id,
        email,
        name,
      });
      return NextResponse.json({ success: true, ...result });
    }

    if (action === 'resend-invite') {
      const memberId = String(body.memberId || '');
      if (!memberId) {
        return NextResponse.json({ error: 'memberId required' }, { status: 400 });
      }
      const result = await resendInvite({
        platformTenantId: user.platformTenantId,
        actorUserId: user.id,
        memberId,
      });
      return NextResponse.json({ success: true, ...result });
    }

    if (action === 'update-member') {
      const memberId = String(body.memberId || '');
      const name = String(body.name || '');
      if (!memberId || !name) {
        return NextResponse.json({ error: 'memberId and name are required' }, { status: 400 });
      }
      const team = await updateMember({
        platformTenantId: user.platformTenantId,
        actorUserId: user.id,
        memberId,
        name,
      });
      return NextResponse.json({ success: true, team });
    }

    if (action === 'set-active') {
      const memberId = String(body.memberId || '');
      const isActive = body.isActive === true;
      if (!memberId) {
        return NextResponse.json({ error: 'memberId required' }, { status: 400 });
      }
      const team = await setMemberActive({
        platformTenantId: user.platformTenantId,
        actorUserId: user.id,
        memberId,
        isActive,
      });
      return NextResponse.json({ success: true, team });
    }

    if (action === 'remove-member') {
      const memberId = String(body.memberId || '');
      if (!memberId) {
        return NextResponse.json({ error: 'memberId required' }, { status: 400 });
      }
      const team = await removeMember({
        platformTenantId: user.platformTenantId,
        actorUserId: user.id,
        memberId,
      });
      return NextResponse.json({ success: true, team });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Team operation failed' },
      { status: 400 },
    );
  }
}
