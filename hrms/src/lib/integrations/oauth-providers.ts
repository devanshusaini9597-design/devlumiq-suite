/**
 * Org-scoped OAuth provider registry.
 * Platform env vars (client id/secret) are set once by the reseller;
 * per-tenant tokens land in IntegrationConfig after Connect.
 */

export type OrgOAuthProvider =
  | 'google_calendar'
  | 'outlook'
  | 'slack'
  | 'quickbooks'
  | 'xero';

export interface OAuthProviderDef {
  id: OrgOAuthProvider;
  name: string;
  authUrl: string;
  tokenUrl: string;
  scopes: string[];
  clientIdEnv: string;
  clientSecretEnv: string;
  /** Providers that require HTTP Basic client authentication at the token endpoint. */
  tokenAuth?: 'body' | 'basic';
  /** Extra token exchange params */
  extraAuthParams?: Record<string, string>;
  extraTokenParams?: Record<string, string>;
}

export const OAUTH_PROVIDERS: Record<OrgOAuthProvider, OAuthProviderDef> = {
  google_calendar: {
    id: 'google_calendar',
    name: 'Google Calendar',
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scopes: [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/userinfo.email',
    ],
    clientIdEnv: 'GOOGLE_CLIENT_ID',
    clientSecretEnv: 'GOOGLE_CLIENT_SECRET',
    extraAuthParams: { access_type: 'offline', prompt: 'consent' },
  },
  outlook: {
    id: 'outlook',
    name: 'Microsoft Outlook / 365',
    authUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    scopes: ['openid', 'profile', 'email', 'offline_access', 'Calendars.ReadWrite'],
    clientIdEnv: 'MICROSOFT_CLIENT_ID',
    clientSecretEnv: 'MICROSOFT_CLIENT_SECRET',
  },
  slack: {
    id: 'slack',
    name: 'Slack',
    authUrl: 'https://slack.com/oauth/v2/authorize',
    tokenUrl: 'https://slack.com/api/oauth.v2.access',
    // incoming-webhook makes Slack return a concrete channel/webhook during OAuth,
    // so HR notifications work immediately after connecting.
    scopes: ['chat:write', 'channels:read', 'users:read', 'incoming-webhook'],
    clientIdEnv: 'SLACK_CLIENT_ID',
    clientSecretEnv: 'SLACK_CLIENT_SECRET',
  },
  quickbooks: {
    id: 'quickbooks',
    name: 'QuickBooks Online',
    authUrl: 'https://appcenter.intuit.com/connect/oauth2',
    tokenUrl: 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer',
    scopes: ['com.intuit.quickbooks.accounting'],
    clientIdEnv: 'QUICKBOOKS_CLIENT_ID',
    clientSecretEnv: 'QUICKBOOKS_CLIENT_SECRET',
    tokenAuth: 'basic',
  },
  xero: {
    id: 'xero',
    name: 'Xero',
    authUrl: 'https://login.xero.com/identity/connect/authorize',
    tokenUrl: 'https://identity.xero.com/connect/token',
    scopes: ['openid', 'profile', 'email', 'accounting.transactions', 'offline_access'],
    clientIdEnv: 'XERO_CLIENT_ID',
    clientSecretEnv: 'XERO_CLIENT_SECRET',
    tokenAuth: 'basic',
  },
};

export function getOAuthCredentials(def: OAuthProviderDef): {
  clientId: string;
  clientSecret: string;
} | null {
  const clientId = process.env[def.clientIdEnv]?.trim();
  const clientSecret = process.env[def.clientSecretEnv]?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function oauthCallbackUrl(provider: OrgOAuthProvider, appUrl?: string): string {
  const base = (appUrl || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3002').replace(
    /\/$/,
    '',
  );
  return `${base}/api/integrations/oauth/${provider}/callback`;
}

/** API-key / webhook style providers (no OAuth dance). */
export const API_KEY_PROVIDERS = [
  {
    id: 'teams',
    name: 'Microsoft Teams',
    fields: ['webhookUrl'],
    help: 'Paste an Incoming Webhook URL from a Teams channel.',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    fields: ['accessToken', 'phoneNumberId'],
    help: 'Meta Cloud API permanent token + phone number ID.',
  },
  {
    id: 'checkr',
    name: 'Checkr',
    fields: ['accessToken'],
    help: 'Checkr API key (also set CHECKR_WEBHOOK_SECRET in env for webhooks).',
  },
  {
    id: 'razorpayx',
    name: 'RazorpayX',
    fields: ['accessToken', 'keySecret', 'accountNumber'],
    help: 'RazorpayX Key ID, Key Secret, and payout account number.',
  },
  {
    id: 'cashfree',
    name: 'Cashfree Payouts',
    fields: ['accessToken', 'clientId'],
    help: 'Cashfree client ID + API token (sandbox or prod).',
  },
  {
    id: 'zoho_books',
    name: 'Zoho Books',
    fields: ['accessToken', 'organizationId'],
    help: 'Zoho OAuth token + organization_id.',
  },
  {
    id: 'scim',
    name: 'SCIM Bearer Token',
    fields: ['accessToken'],
    help: 'Generate a long random token; give it to your IdP for SCIM provisioning.',
  },
] as const;
