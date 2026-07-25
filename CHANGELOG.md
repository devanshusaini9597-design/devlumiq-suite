# Changelog — DevLumiq Suite

All notable changes to the DevLumiq Suite bundle (Landing + ATS + HRMS).

Written for **license buyers** — plain language about what you get and what you must configure.

---

## v1.1.0 — 2026-07-23

Security and packaging release. Safe to treat as the version you should ship / re-download if you received an older zip.

### What buyers get (high level)

- Stronger login security (MFA / TOTP, safer secrets handling)
- Safer release packaging so live passwords and API keys cannot accidentally end up in the Codester zip
- Dependency updates (Next.js, email, spreadsheet, sanitizer libraries) to address known security advisories
- Clearer docs on how to build the zip and what to rotate after go-live

### Security

- **No silent “dev” secrets.** If `JWT_SECRET` / `SESSION_SECRET` are missing, the apps refuse to hash MFA backup codes or sign OAuth state — they no longer fall back to guessable strings like `backup` or `dev`.
- **Release zip must use git archive.** New script: `npm run release:zip` (`scripts/build-codester-zip.js`). Do **not** zip the project folder by hand — that is how live `.env` / `.vercel` secrets leaked in older packages.
- **CSP tightened.** Script tags now use a per-request nonce instead of allowing all inline scripts (`unsafe-inline` removed from `script-src`).
- **SAML:** IdP-initiated SSO still supported (`validateInResponseTo: never`) — documented in code as an intentional tradeoff (signed assertions are still required).
- **Email:** Nodemailer upgraded; subject/from/to headers are stripped of CR/LF; file/URL access options disabled on the transporter.
- **Spreadsheet (HRMS):** `xlsx` installed from the official SheetJS CDN build (0.20.3), not the outdated vulnerable npm registry copy.

### Dependencies (buyer-visible)

| Area | What changed |
|------|----------------|
| Next.js | **15.5.21** (all three apps) |
| Nodemailer | **9.x** |
| HTML sanitizer | `isomorphic-dompurify` **3.x** (blog content) |
| Vitest (dev) | **3.2.7+** |
| form-data / sharp / ws | Forced to patched versions via npm `overrides` |

`npm audit` reports **0 vulnerabilities** in landing, ATS, and HRMS after this release (including dev dependencies).

### Integrations — honest status (unchanged intent, clearer docs)

Integrations are **bring-your-own-keys (BYOK)**. Nothing “pretends” to be connected when keys are missing:

| Integration | Behavior without your keys |
|-------------|----------------------------|
| Checkr, DocuSign, job boards, WhatsApp, calendars | Fails closed in production (or returns an explicit stub only if you set `ALLOW_INTEGRATION_STUBS=true`) |
| Payroll bank files (NACHA / SEPA / BACS / WPS, etc.) | Always available as file export |
| Live payout rails (RazorpayX, Cashfree) | Need tenant IntegrationConfig + credentials |
| OpenAI features | Optional — rule-based fallbacks when no API key |

### Packaging & go-live checklist for buyers

1. Build the Codester zip with `npm run release:zip` only.
2. Confirm the zip has **no** `.env`, `.env.production.local`, or `.vercel/` folders.
3. On your own server / Vercel: set unique `JWT_SECRET`, `SESSION_SECRET`, `HRMS_SYNC_SECRET`, `SSO_SHARED_SECRET`, `SUPER_ADMIN_BOOTSTRAP_SECRET`, and database passwords.
4. If you ever received a zip that included real secrets, **rotate those values in production immediately**.

### Requirements note

- **Node.js 20+** recommended (Next.js 15 + current sanitizer / jsdom stack). Older docs that said Node 18 are outdated.

### Demo (unchanged)

| App | URL | Login |
|-----|-----|--------|
| Landing | https://devlumiq-suite.vercel.app | — |
| ATS | https://devlumiq-ats-suite.vercel.app | `recruiter@demo.devlumiq.com` / `Demo@1234` |
| HRMS | https://devlumiq-hrms-suite.vercel.app | `hradmin@demo.devlumiq.com` / `Demo@1234` |

Demo workspaces stay **read-only** (`DEMO_READONLY` on mutating APIs).

---

## v1.0.0 — 2026-07-07

### Added
- Unified suite landing with bundle registration at `/register`
- ATS + HRMS tenant provisioning in one step
- Super-admin command center on landing site
- Customer portal with cross-app session
- Demo workspaces with read-only guard (`DEMO_READONLY`)
- One-command setup: `npm run setup` (`scripts/setup-suite.js`)
- ATS ↔ HRMS hire sync
- Chrome extension for LinkedIn import (Manifest V3)
- 10-language i18n in ATS/HRMS marketing and dashboard (landing site: EN + MK)
- Optional OpenAI features with rule-based fallbacks
- Stripe billing hooks (separate subscriptions per app)
- HRMS: payroll, attendance, leave, performance, onboarding, and 20+ modules

### Security
- Removed hardcoded impersonation secrets; opaque single-use tokens
- Production seed endpoints disabled unless `ALLOW_PROD_SEED=true`
- CSRF validation on mutating API routes
- Demo session write blocking in middleware

### Documentation
- Installation guide, deployment checklist, production env reference
- ATS Documentation.md, HRMS HTML docs, API reference
- Codester LICENSE files

### Notes
- Third-party integrations activate only when you add your own API keys (BYOK)
- Buyers must set `NEXT_PUBLIC_*_URL` env vars for their own domains in production

---

See [ats/CHANGELOG.md](./ats/CHANGELOG.md) for ATS-specific history.
