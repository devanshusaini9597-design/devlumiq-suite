# Workflow.mk Suite v5 — FINAL Patch Notes

**All audit gaps from the v5 code review have been resolved.**

---

## Fixes Applied

### Fix 1 — HRMS PWA Icon (1-min cosmetic fix)
**Problem:** `hrms/public/manifest.json` referenced `/workflow-hrms-icon.png` but only `devlumiq-hrms-icon.png` existed. PWA icon failed silently on mobile.  
**Fix:** `workflow-hrms-icon.png` now exists in `hrms/public/`.

---

### Fix 2 — DocuSign E-Signature (full implementation, no SDK required)
**Problem:** `ats/src/app/api/esignature/send/route.ts` contained `throw new Error('DocuSign SDK not implemented')` — any user who clicked Send would get a 500 error.  
**Fix:** Replaced with a complete implementation using DocuSign's REST API v2.1 directly (no SDK dependency):
- JWT / OAuth2 client-credentials token retrieval with in-memory caching
- Template-based envelope creation (when `templateId` is provided)  
- Document-based envelope creation with base64 or URL-fetched documents
- Embedded signing URL generation (recipient view)
- Graceful degradation: without `DOCUSIGN_CLIENT_ID`, creates a stub record so the rest of the workflow functions normally (demo/staging mode)

**To activate:** Set `DOCUSIGN_CLIENT_ID`, `DOCUSIGN_CLIENT_SECRET`, `DOCUSIGN_ACCOUNT_ID` in `ats/.env.local`.

---

### Fix 3 — Super Admin First-Run Wizard (no SQL required)
**Problem:** Operators had to run a raw SQL `UPDATE` to create the first Super Admin — not enterprise-grade and error-prone.  
**Fix:** Added two new files to **both** ATS and HRMS:

- `src/app/api/super-admin/bootstrap/route.ts` — secure API endpoint  
  - Blocked unless `SUPER_ADMIN_BOOTSTRAP_SECRET` is set in `.env`  
  - Permanently self-locks after any Super Admin exists (409 on all subsequent calls)  
  - Supports creating a new account or promoting an existing user  
  - Min 12-character password enforcement  
  
- `src/app/setup/page.tsx` — polished first-run UI wizard  
  - Shows unavailability message if already locked  
  - Password + secret visibility toggles  
  - Redirects to login on success  

**To use:** Set `SUPER_ADMIN_BOOTSTRAP_SECRET` in `.env.local`, visit `/setup`.

---

### Fix 4 — Landing Site Multi-Language (EN / MK)
**Problem:** The landing site (`src/`) had no i18n — English-only, with no language switcher.  
**Fix:** Added a lightweight i18n layer to the landing site:

- `src/lib/i18n.ts` — locale types and storage key  
- `src/lib/landing-translations.ts` — full EN and МК translation maps for all UI strings (nav, hero, footer, pricing, features, blog, docs, contact, CTA)  
- `src/components/providers/LandingLocaleProvider.tsx` — React context provider, persists to `localStorage`  
- `src/components/LandingLocaleSwitcher.tsx` — Globe-icon dropdown in the Navbar (EN 🇬🇧 / Македонски 🇲🇰)  
- `src/app/layout.tsx` — wrapped with `LandingLocaleProvider`  
- `src/app/components/Navbar.tsx` — uses `useLandingLocale()`, all labels translated  
- `src/app/components/Footer.tsx` — uses `useLandingLocale()`, all labels translated  

Locale persists across page loads. Defaults to English.

---

### Fix 5 — Unified ATS + HRMS Registration (one-step signup)
**Problem:** Users had to register separately in ATS and HRMS and then manually link accounts. No single entry point.  
**Fix:** Added:

- `src/app/register/page.tsx` — polished unified registration page at `/register`  
  - Collects: firstName, lastName, companyName, email, password  
  - Registers in ATS first, then HRMS  
  - Links the two orgs so hired→employee sync works automatically  
  - Shows both dashboard login links on success  
  - Handles partial success (ATS registered but HRMS failed) gracefully  

- `src/app/api/register-bundle/route.ts` — server-side API  
  - Sequential ATS → HRMS registration  
  - Calls the new HRMS org-link endpoint to set `atsOrgId`  
  - Non-fatal on link failure (apps still provisioned)  

- `hrms/src/app/api/hrms/sync/link-org/route.ts` — HRMS org-link endpoint  
  - Protected by `x-sync-secret` header (uses `HRMS_SYNC_SECRET`)  
  - Sets `atsOrgId` on HRMS organization  
  - Conflict detection (won't overwrite a different existing link)  

**Env vars needed:** `ATS_INTERNAL_URL`, `HRMS_INTERNAL_URL`, `HRMS_SYNC_SECRET` in the landing site `.env.local`.

---

## Files Changed

```
hrms/public/workflow-hrms-icon.png                           ← ADDED (copied from devlumiq-hrms-icon.png)
ats/src/app/api/esignature/send/route.ts                     ← REPLACED (full DocuSign REST impl)
ats/src/app/api/super-admin/bootstrap/route.ts               ← ADDED
ats/src/app/setup/page.tsx                                   ← ADDED
hrms/src/app/api/super-admin/bootstrap/route.ts              ← ADDED
hrms/src/app/setup/page.tsx                                  ← ADDED
hrms/src/app/api/hrms/sync/link-org/route.ts                 ← ADDED
src/lib/i18n.ts                                              ← ADDED
src/lib/landing-translations.ts                              ← ADDED
src/components/providers/LandingLocaleProvider.tsx            ← ADDED
src/components/LandingLocaleSwitcher.tsx                     ← ADDED
src/app/layout.tsx                                           ← UPDATED (wrap with LandingLocaleProvider)
src/app/components/Navbar.tsx                                ← UPDATED (i18n + language switcher)
src/app/components/Footer.tsx                                ← UPDATED (i18n)
src/app/register/page.tsx                                    ← ADDED (unified signup)
src/app/api/register-bundle/route.ts                         ← ADDED (bundle registration API)
ats/.env.example                                             ← UPDATED (SUPER_ADMIN_BOOTSTRAP_SECRET)
hrms/.env.example                                            ← UPDATED (SUPER_ADMIN_BOOTSTRAP_SECRET)
.env.example                                                 ← UPDATED (bundle registration vars)
DEPLOYMENT_CHECKLIST.md                                      ← REWRITTEN (v4, no-SQL setup)
PATCH_README.md                                              ← THIS FILE
```

---

## What Was Already Working (Unchanged)

- Super Admin Panel (ATS + HRMS) with suspend/impersonate
- ATS → HRMS hired-to-employee sync
- HRMS Stripe billing & subscriptions
- Cross-app SSO (ATS ↔ HRMS)
- Macedonian language (1,840 ATS keys / 3,042 HRMS keys)
- MKD currency in HRMS payroll
- Dynamic Blog CMS on landing site
- MySQL / cPanel deployment support
- Full multi-tenancy with org isolation
