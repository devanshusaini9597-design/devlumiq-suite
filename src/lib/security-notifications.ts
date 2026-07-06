/**
 * Security Notifications System
 * Alert admins on security events via email, Slack, etc.
 */

import { AuditEntry, AuditSeverity } from './audit-logging';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface NotificationChannel {
  type: 'email' | 'slack' | 'webhook' | 'sms';
  enabled: boolean;
  config: Record<string, string>;
}

export interface AlertRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  conditions: {
    categories?: string[];
    actions?: string[];
    severities?: AuditSeverity[];
    actorTypes?: string[];
    threshold?: number;      // Number of events
    timeWindowMs?: number;   // Within this time window
  };
  channels: NotificationChannel[];
  cooldownMs: number;        // Don't alert again within this period
  lastAlertAt?: Date;
}

export interface SecurityAlert {
  id: string;
  ruleId: string;
  ruleName: string;
  severity: AuditSeverity;
  title: string;
  message: string;
  events: AuditEntry[];
  createdAt: Date;
  acknowledgedAt?: Date;
  acknowledgedBy?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Default Alert Rules
// ─────────────────────────────────────────────────────────────────────────────

export const DEFAULT_ALERT_RULES: Omit<AlertRule, 'id' | 'channels'>[] = [
  {
    name: 'Multiple Failed Logins',
    description: 'Alert when there are multiple failed login attempts',
    enabled: true,
    conditions: {
      actions: ['auth.login_failed'],
      threshold: 5,
      timeWindowMs: 5 * 60 * 1000, // 5 minutes
    },
    cooldownMs: 15 * 60 * 1000, // 15 minutes
  },
  {
    name: 'Suspicious IP Activity',
    description: 'Alert on login from a new or suspicious location',
    enabled: true,
    conditions: {
      actions: ['auth.login'],
      severities: ['warning'],
    },
    cooldownMs: 60 * 60 * 1000, // 1 hour
  },
  {
    name: 'Admin Action Alert',
    description: 'Alert when admin performs sensitive actions',
    enabled: true,
    conditions: {
      categories: ['admin'],
      actions: ['admin.tenant_suspended', 'admin.settings_changed', 'admin.api_key_created'],
    },
    cooldownMs: 0, // Always alert
  },
  {
    name: 'Critical Security Event',
    description: 'Immediate alert for critical security events',
    enabled: true,
    conditions: {
      categories: ['security'],
      severities: ['critical', 'error'],
    },
    cooldownMs: 0,
  },
  {
    name: 'Data Export Alert',
    description: 'Alert when data is exported',
    enabled: true,
    conditions: {
      actions: ['data.exported'],
    },
    cooldownMs: 60 * 60 * 1000,
  },
  {
    name: 'Permission Denied Spike',
    description: 'Alert on multiple permission denied errors',
    enabled: true,
    conditions: {
      actions: ['security.permission_denied'],
      threshold: 10,
      timeWindowMs: 10 * 60 * 1000,
    },
    cooldownMs: 30 * 60 * 1000,
  },
  {
    name: 'Rate Limit Exceeded',
    description: 'Alert when rate limits are exceeded',
    enabled: true,
    conditions: {
      actions: ['security.rate_limit_exceeded'],
      threshold: 3,
      timeWindowMs: 5 * 60 * 1000,
    },
    cooldownMs: 15 * 60 * 1000,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Security Notification Manager
// ─────────────────────────────────────────────────────────────────────────────

export class SecurityNotificationManager {
  private rules: Map<string, AlertRule> = new Map();
  private alerts: SecurityAlert[] = [];
  private eventBuffer: Map<string, AuditEntry[]> = new Map();
  private smtpConfig?: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
    from: string;
  };
  private adminEmails: string[] = [];

  constructor() {
    // Initialize with default rules
    for (const rule of DEFAULT_ALERT_RULES) {
      const id = crypto.randomUUID();
      this.rules.set(id, {
        ...rule,
        id,
        channels: [], // Will be configured per tenant
      });
    }

    // Load SMTP config from env
    if (process.env.SMTP_HOST) {
      this.smtpConfig = {
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || '',
        from: process.env.SMTP_FROM || 'security@devlumiq.com',
      };
    }

    // Load admin emails
    const adminEmailsEnv = process.env.SECURITY_ALERT_EMAILS;
    if (adminEmailsEnv) {
      this.adminEmails = adminEmailsEnv.split(',').map(e => e.trim());
    }
  }

  /**
   * Process an audit event and check if it triggers any alerts
   */
  async processEvent(event: AuditEntry): Promise<SecurityAlert | null> {
    for (const rule of this.rules.values()) {
      if (!rule.enabled) continue;

      // Check cooldown
      if (rule.lastAlertAt && rule.cooldownMs > 0) {
        const timeSinceLastAlert = Date.now() - rule.lastAlertAt.getTime();
        if (timeSinceLastAlert < rule.cooldownMs) continue;
      }

      // Check conditions
      if (this.matchesConditions(event, rule)) {
        // For threshold-based rules, buffer events
        if (rule.conditions.threshold && rule.conditions.timeWindowMs) {
          const bufferId = `${rule.id}:${event.actor.id || event.actor.ip}`;
          const buffer = this.eventBuffer.get(bufferId) || [];
          buffer.push(event);
          
          // Clean old events outside the window
          const windowStart = Date.now() - rule.conditions.timeWindowMs;
          const recentEvents = buffer.filter(e => e.timestamp.getTime() > windowStart);
          this.eventBuffer.set(bufferId, recentEvents);

          if (recentEvents.length >= rule.conditions.threshold) {
            return this.createAlert(rule, recentEvents);
          }
        } else {
          // Immediate alert
          return this.createAlert(rule, [event]);
        }
      }
    }

    return null;
  }

  private matchesConditions(event: AuditEntry, rule: AlertRule): boolean {
    const { conditions } = rule;

    if (conditions.categories && !conditions.categories.includes(event.category)) {
      return false;
    }
    if (conditions.actions && !conditions.actions.includes(event.action)) {
      return false;
    }
    if (conditions.severities && !conditions.severities.includes(event.severity)) {
      return false;
    }
    if (conditions.actorTypes && !conditions.actorTypes.includes(event.actor.type)) {
      return false;
    }

    return true;
  }

  private async createAlert(rule: AlertRule, events: AuditEntry[]): Promise<SecurityAlert> {
    const alert: SecurityAlert = {
      id: crypto.randomUUID(),
      ruleId: rule.id,
      ruleName: rule.name,
      severity: events.reduce((max, e) => 
        this.severityLevel(e.severity) > this.severityLevel(max) ? e.severity : max, 
        'info' as AuditSeverity
      ),
      title: this.generateAlertTitle(rule, events),
      message: this.generateAlertMessage(rule, events),
      events,
      createdAt: new Date(),
    };

    this.alerts.push(alert);
    rule.lastAlertAt = new Date();

    // Send notifications
    await this.sendNotifications(alert, rule);

    // Keep only recent alerts
    if (this.alerts.length > 1000) {
      this.alerts = this.alerts.slice(-1000);
    }

    return alert;
  }

  private severityLevel(severity: AuditSeverity): number {
    const levels: Record<AuditSeverity, number> = {
      info: 0,
      warning: 1,
      error: 2,
      critical: 3,
    };
    return levels[severity];
  }

  private generateAlertTitle(rule: AlertRule, events: AuditEntry[]): string {
    const event = events[0];
    
    switch (rule.name) {
      case 'Multiple Failed Logins':
        return `${events.length} failed login attempts from ${event.actor.ip || 'unknown IP'}`;
      case 'Critical Security Event':
        return `Critical security event: ${event.action}`;
      case 'Admin Action Alert':
        return `Admin action: ${event.action} by ${event.actor.email || event.actor.id}`;
      case 'Data Export Alert':
        return `Data exported by ${event.actor.email || event.actor.id}`;
      default:
        return `Security Alert: ${rule.name}`;
    }
  }

  private generateAlertMessage(rule: AlertRule, events: AuditEntry[]): string {
    const event = events[0];
    const lines: string[] = [];

    lines.push(`Alert Rule: ${rule.name}`);
    lines.push(`Severity: ${event.severity.toUpperCase()}`);
    lines.push(`Time: ${new Date().toISOString()}`);
    lines.push('');
    
    if (events.length > 1) {
      lines.push(`Events: ${events.length} occurrences`);
    }
    
    lines.push(`Action: ${event.action}`);
    lines.push(`Actor: ${event.actor.email || event.actor.id} (${event.actor.type})`);
    if (event.actor.ip) lines.push(`IP: ${event.actor.ip}`);
    if (event.tenantId) lines.push(`Tenant: ${event.tenantId}`);
    
    if (event.target) {
      lines.push(`Target: ${event.target.type} - ${event.target.id}`);
    }

    if (event.errorMessage) {
      lines.push(`Error: ${event.errorMessage}`);
    }

    return lines.join('\n');
  }

  private async sendNotifications(alert: SecurityAlert, rule: AlertRule): Promise<void> {
    // Send email notifications
    if (this.smtpConfig && this.adminEmails.length > 0) {
      await this.sendEmailAlert(alert);
    }

    // Send to configured channels
    for (const channel of rule.channels) {
      if (!channel.enabled) continue;

      try {
        switch (channel.type) {
          case 'email':
            if (channel.config.email) {
              await this.sendEmailAlert(alert, [channel.config.email]);
            }
            break;
          case 'slack':
            await this.sendSlackAlert(alert, channel.config);
            break;
          case 'webhook':
            await this.sendWebhookAlert(alert, channel.config.url);
            break;
        }
      } catch (error) {
        console.error(`Failed to send ${channel.type} notification:`, error);
      }
    }
  }

  private async sendEmailAlert(alert: SecurityAlert, recipients?: string[]): Promise<void> {
    if (!this.smtpConfig) return;

    const to = recipients || this.adminEmails;
    if (to.length === 0) return;

    const severityEmoji = {
      info: 'ℹ️',
      warning: '⚠️',
      error: '🔴',
      critical: '🚨',
    };

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: ${alert.severity === 'critical' ? '#dc3545' : alert.severity === 'error' ? '#ff6b6b' : '#ffcc00'}; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
          .body { background: #f8f9fa; padding: 20px; border-radius: 0 0 8px 8px; }
          .details { background: white; padding: 15px; border-radius: 4px; margin-top: 15px; }
          .label { color: #666; font-size: 12px; text-transform: uppercase; }
          .value { font-size: 14px; margin-bottom: 10px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h2 style="margin: 0;">${severityEmoji[alert.severity]} ${alert.title}</h2>
          </div>
          <div class="body">
            <p>${alert.message.replace(/\n/g, '<br>')}</p>
            <div class="details">
              <div class="label">Alert ID</div>
              <div class="value">${alert.id}</div>
              <div class="label">Time</div>
              <div class="value">${alert.createdAt.toISOString()}</div>
              <div class="label">Rule</div>
              <div class="value">${alert.ruleName}</div>
            </div>
            <p style="margin-top: 20px; font-size: 12px; color: #666;">
              This is an automated security alert from DevLumiq. 
              <a href="${process.env.NEXT_PUBLIC_LANDING_URL}/portal/settings/enterprise">Manage alert settings</a>
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    // In production, use nodemailer or a similar library
    console.log(`[SECURITY EMAIL] To: ${to.join(', ')}`);
    console.log(`Subject: [Security Alert] ${alert.title}`);
    console.log(`Body: ${alert.message}`);

    // Placeholder for actual email sending
    // const transporter = nodemailer.createTransport(this.smtpConfig);
    // await transporter.sendMail({ from, to, subject, html });
  }

  private async sendSlackAlert(alert: SecurityAlert, config: Record<string, string>): Promise<void> {
    const webhookUrl = config.webhookUrl;
    if (!webhookUrl) return;

    const severityColor = {
      info: '#36a64f',
      warning: '#ffcc00',
      error: '#ff6b6b',
      critical: '#dc3545',
    };

    const payload = {
      attachments: [{
        color: severityColor[alert.severity],
        title: alert.title,
        text: alert.message,
        footer: 'DevLumiq Security',
        ts: Math.floor(alert.createdAt.getTime() / 1000),
      }],
    };

    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  private async sendWebhookAlert(alert: SecurityAlert, url: string): Promise<void> {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'security_alert',
        alert: {
          id: alert.id,
          severity: alert.severity,
          title: alert.title,
          message: alert.message,
          ruleId: alert.ruleId,
          ruleName: alert.ruleName,
          createdAt: alert.createdAt.toISOString(),
          eventCount: alert.events.length,
        },
      }),
    });
  }

  /**
   * Get recent alerts
   */
  getAlerts(opts?: { 
    severity?: AuditSeverity; 
    acknowledged?: boolean;
    limit?: number;
  }): SecurityAlert[] {
    let filtered = [...this.alerts];

    if (opts?.severity) {
      filtered = filtered.filter(a => a.severity === opts.severity);
    }
    if (opts?.acknowledged !== undefined) {
      filtered = filtered.filter(a => 
        opts.acknowledged ? a.acknowledgedAt !== undefined : a.acknowledgedAt === undefined
      );
    }

    filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    return filtered.slice(0, opts?.limit || 100);
  }

  /**
   * Acknowledge an alert
   */
  acknowledgeAlert(alertId: string, userId: string): boolean {
    const alert = this.alerts.find(a => a.id === alertId);
    if (!alert) return false;

    alert.acknowledgedAt = new Date();
    alert.acknowledgedBy = userId;
    return true;
  }

  /**
   * Add or update an alert rule
   */
  setRule(rule: AlertRule): void {
    this.rules.set(rule.id, rule);
  }

  /**
   * Get all rules
   */
  getRules(): AlertRule[] {
    return Array.from(this.rules.values());
  }

  /**
   * Enable/disable a rule
   */
  setRuleEnabled(ruleId: string, enabled: boolean): boolean {
    const rule = this.rules.get(ruleId);
    if (!rule) return false;
    rule.enabled = enabled;
    return true;
  }

  /**
   * Configure notification channel for a rule
   */
  configureChannel(ruleId: string, channel: NotificationChannel): boolean {
    const rule = this.rules.get(ruleId);
    if (!rule) return false;

    const existingIndex = rule.channels.findIndex(c => c.type === channel.type);
    if (existingIndex >= 0) {
      rule.channels[existingIndex] = channel;
    } else {
      rule.channels.push(channel);
    }
    return true;
  }
}

export default SecurityNotificationManager;
