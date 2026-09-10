/**
 * POST /api/platform/internal/ownership
 * Service-secret: transfer or promote OWNER within an HRMS company.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';

export async function POST(request: NextRequest) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const companyId = String(body.companyId || '');
    const action = String(body.action || '');
    if (!companyId) return NextResponse.json({ error: 'companyId required' }, { status: 400 });

    if (action === 'ensure-owner') {
      const email = String(body.email || '').toLowerCase().trim();
      if (!email) return NextResponse.json({ error: 'email required' }, { status: 400 });
      const user = await prisma.authUser.findFirst({ where: { companyId, email } });
      if (!user) return NextResponse.json({ error: 'User not found in HRMS company' }, { status: 404 });

      const owners = await prisma.authUser.findMany({
        where: { companyId, role: 'OWNER', isActive: true },
      });
      if (owners.length === 0) {
        await prisma.authUser.update({ where: { id: user.id }, data: { role: 'OWNER' } });
        await prisma.employee.updateMany({
          where: { companyId, email },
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
      });
    }

    if (action === 'transfer') {
      const fromEmail = String(body.fromEmail || '').toLowerCase().trim();
      const toEmail = String(body.toEmail || '').toLowerCase().trim();
      if (!fromEmail || !toEmail) {
        return NextResponse.json({ error: 'fromEmail and toEmail required' }, { status: 400 });
      }

      const from = await prisma.authUser.findFirst({ where: { companyId, email: fromEmail } });
      const to = await prisma.authUser.findFirst({ where: { companyId, email: toEmail } });
      if (!from || !to) {
        return NextResponse.json({ error: 'Both users must exist in the HRMS company' }, { status: 404 });
      }
      if (from.id === to.id) {
        return NextResponse.json({ error: 'Cannot transfer to the same user' }, { status: 400 });
      }

      await prisma.$transaction([
        prisma.authUser.update({ where: { id: to.id }, data: { role: 'OWNER', isActive: true } }),
        prisma.authUser.update({ where: { id: from.id }, data: { role: 'HR_ADMIN' } }),
        prisma.employee.updateMany({ where: { companyId, email: toEmail }, data: { role: 'OWNER' } }),
        prisma.employee.updateMany({ where: { companyId, email: fromEmail }, data: { role: 'HR_ADMIN' } }),
      ]);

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
      if (!email) return NextResponse.json({ error: 'email required' }, { status: 400 });

      const existing = await prisma.authUser.findFirst({ where: { companyId, email } });
      if (existing) {
        if (existing.role === 'OWNER') {
          return NextResponse.json({ success: true, userId: existing.id, role: existing.role });
        }
        const updated = await prisma.authUser.update({
          where: { id: existing.id },
          data: {
            role: 'HR_ADMIN',
            isActive: true,
            ...(passwordHash ? { passwordHash } : {}),
          },
        });
        await prisma.employee.updateMany({
          where: { companyId, email },
          data: { role: 'HR_ADMIN' },
        });
        return NextResponse.json({ success: true, userId: updated.id, role: 'HR_ADMIN' });
      }

      if (!passwordHash) {
        return NextResponse.json({ error: 'passwordHash required to create HRMS admin' }, { status: 400 });
      }
      const created = await prisma.authUser.create({
        data: {
          companyId,
          email,
          name,
          passwordHash,
          role: 'HR_ADMIN',
        },
      });
      return NextResponse.json({ success: true, userId: created.id, role: 'HR_ADMIN', created: true });
    }

    if (action === 'update-password') {
      const email = String(body.email || '').toLowerCase().trim();
      const passwordHash = String(body.passwordHash || '');
      if (!email || !passwordHash) {
        return NextResponse.json({ error: 'email and passwordHash required' }, { status: 400 });
      }
      const user = await prisma.authUser.findFirst({ where: { companyId, email } });
      if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
      await prisma.authUser.update({
        where: { id: user.id },
        data: { passwordHash, tokenVersion: { increment: 1 } },
      });
      return NextResponse.json({ success: true, userId: user.id });
    }

    if (action === 'set-active') {
      const email = String(body.email || '').toLowerCase().trim();
      const isActive = body.isActive === true;
      if (!email) return NextResponse.json({ error: 'email required' }, { status: 400 });
      const user = await prisma.authUser.findFirst({ where: { companyId, email } });
      if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
      if (user.role === 'OWNER' && !isActive) {
        return NextResponse.json({ error: 'Cannot deactivate OWNER' }, { status: 400 });
      }
      await prisma.authUser.update({
        where: { id: user.id },
        data: { isActive, tokenVersion: { increment: 1 } },
      });
      return NextResponse.json({ success: true, userId: user.id, isActive });
    }

    if (action === 'update-profile') {
      const email = String(body.email || '').toLowerCase().trim();
      const name = String(body.name || '').trim();
      if (!email || !name) return NextResponse.json({ error: 'email and name required' }, { status: 400 });
      const user = await prisma.authUser.findFirst({ where: { companyId, email } });
      if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
      await prisma.authUser.update({ where: { id: user.id }, data: { name } });
      return NextResponse.json({ success: true, userId: user.id });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (e) {
    console.error('[internal/ownership HRMS]', e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Ownership operation failed' },
      { status: 500 },
    );
  }
}
