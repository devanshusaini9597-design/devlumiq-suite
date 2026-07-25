import { prisma } from './prisma';

export async function writeServerAudit(opts: {
  companyId: string;
  authUserId: string;
  action: string;
  module: string;
  entityType: string;
  entityId?: string | null;
  description: string;
  oldValues?: unknown;
  newValues?: unknown;
}) {
  try {
    const authUser = await prisma.authUser.findUnique({
      where: { id: opts.authUserId },
      select: { email: true },
    });
    const email = authUser?.email ?? '';

    const emp = await prisma.employee.findFirst({
      where: {
        companyId: opts.companyId,
        OR: [{ userId: opts.authUserId }, ...(email ? [{ email: { equals: email } }] : [])],
      },
      select: { id: true },
    });
    if (!emp) return;

    await prisma.auditLog.create({
      data: {
        action: opts.action,
        entityType: opts.entityType,
        entityId: opts.entityId ?? null,
        performedBy: emp.id,
        module: opts.module,
        description: opts.description,
        companyId: opts.companyId,
        oldValues: opts.oldValues != null ? JSON.stringify(opts.oldValues) : null,
        newValues: opts.newValues != null ? JSON.stringify(opts.newValues) : null,
      },
    });
  } catch (e) {
    console.error('[server-audit]', e);
  }
}
