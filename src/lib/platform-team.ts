/**
 * Suite team & ownership helpers (portal).
 */
import { randomBytes } from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/blog-db';
import { callAppInternal } from '@/lib/platform-app-client';
import {
  buildTenantInviteEmail,
  isSmtpConfigured,
  sendPlatformEmail,
} from '@/lib/platform-email';

export const PLATFORM_ROLE_LABELS: Record<string, string> = {
  OWNER: 'Owner',
  TENANT_ADMIN: 'Tenant Admin',
  SUPER_ADMIN: 'Platform Operator',
};

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function landingBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_LANDING_URL?.replace(/\/$/, '') ||
    process.env.NEXTAUTH_URL?.replace(/\/$/, '') ||
    'http://localhost:3000'
  );
}

function mapMember(
  u: {
    id: string;
    email: string;
    name: string;
    role: string;
    isActive: boolean;
    mustChangePassword: boolean;
    inviteToken: string | null;
    inviteTokenExpiry: Date | null;
    createdAt: Date;
    lastLoginAt: Date | null;
  },
  ownerUserId: string | null,
) {
  const invitePending = !!(
    u.inviteToken &&
    u.inviteTokenExpiry &&
    u.inviteTokenExpiry.getTime() > Date.now()
  );
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    roleLabel: PLATFORM_ROLE_LABELS[u.role] || u.role,
    isOwner: u.id === ownerUserId || u.role === 'OWNER' || u.role === 'SUPER_ADMIN',
    isActive: u.isActive,
    invitePending,
    mustChangePassword: u.mustChangePassword,
    createdAt: u.createdAt.toISOString(),
    lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
  };
}

async function syncAppPassword(opts: {
  atsOrgId: string | null;
  hrmsCompanyId: string | null;
  email: string;
  passwordHash: string;
  clearInvite?: boolean;
}) {
  await Promise.all([
    opts.atsOrgId
      ? callAppInternal('ATS', '/api/platform/internal/ownership', {
          method: 'POST',
          body: {
            action: 'update-password',
            orgId: opts.atsOrgId,
            email: opts.email,
            passwordHash: opts.passwordHash,
            clearInvite: opts.clearInvite === true,
            mustChangePassword: false,
          },
        })
      : Promise.resolve(null),
    opts.hrmsCompanyId
      ? callAppInternal('HRMS', '/api/platform/internal/ownership', {
          method: 'POST',
          body: {
            action: 'update-password',
            companyId: opts.hrmsCompanyId,
            email: opts.email,
            passwordHash: opts.passwordHash,
          },
        })
      : Promise.resolve(null),
  ]);
}

async function syncAppActive(opts: {
  atsOrgId: string | null;
  hrmsCompanyId: string | null;
  email: string;
  isActive: boolean;
}) {
  await Promise.all([
    opts.atsOrgId
      ? callAppInternal('ATS', '/api/platform/internal/ownership', {
          method: 'POST',
          body: {
            action: 'set-active',
            orgId: opts.atsOrgId,
            email: opts.email,
            isActive: opts.isActive,
          },
        })
      : Promise.resolve(null),
    opts.hrmsCompanyId
      ? callAppInternal('HRMS', '/api/platform/internal/ownership', {
          method: 'POST',
          body: {
            action: 'set-active',
            companyId: opts.hrmsCompanyId,
            email: opts.email,
            isActive: opts.isActive,
          },
        })
      : Promise.resolve(null),
  ]);
}

