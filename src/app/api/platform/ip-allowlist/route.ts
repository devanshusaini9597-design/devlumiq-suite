/**
 * Workspace IP / CIDR allowlist.
 * Empty list = allow all. Non-empty = only listed IPs may use portal APIs for that tenant.
 */
import { NextRequest } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { jsonWithRequestId } from '@/lib/request-id';
import { getClientIp } from '@/lib/rate-limit';
import {
  isIpAllowedForTenant,
  listIpAllowlist,
  normalizeCidr,
} from '@/lib/platform-sessions';
import { prisma } from '@/lib/blog-db';

async function assertTenantAdmin(tenantId: string, request: NextRequest) {
  const user = await getPlatformSession();
  if (!user) return { error: jsonWithRequestId(request, { error: 'Unauthorized' }, { status: 401 }) };
  if (user.role === 'SUPER_ADMIN') return { user };
  if (user.platformTenantId !== tenantId) {
    return { error: jsonWithRequestId(request, { error: 'Forbidden' }, { status: 403 }) };
  }
  if (user.role !== 'OWNER' && user.role !== 'TENANT_ADMIN') {
    return { error: jsonWithRequestId(request, { error: 'Owner or admin required' }, { status: 403 }) };
  }
  return { user };
}

export async function GET(request: NextRequest) {
  const tenantId = new URL(request.url).searchParams.get('tenantId');
  if (!tenantId) return jsonWithRequestId(request, { error: 'tenantId required' }, { status: 400 });

  const access = await assertTenantAdmin(tenantId, request);
  if ('error' in access && access.error) return access.error;

  const entries = await listIpAllowlist(tenantId);
  const clientIp = getClientIp(request);
  const allowed = await isIpAllowedForTenant(tenantId, clientIp);

  return jsonWithRequestId(request, {
    tenantId,
    entries: entries.map((e) => ({
      id: e.id,
      cidr: e.cidr,
      label: e.label,
      createdAt: e.createdAt.toISOString(),
      createdBy: e.createdBy,
    })),
    clientIp,
    clientAllowed: allowed,
    enforced: entries.length > 0,
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const tenantId = body.tenantId as string | undefined;
  if (!tenantId) return jsonWithRequestId(request, { error: 'tenantId required' }, { status: 400 });

  const access = await assertTenantAdmin(tenantId, request);
  if ('error' in access && access.error) return access.error;

  const cidr = normalizeCidr(String(body.cidr || ''));
  if (!cidr) {
    return jsonWithRequestId(
      request,
      { error: 'Enter a valid IPv4 address or CIDR (e.g. 203.0.113.10 or 203.0.113.0/24).' },
      { status: 400 },
    );
  }

  try {
    const entry = await prisma.platformIpAllowlist.create({
      data: {
        platformTenantId: tenantId,
        cidr,
        label: typeof body.label === 'string' ? body.label.trim().slice(0, 80) || null : null,
        createdBy: access.user!.id,
      },
    });
    return jsonWithRequestId(request, {
      ok: true,
      entry: {
        id: entry.id,
        cidr: entry.cidr,
        label: entry.label,
        createdAt: entry.createdAt.toISOString(),
      },
    });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === 'P2002') {
      return jsonWithRequestId(request, { error: 'That IP/CIDR is already on the allowlist.' }, { status: 409 });
    }
    console.error('[ip-allowlist] create', err);
    return jsonWithRequestId(
      request,
      { error: 'Could not save allowlist entry. Push the latest platform schema if tables are missing.' },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tenantId = searchParams.get('tenantId');
  const id = searchParams.get('id');
  if (!tenantId || !id) {
    return jsonWithRequestId(request, { error: 'tenantId and id required' }, { status: 400 });
  }

  const access = await assertTenantAdmin(tenantId, request);
  if ('error' in access && access.error) return access.error;

  try {
    const res = await prisma.platformIpAllowlist.deleteMany({
      where: { id, platformTenantId: tenantId },
    });
    if (!res.count) return jsonWithRequestId(request, { error: 'Entry not found' }, { status: 404 });
    return jsonWithRequestId(request, { ok: true, deleted: id });
  } catch (err) {
    console.error('[ip-allowlist] delete', err);
    return jsonWithRequestId(request, { error: 'Could not delete entry' }, { status: 500 });
  }
}
