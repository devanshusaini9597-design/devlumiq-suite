/**
 * Plug-and-Play Integrations Framework
 * Easy integration with job boards, calendars, HRIS systems, and more
 */

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type IntegrationCategory = 
  | 'job_board'
  | 'calendar'
  | 'communication'
  | 'background_check'
  | 'assessment'
  | 'payroll'
  | 'accounting'
  | 'crm'
  | 'storage'
  | 'analytics';

export type IntegrationStatus = 'available' | 'connected' | 'error' | 'coming_soon';

export type AuthType = 'oauth2' | 'api_key' | 'basic' | 'webhook' | 'none';

export interface IntegrationConfig {
  id: string;
  name: string;
  description: string;
  category: IntegrationCategory;
  icon: string;
  website: string;
  documentationUrl: string;
  
  // Auth configuration
  authType: AuthType;
  oauth?: {
    authorizationUrl: string;
    tokenUrl: string;
    scopes: string[];
    clientIdEnvVar: string;
    clientSecretEnvVar: string;
  };
  apiKey?: {
    headerName: string;
    envVar: string;
  };
  
  // Capabilities
  capabilities: string[];
  webhookSupport: boolean;
  bidirectionalSync: boolean;
  
  // Availability
  status: IntegrationStatus;
  regions?: string[];
  plans?: string[];
}

export interface TenantIntegration {
  id: string;
  tenantId: string;
  integrationId: string;
  status: 'active' | 'inactive' | 'error';
  
  // Credentials (encrypted)
  credentials?: {
    accessToken?: string;
    refreshToken?: string;
    apiKey?: string;
    expiresAt?: Date;
  };
  
  // Configuration
  config?: Record<string, unknown>;
  
  // Sync state
  lastSyncAt?: Date;
  lastSyncStatus?: 'success' | 'partial' | 'failed';
  lastSyncError?: string;
  
  // Webhook
  webhookUrl?: string;
  webhookSecret?: string;
  
  createdAt: Date;
  updatedAt: Date;
}

export interface IntegrationEvent {
  id: string;
  tenantId: string;
  integrationId: string;
  eventType: string;
  direction: 'inbound' | 'outbound';
  payload: Record<string, unknown>;
  status: 'pending' | 'processed' | 'failed';
  errorMessage?: string;
  processedAt?: Date;
  createdAt: Date;
}

// ─────────────────────────────────────────────────────────────────────────────
// Integration Catalog
// ─────────────────────────────────────────────────────────────────────────────

