# Public API / developer docs

OpenAPI specs ship in-repo. Host them with Redoc, Swagger UI, or Mintlify when you want a public developer portal.

## Specs

| Product | Spec | Human-readable |
|---------|------|----------------|
| ATS | [`ats/docs/openapi.yaml`](../ats/docs/openapi.yaml) | [`ats/docs/API.md`](../ats/docs/API.md) |
| HRMS | [`hrms/docs/openapi.yaml`](../hrms/docs/openapi.yaml) | — |

## Preview locally (Redoc)

```bash
npx @redocly/cli preview-docs ats/docs/openapi.yaml
# or
npx @redocly/cli preview-docs hrms/docs/openapi.yaml
```

Or static HTML:

```html
<!DOCTYPE html>
<html>
  <head>
    <title>DevLumiq ATS API</title>
    <script src="https://cdn.redoc.ly/redoc/latest/bundles/redoc.standalone.js"></script>
  </head>
  <body>
    <redoc spec-url="/openapi.yaml"></redoc>
  </body>
</html>
```

## Auth surfaces

| Surface | How |
|---------|-----|
| Browser / session APIs | Cookie session after `/api/auth/login` (`ats_session` / HRMS session) |
| SCIM 2.0 | Bearer token on `/api/scim/v2/Users` |
| Org BYOK integration keys | Settings → Integrations / API keys (provider credentials, not a public developer key product) |
| Platform provision | `PLATFORM_SERVICE_SECRET` — used by landing `register-bundle`, not for customer apps |

## Self-service signup (not admin-only)

Public flow (no internal admin UI required):

1. Landing `/register` → `POST /api/register-bundle`
2. Platform calls ATS + HRMS `POST /api/platform/internal/provision` with service secret
3. Session cookies set → `/portal`

Standalone ATS `auth/register` and HRMS `auth/signup` redirect buyers to the bundle flow.  
Requires `PLATFORM_SERVICE_SECRET` (or `HRMS_SYNC_SECRET`) and reachable ATS/HRMS base URLs.

## Outbound webhooks (ATS)

Configure under **Settings → Webhooks** (`/dashboard/settings/webhooks`).

### Event catalog

| Event | When |
|-------|------|
| `candidate.created` | Candidate created in ATS |
| `candidate.updated` | Candidate patched |
| `job.published` | Job created with Active/Published status |
| `application.stage_changed` | Application stage moved (includes `hired: true` on HIRED) |
| `*` | Subscribe to all events |

### Delivery

- Async via job queue (`webhook.deliver`)
- Headers:
  - `Content-Type: application/json`
  - `X-Webhook-Secret: <your secret>` (compat)
  - `X-{Product}-Signature: sha256=<hex>` — HMAC-SHA256 of the **raw body** (name follows `NEXT_PUBLIC_PRODUCT_NAME` or `WEBHOOK_SIGNATURE_HEADER`)
  - `X-Webhook-Signature: sha256=<hex>` — same HMAC, brand-neutral alias (prefer this in new integrations)

### Verify signature (Node)

```js
const crypto = require('crypto');

function verify(rawBody, signatureHeader, secret) {
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
}
```

Payload shape:

```json
{
  "event": "application.stage_changed",
  "timestamp": "2026-07-24T12:00:00.000Z",
  "organizationId": "clx...",
  "data": { }
}
```
