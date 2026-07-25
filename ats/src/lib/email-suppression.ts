/**
 * Email suppressions — bounce / complaint / manual opt-out.
 * Gate outbound mail so suppressed addresses are never contacted.
 */
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export type SuppressionReason = 'bounce' | 'complaint' | 'manual';
export type SuppressionSource = 'ses' | 'sendgrid' | 'smtp' | 'admin';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function isSuppressed(
  email: string,
  organizationId?: string | null,
): Promise<boolean> {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;

  const row = await prisma.emailSuppression.findFirst({
    where: {
      email: normalized,
      OR: [
        { organizationId: null },
        ...(organizationId ? [{ organizationId }] : []),
      ],
    },
    select: { id: true },
  });
  return !!row;
}

export async function suppressEmail(opts: {
  email: string;
  reason: SuppressionReason;
  source: SuppressionSource;
  organizationId?: string | null;
  details?: Record<string, unknown>;
}): Promise<void> {
  const email = normalizeEmail(opts.email);
  if (!email) return;

  const orgId = opts.organizationId ?? null;
  const existing = await prisma.emailSuppression.findFirst({
    where: { email, organizationId: orgId },
  });

  if (existing) {
    await prisma.emailSuppression.update({
      where: { id: existing.id },
      data: {
        reason: opts.reason,
        source: opts.source,
        details: (opts.details as object | undefined) ?? undefined,
        suppressedAt: new Date(),
      },
    });
  } else {
    await prisma.emailSuppression.create({
      data: {
        email,
        reason: opts.reason,
        source: opts.source,
        organizationId: orgId,
        details: (opts.details as object | undefined) ?? undefined,
      },
    });
  }

  logger.info('email.suppressed', {
    email,
    reason: opts.reason,
    source: opts.source,
    organizationId: orgId,
  });
}

export async function liftSuppression(
  id: string,
  organizationId?: string | null,
): Promise<boolean> {
  const where = organizationId ? { id, organizationId } : { id };
  const result = await prisma.emailSuppression.deleteMany({ where });
  return result.count > 0;
}

export async function listSuppressions(
  organizationId: string,
  opts?: { take?: number; skip?: number },
) {
  const take = Math.min(opts?.take ?? 100, 500);
  const skip = opts?.skip ?? 0;
  const [items, total] = await Promise.all([
    prisma.emailSuppression.findMany({
      where: {
        OR: [{ organizationId }, { organizationId: null }],
      },
      orderBy: { suppressedAt: 'desc' },
      take,
      skip,
    }),
    prisma.emailSuppression.count({
      where: {
        OR: [{ organizationId }, { organizationId: null }],
      },
    }),
  ]);
  return { items, total };
}

/** Detect hard-bounce style SMTP failures from nodemailer errors. */
export function isHardBounceError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  const lower = msg.toLowerCase();
  return (
    /\b550\b/.test(msg) ||
    /\b551\b/.test(msg) ||
    /\b553\b/.test(msg) ||
    lower.includes('mailbox unavailable') ||
    lower.includes('user unknown') ||
    lower.includes('recipient rejected') ||
    lower.includes('address rejected')
  );
}