export const INTEGRATIONS: IntegrationConfig[] = [
  // Job Boards
  {
    id: 'linkedin',
    name: 'LinkedIn',
    description: 'Post jobs and source candidates from LinkedIn',
    category: 'job_board',
    icon: '/integrations/linkedin.svg',
    website: 'https://linkedin.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/linkedin',
    authType: 'oauth2',
    oauth: {
      authorizationUrl: 'https://www.linkedin.com/oauth/v2/authorization',
      tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
      scopes: ['r_liteprofile', 'r_emailaddress', 'w_member_social', 'rw_organization_admin'],
      clientIdEnvVar: 'LINKEDIN_CLIENT_ID',
      clientSecretEnvVar: 'LINKEDIN_CLIENT_SECRET',
    },
    capabilities: ['post_jobs', 'import_candidates', 'source_profiles', 'easy_apply'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },
  {
    id: 'indeed',
    name: 'Indeed',
    description: 'Publish jobs to Indeed and receive applications',
    category: 'job_board',
    icon: '/integrations/indeed.svg',
    website: 'https://indeed.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/indeed',
    authType: 'api_key',
    apiKey: {
      headerName: 'Authorization',
      envVar: 'INDEED_API_KEY',
    },
    capabilities: ['post_jobs', 'receive_applications', 'sponsored_jobs'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },
  {
    id: 'glassdoor',
    name: 'Glassdoor',
    description: 'Post jobs and manage employer brand on Glassdoor',
    category: 'job_board',
    icon: '/integrations/glassdoor.svg',
    website: 'https://glassdoor.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/glassdoor',
    authType: 'api_key',
    apiKey: {
      headerName: 'X-API-Key',
      envVar: 'GLASSDOOR_API_KEY',
    },
    capabilities: ['post_jobs', 'employer_branding', 'reviews_management'],
    webhookSupport: false,
    bidirectionalSync: false,
    status: 'available',
  },
  {
    id: 'monster',
    name: 'Monster',
    description: 'Post jobs to Monster job board',
    category: 'job_board',
    icon: '/integrations/monster.svg',
    website: 'https://monster.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/monster',
    authType: 'api_key',
    apiKey: {
      headerName: 'Authorization',
      envVar: 'MONSTER_API_KEY',
    },
    capabilities: ['post_jobs', 'resume_search'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'coming_soon',
  },
  {
    id: 'ziprecruiter',
    name: 'ZipRecruiter',
    description: 'Distribute jobs across ZipRecruiter network',
    category: 'job_board',
    icon: '/integrations/ziprecruiter.svg',
    website: 'https://ziprecruiter.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/ziprecruiter',
    authType: 'api_key',
    apiKey: {
      headerName: 'Authorization',
      envVar: 'ZIPRECRUITER_API_KEY',
    },
    capabilities: ['post_jobs', 'ai_matching'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },

  // Calendar
  {
    id: 'google_calendar',
    name: 'Google Calendar',
    description: 'Sync interviews with Google Calendar',
    category: 'calendar',
    icon: '/integrations/google-calendar.svg',
    website: 'https://calendar.google.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/google-calendar',
    authType: 'oauth2',
    oauth: {
      authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: 'https://oauth2.googleapis.com/token',
      scopes: ['https://www.googleapis.com/auth/calendar'],
      clientIdEnvVar: 'GOOGLE_CLIENT_ID',
      clientSecretEnvVar: 'GOOGLE_CLIENT_SECRET',
    },
    capabilities: ['create_events', 'availability_check', 'video_meetings'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },
  {
    id: 'outlook_calendar',
    name: 'Microsoft Outlook',
    description: 'Sync interviews with Outlook Calendar',
    category: 'calendar',
    icon: '/integrations/outlook.svg',
    website: 'https://outlook.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/outlook',
    authType: 'oauth2',
    oauth: {
      authorizationUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
      tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
      scopes: ['Calendars.ReadWrite', 'OnlineMeetings.ReadWrite'],
      clientIdEnvVar: 'MICROSOFT_CLIENT_ID',
      clientSecretEnvVar: 'MICROSOFT_CLIENT_SECRET',
    },
    capabilities: ['create_events', 'availability_check', 'teams_meetings'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },

  // Communication
  {
    id: 'slack',
    name: 'Slack',
    description: 'Notifications and approvals in Slack',
    category: 'communication',
    icon: '/integrations/slack.svg',
    website: 'https://slack.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/slack',
    authType: 'oauth2',
    oauth: {
      authorizationUrl: 'https://slack.com/oauth/v2/authorize',
      tokenUrl: 'https://slack.com/api/oauth.v2.access',
      scopes: ['chat:write', 'channels:read', 'users:read'],
      clientIdEnvVar: 'SLACK_CLIENT_ID',
      clientSecretEnvVar: 'SLACK_CLIENT_SECRET',
    },
    capabilities: ['notifications', 'approvals', 'commands'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },
  {
    id: 'teams',
    name: 'Microsoft Teams',
    description: 'Notifications and video interviews in Teams',
    category: 'communication',
    icon: '/integrations/teams.svg',
    website: 'https://teams.microsoft.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/teams',
    authType: 'oauth2',
    oauth: {
      authorizationUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
      tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
      scopes: ['ChannelMessage.Send', 'OnlineMeetings.ReadWrite'],
      clientIdEnvVar: 'MICROSOFT_CLIENT_ID',
      clientSecretEnvVar: 'MICROSOFT_CLIENT_SECRET',
    },
    capabilities: ['notifications', 'video_meetings', 'channels'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    description: 'Communicate with candidates via WhatsApp',
    category: 'communication',
    icon: '/integrations/whatsapp.svg',
    website: 'https://business.whatsapp.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/whatsapp',
    authType: 'api_key',
    apiKey: {
      headerName: 'Authorization',
      envVar: 'WHATSAPP_TOKEN',
    },
    capabilities: ['send_messages', 'templates', 'media'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },

  // Background Checks
  {
    id: 'checkr',
    name: 'Checkr',
    description: 'Automated background checks',
    category: 'background_check',
    icon: '/integrations/checkr.svg',
    website: 'https://checkr.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/checkr',
    authType: 'api_key',
    apiKey: {
      headerName: 'Authorization',
      envVar: 'CHECKR_API_KEY',
    },
    capabilities: ['criminal_check', 'education_verification', 'employment_verification'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },
  {
    id: 'sterling',
    name: 'Sterling',
    description: 'Enterprise background screening',
    category: 'background_check',
    icon: '/integrations/sterling.svg',
    website: 'https://sterlingcheck.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/sterling',
    authType: 'oauth2',
    oauth: {
      authorizationUrl: 'https://api.sterlingcheck.com/oauth/authorize',
      tokenUrl: 'https://api.sterlingcheck.com/oauth/token',
      scopes: ['screening'],
      clientIdEnvVar: 'STERLING_CLIENT_ID',
      clientSecretEnvVar: 'STERLING_CLIENT_SECRET',
    },
    capabilities: ['criminal_check', 'drug_screening', 'global_verification'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },

  // Assessments
  {
    id: 'codility',
    name: 'Codility',
    description: 'Technical coding assessments',
    category: 'assessment',
    icon: '/integrations/codility.svg',
    website: 'https://codility.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/codility',
    authType: 'api_key',
    apiKey: {
      headerName: 'Authorization',
      envVar: 'CODILITY_API_KEY',
    },
    capabilities: ['coding_tests', 'auto_grading', 'plagiarism_detection'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },
  {
    id: 'hackerrank',
    name: 'HackerRank',
    description: 'Developer skill assessments',
    category: 'assessment',
    icon: '/integrations/hackerrank.svg',
    website: 'https://hackerrank.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/hackerrank',
    authType: 'api_key',
    apiKey: {
      headerName: 'Authorization',
      envVar: 'HACKERRANK_API_KEY',
    },
    capabilities: ['coding_tests', 'pair_programming', 'technical_interviews'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },

  // E-Signature
  {
    id: 'docusign',
    name: 'DocuSign',
    description: 'Electronic signatures for offers and contracts',
    category: 'communication',
    icon: '/integrations/docusign.svg',
    website: 'https://docusign.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/docusign',
    authType: 'oauth2',
    oauth: {
      authorizationUrl: 'https://account.docusign.com/oauth/auth',
      tokenUrl: 'https://account.docusign.com/oauth/token',
      scopes: ['signature', 'impersonation'],
      clientIdEnvVar: 'DOCUSIGN_CLIENT_ID',
      clientSecretEnvVar: 'DOCUSIGN_CLIENT_SECRET',
    },
    capabilities: ['send_envelopes', 'templates', 'signing_links'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },

  // Payroll
  {
    id: 'gusto',
    name: 'Gusto',
    description: 'Sync employees with Gusto payroll',
    category: 'payroll',
    icon: '/integrations/gusto.svg',
    website: 'https://gusto.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/gusto',
    authType: 'oauth2',
    oauth: {
      authorizationUrl: 'https://api.gusto.com/oauth/authorize',
      tokenUrl: 'https://api.gusto.com/oauth/token',
      scopes: ['employees:read', 'employees:write', 'payrolls:read'],
      clientIdEnvVar: 'GUSTO_CLIENT_ID',
      clientSecretEnvVar: 'GUSTO_CLIENT_SECRET',
    },
    capabilities: ['sync_employees', 'payroll_data', 'benefits'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
    regions: ['US'],
  },

  // Accounting
  {
    id: 'quickbooks',
    name: 'QuickBooks',
    description: 'Sync payroll with QuickBooks accounting',
    category: 'accounting',
    icon: '/integrations/quickbooks.svg',
    website: 'https://quickbooks.intuit.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/quickbooks',
    authType: 'oauth2',
    oauth: {
      authorizationUrl: 'https://appcenter.intuit.com/connect/oauth2',
      tokenUrl: 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer',
      scopes: ['com.intuit.quickbooks.accounting'],
      clientIdEnvVar: 'QUICKBOOKS_CLIENT_ID',
      clientSecretEnvVar: 'QUICKBOOKS_CLIENT_SECRET',
    },
    capabilities: ['sync_expenses', 'payroll_journal', 'invoicing'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },
  {
    id: 'xero',
    name: 'Xero',
    description: 'Sync with Xero accounting',
    category: 'accounting',
    icon: '/integrations/xero.svg',
    website: 'https://xero.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/xero',
    authType: 'oauth2',
    oauth: {
      authorizationUrl: 'https://login.xero.com/identity/connect/authorize',
      tokenUrl: 'https://identity.xero.com/connect/token',
      scopes: ['openid', 'profile', 'email', 'accounting.transactions'],
      clientIdEnvVar: 'XERO_CLIENT_ID',
      clientSecretEnvVar: 'XERO_CLIENT_SECRET',
    },
    capabilities: ['sync_expenses', 'payroll_journal', 'invoicing'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },

  // Storage
  {
    id: 'google_drive',
    name: 'Google Drive',
    description: 'Store documents in Google Drive',
    category: 'storage',
    icon: '/integrations/google-drive.svg',
    website: 'https://drive.google.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/google-drive',
    authType: 'oauth2',
    oauth: {
      authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: 'https://oauth2.googleapis.com/token',
      scopes: ['https://www.googleapis.com/auth/drive.file'],
      clientIdEnvVar: 'GOOGLE_CLIENT_ID',
      clientSecretEnvVar: 'GOOGLE_CLIENT_SECRET',
    },
    capabilities: ['upload_files', 'folder_sync', 'sharing'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    description: 'Store documents in Dropbox',
    category: 'storage',
    icon: '/integrations/dropbox.svg',
    website: 'https://dropbox.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/dropbox',
    authType: 'oauth2',
    oauth: {
      authorizationUrl: 'https://www.dropbox.com/oauth2/authorize',
      tokenUrl: 'https://api.dropboxapi.com/oauth2/token',
      scopes: ['files.content.write', 'files.content.read'],
      clientIdEnvVar: 'DROPBOX_CLIENT_ID',
      clientSecretEnvVar: 'DROPBOX_CLIENT_SECRET',
    },
    capabilities: ['upload_files', 'folder_sync', 'sharing'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },

  // Zapier for everything else
  {
    id: 'zapier',
    name: 'Zapier',
    description: 'Connect with 5000+ apps via Zapier',
    category: 'analytics',
    icon: '/integrations/zapier.svg',
    website: 'https://zapier.com',
    documentationUrl: 'https://docs.devlumiq.com/integrations/zapier',
    authType: 'webhook',
    capabilities: ['triggers', 'actions', 'custom_workflows'],
    webhookSupport: true,
    bidirectionalSync: true,
    status: 'available',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Integration Manager
// ─────────────────────────────────────────────────────────────────────────────

export class IntegrationManager {
  private tenantIntegrations: Map<string, TenantIntegration[]> = new Map();
  private eventQueue: IntegrationEvent[] = [];

  /**
   * Get available integrations for a category
   */
  getIntegrations(category?: IntegrationCategory): IntegrationConfig[] {
    let integrations = INTEGRATIONS;
    if (category) {
      integrations = integrations.filter(i => i.category === category);
    }
    return integrations;
  }

  /**
   * Get integration by ID
   */
  getIntegration(id: string): IntegrationConfig | undefined {
    return INTEGRATIONS.find(i => i.id === id);
  }

  /**
   * Start OAuth flow for an integration
   */
  getOAuthUrl(integrationId: string, tenantId: string, redirectUri: string): string | null {
    const integration = this.getIntegration(integrationId);
    if (!integration || integration.authType !== 'oauth2' || !integration.oauth) {
      return null;
    }

    const clientId = process.env[integration.oauth.clientIdEnvVar];
    if (!clientId) {
      console.error(`Missing ${integration.oauth.clientIdEnvVar}`);
      return null;
    }

    const state = Buffer.from(JSON.stringify({ integrationId, tenantId })).toString('base64');
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: integration.oauth.scopes.join(' '),
      state,
    });

    return `${integration.oauth.authorizationUrl}?${params.toString()}`;
  }

  /**
   * Complete OAuth flow and save integration
   */
  async completeOAuth(opts: {
    integrationId: string;
    tenantId: string;
    code: string;
    redirectUri: string;
  }): Promise<TenantIntegration> {
    const integration = this.getIntegration(opts.integrationId);
    if (!integration || !integration.oauth) {
      throw new Error('Invalid integration');
    }

    const clientId = process.env[integration.oauth.clientIdEnvVar];
    const clientSecret = process.env[integration.oauth.clientSecretEnvVar];
    if (!clientId || !clientSecret) {
      throw new Error('OAuth credentials not configured');
    }

    // Exchange code for tokens
    const response = await fetch(integration.oauth.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: opts.code,
        redirect_uri: opts.redirectUri,
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to exchange OAuth code');
    }

    const tokens = await response.json();
    
    return this.saveIntegration({
      tenantId: opts.tenantId,
      integrationId: opts.integrationId,
      credentials: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt: tokens.expires_in 
          ? new Date(Date.now() + tokens.expires_in * 1000)
          : undefined,
      },
    });
  }

  /**
   * Connect an API key integration
   */
  async connectApiKey(opts: {
    integrationId: string;
    tenantId: string;
    apiKey: string;
    config?: Record<string, unknown>;
  }): Promise<TenantIntegration> {
    const integration = this.getIntegration(opts.integrationId);
    if (!integration || integration.authType !== 'api_key') {
      throw new Error('Invalid integration');
    }

    // Validate API key by making a test request
    // This would be integration-specific

    return this.saveIntegration({
      tenantId: opts.tenantId,
      integrationId: opts.integrationId,
      credentials: { apiKey: opts.apiKey },
      config: opts.config,
    });
  }

  /**
   * Save integration configuration
   */
  private saveIntegration(opts: {
    tenantId: string;
    integrationId: string;
    credentials?: TenantIntegration['credentials'];
    config?: Record<string, unknown>;
  }): TenantIntegration {
    const tenantIntegration: TenantIntegration = {
      id: crypto.randomUUID(),
      tenantId: opts.tenantId,
      integrationId: opts.integrationId,
      status: 'active',
      credentials: opts.credentials,
      config: opts.config,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const existing = this.tenantIntegrations.get(opts.tenantId) || [];
    // Remove existing integration of same type
    const filtered = existing.filter(i => i.integrationId !== opts.integrationId);
    filtered.push(tenantIntegration);
    this.tenantIntegrations.set(opts.tenantId, filtered);

    return tenantIntegration;
  }

  /**
   * Get tenant's connected integrations
   */
  getTenantIntegrations(tenantId: string): TenantIntegration[] {
    return this.tenantIntegrations.get(tenantId) || [];
  }

  /**
   * Disconnect an integration
   */
  async disconnect(tenantId: string, integrationId: string): Promise<boolean> {
    const existing = this.tenantIntegrations.get(tenantId) || [];
    const filtered = existing.filter(i => i.integrationId !== integrationId);
    this.tenantIntegrations.set(tenantId, filtered);
    return filtered.length < existing.length;
  }

  /**
   * Execute an integration action
   */
  async executeAction(opts: {
    tenantId: string;
    integrationId: string;
    action: string;
    payload: Record<string, unknown>;
  }): Promise<{ success: boolean; data?: unknown; error?: string }> {
    const tenantIntegrations = this.getTenantIntegrations(opts.tenantId);
    const tenantIntegration = tenantIntegrations.find(i => i.integrationId === opts.integrationId);
    
    if (!tenantIntegration || tenantIntegration.status !== 'active') {
      return { success: false, error: 'Integration not connected' };
    }

    const integration = this.getIntegration(opts.integrationId);
    if (!integration) {
      return { success: false, error: 'Integration not found' };
    }

    // Log the event
    this.logEvent({
      tenantId: opts.tenantId,
      integrationId: opts.integrationId,
      eventType: opts.action,
      direction: 'outbound',
      payload: opts.payload,
    });

    // Execute action based on integration type
    // This would be implemented per-integration
    try {
      // Placeholder for actual integration logic
      return { success: true, data: { message: 'Action executed' } };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  /**
   * Handle incoming webhook
   */
  async handleWebhook(opts: {
    integrationId: string;
    tenantId: string;
    payload: Record<string, unknown>;
    signature?: string;
  }): Promise<{ success: boolean; error?: string }> {
    // Log the event
    this.logEvent({
      tenantId: opts.tenantId,
      integrationId: opts.integrationId,
      eventType: 'webhook',
      direction: 'inbound',
      payload: opts.payload,
    });

    // Process webhook based on integration type
    // This would be implemented per-integration
    return { success: true };
  }

  /**
   * Log integration event
   */
  private logEvent(opts: {
    tenantId: string;
    integrationId: string;
    eventType: string;
    direction: 'inbound' | 'outbound';
    payload: Record<string, unknown>;
  }): void {
    const event: IntegrationEvent = {
      id: crypto.randomUUID(),
      ...opts,
      status: 'pending',
      createdAt: new Date(),
    };
    this.eventQueue.push(event);
    
    // Keep only last 1000 events in memory
    if (this.eventQueue.length > 1000) {
      this.eventQueue = this.eventQueue.slice(-1000);
    }
  }

  /**
   * Get integration events for a tenant
   */
  getEvents(tenantId: string, limit = 100): IntegrationEvent[] {
    return this.eventQueue
      .filter(e => e.tenantId === tenantId)
      .slice(-limit);
  }
}

export default IntegrationManager;
