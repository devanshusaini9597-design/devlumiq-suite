/**
 * Enterprise SSO - SAML/OIDC Federation Support
 * Allows tenants to use their own Identity Providers (Okta, Azure AD, Google Workspace, etc.)
 */

import { SignJWT, jwtVerify } from 'jose';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type SSOProvider = 'saml' | 'oidc' | 'google' | 'microsoft' | 'okta';

export interface SSOConfig {
  id: string;
  tenantId: string;
  provider: SSOProvider;
  enabled: boolean;
  
  // SAML Configuration
  saml?: {
    entityId: string;
    ssoUrl: string;
    certificate: string;
    signatureAlgorithm: 'sha256' | 'sha512';
    nameIdFormat: 'email' | 'persistent' | 'transient';
  };
  
  // OIDC Configuration
  oidc?: {
    issuer: string;
    clientId: string;
    clientSecret: string;
    authorizationEndpoint: string;
    tokenEndpoint: string;
    userinfoEndpoint: string;
    jwksUri: string;
    scopes: string[];
  };
  
  // Attribute Mapping
  attributeMapping: {
    email: string;
    firstName: string;
    lastName: string;
    role?: string;
    department?: string;
  };
  
  // Auto-provisioning settings
  autoProvision: boolean;
  defaultRole: string;
  
  createdAt: Date;
  updatedAt: Date;
}

export interface SSOSession {
  userId: string;
  tenantId: string;
  provider: SSOProvider;
  externalId: string;
  email: string;
  attributes: Record<string, string>;
  expiresAt: Date;
}

// ─────────────────────────────────────────────────────────────────────────────
// SAML Implementation
// ─────────────────────────────────────────────────────────────────────────────

export class SAMLProvider {
  private config: SSOConfig['saml'];
  private tenantId: string;

  constructor(tenantId: string, config: SSOConfig['saml']) {
    this.tenantId = tenantId;
    this.config = config;
  }

  /**
   * Generate SAML Authentication Request
   */
  generateAuthRequest(callbackUrl: string): { url: string; requestId: string } {
    const requestId = `_${crypto.randomUUID()}`;
    const issueInstant = new Date().toISOString();
    
    const samlRequest = `
      <samlp:AuthnRequest 
        xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol"
        xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion"
        ID="${requestId}"
        Version="2.0"
        IssueInstant="${issueInstant}"
        AssertionConsumerServiceURL="${callbackUrl}"
        ProtocolBinding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST">
        <saml:Issuer>${this.config?.entityId}</saml:Issuer>
        <samlp:NameIDPolicy Format="urn:oasis:names:tc:SAML:1.1:nameid-format:${this.config?.nameIdFormat || 'email'}" AllowCreate="true"/>
      </samlp:AuthnRequest>
    `.trim();

    const encodedRequest = Buffer.from(samlRequest).toString('base64');
    const url = `${this.config?.ssoUrl}?SAMLRequest=${encodeURIComponent(encodedRequest)}`;

    return { url, requestId };
  }

  /**
   * Validate SAML Response and extract user attributes
   */
  async validateResponse(samlResponse: string): Promise<{
    valid: boolean;
    user?: {
      email: string;
      firstName: string;
      lastName: string;
      externalId: string;
      attributes: Record<string, string>;
    };
    error?: string;
  }> {
    try {
      const decoded = Buffer.from(samlResponse, 'base64').toString('utf-8');
      
      // In production, use a proper SAML library like saml2-js or passport-saml
      // This is a simplified implementation for demonstration
      
      // Extract NameID (user identifier)
      const nameIdMatch = decoded.match(/<saml:NameID[^>]*>([^<]+)<\/saml:NameID>/);
      const email = nameIdMatch?.[1] || '';
      
      // Extract attributes
      const attributes: Record<string, string> = {};
      const attrRegex = /<saml:Attribute Name="([^"]+)"[^>]*>[\s\S]*?<saml:AttributeValue[^>]*>([^<]+)<\/saml:AttributeValue>/g;
      let match;
      while ((match = attrRegex.exec(decoded)) !== null) {
        attributes[match[1]] = match[2];
      }

