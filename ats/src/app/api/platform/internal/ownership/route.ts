/**
 * POST /api/platform/internal/ownership
 * Service-secret: transfer or promote OWNER within an ATS org.
 *
 * body: { orgId, action: 'transfer'|'ensure-owner', fromEmail?, toEmail?, email? }
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';
import { invalidateAllSessions } from '@/lib/auth';

export async function POST(request: NextRequest) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const orgId = String(body.orgId || '');
    const action = String(body.action || '');
    if (!orgId) return NextResponse.json({ error: 'orgId required' }, { status: 400 });

    if (action === 'ensure-owner') {
      const email = String(body.email || '').toLowerCase().trim();
      if (!email) return NextResponse.json({ error: 'email required' }, { status: 400 });
      const user = await prisma.user.findFirst({
        where: { organizationId: orgId, email },
      });
      if (!user) return NextResponse.json({ error: 'User not found in ATS org' }, { status: 404 });

      const owners = await prisma.user.findMany({
        where: { organizationId: orgId, role: 'OWNER', isActive: true },
      });
      if (owners.length === 0) {
        // Promote this user; demote other ADMINs that were sole founders if needed — only set this one as OWNER
        await prisma.user.update({
          where: { id: user.id },
          data: { role: 'OWNER' },
        });
        return NextResponse.json({ success: true, userId: user.id, role: 'OWNER', promoted: true });
      }
      if (owners.some((o) => o.id === user.id)) {
        return NextResponse.json({ success: true, userId: user.id, role: 'OWNER', promoted: false });
      }
      return NextResponse.json({
        success: true,
        userId: owners[0].id,
        role: 'OWNER',
        promoted: false,
        note: 'Org already has an owner',
      });
    }

    if (action === 'transfer') {
      const fromEmail = String(body.fromEmail || '').toLowerCase().trim();
      const toEmail = String(body.toEmail || '').toLowerCase().trim();
      if (!fromEmail || !toEmail) {
        return NextResponse.json({ error: 'fromEmail and toEmail required' }, { status: 400 });
      }

      const from = await prisma.user.findFirst({
        where: { organizationId: orgId, email: fromEmail },
      });
      const to = await prisma.user.findFirst({
        where: { organizationId: orgId, email: toEmail },
      });
      if (!from || !to) {
        return NextResponse.json({ error: 'Both users must exist in the ATS organization' }, { status: 404 });
      }
      if (from.role !== 'OWNER' && from.role !== 'ADMIN' && from.role !== 'SUPER_ADMIN') {
        // Allow transfer from ADMIN during migration
      }
      if (from.id === to.id) {
        return NextResponse.json({ error: 'Cannot transfer to the same user' }, { status: 400 });
      }

      await prisma.$transaction([
        prisma.user.update({ where: { id: to.id }, data: { role: 'OWNER', isActive: true } }),
        prisma.user.update({ where: { id: from.id }, data: { role: 'ADMIN' } }),
      ]);
      await invalidateAllSessions(from.id).catch(() => undefined);
      await invalidateAllSessions(to.id).catch(() => undefined);

      return NextResponse.json({
        success: true,
        previousOwnerId: from.id,
        newOwnerId: to.id,
      });
    }

    if (action === 'ensure-admin') {
      const email = String(body.email || '').toLowerCase().trim();
      const name = String(body.name || email).trim();
      const passwordHash = body.passwordHash as string | undefined;
      const pendingInvite = body.pendingInvite === true;
      const inviteToken = body.inviteToken ? String(body.inviteToken) : null;
      const inviteTokenExpiry = body.inviteTokenExpiry
        ? new Date(String(body.inviteTokenExpiry))
        : null;
      if (!email) return NextResponse.json({ error: 'email required' }, { status: 400 });

      const existing = await prisma.user.findFirst({
        where: { organizationId: orgId, email },
      });
      if (existing) {
        if (existing.role === 'OWNER') {
          return NextResponse.json({ success: true, userId: existing.id, role: existing.role });
        }
        const updated = await prisma.user.update({
          where: { id: existing.id },
          data: {
            role: 'ADMIN',
            isActive: true,
            ...(pendingInvite && inviteToken
              ? {
                  inviteToken,
                  inviteTokenExpiry,
                  isEmailVerified: false,
                  ...(passwordHash ? { password: passwordHash } : {}),
                }
              : {}),
          },
        });
        return NextResponse.json({ success: true, userId: updated.id, role: 'ADMIN' });
      }

      if (!passwordHash) {
        return NextResponse.json({ error: 'passwordHash required to create ATS admin' }, { status: 400 });
      }
      const created = await prisma.user.create({
        data: {
          email,
          name,
          password: passwordHash,
          role: 'ADMIN',
          organizationId: orgId,
          isEmailVerified: !pendingInvite,
          ...(pendingInvite && inviteToken
            ? { inviteToken, inviteTokenExpiry }
            : {}),
        },
      });
      return NextResponse.json({ success: true, userId: created.id, role: 'ADMIN', created: true });
    }

    if (action === 'update-password') {
      const email = String(body.email || '').toLowerCase().trim();
      const passwordHash = String(body.passwordHash || '');
      if (!email || !passwordHash) {
        return NextResponse.json({ error: 'email and passwordHash required' }, { status: 400 });
      }
      const user = await prisma.user.findFirst({ where: { organizationId: orgId, email } });
      if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
      await prisma.user.update({
        where: { id: user.id },
        data: {
          password: passwordHash,
          isEmailVerified: true,
          ...(body.clearInvite
            ? { inviteToken: null, inviteTokenExpiry: null }
            : {}),
        },
      });
      await invalidateAllSessions(user.id).catch(() => undefined);
      return NextResponse.json({ success: true, userId: user.id });
    }

    if (action === 'set-active') {
      const email = String(body.email || '').toLowerCase().trim();
      const isActive = body.isActive === true;
      if (!email) return NextResponse.json({ error: 'email required' }, { status: 400 });
      const user = await prisma.user.findFirst({ where: { organizationId: orgId, email } });
      if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
      if (user.role === 'OWNER' && !isActive) {
        return NextResponse.json({ error: 'Cannot deactivate OWNER' }, { status: 400 });
      }
      await prisma.user.update({ where: { id: user.id }, data: { isActive } });
      if (!isActive) await invalidateAllSessions(user.id).catch(() => undefined);
      return NextResponse.json({ success: true, userId: user.id, isActive });
    }

    if (action === 'update-profile') {
      const email = String(body.email || '').toLowerCase().trim();
      const name = String(body.name || '').trim();
      if (!email || !name) return NextResponse.json({ error: 'email and name required' }, { status: 400 });
      const user = await prisma.user.findFirst({ where: { organizationId: orgId, email } });
      if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
      await prisma.user.update({ where: { id: user.id }, data: { name } });
      return NextResponse.json({ success: true, userId: user.id });
    }

    if (action === 'refresh-invite') {
      const email = String(body.email || '').toLowerCase().trim();
      const inviteToken = String(body.inviteToken || '');
      const inviteTokenExpiry = body.inviteTokenExpiry
        ? new Date(String(body.inviteTokenExpiry))
        : null;
      if (!email || !inviteToken) {
        return NextResponse.json({ error: 'email and inviteToken required' }, { status: 400 });
      }
      const user = await prisma.user.findFirst({ where: { organizationId: orgId, email } });
      if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
      await prisma.user.update({
        where: { id: user.id },
        data: { inviteToken, inviteTokenExpiry, isEmailVerified: false },
      });
      return NextResponse.json({ success: true, userId: user.id });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (e) {
    console.error('[internal/ownership ATS]', e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Ownership operation failed' },
      { status: 500 },
    );
  }
}