/** Promote legacy sole TENANT_ADMIN / ADMIN founders to OWNER across suite. */
export async function ensureWorkspaceOwner(platformTenantId: string) {
  const tenant = await prisma.platformTenant.findUnique({
    where: { id: platformTenantId },
    include: { users: { where: { isActive: true } } },
  });
  if (!tenant) return null;

  let owner =
    tenant.ownerUserId
      ? tenant.users.find((u) => u.id === tenant.ownerUserId)
      : tenant.users.find((u) => u.role === 'OWNER');

  if (!owner) {
    const candidate =
      tenant.users.find((u) => u.role === 'TENANT_ADMIN' || u.role === 'OWNER' || u.role === 'SUPER_ADMIN') ||
      [...tenant.users].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())[0];
    if (candidate) {
      if (candidate.role !== 'SUPER_ADMIN' && candidate.role !== 'OWNER') {
        await prisma.platformUser.update({
          where: { id: candidate.id },
          data: { role: 'OWNER' },
        });
      }
      await prisma.platformTenant.update({
        where: { id: tenant.id },
        data: { ownerUserId: candidate.id },
      });
      owner = {
        ...candidate,
        role: candidate.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'OWNER',
      };

      if (tenant.atsOrgId) {
        await callAppInternal('ATS', '/api/platform/internal/ownership', {
          method: 'POST',
          body: { action: 'ensure-owner', orgId: tenant.atsOrgId, email: candidate.email },
        });
      }
      if (tenant.hrmsCompanyId) {
        await callAppInternal('HRMS', '/api/platform/internal/ownership', {
          method: 'POST',
          body: {
            action: 'ensure-owner',
            companyId: tenant.hrmsCompanyId,
            email: candidate.email,
          },
        });
      }
    }
  } else if (!tenant.ownerUserId || (owner.role !== 'OWNER' && owner.role !== 'SUPER_ADMIN')) {
    if (owner.role !== 'SUPER_ADMIN') {
      await prisma.platformUser.update({
        where: { id: owner.id },
        data: { role: 'OWNER' },
      });
    }
    await prisma.platformTenant.update({
      where: { id: tenant.id },
      data: { ownerUserId: owner.id },
    });
  }

  return prisma.platformTenant.findUnique({
    where: { id: platformTenantId },
    include: {
      users: {
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          mustChangePassword: true,
          inviteToken: true,
          inviteTokenExpiry: true,
          createdAt: true,
          lastLoginAt: true,
          atsUserId: true,
          hrmsAuthUserId: true,
        },
      },
    },
  });
}

function assertOwner(
  actor: { id: string; role: string } | undefined,
  ownerUserId: string | null,
) {
  if (!actor || (actor.role !== 'OWNER' && actor.role !== 'SUPER_ADMIN' && actor.id !== ownerUserId)) {
    throw new Error('Only the Owner can manage the workspace team');
  }
}

export async function listTeam(platformTenantId: string) {
  const tenant = await ensureWorkspaceOwner(platformTenantId);
  if (!tenant) return null;
  return {
    tenantId: tenant.id,
    ownerUserId: tenant.ownerUserId,
    smtpConfigured: isSmtpConfigured(),
    members: tenant.users.map((u) => mapMember(u, tenant.ownerUserId)),
  };
}

export async function transferOwnership(opts: {
  platformTenantId: string;
  actorUserId: string;
  toUserId: string;
}) {
  const tenant = await ensureWorkspaceOwner(opts.platformTenantId);
  if (!tenant) throw new Error('Workspace not found');

  const actor = tenant.users.find((u) => u.id === opts.actorUserId);
  assertOwner(actor, tenant.ownerUserId);

  const next = tenant.users.find((u) => u.id === opts.toUserId && u.isActive);
  if (!next) throw new Error('Target member not found in this workspace');
  if (next.id === actor!.id) throw new Error('Already the Owner');
  if (next.inviteToken) throw new Error('Invitee must activate their account before becoming Owner');

  await prisma.$transaction([
    prisma.platformUser.update({
      where: { id: next.id },
      data: { role: 'OWNER' },
    }),
    prisma.platformUser.update({
      where: { id: actor!.id },
      data: { role: 'TENANT_ADMIN' },
    }),
    prisma.platformTenant.update({
      where: { id: tenant.id },
      data: { ownerUserId: next.id },
    }),
  ]);

  if (tenant.atsOrgId) {
    await callAppInternal('ATS', '/api/platform/internal/ownership', {
      method: 'POST',
      body: {
        action: 'transfer',
        orgId: tenant.atsOrgId,
        fromEmail: actor!.email,
        toEmail: next.email,
      },
    });
  }
  if (tenant.hrmsCompanyId) {
    await callAppInternal('HRMS', '/api/platform/internal/ownership', {
      method: 'POST',
      body: {
        action: 'transfer',
        companyId: tenant.hrmsCompanyId,
        fromEmail: actor!.email,
        toEmail: next.email,
      },
    });
  }

  try {
    await prisma.platformAuditLog.create({
      data: {
        action: 'OWNERSHIP_TRANSFER',
        app: 'PLATFORM',
        performedBy: actor!.id,
        performedByEmail: actor!.email,
        targetTenantId: tenant.id,
        targetTenantName: tenant.name,
        metadata: JSON.stringify({ from: actor!.email, to: next.email }),
      },
    });
  } catch {
    /* optional */
  }

  return listTeam(opts.platformTenantId);
}

