/**
 * Comprehensive Audit Logging - Enterprise Compliance Grade
 * Full audit trail for security, compliance, and debugging
 */

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type AuditCategory = 
  | 'auth'           // Login, logout, password changes
  | 'user'           // User CRUD operations
  | 'data'           // Data access and modifications
  | 'billing'        // Subscription and payment events
  | 'admin'          // Admin actions
  | 'security'       // Security-related events
  | 'integration'    // Third-party integrations
  | 'system';        // System events

export type AuditSeverity = 'info' | 'warning' | 'error' | 'critical';

export type AuditResult = 'success' | 'failure' | 'partial';

export interface AuditActor {
  type: 'user' | 'system' | 'api_key' | 'service';
  id: string;
  email?: string;
  name?: string;
  ip?: string;
  userAgent?: string;
  tenantId?: string;
}

export interface AuditTarget {
  type: string;
  id: string;
  name?: string;
  tenantId?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: Date;
  category: AuditCategory;
  action: string;
  severity: AuditSeverity;
  result: AuditResult;
  
  actor: AuditActor;
  target?: AuditTarget;
  
  tenantId?: string;
  app: 'landing' | 'ats' | 'hrms';
  
  metadata?: Record<string, unknown>;
  changes?: {
    before?: Record<string, unknown>;
    after?: Record<string, unknown>;
  };
  
  errorMessage?: string;
  stackTrace?: string;
  
  // Compliance fields
  retentionDays: number;
  gdprRelevant: boolean;
  piiAccessed: boolean;
}

export interface AuditQuery {
  tenantId?: string;
  category?: AuditCategory;
  action?: string;
  actorId?: string;
  targetId?: string;
  severity?: AuditSeverity;
  result?: AuditResult;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}

