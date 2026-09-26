# Enterprise readiness — what shipped

This document tracks the P0–P2 and integration work for reselling ATS + HRMS to enterprise buyers.

## P0 — Security / trust

| Item | Status | Where |
|------|--------|--------|
| Webhook secrets fail-closed in production | Done | `ats/src/lib/webhook-secrets.ts` — Zapier, Checkr, DocuSign |
| Local uploads blocked in production | Done | ATS + HRMS `file-storage.ts` / `env.ts` (`ALLOW_LOCAL_FILE_STORAGE=true` for VPS) |
| CI + secrets scan | Done | `.github/workflows/ci.yml` (ATS/HRMS typecheck+test, Gitleaks, Playwright smoke) |
| TOTP MFA + backup codes + org toggle | Done | ATS/HRMS `/api/auth/mfa/*`, login challenge UI; `mfa_enroll_required` cookie hard-gates app until enrolled |
| Per-tenant OIDC **and SAML** SSO | Done | `/api/auth/sso/start` auto-routes; OIDC + SAML ACS/metadata (`@node-saml/node-saml`); Settings returns `loginUrl` + `metadataUrl` |
| Priority tests | Done | ATS: TOTP, webhook secrets, tenant-isolation, job-queue, dispatch-webhooks, session, resume-parse, SAML, stubs, logger. HRMS: tenant-isolation (payroll/comp/performance), payroll-engine (PF/ESI/LOP/regime), Stripe webhook (signature + all event types + side effects), permissions |

## P1 — Reliability

| Item | Status | Where |
|------|--------|--------|
| Background job queue | Done | `ats/src/lib/job-queue.ts` + `/api/internal/jobs/run` (QStash / Upstash Redis REST + `?drain=1` / inline); `docs/BACKGROUND_JOBS.md`; outbound `webhook.deliver` via `dispatchOrgWebhooks`; resume.parse auto-async when queue configured |
| Backup / restore runbook | Done | `docs/BACKUP_RESTORE.md` |
| Uptime monitoring + live status page | Done | `docs/UPTIME_MONITORING.md`; `/status` polls `/api/status` → ATS/HRMS `/api/health` (external Better Uptime/UptimeRobot config is operator setup, not IaC) |
| Structured logging | Done | `ats/src/lib/logger.ts` + `hrms/src/lib/logger.ts` (JSON lines); Sentry via `instrumentation.ts` when `SENTRY_DSN` set |
| LOP / leave proration | Done | `hrms/src/lib/payroll-engine.ts` |
| Bank disbursement rails | Done | `hrms/src/lib/integrations/payouts.ts` (RazorpayX / Cashfree / NACHA / SEPA / manual) |
| Per-employee tax regime | Done | Payslip generation reads `HrmsTaxFyRecord.regime` |
| Docker self-host | Done | `Dockerfile.ats`, `Dockerfile.hrms`, `docker-compose.yml` |
| HRMS tenant-isolation guards | Done | `hrms/src/lib/tenant-guards.ts` + `__tests__/tenant-isolation.test.ts`; wired into payroll / compensation / performance `[id]` routes |

## P2 — Resale polish

| Item | Status | Where |
|------|--------|--------|
| Self-service tenant signup | Done | Landing `/register` → `register-bundle` → ATS/HRMS `platform/internal/provision` (service secret; not admin-gated). See `docs/API_DEVELOPER.md` |
| Plan API quotas enforced | Done | HRMS `usage-meter` + ATS `plan-limits` + ATS `UsageMeter` (AI/SMS/API) with optional Stripe usage records |
| OpenAPI | Done | `ats/docs/openapi.yaml`, `hrms/docs/openapi.yaml`; publish guide in `docs/API_DEVELOPER.md` (Redoc/Mintlify) |
| DPA / SLA templates | Done | `docs/DPA_SLA_TEMPLATES.md` (counsel review before contracts) |
| Full locale dictionaries wired | Done | ATS/HRMS `i18n.ts` + `translations.ts` export all 11 locales (EN/MK/AR/ES/FR/DE/PT/HI/ZH/JA/RU) |
| Email bounce / complaint pipeline | Done | `EmailSuppression`; SES + SendGrid webhooks; SMTP hard-bounce auto-suppress; Settings → Email deliverability |
| Soft delete / recycle bin | Done | Candidate/Job `deletedAt`; `/api/recycle-bin`; 30-day cron purge |
| Outbound webhook portal | Done | Settings → Webhooks UI; HMAC `X-{Product}-Signature` + `X-Webhook-Signature`; extra events |
| E2E in CI | Done | ATS Playwright smoke + CI `e2e` job (live HRMS bridges secrets-gated) |
| Cloudflare / edge WAF guide | Done | `docs/CLOUDFLARE_WAF.md` + `CF-Connecting-IP` trust; careers rate limits |
| SOC 2 evidence pack | Done | `docs/SOC2_COMPLIANCE.md` (control → code matrix; not a certification claim) |