async function issueInviteEmail(opts: {
  userId: string;
  email: string;
  name: string;
  inviterName: string;
  workspaceName: string;
}) {
  const inviteToken = randomBytes(32).toString('hex');
  const inviteTokenExpiry = new Date(Date.now() + INVITE_TTL_MS);
  await prisma.platformUser.update({
    where: { id: opts.userId },
    data: { inviteToken, inviteTokenExpiry, mustChangePassword: true },
  });

  const acceptUrl = `${landingBaseUrl()}/accept-invite?token=${inviteToken}`;
  const mail = buildTenantInviteEmail({
    inviteeName: opts.name,
    inviterName: opts.inviterName,
    workspaceName: opts.workspaceName,
    acceptUrl,
    expiresIn: '7 days',
  });
  const result = await sendPlatformEmail({
    to: opts.email,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
  });

  return { acceptUrl, emailSent: result.sent, emailReason: result.reason, inviteTokenExpiry };
}

export async function inviteTenantAdmin(opts: {
  platformTenantId: string;
  actorUserId: string;
  email: string;
  name: string;
}) {
  const tenant = await ensureWorkspaceOwner(opts.platformTenantId);
  if (!tenant) throw new Error('Workspace not found');

  const actor = tenant.users.find((u) => u.id === opts.actorUserId);
  assertOwner(actor, tenant.ownerUserId);

  const email = opts.email.toLowerCase().trim();
  const name = opts.name.trim();
  if (!name || name.length < 2) throw new Error('Full name is required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Invalid email address');

  const existing = await prisma.platformUser.findUnique({ where: { email } });
  if (existing) {
    if (existing.role === 'SUPER_ADMIN') {
      throw new Error('This email is reserved for suite administration and cannot be invited.');
    }
    if (
      existing.isActive &&
      existing.platformTenantId &&
      existing.platformTenantId !== tenant.id
    ) {
      throw new Error('This email already belongs to another workspace on the suite.');
    }
    if (
      existing.isActive &&
      existing.platformTenantId === tenant.id &&
      !existing.inviteToken
    ) {
      throw new Error('This person is already an active member of your workspace.');
    }
    // Re-invite: removed / inactive / pending member with the same email.
    return reinviteExistingMember({
      tenant,
      actor: actor!,
      existing,
      name,
      email,
    });
  }

  const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
  const inviteToken = randomBytes(32).toString('hex');
  const inviteTokenExpiry = new Date(Date.now() + INVITE_TTL_MS);

  const [atsRes, hrmsRes] = await Promise.all([
    tenant.atsOrgId
      ? callAppInternal<{ userId?: string }>('ATS', '/api/platform/internal/ownership', {
          method: 'POST',
          body: {
            action: 'ensure-admin',
            orgId: tenant.atsOrgId,
            email,
            name,
            passwordHash,
            inviteToken,
            inviteTokenExpiry: inviteTokenExpiry.toISOString(),
            pendingInvite: true,
          },
        })
      : Promise.resolve(null),
    tenant.hrmsCompanyId
      ? callAppInternal<{ userId?: string }>('HRMS', '/api/platform/internal/ownership', {
          method: 'POST',
          body: {
            action: 'ensure-admin',
            companyId: tenant.hrmsCompanyId,
            email,
            name,
            passwordHash,
            pendingInvite: true,
          },
        })
      : Promise.resolve(null),
  ]);

  const user = await prisma.platformUser.create({
    data: {
      email,
      name,
      passwordHash,
      role: 'TENANT_ADMIN',
      platformTenantId: tenant.id,
      atsUserId: atsRes?.ok ? atsRes.data?.userId ?? null : null,
      hrmsAuthUserId: hrmsRes?.ok ? hrmsRes.data?.userId ?? null : null,
      mustChangePassword: true,
      inviteToken,
      inviteTokenExpiry,
      isActive: true,
    },
  });

  return finalizeInviteEmail({
    user,
    tenant,
    actor: actor!,
    inviteToken: user.inviteToken!,
    inviteTokenExpiry: user.inviteTokenExpiry!,
    atsOk: atsRes?.ok ?? false,
    hrmsOk: hrmsRes?.ok ?? false,
  });
}

