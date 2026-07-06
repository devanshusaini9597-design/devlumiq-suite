/**
 * Audit Logging API - Compliance Grade Audit Trails
 */

import { NextRequest, NextResponse } from 'next/server';
import AuditLogger, { AUDIT_ACTIONS, AuditCategory, AuditSeverity, AuditResult } from '@/lib/audit-logging';

// Shared audit logger instance
const auditLogger = new AuditLogger('landing');

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');
  const tenantId = searchParams.get('tenantId');

  // Require authentication for audit access
  const platformSecret = request.headers.get('x-platform-service-secret');
  const sessionAuth = request.cookies.get('platform_session');
  
  if (!platformSecret && !sessionAuth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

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

      return NextResponse.json(queryResult);
    }

    case 'stats': {
      const startDate = searchParams.get('startDate');
      const endDate = searchParams.get('endDate');

      const stats = await auditLogger.getStats(
        tenantId || undefined,
        startDate ? new Date(startDate) : undefined,
        endDate ? new Date(endDate) : undefined
      );

      return NextResponse.json(stats);
    }

    case 'export': {
      const format = searchParams.get('format') as 'json' | 'csv' || 'json';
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
        format
      );

      const contentType = format === 'csv' ? 'text/csv' : 'application/json';
      const filename = `audit-log-${tenantId || 'all'}-${new Date().toISOString().split('T')[0]}.${format}`;

      return new NextResponse(exported, {
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      });
    }

    case 'actions': {
      return NextResponse.json({ actions: AUDIT_ACTIONS });
    }

    default:
      return NextResponse.json({
        message: 'Audit API',
        actions: ['query', 'stats', 'export', 'actions'],
      });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    // Require authentication
    const platformSecret = request.headers.get('x-platform-service-secret');
    const expectedSecret = process.env.PLATFORM_SERVICE_SECRET;
    
    if (platformSecret !== expectedSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    switch (action) {
      case 'log': {
        const { category, actionName, severity, result, actor, target, tenantId, metadata, changes, gdprRelevant, piiAccessed } = body;
        
        if (!category || !actionName || !actor) {
          return NextResponse.json(
            { error: 'category, actionName, and actor required' },
            { status: 400 }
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

        return NextResponse.json({ success: true, entryId: entry.id });
      }

      case 'log-auth': {
        const { actionName, actor, result, metadata } = body;
        
        const entry = await auditLogger.logAuth(actionName, actor, result || 'success', metadata);
        return NextResponse.json({ success: true, entryId: entry.id });
      }

      case 'log-security': {
        const { actionName, actor, severity, metadata } = body;
        
        const entry = await auditLogger.logSecurityEvent(actionName, actor, severity || 'warning', metadata);
        return NextResponse.json({ success: true, entryId: entry.id });
      }

      case 'log-admin': {
        const { actionName, actor, target, metadata } = body;
        
        const entry = await auditLogger.logAdminAction(actionName, actor, target, metadata);
        return NextResponse.json({ success: true, entryId: entry.id });
      }

      case 'gdpr-export': {
        const { userId } = body;
        if (!userId) {
          return NextResponse.json({ error: 'userId required' }, { status: 400 });
        }

        const entries = await auditLogger.getEntriesForUser(userId);
        return NextResponse.json({ entries });
      }

      case 'gdpr-anonymize': {
        const { userId } = body;
        if (!userId) {
          return NextResponse.json({ error: 'userId required' }, { status: 400 });
        }

        const count = await auditLogger.anonymizeForUser(userId);
        return NextResponse.json({ success: true, entriesAnonymized: count });
      }

      case 'cleanup': {
        const deleted = await auditLogger.cleanup();
        return NextResponse.json({ success: true, entriesDeleted: deleted });
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Audit error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Audit operation failed' },
      { status: 500 }
    );
  }
}