## Integrations (BYOK)

| Integration | Status | Notes |
|-------------|--------|--------|
| Slack / Teams | Done | OAuth Connect + Teams webhook; `notify.ts` |
| Google / Outlook Calendar | Done | OAuth Connect → `IntegrationConfig`; token refresh; calendar sync |
| Job boards (LinkedIn/Indeed/Naukri) | Done (BYOK) | Live when keys set; **production fails closed** without credentials unless `ALLOW_INTEGRATION_STUBS=true` |
| Checkr / DocuSign | Done (BYOK) | Fail-closed webhooks; production fails closed without keys unless stub flag |
| RazorpayX / Cashfree / NACHA / SEPA | Done | Settings UI + payroll `bank_disbursement` |
| QuickBooks / Xero / Zoho / Tally | Done | OAuth Connect (QB/Xero) + Zoho/Tally keys/export |
| WhatsApp Business | Done | Settings UI + env fallback |
| SCIM 2.0 Users | Done | ATS **and HRMS** `/api/scim/v2/Users` |
| SIEM audit export | Done | `/api/admin/audit-export` + async `audit.export` job |
| Zapier | Done (webhook) | Fail-closed secrets; Partner Directory listing is a Zapier Inc. process outside this repo |
| HRMS file storage | Done | S3/R2/local via `hrms/src/lib/file-storage.ts` on `/api/hrms/upload` |
| Buyer Connect UI | Done | Settings → Integrations; `docs/INTEGRATIONS_SETUP.md` |
| Per-tenant Twilio / SMTP / SendGrid / Judge0 / Recall / VAPID | Done | Vault JSON + Integrations mirror; `docs/BYOK_INTEGRATIONS.md` |

## Configure

1. Run Prisma migrate / `db push` so MFA + `SsoProvider` + `IntegrationConfig` + enterprise columns (`EmailSuppression`, `UsageMeter`, `deletedAt`) exist (ATS and HRMS).
2. Production: set `FILE_STORAGE_PROVIDER=s3|r2`, webhook secrets, `JOB_WORKER_SECRET`, and `QSTASH_TOKEN` (+ `NEXT_PUBLIC_APP_URL`) **or** Upstash Redis REST + a drain cron (see `docs/BACKGROUND_JOBS.md`).
3. Do **not** set `ALLOW_INTEGRATION_STUBS` in production buyer environments.
4. Admin → Settings: enable MFA org policy; configure OIDC or SAML (`PUT /api/settings/sso`); connect integrations via Settings UI.
5. SAML: give the IdP your ACS URL `/api/auth/sso/saml/acs` and SP metadata from `/api/auth/sso/saml/metadata?org=<id>`.
6. Enterprise plan required for SSO feature gate on HRMS.
7. Docker: `docker compose up -d` (see `docker-compose.yml`).
8. Edge: follow `docs/CLOUDFLARE_WAF.md`. Security diligence: `docs/SOC2_COMPLIANCE.md`.
9. Optional metered billing: attach Stripe meter prices via `STRIPE_METER_AI_PRICE_ID` / `STRIPE_METER_SMS_PRICE_ID`.

## Honest limits (operational / partner — not code gaps)

- Job board / payout / accounting **live** calls need real partner credentials and often partner approval (LinkedIn Jobs, Indeed, RazorpayX).
- DPA/SLA markdown is a **template** — have counsel review before customer contracts.
- Zapier Partner Directory listing remains a partner onboarding task with Zapier (webhook integration in-product is complete).
- Locale dictionaries are shipped for 11 languages; quality of non-EN/MK copy should be reviewed by native speakers for customer-facing polish.
