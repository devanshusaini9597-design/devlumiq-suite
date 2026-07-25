# Integrations setup (buyer-ready)

This guide is for **resellers/hosts** (set OAuth app credentials once) and **tenant admins** (click Connect or paste keys).

## How it works

1. **Host** registers OAuth apps with Google, Microsoft, Slack, Intuit, Xero and puts `CLIENT_ID` / `CLIENT_SECRET` in ATS/HRMS `.env`.
2. **Tenant admin** opens **Settings → Integrations** and clicks **Connect** (OAuth) or pastes API keys.
3. Tokens are stored per organization in `IntegrationConfig`. Access tokens auto-refresh when a refresh token exists.

If a provider is not connected, the product still works — notifications/calendar/payouts simply no-op or use manual mode.

## Redirect URIs to register

Replace `{APP_URL}` with `NEXT_PUBLIC_APP_URL` (no trailing slash).

| Provider | Redirect URI |
|----------|----------------|
| Google Calendar | `{APP_URL}/api/integrations/oauth/google_calendar/callback` |
| Outlook / M365 | `{APP_URL}/api/integrations/oauth/outlook/callback` |
| Slack | `{APP_URL}/api/integrations/oauth/slack/callback` |
| QuickBooks | `{APP_URL}/api/integrations/oauth/quickbooks/callback` |
| Xero | `{APP_URL}/api/integrations/oauth/xero/callback` |
| DocuSign (legacy route) | `{APP_URL}/api/auth/docusign/callback` |

Register the same paths on both ATS and HRMS if both apps use those providers.

## Host env vars (ATS `ats/.env.example`)

```
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
MICROSOFT_CLIENT_ID=
MICROSOFT_CLIENT_SECRET=
SLACK_CLIENT_ID=
SLACK_CLIENT_SECRET=
QUICKBOOKS_CLIENT_ID=
QUICKBOOKS_CLIENT_SECRET=
XERO_CLIENT_ID=
XERO_CLIENT_SECRET=
DOCUSIGN_CLIENT_ID=
DOCUSIGN_CLIENT_SECRET=
CHECKR_API_KEY=          # optional platform default
CHECKR_WEBHOOK_SECRET=   # required in production if using Checkr webhooks
ZAPIER_WEBHOOK_SECRET=   # required in production if using Zapier
JOB_WORKER_SECRET=       # required in production for background jobs
```

HRMS uses the same Slack / QuickBooks / Xero / Microsoft vars when those Connect buttons are used from HRMS.

## Tenant admin (buyer) steps

### One-click OAuth
1. Go to **ATS → Settings → Integrations** (or **HRMS → Settings → Integrations**).
2. Click **Connect** on Google Calendar, Outlook, Slack, QuickBooks, or Xero.
3. Approve access in the provider UI.
4. You land back on Integrations with a “Connected” badge.

### API key / webhook providers
Paste credentials in the same page for:

| Provider | What to paste |
|----------|----------------|
| Microsoft Teams | Incoming Webhook URL |
| WhatsApp | Permanent token + Phone Number ID |
| Checkr | API key |
| RazorpayX | Key ID + Key Secret + payout account number |
| Cashfree | API token + Client ID |
| SCIM | Long random bearer token (give to Okta/Azure AD) |
| NACHA / SEPA | Enable file export (+ debtor IBAN for SEPA) |

### DocuSign
Use **Dashboard → E-Signature** (existing OAuth flow) with `DOCUSIGN_*` env set by the host.

### SSO (Okta / Azure AD / Google Workspace)

**OIDC:** `PUT /api/settings/sso` with `provider=oidc|okta|azure|google`, issuer, client ID/secret, authorize/token/userinfo endpoints.

**SAML 2.0:** `PUT /api/settings/sso` with `provider=saml`, `entityId` (SP entity ID), `ssoUrl` (IdP SSO URL), `certificate` (IdP signing cert). Response includes `loginUrl` and `metadataUrl`.

- ACS (Assertion Consumer Service): `POST /api/auth/sso/saml/acs`
- SP metadata: `GET /api/auth/sso/saml/metadata?org=<id>`
- Login: users click **SSO** → `/api/auth/sso/start?org=<slug>` auto-routes to SAML or OIDC.

### Integration stubs
In production, DocuSign / Checkr / job boards **fail closed** without credentials. Set `ALLOW_INTEGRATION_STUBS=true` only for demos — never for paying customer prod.

## Existing buyers

- Features are **opt-in**. Nothing breaks if you skip Connect.
- SELF_HOSTED / grandfathered tenants keep full entitlements.
- After upgrade: run Prisma migrate/`db push`, set production secrets (`FILE_STORAGE_PROVIDER`, webhook secrets, `JOB_WORKER_SECRET`).

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Connect returns 503 | Host missing `*_CLIENT_ID` / `*_CLIENT_SECRET` |
| Token expired | Click Disconnect → Connect again (refresh failed) |
| QuickBooks “missing realmId” | Reconnect; ensure Intuit returns `realmId` on callback |
| Slack connected but no messages | Ensure a channel was selected / Incoming Webhook URL present |
| Production webhooks 503 | Set `ZAPIER_WEBHOOK_SECRET` / `CHECKR_WEBHOOK_SECRET` / `DOCUSIGN_WEBHOOK_SECRET` |