async function reinviteExistingMember(opts: {
  tenant: NonNullable<Awaited<ReturnType<typeof ensureWorkspaceOwner>>>;
  actor: { id: string; email: string; name: string };
  existing: {
    id: string;
    email: string;
    name: string;
    atsUserId: string | null;
    hrmsAuthUserId: string | null;
  };
  name: string;
  email: string;
}) {
  const { tenant, actor, existing, name, email } = opts;
  const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
  const inviteToken = randomBytes(32).toString('hex');
  const inviteTokenExpiry = new Date(Date.now() + INVITE_TTL_MS);

  const [atsRes, hrmsRes] = await Promise.all([
    tenant.atsOrgId
      ? callAppInternal<{ userId?: string }>('ATS', '/api/platform/internal/ownership', {
          method: 'POST',
          body: {
            action: 'ensure-admin',
            orgId: tenant.atsOrgId,
            email,
            name,
            passwordHash,
            inviteToken,
            inviteTokenExpiry: inviteTokenExpiry.toISOString(),
            pendingInvite: true,
          },
        })
      : Promise.resolve(null),
    tenant.hrmsCompanyId
      ? callAppInternal<{ userId?: string }>('HRMS', '/api/platform/internal/ownership', {
          method: 'POST',
          body: {
            action: 'ensure-admin',
            companyId: tenant.hrmsCompanyId,
            email,
            name,
            passwordHash,
            pendingInvite: true,
          },
        })
      : Promise.resolve(null),
  ]);

  const user = await prisma.platformUser.update({
    where: { id: existing.id },
    data: {
      name,
      passwordHash,
      role: 'TENANT_ADMIN',
      platformTenantId: tenant.id,
      isActive: true,
      mustChangePassword: true,
      inviteToken,
      inviteTokenExpiry,
      atsUserId: atsRes?.ok ? atsRes.data?.userId ?? existing.atsUserId : existing.atsUserId,
      hrmsAuthUserId: hrmsRes?.ok
        ? hrmsRes.data?.userId ?? existing.hrmsAuthUserId
        : existing.hrmsAuthUserId,
      tokenVersion: { increment: 1 },
    },
  });

  await syncAppActive({
    atsOrgId: tenant.atsOrgId,
    hrmsCompanyId: tenant.hrmsCompanyId,
    email,
    isActive: true,
  });

  return finalizeInviteEmail({
    user,
    tenant,
    actor,
    inviteToken,
    inviteTokenExpiry,
    atsOk: atsRes?.ok ?? false,
    hrmsOk: hrmsRes?.ok ?? false,
  });
}

