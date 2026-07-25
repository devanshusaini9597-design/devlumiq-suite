/**
 * SAML 2.0 helpers (Okta / Azure AD / Google Workspace IdPs).
 * Uses @node-saml/node-saml for AuthnRequest + signed assertion validation.
 */

import { SAML, ValidateInResponseTo, type SamlConfig } from '@node-saml/node-saml';

export type SamlProviderRow = {
  entityId: string | null;
  ssoUrl: string | null;
  certificate: string | null;
};

function normalizeCert(cert: string): string {
  const trimmed = cert.trim();
  if (trimmed.includes('BEGIN CERTIFICATE')) return trimmed;
  const body = trimmed.replace(/\s+/g, '');
  return `-----BEGIN CERTIFICATE-----\n${body.match(/.{1,64}/g)?.join('\n') || body}\n-----END CERTIFICATE-----`;
}

export function buildSaml(provider: SamlProviderRow, callbackUrl: string): SAML {
  if (!provider.entityId || !provider.ssoUrl || !provider.certificate) {
    throw new Error('SAML provider requires entityId, ssoUrl, and certificate');
  }

  const config: SamlConfig = {
    callbackUrl,
    entryPoint: provider.ssoUrl,
    issuer: provider.entityId,
    idpCert: normalizeCert(provider.certificate),
    audience: provider.entityId,
    wantAssertionsSigned: true,
    wantAuthnResponseSigned: true,
    acceptedClockSkewMs: 5000,
    identifierFormat: 'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress',
    // Intentional: never validate InResponseTo so IdP-initiated SSO works.
    // Tradeoff: forgoes AuthnRequest-ID replay binding (SP-initiated still has
    // signed assertions + signed responses + clock skew checks above).
    validateInResponseTo: ValidateInResponseTo.never,
  };

  return new SAML(config);
}

export function extractSamlEmail(
  profile: Record<string, unknown>,
  attributeEmail: string,
): { email: string; name: string } {
  const attrs = (profile.attributes || profile) as Record<string, unknown>;
  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const v = attrs[k] ?? profile[k];
      if (typeof v === 'string' && v.includes('@')) return v.toLowerCase();
      if (Array.isArray(v) && typeof v[0] === 'string' && v[0].includes('@')) {
        return String(v[0]).toLowerCase();
      }
    }
    return '';
  };

  const email =
    pick(attributeEmail, 'email', 'Email', 'mail', 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress') ||
    (typeof profile.nameID === 'string' && profile.nameID.includes('@')
      ? profile.nameID.toLowerCase()
      : '');

  const given =
    (attrs.givenName as string) ||
    (attrs.firstName as string) ||
    (profile.firstName as string) ||
    '';
  const family =
    (attrs.surname as string) ||
    (attrs.lastName as string) ||
    (profile.lastName as string) ||
    '';
  const display =
    (attrs.displayName as string) ||
    (profile.displayName as string) ||
    [given, family].filter(Boolean).join(' ') ||
    email;

  return { email, name: display };
}
