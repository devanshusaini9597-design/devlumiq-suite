import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createHash, timingSafeEqual } from 'crypto';
import { revealSecret } from '@/lib/org-credentials';

async function authenticateScim(request: NextRequest) {
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return null;
  const configs = await prisma.integrationConfig.findMany({
    where: { provider: 'scim', enabled: true },
  });
  for (const c of configs) {
    const plain = revealSecret(c.accessToken);
    if (!plain) continue;
    if (plain === token) return c;
    const a = Buffer.from(createHash('sha256').update(plain).digest('hex'));
    const b = Buffer.from(createHash('sha256').update(token).digest('hex'));
    if (a.length === b.length && timingSafeEqual(a, b)) return c;
  }
  return null;
}

/** PATCH/DELETE — deactivate or update SCIM user (enterprise offboarding). */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const config = await authenticateScim(request);
  if (!config) return NextResponse.json({ detail: 'Unauthorized' }, { status: 401 });
  const { id } = await params;

  const user = await prisma.user.findFirst({
    where: { id, organizationId: config.organizationId },
  });
  if (!user) return NextResponse.json({ detail: 'Not found' }, { status: 404 });

  const body = await request.json();
  const ops = Array.isArray(body.Operations) ? body.Operations : [];
  let isActive = user.isActive;
  let name = user.name;
  for (const op of ops) {
    if (op.path === 'active' || op.path === 'Active') {
      isActive = Boolean(op.value);
    }
    if (op.path === 'name.formatted' || op.path === 'displayName') {
      name = String(op.value || name);
    }
    if (op.op === 'replace' && typeof op.value?.active === 'boolean') {
      isActive = op.value.active;
    }
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { isActive, name },
  });

  return NextResponse.json({
    schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
    id: updated.id,
    userName: updated.email,
    name: { formatted: updated.name },
    active: updated.isActive,
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const config = await authenticateScim(request);
  if (!config) return NextResponse.json({ detail: 'Unauthorized' }, { status: 401 });
  const { id } = await params;

  const user = await prisma.user.findFirst({
    where: { id, organizationId: config.organizationId },
  });
  if (!user) return NextResponse.json({ detail: 'Not found' }, { status: 404 });

  await prisma.user.update({ where: { id }, data: { isActive: false } });
  return new NextResponse(null, { status: 204 });
}