export interface AuditStats {
  totalEvents: number;
  byCategory: Record<AuditCategory, number>;
  bySeverity: Record<AuditSeverity, number>;
  byResult: Record<AuditResult, number>;
  topActors: Array<{ actorId: string; count: number }>;
  topActions: Array<{ action: string; count: number }>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Predefined Audit Actions
// ─────────────────────────────────────────────────────────────────────────────

export const AUDIT_ACTIONS = {
  // Auth
  AUTH_LOGIN: 'auth.login',
  AUTH_LOGOUT: 'auth.logout',
  AUTH_LOGIN_FAILED: 'auth.login_failed',
  AUTH_PASSWORD_CHANGE: 'auth.password_change',
  AUTH_PASSWORD_RESET: 'auth.password_reset',
  AUTH_MFA_ENABLED: 'auth.mfa_enabled',
  AUTH_MFA_DISABLED: 'auth.mfa_disabled',
  AUTH_SSO_LOGIN: 'auth.sso_login',
  AUTH_SESSION_REVOKED: 'auth.session_revoked',
  AUTH_IMPERSONATE_START: 'auth.impersonate_start',
  AUTH_IMPERSONATE_END: 'auth.impersonate_end',

  // User Management
  USER_CREATED: 'user.created',
  USER_UPDATED: 'user.updated',
  USER_DELETED: 'user.deleted',
  USER_ROLE_CHANGED: 'user.role_changed',
  USER_INVITED: 'user.invited',
  USER_ACTIVATED: 'user.activated',
  USER_DEACTIVATED: 'user.deactivated',

  // Data Operations
  DATA_VIEWED: 'data.viewed',
  DATA_EXPORTED: 'data.exported',
  DATA_IMPORTED: 'data.imported',
  DATA_DELETED: 'data.deleted',
  DATA_BULK_UPDATE: 'data.bulk_update',

  // Billing
  BILLING_SUBSCRIPTION_CREATED: 'billing.subscription_created',
  BILLING_SUBSCRIPTION_UPDATED: 'billing.subscription_updated',
  BILLING_SUBSCRIPTION_CANCELED: 'billing.subscription_canceled',
  BILLING_PAYMENT_SUCCESS: 'billing.payment_success',
  BILLING_PAYMENT_FAILED: 'billing.payment_failed',
  BILLING_INVOICE_GENERATED: 'billing.invoice_generated',

  // Admin
  ADMIN_TENANT_CREATED: 'admin.tenant_created',
  ADMIN_TENANT_SUSPENDED: 'admin.tenant_suspended',
  ADMIN_TENANT_REINSTATED: 'admin.tenant_reinstated',
  ADMIN_SETTINGS_CHANGED: 'admin.settings_changed',
  ADMIN_API_KEY_CREATED: 'admin.api_key_created',
  ADMIN_API_KEY_REVOKED: 'admin.api_key_revoked',

  // Security
  SECURITY_SUSPICIOUS_ACTIVITY: 'security.suspicious_activity',
  SECURITY_RATE_LIMIT_EXCEEDED: 'security.rate_limit_exceeded',
  SECURITY_PERMISSION_DENIED: 'security.permission_denied',
  SECURITY_DATA_BREACH_DETECTED: 'security.data_breach_detected',
  SECURITY_AUDIT_LOG_ACCESSED: 'security.audit_log_accessed',

  // Integration
  INTEGRATION_CONNECTED: 'integration.connected',
  INTEGRATION_DISCONNECTED: 'integration.disconnected',
  INTEGRATION_SYNC_STARTED: 'integration.sync_started',
  INTEGRATION_SYNC_COMPLETED: 'integration.sync_completed',
  INTEGRATION_SYNC_FAILED: 'integration.sync_failed',
  INTEGRATION_WEBHOOK_RECEIVED: 'integration.webhook_received',

  // System
  SYSTEM_STARTUP: 'system.startup',
  SYSTEM_SHUTDOWN: 'system.shutdown',
  SYSTEM_ERROR: 'system.error',
  SYSTEM_MAINTENANCE_START: 'system.maintenance_start',
  SYSTEM_MAINTENANCE_END: 'system.maintenance_end',
  SYSTEM_BACKUP_CREATED: 'system.backup_created',
  SYSTEM_BACKUP_RESTORED: 'system.backup_restored',
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// Audit Logger Class
// ─────────────────────────────────────────────────────────────────────────────

export class AuditLogger {
  private app: 'landing' | 'ats' | 'hrms';
  private defaultRetentionDays: number;
  private logStore: AuditEntry[] = []; // In-memory for demo, use DB in production

  constructor(app: 'landing' | 'ats' | 'hrms', defaultRetentionDays = 365) {
    this.app = app;
    this.defaultRetentionDays = defaultRetentionDays;
  }

  /**
   * Log an audit event
   */
  async log(opts: {
    category: AuditCategory;
    action: string;
    severity?: AuditSeverity;
    result?: AuditResult;
    actor: AuditActor;
    target?: AuditTarget;
    tenantId?: string;
    metadata?: Record<string, unknown>;
    changes?: { before?: Record<string, unknown>; after?: Record<string, unknown> };
    errorMessage?: string;
    stackTrace?: string;
    gdprRelevant?: boolean;
    piiAccessed?: boolean;
  }): Promise<AuditEntry> {
    const entry: AuditEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date(),
      category: opts.category,
      action: opts.action,
      severity: opts.severity || 'info',
      result: opts.result || 'success',
      actor: opts.actor,
      target: opts.target,
      tenantId: opts.tenantId || opts.actor.tenantId,
      app: this.app,
      metadata: opts.metadata,
      changes: opts.changes,
      errorMessage: opts.errorMessage,
      stackTrace: opts.stackTrace,
      retentionDays: this.getRetentionDays(opts.category, opts.severity),
      gdprRelevant: opts.gdprRelevant || false,
      piiAccessed: opts.piiAccessed || false,
    };

    // In production, save to database
    this.logStore.push(entry);

    // Also log to console in development
    if (process.env.NODE_ENV !== 'production') {
      console.log('[AUDIT]', JSON.stringify(entry, null, 2));
    }

    // Forward to centralized audit service if configured
    await this.forwardToAuditService(entry);

    return entry;
  }

  /**
   * Convenience methods for common audit events
   */
  async logAuth(action: string, actor: AuditActor, result: AuditResult, metadata?: Record<string, unknown>) {
    return this.log({
      category: 'auth',
      action,
      severity: result === 'failure' ? 'warning' : 'info',
      result,
      actor,
      metadata,
    });
  }

  async logDataAccess(actor: AuditActor, target: AuditTarget, action: string, piiAccessed = false) {
    return this.log({
      category: 'data',
      action,
      actor,
      target,
      tenantId: target.tenantId,
      piiAccessed,
      gdprRelevant: piiAccessed,
    });
  }

  async logDataChange(actor: AuditActor, target: AuditTarget, before: Record<string, unknown>, after: Record<string, unknown>) {
    return this.log({
      category: 'data',
      action: 'data.modified',
      actor,
      target,
      tenantId: target.tenantId,
      changes: { before, after },
    });
  }

  async logSecurityEvent(action: string, actor: AuditActor, severity: AuditSeverity, metadata?: Record<string, unknown>) {
    return this.log({
      category: 'security',
      action,
      severity,
      result: severity === 'critical' || severity === 'error' ? 'failure' : 'success',
      actor,
      metadata,
    });
  }

  async logAdminAction(action: string, actor: AuditActor, target?: AuditTarget, metadata?: Record<string, unknown>) {
    return this.log({
      category: 'admin',
      action,
      severity: 'info',
      actor,
      target,
      tenantId: target?.tenantId,
      metadata,
    });
  }

  /**
   * Query audit logs
   */
  async query(query: AuditQuery): Promise<{ entries: AuditEntry[]; total: number }> {
    let filtered = [...this.logStore];

    if (query.tenantId) {
      filtered = filtered.filter(e => e.tenantId === query.tenantId);
    }
    if (query.category) {
      filtered = filtered.filter(e => e.category === query.category);
    }
    if (query.action) {
      filtered = filtered.filter(e => e.action === query.action);
    }
    if (query.actorId) {
      filtered = filtered.filter(e => e.actor.id === query.actorId);
    }
    if (query.targetId) {
      filtered = filtered.filter(e => e.target?.id === query.targetId);
    }
    if (query.severity) {
      filtered = filtered.filter(e => e.severity === query.severity);
    }
    if (query.result) {
      filtered = filtered.filter(e => e.result === query.result);
    }
    if (query.startDate) {
      filtered = filtered.filter(e => e.timestamp >= query.startDate!);
    }
    if (query.endDate) {
      filtered = filtered.filter(e => e.timestamp <= query.endDate!);
    }

    // Sort by timestamp descending
    filtered.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    const total = filtered.length;
    const offset = query.offset || 0;
    const limit = query.limit || 100;
    const entries = filtered.slice(offset, offset + limit);

    return { entries, total };
  }

  /**
   * Get audit statistics
   */
  async getStats(tenantId?: string, startDate?: Date, endDate?: Date): Promise<AuditStats> {
    let filtered = [...this.logStore];

    if (tenantId) {
      filtered = filtered.filter(e => e.tenantId === tenantId);
    }
    if (startDate) {
      filtered = filtered.filter(e => e.timestamp >= startDate);
    }
    if (endDate) {
      filtered = filtered.filter(e => e.timestamp <= endDate);
    }

    const byCategory: Record<AuditCategory, number> = {
      auth: 0, user: 0, data: 0, billing: 0, admin: 0, security: 0, integration: 0, system: 0,
    };
    const bySeverity: Record<AuditSeverity, number> = { info: 0, warning: 0, error: 0, critical: 0 };
    const byResult: Record<AuditResult, number> = { success: 0, failure: 0, partial: 0 };
    const actorCounts: Record<string, number> = {};
    const actionCounts: Record<string, number> = {};

    for (const entry of filtered) {
      byCategory[entry.category]++;
      bySeverity[entry.severity]++;
      byResult[entry.result]++;
      actorCounts[entry.actor.id] = (actorCounts[entry.actor.id] || 0) + 1;
      actionCounts[entry.action] = (actionCounts[entry.action] || 0) + 1;
    }

    const topActors = Object.entries(actorCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([actorId, count]) => ({ actorId, count }));

    const topActions = Object.entries(actionCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([action, count]) => ({ action, count }));

    return {
      totalEvents: filtered.length,
      byCategory,
      bySeverity,
      byResult,
      topActors,
      topActions,
    };
  }

  /**
   * Export audit logs for compliance
   */
  async exportForCompliance(query: AuditQuery, format: 'json' | 'csv'): Promise<string> {
    const { entries } = await this.query({ ...query, limit: 10000 });

    if (format === 'json') {
      return JSON.stringify(entries, null, 2);
    }

    // CSV format
    const headers = ['id', 'timestamp', 'category', 'action', 'severity', 'result', 'actor_id', 'actor_email', 'target_id', 'tenant_id', 'app'];
    const rows = entries.map(e => [
      e.id,
      e.timestamp.toISOString(),
      e.category,
      e.action,
      e.severity,
      e.result,
      e.actor.id,
      e.actor.email || '',
      e.target?.id || '',
      e.tenantId || '',
      e.app,
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));

    return [headers.join(','), ...rows].join('\n');
  }

  /**
   * GDPR: Get all audit entries for a user (for data export)
   */
  async getEntriesForUser(userId: string): Promise<AuditEntry[]> {
    return this.logStore.filter(e => 
      e.actor.id === userId || 
      e.target?.id === userId ||
      e.metadata?.userId === userId
    );
  }

  /**
   * GDPR: Anonymize audit entries for a user (for data erasure)
   */
  async anonymizeForUser(userId: string): Promise<number> {
    let count = 0;
    for (const entry of this.logStore) {
      if (entry.actor.id === userId) {
        entry.actor.id = 'ANONYMIZED';
        entry.actor.email = 'ANONYMIZED';
        entry.actor.name = 'ANONYMIZED';
        count++;
      }
      if (entry.target?.id === userId) {
        entry.target.id = 'ANONYMIZED';
        entry.target.name = 'ANONYMIZED';
        count++;
      }
    }
    return count;
  }

  /**
   * Cleanup old audit entries based on retention policy
   */
  async cleanup(): Promise<number> {
    const now = new Date();
    const initialCount = this.logStore.length;
    
    this.logStore = this.logStore.filter(entry => {
      const expiryDate = new Date(entry.timestamp);
      expiryDate.setDate(expiryDate.getDate() + entry.retentionDays);
      return expiryDate > now;
    });

    return initialCount - this.logStore.length;
  }

  private getRetentionDays(category: AuditCategory, severity?: AuditSeverity): number {
    // Critical security events kept longer
    if (category === 'security' && (severity === 'critical' || severity === 'error')) {
      return 2555; // 7 years
    }
    // Auth and billing events
    if (category === 'auth' || category === 'billing') {
      return 1095; // 3 years
    }
    // Admin actions
    if (category === 'admin') {
      return 730; // 2 years
    }
    // Default
    return this.defaultRetentionDays;
  }

  private async forwardToAuditService(entry: AuditEntry): Promise<void> {
    const auditServiceUrl = process.env.AUDIT_SERVICE_URL;
    if (!auditServiceUrl) return;

    try {
      await fetch(auditServiceUrl, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.AUDIT_SERVICE_TOKEN}`,
        },
        body: JSON.stringify(entry),
      });
    } catch (error) {
      console.error('Failed to forward audit entry:', error);
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Middleware for automatic request logging
// ─────────────────────────────────────────────────────────────────────────────

export function createAuditMiddleware(logger: AuditLogger) {
  return async function auditMiddleware(
    request: Request,
    actor: AuditActor,
    handler: () => Promise<Response>
  ): Promise<Response> {
    const startTime = Date.now();
    let response: Response | undefined;
    let result: AuditResult = 'success';
    let errorMessage: string | undefined;

    try {
      response = await handler();
      if (!response.ok) {
        result = 'failure';
      }
    } catch (error) {
      result = 'failure';
      errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw error;
    } finally {
      const duration = Date.now() - startTime;
      const url = new URL(request.url);

      await logger.log({
        category: 'data',
        action: `api.${request.method.toLowerCase()}.${url.pathname}`,
        severity: result === 'failure' ? 'warning' : 'info',
        result,
        actor: {
          ...actor,
          ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
          userAgent: request.headers.get('user-agent') || undefined,
        },
        metadata: {
          method: request.method,
          path: url.pathname,
          query: Object.fromEntries(url.searchParams),
          duration,
          statusCode: response?.status,
        },
        errorMessage,
      });
    }

    return response!;
  };
}

export default AuditLogger;
