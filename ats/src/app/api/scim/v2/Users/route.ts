import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createHash, timingSafeEqual } from 'crypto';
import { revealSecret } from '@/lib/org-credentials';

/**
 * SCIM 2.0 Users endpoint (enterprise IdP provisioning).
 * Auth: Bearer token = org SCIM token stored in IntegrationConfig provider=scim
 *
 * GET  /api/scim/v2/Users?filter=userName eq "email@x.com"
 * POST /api/scim/v2/Users  — create/provision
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
    const a = Buffer.from(createHash('sha256').update(plain).digest('hex'));
    const b = Buffer.from(createHash('sha256').update(token).digest('hex'));
    if (a.length === b.length && timingSafeEqual(a, b)) {
      return c;
    }
    if (plain === token) return c;
  }
  return null;
}

function toScimUser(u: {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
}) {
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
  const where: { organizationId: string; email?: string } = {
    organizationId: config.organizationId,
  };
  if (emailMatch) where.email = emailMatch[1].toLowerCase();

  const users = await prisma.user.findMany({ where, take: 100 });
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

  const existing = await prisma.user.findFirst({
    where: { email, organizationId: config.organizationId },
  });
  if (existing) {
    return NextResponse.json(toScimUser(existing), { status: 200 });
  }

  const user = await prisma.user.create({
    data: {
      email,
      name,
      organizationId: config.organizationId,
      role: 'RECRUITER',
      isEmailVerified: true,
      isActive: body.active !== false,
      password: null,
    },
  });

  return NextResponse.json(toScimUser(user), { status: 201 });
}
