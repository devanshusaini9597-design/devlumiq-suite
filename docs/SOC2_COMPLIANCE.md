# SOC 2 control → evidence matrix

This is a **buyer-facing evidence pack**, not a SOC 2 Type II certification claim. Use it to map Trust Services Criteria to concrete code and ops artifacts during diligence. Engage a licensed CPA firm for formal attestation.

## Scope

| Product | Path |
|---------|------|
| ATS | `ats/` |
| HRMS | `hrms/` |
| Landing / status | root `src/`, `docs/UPTIME_MONITORING.md` |

## CC6 — Logical access

| Control theme | Evidence |
|---------------|----------|
| Authentication | Session cookies; password hashing; MFA TOTP (`ats/src/lib/totp.ts`, `/api/auth/mfa/*`) |
| Org MFA policy | `Company.mfaRequired`; enroll gate cookie |
| SSO | OIDC + SAML (`SsoProvider`); cross-app SSO (`SSO_SHARED_SECRET`) |
| SCIM | `/api/scim/v2/Users` (ATS + HRMS) |
| RBAC | `ats/src/lib/roles.ts`, `withPermission` / `withOrgPermission` |
| Impersonation | `ImpersonationToken` + audit |
| Secrets | Gitleaks in CI; `.env` excluded from `release:zip` |

## CC7 — System operations / monitoring

| Control theme | Evidence |
|---------------|----------|
| Logging | Structured `logger.ts` (JSON lines) |
| Errors | Optional Sentry via `instrumentation.ts` |
| Health | `/api/health` ATS + HRMS; landing `/status` |
| Jobs | Background queue + `/api/internal/jobs/run` |
| Rate limits | `rate-limit.ts`; careers apply/jobs; Cloudflare guide `docs/CLOUDFLARE_WAF.md` |
| Email abuse | Bounce/complaint suppressions (`EmailSuppression`, SES/SendGrid webhooks) |

## CC8 — Change management

| Control theme | Evidence |
|---------------|----------|
| CI | `.github/workflows/ci.yml` — typecheck, unit tests, Gitleaks, Playwright smoke |
| Migrations | Prisma migrations under `ats/prisma/migrations`, `hrms/prisma/migrations` |
| Multi-DB | `detect-db-provider.js` + schema variants |

## Privacy / confidentiality

| Control theme | Evidence |
|---------------|----------|
| GDPR export/erase | `/api/admin/gdpr/*` |
| Audit export | `/api/admin/audit-export` |
| Soft delete | Candidate/Job `deletedAt` + recycle bin + 30-day purge |
| Encryption in transit | TLS at edge (operator); CSP nonces (`lib/csp.ts`) |
| Encryption at rest (app) | BYOK AES vault (`OrgApiKeyConfig`, `ENCRYPTION_KEY`) |
| Blind screening / DEI | `blind-screening.ts`, DEI settings |
| DPA / SLA templates | `docs/DPA_SLA_TEMPLATES.md` (counsel review) |

## Availability

| Control theme | Evidence |
|---------------|----------|
| Backup / restore | `docs/BACKUP_RESTORE.md` |
| Uptime | `docs/UPTIME_MONITORING.md` |
| Fail-open hire sync | HRMS sync does not fail ATS HIRED move |

## Honest limits

- This matrix documents **how the product supports** SOC 2 readiness. It does **not** assert an active Type II report.
- Multi-region residency, WAF account config, and pen-test reports are operator / third-party deliverables.
- See also `docs/ENTERPRISE_READINESS.md`.