async function finalizeInviteEmail(opts: {
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    isActive: boolean;
    mustChangePassword: boolean;
    inviteToken: string | null;
    inviteTokenExpiry: Date | null;
    createdAt: Date;
    lastLoginAt: Date | null;
  };
  tenant: NonNullable<Awaited<ReturnType<typeof ensureWorkspaceOwner>>>;
  actor: { id: string; email: string; name: string };
  inviteToken: string;
  inviteTokenExpiry: Date;
  atsOk: boolean;
  hrmsOk: boolean;
}) {
  const { user, tenant, actor, inviteToken, inviteTokenExpiry, atsOk, hrmsOk } = opts;

  const persisted = await prisma.platformUser.findUnique({
    where: { id: user.id },
    select: { inviteToken: true, inviteTokenExpiry: true },
  });
  if (!persisted?.inviteToken || !persisted.inviteTokenExpiry) {
    throw new Error(
      'Invitation could not be saved. Please try again in a moment, or contact support if this continues.',
    );
  }

  const acceptUrl = `${landingBaseUrl()}/accept-invite?token=${persisted.inviteToken}`;
  const mail = buildTenantInviteEmail({
    inviteeName: user.name,
    inviterName: actor.name,
    workspaceName: tenant.name,
    acceptUrl,
    expiresIn: '7 days',
  });
  const emailResult = await sendPlatformEmail({
    to: user.email,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
  });

  try {
    await prisma.platformAuditLog.create({
      data: {
        action: 'TENANT_ADMIN_INVITE',
        app: 'PLATFORM',
        performedBy: actor.id,
        performedByEmail: actor.email,
        targetTenantId: tenant.id,
        targetTenantName: tenant.name,
        metadata: JSON.stringify({ email: user.email, name: user.name, emailSent: emailResult.sent }),
      },
    });
  } catch {
    /* optional */
  }

  return {
    member: mapMember(
      {
        ...user,
        mustChangePassword: true,
        inviteToken,
        inviteTokenExpiry,
      },
      tenant.ownerUserId,
    ),
    emailSent: emailResult.sent,
    emailReason: emailResult.reason,
    acceptUrl: emailResult.sent ? undefined : acceptUrl,
    atsOk,
    hrmsOk,
    smtpConfigured: isSmtpConfigured(),
  };
}

export async function resendInvite(opts: {
  platformTenantId: string;
  actorUserId: string;
  memberId: string;
}) {
  const tenant = await ensureWorkspaceOwner(opts.platformTenantId);
  if (!tenant) throw new Error('Workspace not found');
  const actor = tenant.users.find((u) => u.id === opts.actorUserId);
  assertOwner(actor, tenant.ownerUserId);

  const member = tenant.users.find((u) => u.id === opts.memberId);
  if (!member) throw new Error('Member not found');
  if (member.id === tenant.ownerUserId || member.role === 'OWNER') {
    throw new Error('Owner does not need an invitation');
  }
  if (!member.isActive) throw new Error('Reactivate the member before resending an invite');

  const issued = await issueInviteEmail({
    userId: member.id,
    email: member.email,
    name: member.name,
    inviterName: actor!.name,
    workspaceName: tenant.name,
  });

  const refreshed = await prisma.platformUser.findUnique({ where: { id: member.id } });
  if (tenant.atsOrgId && refreshed?.inviteToken) {
    await callAppInternal('ATS', '/api/platform/internal/ownership', {
      method: 'POST',
      body: {
        action: 'refresh-invite',
        orgId: tenant.atsOrgId,
        email: member.email,
        inviteToken: refreshed.inviteToken,
        inviteTokenExpiry: issued.inviteTokenExpiry.toISOString(),
      },
    }).catch(() => null);
  }

  return {
    emailSent: issued.emailSent,
    emailReason: issued.emailReason,
    acceptUrl: issued.emailSent ? undefined : issued.acceptUrl,
    smtpConfigured: isSmtpConfigured(),
  };
}

