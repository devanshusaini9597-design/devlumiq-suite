/**
 * Unified platform audit trail.
 *
 * Every operator (Super Admin) action in the Platform Command Center is
 * recorded here — a single, persistent, append-only log across ATS + HRMS.
 * Replaces the previous in-memory demo store.
 */
import { prisma } from './blog-db';
import type { PlatformUserRecord } from './platform-auth';

export type AuditApp = 'PLATFORM' | 'ATS' | 'HRMS';

export interface AuditEntryInput {
  action: string;
  app?: AuditApp;
  actor: Pick<PlatformUserRecord, 'id' | 'email'> | { id: string; email?: string };
  targetTenantId?: string | null;
  targetTenantName?: string | null;
  metadata?: Record<string, unknown> | null;
}

export async function recordAudit(entry: AuditEntryInput): Promise<void> {
  try {
    await prisma.platformAuditLog.create({
      data: {
        action: entry.action,
        app: entry.app ?? 'PLATFORM',
        performedBy: entry.actor.id,
        performedByEmail: 'email' in entry.actor ? entry.actor.email ?? null : null,
        targetTenantId: entry.targetTenantId ?? null,
        targetTenantName: entry.targetTenantName ?? null,
        metadata: entry.metadata ? JSON.stringify(entry.metadata) : null,
      },
    });
  } catch (err) {
    // Auditing must never break the primary operator action.
    console.error('[platform-audit] failed to record entry:', err);
  }
}

export interface AuditQuery {
  tenantId?: string;
  action?: string;
  page?: number;
  limit?: number;
}

export async function listAudit(query: AuditQuery = {}) {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(100, query.limit ?? 50);
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (query.tenantId) where.targetTenantId = query.tenantId;
  if (query.action) where.action = query.action;

  const [entries, total] = await Promise.all([
    prisma.platformAuditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.platformAuditLog.count({ where }),
  ]);

  return {
    entries: entries.map((e) => ({
      id: e.id,
      action: e.action,
      app: e.app,
      performedBy: e.performedBy,
      performedByEmail: e.performedByEmail,
      targetTenantId: e.targetTenantId,
      targetTenantName: e.targetTenantName,
      metadata: e.metadata ? safeParse(e.metadata) : null,
      createdAt: e.createdAt.toISOString(),
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

function safeParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}
