import { describe, it, expect } from 'vitest';
import { extractSamlEmail, buildSaml } from '@/lib/saml';

describe('saml helpers', () => {
  it('extractSamlEmail prefers attributeEmail then nameID', () => {
    const { email, name } = extractSamlEmail(
      {
        attributes: { email: 'user@acme.com', givenName: 'Ada', surname: 'Lovelace' },
        nameID: 'fallback@acme.com',
      },
      'email',
    );
    expect(email).toBe('user@acme.com');
    expect(name).toContain('Ada');
  });

  it('extractSamlEmail falls back to nameID email', () => {
    const { email } = extractSamlEmail({ nameID: 'only@acme.com' }, 'email');
    expect(email).toBe('only@acme.com');
  });

  it('buildSaml requires entityId, ssoUrl, certificate', () => {
    expect(() =>
      buildSaml(
        { entityId: null, ssoUrl: 'https://idp.example/sso', certificate: 'ABCD' },
        'https://app.example/acs',
      ),
    ).toThrow(/entityId/);
  });

  it('buildSaml creates a SAML instance with PEM-wrapped cert', () => {
    const saml = buildSaml(
      {
        entityId: 'https://app.example/sp',
        ssoUrl: 'https://idp.example/sso',
        certificate: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA',
      },
      'https://app.example/acs',
    );
    expect(saml).toBeTruthy();
    const meta = saml.generateServiceProviderMetadata(null, null);
    expect(meta).toContain('EntityDescriptor');
  });
});