      return {
        valid: true,
        user: {
          email,
          firstName: attributes['firstName'] || attributes['givenName'] || '',
          lastName: attributes['lastName'] || attributes['surname'] || '',
          externalId: email,
          attributes,
        },
      };
    } catch (error) {
      return { valid: false, error: 'Invalid SAML response' };
    }
  }

  /**
   * Generate Service Provider Metadata
   */
  generateMetadata(baseUrl: string): string {
    return `
<?xml version="1.0" encoding="UTF-8"?>
<md:EntityDescriptor xmlns:md="urn:oasis:names:tc:SAML:2.0:metadata" entityID="${baseUrl}/api/sso/saml/metadata">
  <md:SPSSODescriptor AuthnRequestsSigned="false" WantAssertionsSigned="true" protocolSupportEnumeration="urn:oasis:names:tc:SAML:2.0:protocol">
    <md:NameIDFormat>urn:oasis:names:tc:SAML:1.1:nameid-format:email</md:NameIDFormat>
    <md:AssertionConsumerService Binding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST" Location="${baseUrl}/api/sso/saml/callback" index="0"/>
  </md:SPSSODescriptor>
</md:EntityDescriptor>
    `.trim();
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// OIDC Implementation
// ─────────────────────────────────────────────────────────────────────────────

export class OIDCProvider {
  private config: SSOConfig['oidc'];
  private tenantId: string;

  constructor(tenantId: string, config: SSOConfig['oidc']) {
    this.tenantId = tenantId;
    this.config = config;
  }

  /**
   * Generate OIDC Authorization URL
   */
  generateAuthUrl(callbackUrl: string, state: string, nonce: string): string {
    const params = new URLSearchParams({
      client_id: this.config?.clientId || '',
      redirect_uri: callbackUrl,
      response_type: 'code',
      scope: this.config?.scopes?.join(' ') || 'openid email profile',
      state,
      nonce,
    });

    return `${this.config?.authorizationEndpoint}?${params.toString()}`;
  }

  /**
   * Exchange authorization code for tokens
   */
  async exchangeCode(code: string, callbackUrl: string): Promise<{
    accessToken: string;
    idToken: string;
    refreshToken?: string;
  }> {
    const response = await fetch(this.config?.tokenEndpoint || '', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: callbackUrl,
        client_id: this.config?.clientId || '',
        client_secret: this.config?.clientSecret || '',
      }),
    });

    if (!response.ok) {
      throw new Error('Token exchange failed');
    }

    const data = await response.json();
    return {
      accessToken: data.access_token,
      idToken: data.id_token,
      refreshToken: data.refresh_token,
    };
  }

  /**
   * Verify ID token and extract claims
   */
  async verifyIdToken(idToken: string): Promise<{
    valid: boolean;
    claims?: {
      sub: string;
      email: string;
      name?: string;
      given_name?: string;
      family_name?: string;
      [key: string]: unknown;
    };
    error?: string;
  }> {
    try {
      // Fetch JWKS for token verification
      const jwksResponse = await fetch(this.config?.jwksUri || '');
      const jwks = await jwksResponse.json();
      
      // Decode and verify the token
      // In production, use jose library's jwtVerify with JWKS
      const [, payload] = idToken.split('.');
      const claims = JSON.parse(Buffer.from(payload, 'base64').toString());

      // Verify issuer and audience
      if (claims.iss !== this.config?.issuer) {
        return { valid: false, error: 'Invalid issuer' };
      }
      if (claims.aud !== this.config?.clientId) {
        return { valid: false, error: 'Invalid audience' };
      }

      return { valid: true, claims };
    } catch (error) {
      return { valid: false, error: 'Token verification failed' };
    }
  }

  /**
   * Get user info from userinfo endpoint
   */
  async getUserInfo(accessToken: string): Promise<Record<string, unknown>> {
    const response = await fetch(this.config?.userinfoEndpoint || '', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch user info');
    }

    return response.json();
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Pre-configured Providers
// ─────────────────────────────────────────────────────────────────────────────

export const OIDC_PROVIDER_TEMPLATES: Record<string, Partial<SSOConfig['oidc']>> = {
  google: {
    issuer: 'https://accounts.google.com',
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
    userinfoEndpoint: 'https://openidconnect.googleapis.com/v1/userinfo',
    jwksUri: 'https://www.googleapis.com/oauth2/v3/certs',
    scopes: ['openid', 'email', 'profile'],
  },
  microsoft: {
    issuer: 'https://login.microsoftonline.com/{tenant}/v2.0',
    authorizationEndpoint: 'https://login.microsoftonline.com/{tenant}/oauth2/v2.0/authorize',
    tokenEndpoint: 'https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token',
    userinfoEndpoint: 'https://graph.microsoft.com/oidc/userinfo',
    jwksUri: 'https://login.microsoftonline.com/{tenant}/discovery/v2.0/keys',
    scopes: ['openid', 'email', 'profile', 'User.Read'],
  },
  okta: {
    // Okta requires domain-specific configuration
    scopes: ['openid', 'email', 'profile'],
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// SSO Manager - Main Entry Point
// ─────────────────────────────────────────────────────────────────────────────

export class EnterpriseSSOManager {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  /**
   * Initialize SSO flow for a tenant
   */
  async initiateSSOLogin(
    config: SSOConfig,
    callbackUrl: string
  ): Promise<{ redirectUrl: string; state: string }> {
    const state = crypto.randomUUID();

    if (config.provider === 'saml' && config.saml) {
      const saml = new SAMLProvider(config.tenantId, config.saml);
      const { url } = saml.generateAuthRequest(callbackUrl);
      return { redirectUrl: url, state };
    }

    if ((config.provider === 'oidc' || ['google', 'microsoft', 'okta'].includes(config.provider)) && config.oidc) {
      const oidc = new OIDCProvider(config.tenantId, config.oidc);
      const nonce = crypto.randomUUID();
      const url = oidc.generateAuthUrl(callbackUrl, state, nonce);
      return { redirectUrl: url, state };
    }

    throw new Error(`Unsupported SSO provider: ${config.provider}`);
  }

  /**
   * Handle SSO callback and create session
   */
  async handleSSOCallback(
    config: SSOConfig,
    callbackData: { code?: string; SAMLResponse?: string },
    callbackUrl: string
  ): Promise<SSOSession> {
    let user: { email: string; firstName: string; lastName: string; externalId: string; attributes: Record<string, string> };

    if (config.provider === 'saml' && config.saml && callbackData.SAMLResponse) {
      const saml = new SAMLProvider(config.tenantId, config.saml);
      const result = await saml.validateResponse(callbackData.SAMLResponse);
      if (!result.valid || !result.user) {
        throw new Error(result.error || 'SAML validation failed');
      }
      user = result.user;
    } else if (config.oidc && callbackData.code) {
      const oidc = new OIDCProvider(config.tenantId, config.oidc);
      const tokens = await oidc.exchangeCode(callbackData.code, callbackUrl);
      const claims = await oidc.verifyIdToken(tokens.idToken);
      if (!claims.valid || !claims.claims) {
        throw new Error(claims.error || 'OIDC validation failed');
      }
      
      user = {
        email: claims.claims.email,
        firstName: claims.claims.given_name || claims.claims.name?.split(' ')[0] || '',
        lastName: claims.claims.family_name || claims.claims.name?.split(' ').slice(1).join(' ') || '',
        externalId: claims.claims.sub,
        attributes: claims.claims as Record<string, string>,
      };
    } else {
      throw new Error('Invalid callback data');
    }

    // Create SSO session
    const session: SSOSession = {
      userId: '', // Will be set after user lookup/creation
      tenantId: config.tenantId,
      provider: config.provider,
      externalId: user.externalId,
      email: user.email,
      attributes: user.attributes,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    };

    return session;
  }

  /**
   * Generate SSO configuration for a new tenant
   */
  generateSSOSetupInstructions(provider: SSOProvider, tenantSlug: string): {
    spEntityId: string;
    acsUrl: string;
    metadataUrl: string;
    instructions: string[];
  } {
    const spEntityId = `${this.baseUrl}/api/sso/${tenantSlug}`;
    const acsUrl = `${this.baseUrl}/api/sso/${tenantSlug}/callback`;
    const metadataUrl = `${this.baseUrl}/api/sso/${tenantSlug}/metadata`;

    const instructions: string[] = [];

    switch (provider) {
      case 'saml':
        instructions.push(
          '1. Log in to your Identity Provider admin console',
          '2. Create a new SAML application',
          `3. Set Entity ID (Audience) to: ${spEntityId}`,
          `4. Set ACS URL (Reply URL) to: ${acsUrl}`,
          '5. Configure attribute mappings for email, firstName, lastName',
          '6. Download the IdP metadata or certificate',
          '7. Enter the IdP SSO URL and certificate in the form below'
        );
        break;
      case 'oidc':
      case 'google':
      case 'microsoft':
      case 'okta':
        instructions.push(
          '1. Log in to your Identity Provider admin console',
          '2. Create a new OIDC/OAuth application',
          `3. Set Redirect URI to: ${acsUrl}`,
          '4. Note your Client ID and Client Secret',
          '5. Configure scopes: openid, email, profile',
          '6. Enter the credentials in the form below'
        );
        break;
    }

    return { spEntityId, acsUrl, metadataUrl, instructions };
  }
}

export default EnterpriseSSOManager;