export async function updateMember(opts: {
  platformTenantId: string;
  actorUserId: string;
  memberId: string;
  name: string;
}) {
  const tenant = await ensureWorkspaceOwner(opts.platformTenantId);
  if (!tenant) throw new Error('Workspace not found');
  const actor = tenant.users.find((u) => u.id === opts.actorUserId);
  assertOwner(actor, tenant.ownerUserId);

  const member = tenant.users.find((u) => u.id === opts.memberId);
  if (!member) throw new Error('Member not found');
  const name = opts.name.trim();
  if (name.length < 2) throw new Error('Full name is required');

  await prisma.platformUser.update({
    where: { id: member.id },
    data: { name },
  });

  if (tenant.atsOrgId) {
    await callAppInternal('ATS', '/api/platform/internal/ownership', {
      method: 'POST',
      body: { action: 'update-profile', orgId: tenant.atsOrgId, email: member.email, name },
    }).catch(() => null);
  }
  if (tenant.hrmsCompanyId) {
    await callAppInternal('HRMS', '/api/platform/internal/ownership', {
      method: 'POST',
      body: {
        action: 'update-profile',
        companyId: tenant.hrmsCompanyId,
        email: member.email,
        name,
      },
    }).catch(() => null);
  }

  return listTeam(opts.platformTenantId);
}

export async function setMemberActive(opts: {
  platformTenantId: string;
  actorUserId: string;
  memberId: string;
  isActive: boolean;
}) {
  const tenant = await ensureWorkspaceOwner(opts.platformTenantId);
  if (!tenant) throw new Error('Workspace not found');
  const actor = tenant.users.find((u) => u.id === opts.actorUserId);
  assertOwner(actor, tenant.ownerUserId);

  const member = tenant.users.find((u) => u.id === opts.memberId);
  if (!member) throw new Error('Member not found');
  if (member.id === tenant.ownerUserId || member.role === 'OWNER' || member.role === 'SUPER_ADMIN') {
    throw new Error('The Owner cannot be deactivated');
  }
  if (member.id === opts.actorUserId) throw new Error('You cannot deactivate your own account');

  await prisma.platformUser.update({
    where: { id: member.id },
    data: {
      isActive: opts.isActive,
      tokenVersion: { increment: 1 },
      ...(opts.isActive ? {} : { inviteToken: null, inviteTokenExpiry: null }),
    },
  });

  await syncAppActive({
    atsOrgId: tenant.atsOrgId,
    hrmsCompanyId: tenant.hrmsCompanyId,
    email: member.email,
    isActive: opts.isActive,
  });

  return listTeam(opts.platformTenantId);
}

export async function removeMember(opts: {
  platformTenantId: string;
  actorUserId: string;
  memberId: string;
}) {
  const tenant = await ensureWorkspaceOwner(opts.platformTenantId);
  if (!tenant) throw new Error('Workspace not found');
  const actor = tenant.users.find((u) => u.id === opts.actorUserId);
  assertOwner(actor, tenant.ownerUserId);

  const member = tenant.users.find((u) => u.id === opts.memberId);
  if (!member) throw new Error('Member not found');
  if (member.id === tenant.ownerUserId || member.role === 'OWNER' || member.role === 'SUPER_ADMIN') {
    throw new Error('The Owner cannot be removed');
  }
  if (member.id === opts.actorUserId) throw new Error('You cannot remove your own account');

  await syncAppActive({
    atsOrgId: tenant.atsOrgId,
    hrmsCompanyId: tenant.hrmsCompanyId,
    email: member.email,
    isActive: false,
  });

  await prisma.platformUser.update({
    where: { id: member.id },
    data: {
      isActive: false,
      platformTenantId: null,
      inviteToken: null,
      inviteTokenExpiry: null,
      tokenVersion: { increment: 1 },
    },
  });

  try {
    await prisma.platformAuditLog.create({
      data: {
        action: 'TENANT_MEMBER_REMOVE',
        app: 'PLATFORM',
        performedBy: actor!.id,
        performedByEmail: actor!.email,
        targetTenantId: tenant.id,
        targetTenantName: tenant.name,
        metadata: JSON.stringify({ email: member.email }),
      },
    });
  } catch {
    /* optional */
  }

  return listTeam(opts.platformTenantId);
}

