# BYOK Integrations (Production)

Enterprise-style **bring-your-own-keys**: each tenant stores credentials; runtime resolves them before host env fallbacks.

## Resolution order (ATS)

1. **OrgApiKeyConfig** vault (`Settings → API Keys`) — AES-256-GCM via `ENCRYPTION_KEY`
2. **IntegrationConfig** (`Settings → Integrations`) — tokens stored with `enc:` prefix when encryption is available
3. **Host env** — single-tenant / platform defaults (`CHECKR_API_KEY`, `OPENAI_API_KEY`, etc.)

Vault values may be a plain secret **or JSON** (for multi-field providers like Twilio / SMTP).

## Required production env

| Variable | Purpose |
|----------|---------|
| `ENCRYPTION_KEY` | 64 hex chars (32 bytes). Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `NODE_ENV=production` | Disables integration stubs unless explicitly allowed |
| `ALLOW_INTEGRATION_STUBS` | Must **not** be `true` in production |
| `JOB_WORKER_SECRET` | Auth for `/api/internal/jobs/run` |
| `QSTASH_TOKEN` + `NEXT_PUBLIC_APP_URL` | Recommended async queue on Vercel |

## Tenant-configurable providers

| Provider | Where to paste keys | Runtime |
|----------|---------------------|---------|
| Checkr | Integrations + API Keys | Live Checkr API (Basic auth) |
| DocuSign | Integrations (client secret + clientId + accountId metadata) | Live envelopes; host env fallback |
| OpenAI | API Keys | AI screen/rank/JD/email |
| WhatsApp | Integrations (+ phoneNumberId metadata) | Meta Graph (decrypted token) |
| **Twilio SMS** | API Keys / Integrations — JSON `{"authToken","accountSid","phoneNumber"}` or token + metadata | `sendTwilioSms(…, orgId)` |
| **SMTP** | API Keys — JSON `{"password","host","user","port","fromEmail"}` | Org-scoped outbound mail |
| **SendGrid** | API Keys — API key (uses `smtp.sendgrid.net`) + optional `fromEmail` | Mail when SMTP not set |
| **Judge0** | API Keys — JSON `{"apiKey","apiUrl"}` | Assessment code runner |
| **Recall.ai** | API Keys | Meeting bot / transcripts (vault **before** env) |
| **VAPID** | API Keys — JSON `{"privateKey","publicKey","subject"}` | Web push (org override) |
| LinkedIn / Indeed / Naukri | Integrations | Live job post via `/api/jobboards/post` |
| Slack / Calendars / QB / Xero | OAuth Connect | Org tokens (Slack always `revealSecret`) |
| Zoho Books | Integrations (token + org + account IDs) | Journals with mapped account IDs |
| SCIM | Integrations (bearer token) | IdP provisioning |
| Zapier | Org webhook URL or `ZAPIER_WEBHOOK_URL` | No placeholder URLs |

### HRMS-only

| Provider | Where | Runtime |
|----------|-------|---------|
| RazorpayX / Cashfree | Settings → Integrations | Live India payouts (`keySecret` encrypted) |
| NACHA | Integrations | ACH file — requires valid 9-digit employee routing |
| SEPA | Integrations + **debtor IBAN** | pain.001 XML — fails closed without debtor IBAN |
| Tally | Integrations | XML voucher export (ledger names in metadata) |
| QuickBooks / Xero | OAuth + account ID metadata | Journals require `expenseAccountId`, `liabilityAccountId`, `bankAccountId` |

## Connection test

`POST /api/settings/integrations/test` with `{ "provider": "checkr" | "openai" | "slack" | "razorpayx" | "whatsapp" }`

## Host-only (not tenant BYOK)

Stripe billing + meter price IDs (`STRIPE_METER_AI_PRICE_ID`, `STRIPE_METER_SMS_PRICE_ID`, `STRIPE_METER_API_PRICE_ID`), OAuth *app* client IDs/secrets (Google/Slack/Microsoft apps you register once), cross-app `SSO_SHARED_SECRET`, platform provision secrets.

Inbound bounce webhooks (SES SNS / SendGrid Event Webhook) use **host** verification secrets (`SES_WEBHOOK_SECRET`, `SENDGRID_WEBHOOK_*`) because SNS/SendGrid posts to a single public URL; suppressions are still stored per recipient (org-scoped when known).

## Metered usage (Stripe)

- Quotas: `ats/src/lib/usage-meter.ts` (`ai_calls`, `sms_sends`, `api_calls`)
- FREE/STARTER: hard block at quota
- PRO/ENTERPRISE: soft overage; when meter price IDs are set, usage is reported to Stripe on each billable unit
- UI: Settings → Billing shows period usage + which meters are configured

## Production fail-closed rules

- No fake Checkr / DocuSign / job-board IDs unless `ALLOW_INTEGRATION_STUBS=true` (dev only)
- Job board UI posts through `/api/jobboards/post` (never invents “posted” rows)
- SEPA / NACHA refuse placeholder bank data
- Accounting sync refuses hardcoded ledger names — map real account IDs after OAuth Connect
- SMS requires Twilio BYOK or `TWILIO_*` env; consent (`smsOptIn`) still required
