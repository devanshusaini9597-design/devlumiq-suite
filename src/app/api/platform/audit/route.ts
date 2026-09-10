/**
 * Audit Logging API - Compliance Grade Audit Trails
 */

import { NextRequest, NextResponse } from 'next/server';
import AuditLogger, { AUDIT_ACTIONS, AuditCategory, AuditSeverity, AuditResult } from '@/lib/audit-logging';
import { getPlatformSession } from '@/lib/platform-auth';
import { jsonWithRequestId, withRequestId } from '@/lib/request-id';

const auditLogger = new AuditLogger('landing');

async function assertAuditAccess(request: NextRequest, tenantId: string | null) {
  const platformSecret = request.headers.get('x-platform-service-secret');
  const expectedSecret = process.env.PLATFORM_SERVICE_SECRET;
  if (platformSecret && expectedSecret && platformSecret === expectedSecret && expectedSecret.length >= 16) {
    return { ok: true as const, role: 'SERVICE' as const };
  }

  const user = await getPlatformSession();
  if (!user) {
    return { ok: false as const, response: jsonWithRequestId(request, { error: 'Unauthorized' }, { status: 401 }) };
  }

  if (user.role === 'SUPER_ADMIN') {
    return { ok: true as const, role: 'SUPER_ADMIN' as const, user };
  }

  if (!tenantId || user.platformTenantId !== tenantId) {
    return { ok: false as const, response: jsonWithRequestId(request, { error: 'Forbidden' }, { status: 403 }) };
  }

  return { ok: true as const, role: 'TENANT' as const, user };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');
  const tenantId = searchParams.get('tenantId');

  const access = await assertAuditAccess(request, tenantId);
  if (!access.ok) return access.response;

  switch (action) {
    case 'query': {
      const category = searchParams.get('category') as AuditCategory | null;
      const severity = searchParams.get('severity') as AuditSeverity | null;
      const result = searchParams.get('result') as AuditResult | null;
      const actorId = searchParams.get('actorId');
      const targetId = searchParams.get('targetId');
      const startDate = searchParams.get('startDate');
      const endDate = searchParams.get('endDate');
      const limit = parseInt(searchParams.get('limit') || '100');
      const offset = parseInt(searchParams.get('offset') || '0');

      const queryResult = await auditLogger.query({
        tenantId: tenantId || undefined,
        category: category || undefined,
        severity: severity || undefined,
        result: result || undefined,
        actorId: actorId || undefined,
        targetId: targetId || undefined,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        limit,
        offset,
      });

      return jsonWithRequestId(request, queryResult);
    }

    case 'stats': {
      const startDate = searchParams.get('startDate');
      const endDate = searchParams.get('endDate');

      const stats = await auditLogger.getStats(
        tenantId || undefined,
        startDate ? new Date(startDate) : undefined,
        endDate ? new Date(endDate) : undefined,
      );

      return jsonWithRequestId(request, stats);
    }

    case 'export': {
      if (!tenantId && access.role === 'TENANT') {
        return jsonWithRequestId(request, { error: 'tenantId required' }, { status: 400 });
      }

      const format = (searchParams.get('format') as 'json' | 'csv') || 'json';
      const category = searchParams.get('category') as AuditCategory | null;
      const startDate = searchParams.get('startDate');
      const endDate = searchParams.get('endDate');

      const exported = await auditLogger.exportForCompliance(
        {
          tenantId: tenantId || undefined,
          category: category || undefined,
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined,
        },
        format,
      );

      const contentType = format === 'csv' ? 'text/csv' : 'application/json';
      const filename = `audit-log-${tenantId || 'all'}-${new Date().toISOString().split('T')[0]}.${format}`;
      const { headers } = withRequestId(request);
      headers.set('Content-Type', contentType);
      headers.set('Content-Disposition', `attachment; filename="${filename}"`);

      return new NextResponse(exported, { headers });
    }

    case 'actions': {
      return jsonWithRequestId(request, { actions: AUDIT_ACTIONS });
    }

    default:
      return jsonWithRequestId(request, {
        message: 'Audit API',
        actions: ['query', 'stats', 'export', 'actions'],
      });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    const platformSecret = request.headers.get('x-platform-service-secret');
    const expectedSecret = process.env.PLATFORM_SERVICE_SECRET;
    if (!expectedSecret || expectedSecret.length < 16) {
      return jsonWithRequestId(request, { error: 'Platform service secret not configured' }, { status: 503 });
    }
    if (!platformSecret || platformSecret !== expectedSecret) {
      return jsonWithRequestId(request, { error: 'Unauthorized' }, { status: 401 });
    }

    switch (action) {
      case 'log': {
        const { category, actionName, severity, result, actor, target, tenantId, metadata, changes, gdprRelevant, piiAccessed } = body;

        if (!category || !actionName || !actor) {
          return jsonWithRequestId(
            request,
            { error: 'category, actionName, and actor required' },
            { status: 400 },
          );
        }

        const entry = await auditLogger.log({
          category,
          action: actionName,
          severity,
          result,
          actor,
          target,
          tenantId,
          metadata,
          changes,
          gdprRelevant,
          piiAccessed,
        });

        return jsonWithRequestId(request, { success: true, entryId: entry.id });
      }

      case 'log-auth': {
        const { actionName, actor, result, metadata } = body;
        const entry = await auditLogger.logAuth(actionName, actor, result || 'success', metadata);
        return jsonWithRequestId(request, { success: true, entryId: entry.id });
      }

      case 'log-security': {
        const { actionName, actor, severity, metadata } = body;
        const entry = await auditLogger.logSecurityEvent(actionName, actor, severity || 'warning', metadata);
        return jsonWithRequestId(request, { success: true, entryId: entry.id });
      }

      case 'log-admin': {
        const { actionName, actor, target, metadata } = body;
        const entry = await auditLogger.logAdminAction(actionName, actor, target, metadata);
        return jsonWithRequestId(request, { success: true, entryId: entry.id });
      }

      case 'gdpr-export': {
        const { userId } = body;
        if (!userId) {
          return jsonWithRequestId(request, { error: 'userId required' }, { status: 400 });
        }
        const entries = await auditLogger.getEntriesForUser(userId);
        return jsonWithRequestId(request, { entries });
      }

      case 'gdpr-anonymize': {
        const { userId } = body;
        if (!userId) {
          return jsonWithRequestId(request, { error: 'userId required' }, { status: 400 });
        }
        const count = await auditLogger.anonymizeForUser(userId);
        return jsonWithRequestId(request, { success: true, entriesAnonymized: count });
      }

      case 'cleanup': {
        const deleted = await auditLogger.cleanup();
        return jsonWithRequestId(request, { success: true, entriesDeleted: deleted });
      }

      default:
        return jsonWithRequestId(request, { error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Audit POST error:', error);
    return jsonWithRequestId(
      request,
      { error: error instanceof Error ? error.message : 'Audit operation failed' },
      { status: 500 },
    );
  }
}
