import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import bcrypt from 'bcryptjs';
import { revealSecret } from '@/lib/company-credentials';

/**
 * SCIM 2.0 Users for HRMS AuthUser provisioning.
 * Auth: Bearer token stored in IntegrationConfig provider=scim
 */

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

function toScimUser(u: { id: string; email: string; name: string; isActive: boolean }) {
  return {
    schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
    id: u.id,
    userName: u.email,
    name: { formatted: u.name },
    active: u.isActive,
    emails: [{ value: u.email, primary: true }],
    meta: { resourceType: 'User' },
  };
}

export async function GET(request: NextRequest) {
  const config = await authenticateScim(request);
  if (!config) return NextResponse.json({ detail: 'Unauthorized' }, { status: 401 });

  const filter = new URL(request.url).searchParams.get('filter') || '';
  const emailMatch = /userName eq "([^"]+)"/i.exec(filter);
  const where: { companyId: string; email?: string } = { companyId: config.companyId };
  if (emailMatch) where.email = emailMatch[1].toLowerCase();

  const users = await prisma.authUser.findMany({ where, take: 100 });
  return NextResponse.json({
    schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
    totalResults: users.length,
    Resources: users.map(toScimUser),
  });
}

export async function POST(request: NextRequest) {
  const config = await authenticateScim(request);
  if (!config) return NextResponse.json({ detail: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const email = String(body.userName || body.emails?.[0]?.value || '')
    .toLowerCase()
    .trim();
  const name = body.name?.formatted || body.displayName || email;
  if (!email) {
    return NextResponse.json({ detail: 'userName required' }, { status: 400 });
  }

  const existing = await prisma.authUser.findFirst({
    where: { email, companyId: config.companyId },
  });
  if (existing) {
    return NextResponse.json(toScimUser(existing), { status: 200 });
  }

  const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
  const user = await prisma.authUser.create({
    data: {
      email,
      name,
      companyId: config.companyId,
      role: 'EMPLOYEE',
      isActive: body.active !== false,
      passwordHash,
    },
  });

  return NextResponse.json(toScimUser(user), { status: 201 });
}