export async function getInvitePreview(token: string) {
  const cleaned = token.trim();
  if (!cleaned) return { error: 'missing' as const };
  if (cleaned.startsWith('rst_')) return { error: 'not_found' as const };

  const user = await prisma.platformUser.findFirst({
    where: { inviteToken: cleaned },
    include: { platformTenant: { select: { name: true } } },
  });

  if (!user) return { error: 'not_found' as const };
  if (!user.isActive) return { error: 'inactive' as const };
  if (!user.inviteTokenExpiry || user.inviteTokenExpiry.getTime() <= Date.now()) {
    return { error: 'expired' as const };
  }

  return {
    invite: {
      email: user.email,
      name: user.name,
      workspaceName: user.platformTenant?.name || 'your workspace',
    },
  };
}

export async function acceptInvite(opts: { token: string; password: string; name?: string }) {
  if (opts.password.length < 8) throw new Error('Password must be at least 8 characters');

  const cleaned = opts.token.trim();
  if (cleaned.startsWith('rst_')) {
    throw new Error('This invitation is not valid. Ask your workspace owner to send a new invite.');
  }
  const user = await prisma.platformUser.findFirst({
    where: { inviteToken: cleaned },
    include: { platformTenant: true },
  });
  if (!user) throw new Error('This invitation is not valid. Ask your workspace owner to send a new invite.');
  if (!user.isActive) throw new Error('This account is inactive. Contact your workspace owner.');
  if (!user.inviteTokenExpiry || user.inviteTokenExpiry.getTime() <= Date.now()) {
    throw new Error('This invitation has expired. Ask your workspace owner to send a new invite.');
  }

  const passwordHash = await bcrypt.hash(opts.password, 12);
  const name = (opts.name || user.name).trim() || user.name;

  const updated = await prisma.platformUser.update({
    where: { id: user.id },
    data: {
      passwordHash,
      name,
      inviteToken: null,
      inviteTokenExpiry: null,
      mustChangePassword: false,
      tokenVersion: { increment: 1 },
    },
    include: { platformTenant: true },
  });

  await syncAppPassword({
    atsOrgId: updated.platformTenant?.atsOrgId ?? null,
    hrmsCompanyId: updated.platformTenant?.hrmsCompanyId ?? null,
    email: updated.email,
    passwordHash,
    clearInvite: true,
  });

  return updated;
}

export async function changeOwnPassword(opts: {
  userId: string;
  currentPassword?: string;
  newPassword: string;
  skipCurrentCheck?: boolean;
}) {
  if (opts.newPassword.length < 8) throw new Error('Password must be at least 8 characters');

  const user = await prisma.platformUser.findUnique({
    where: { id: opts.userId },
    include: { platformTenant: true },
  });
  if (!user || !user.isActive) throw new Error('Account not found');

  if (!opts.skipCurrentCheck) {
    if (!opts.currentPassword) throw new Error('Current password is required');
    const ok = await bcrypt.compare(opts.currentPassword, user.passwordHash);
    if (!ok) throw new Error('Current password is incorrect');
  } else if (!user.mustChangePassword) {
    throw new Error('Password change is not required for this account');
  }

  const passwordHash = await bcrypt.hash(opts.newPassword, 12);
  const updated = await prisma.platformUser.update({
    where: { id: user.id },
    data: {
      passwordHash,
      mustChangePassword: false,
      inviteToken: null,
      inviteTokenExpiry: null,
      tokenVersion: { increment: 1 },
    },
    include: { platformTenant: true },
  });

  await syncAppPassword({
    atsOrgId: updated.platformTenant?.atsOrgId ?? null,
    hrmsCompanyId: updated.platformTenant?.hrmsCompanyId ?? null,
    email: updated.email,
    passwordHash,
    clearInvite: true,
  });

  return updated;
}
