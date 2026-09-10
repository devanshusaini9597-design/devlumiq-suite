# DevLumiq Suite — Product Audit & Readiness Report

Audit date: 2 Sep 2026
Scope: full source review of all three apps in this repo — landing (`src/`), ATS (`ats/`), HRMS (`hrms/`).
Purpose: verify the true, code-level state of the eight features sold to the buyer (Workflow.mk / Stambol) as "live and fully working," plus the agreed installation scope, before the buyer's acceptance testing.

Legend: DONE = works end-to-end in code · PARTIAL = works but missing promised pieces · CONFIG = works only after env/Stripe/DNS setup · GAP = promised but not delivered.

---

## 1. Executive summary

| # | Promised feature (your words) | Verdict |
|---|-------------------------------|---------|
| 1 | Platform Super Admin panel (in both ATS & HRMS): tenants, suspend/reinstate, module toggle, impersonate, audit-logged, subscription/payment visibility | **PARTIAL** |
| 2 | HRMS billing & subscription (own Stripe, separate from ATS) | **PARTIAL / CONFIG** |
| 3 | SaaS flow from landing (self-register, plan selection, onboarding into both apps) | **PARTIAL** |
| 4 | Package / plan management (configurable + enforced per tenant) | **PARTIAL** |
| 5 | ATS ↔ HRMS sync (hired candidate → draft employee) | **DONE (narrow path) / CONFIG** |
| 6 | Macedonian language across ATS & HRMS incl. login/signup | **PARTIAL (HRMS auth is a hard gap)** |
| 7 | MKD currency / Stripe | **CONFIG** |
| 8 | CMS for landing (password-protected blog admin) | **DONE** |

Installation scope (MySQL migration, DNS, sync/billing config): **feasible; MySQL is pre-built, moderate ops effort.**

**Reality check:** Two of eight are genuinely done (sync, blog CMS). Three "work but are missing pieces you explicitly promised" (Super Admin, HRMS billing, SaaS flow). Macedonian has a visible HRMS-login gap the buyer will hit on his first login. Plan-selection and MKD are configuration/finishing work. The product is a strong foundation but is **not** fully matching the "all eight live and working" message as written.

---

## 2. The critical item: Super Admin panel

### What was promised
"A single dashboard **in both ATS and HRMS** where you can see all tenants, suspend/reinstate, toggle modules per tenant, impersonate a tenant admin — fully audit-logged," plus "subscription/payment visibility and per-tenant module management."

### What the code actually does
The ATS and HRMS super-admin panels are **intentionally disabled at runtime.** Both apps' middleware redirect `/super-admin` to the landing site and return HTTP `410 Gone` for every `/api/super-admin/*` route.

- ATS: `ats/src/middleware.ts` (~line 210) redirects `/super-admin`; (~line 248) returns 410 for the API.
- HRMS: `hrms/src/middleware.ts` (~line 107) does both.

The only **live** console is the landing "Platform Command Center": `src/app/super-admin/page.tsx`, backed by `src/app/api/platform/super-admin/*`.

### What the live (landing) panel does today
- Lists tenants — **but only tenants created through the unified `/register` bundle** (`PlatformTenant` table). Standalone/legacy tenants don't appear.
- Suspend / reinstate — works, and syncs the suspension to ATS + HRMS via internal service-secret APIs.
- Shows read-only ATS + HRMS plan badges per tenant.

### What is promised but NOT in the live panel
| Capability | State |
|------------|-------|
| Impersonate tenant admin | Coded in ATS + HRMS (opaque single-use tokens) but **unreachable** (410). Not surfaced on landing panel. |
| Per-tenant module toggle | ATS has full API + UI + `TenantModule` table but **blocked**; HRMS has none; landing has none. Also barely enforced in the product UI. |
| Plan override per tenant | HRMS has an API (blocked); ATS none; landing none. |
| Subscription / payment visibility | HRMS `stats` computes MRR/churn (blocked). Landing shows plan labels only, no real billing data. |
| Audit-log viewer | HRMS **writes** `PlatformAuditLog` rows, but nothing displays them. Landing audit log is an **in-memory stub** (lost on restart). No viewer anywhere. |
| Per-app `/setup` bootstrap | Broken — `ats/src/app/setup` and `hrms/src/app/setup` call the now-410'd `/api/super-admin/bootstrap`. Only landing `/setup` works. |

### Identity fragmentation
There are three separate super-admin identities: landing `PlatformUser` (`platform_session`), ATS `User` (`ats_session`), HRMS `AuthUser` (`hrms_session`). They are not unified, so a "super admin" in one is not one in the others.

### Enterprise-standard recommendation (your chosen direction)
The correct enterprise SaaS pattern here is a **single central control plane on the landing/platform app** (not a panel duplicated inside each product), with the product apps exposing **secure internal service APIs** the control plane calls. Concretely:

1. **One platform identity + RBAC** — `PlatformUser` with roles (SUPER_ADMIN, SUPPORT, BILLING, READ_ONLY). All operator actions go through it. Retire per-app super-admin UIs (as already started) rather than re-enabling three consoles.
2. **Central tenant registry** — every tenant (however created) is registered/linked in `PlatformTenant`, so the operator sees 100% of tenants, not just bundle signups.
3. **Cross-app operations via internal APIs** — expose `internal` (service-secret protected) endpoints in ATS + HRMS for: impersonate, module enable/disable, plan override, usage/billing read, suspend (exists). The landing panel orchestrates them. This is the pattern already used for suspend sync.
4. **Unified, persistent audit log** — one append-only audit store the control plane writes to for every operator action (suspend, impersonate, plan change, module toggle), with a viewer. Replace the in-memory stub.
5. **Billing/usage roll-up** — the control plane reads real Stripe/subscription data from both apps (MRR, status, seats, storage, AI usage) rather than deriving from a plan catalog.
6. **Impersonation done safely** — short-lived, single-use, audited tokens (the token mechanism already exists in both apps; it just needs to be reachable from the control plane and logged centrally).

This is buildable on the existing internal-API + `PlatformServiceSecret` foundation; most backend logic already exists in the (currently blocked) per-app routes and can be re-exposed as internal endpoints.

---

## 3. Feature-by-feature findings

### Feature 2 — HRMS billing & subscription — PARTIAL / CONFIG
- Real and, notably, **more complete than ATS**: own Stripe env (`STRIPE_HRMS_PRICE_*`, `STRIPE_HRMS_WEBHOOK_SECRET`), checkout, portal, **5 webhook events** (incl. `invoice.payment_failed` / `invoice.paid`), dunning/grace, invoices endpoint, and webhook tests.
  - `hrms/src/lib/stripe.ts`, `hrms/src/lib/plans.ts`, `hrms/src/lib/plan-gate.ts`, `hrms/src/app/api/billing/*`, `hrms/src/__tests__/billing-webhook.test.ts`.
- **Enforcement caveat:** `Company.billingMode` defaults to `SELF_HOSTED`, which **bypasses all plan gates** (unlimited). Limits only apply after Stripe checkout flips a tenant to `SAAS`, or a super-admin forces it. For a SaaS launch you likely want new tenants to default to `SAAS`.
- **Module gate gaps:** Employee/HR-admin seats, storage, SSO, payroll, performance, compensation are enforced at the API. But training, onboarding, assets, recruitment, surveys, analytics are gated **in the UI only** — their APIs are open and bypassable.

### Feature 3 — SaaS flow from landing — PARTIAL
- **Works:** `/register` → `POST /api/register-bundle` → `provisionUnifiedTenant()` creates a linked ATS company + HRMS company (with full HR defaults) + admin users + FREE plan, sets cross-app session cookies, redirects to `/portal` (app picker). Requires `PLATFORM_SERVICE_SECRET` and both apps reachable.
  - `src/app/register/page.tsx`, `src/app/api/register-bundle/route.ts`, `src/lib/platform-provision.ts`, `src/lib/platform-cookies.ts`.
- **Gaps:**
  - **No plan selection.** Nothing reads a `?plan=` param; every tenant is provisioned FREE regardless of which pricing button was clicked.
  - Landing `/pricing` cards link to **`/contact`** (source-license framing), not to the SaaS signup — inconsistent with a subscription funnel.
  - **Unified bundle billing is a stub:** `src/app/api/platform/billing/route.ts` + `src/lib/unified-billing.ts` use an **in-memory `Map`** and call `/api/platform/internal/subscription` which **does not exist** in ATS or HRMS. Per-app Stripe billing works separately, but there is no working single-bundle subscription.
  - Standalone `ats/signup` and `hr/signup` are intentionally disabled (redirect to landing `/register`).

### Feature 4 — Package / plan management — PARTIAL
- Plans/limits are **hardcoded constants** (`ats/src/lib/plan-limits.ts`, `hrms/src/lib/plans.ts`), not editable from an admin UI. No `Plan` table.
- Only HRMS has a per-tenant plan-override API — and it's behind the blocked super-admin routes.

### Feature 5 — ATS ↔ HRMS sync — DONE (narrow) / CONFIG
- Fully wired for the primary path: Kanban drag to **Hired** → `PATCH /api/applications/[id]` → `syncHiredCandidateToHRMS()` (`ats/src/lib/hrms-sync.ts`) → `POST hrms/api/hrms/sync/employee` (secret-authed) → creates a `PROBATION` employee + onboarding checklist, idempotent on email.
- **Install config:** ATS `HRMS_INTERNAL_URL` + matching `HRMS_SYNC_SECRET` on both apps + `Company.atsOrgId` mapping (auto-set by unified register; also `link-org` API + demo script).
- **Caveats:** only the Kanban path triggers sync (bulk stage updates in `ats/src/app/api/candidates/bulk/route.ts` **do not**); sync is fail-open with no retry/queue; "draft" is `PROBATION` + placeholder fields, not a real DRAFT status; no ATS↔HRMS ID back-link.

### Feature 6 — Macedonian — PARTIAL (HRMS auth is a hard gap)
- `mk` is registered in all three apps with a language switcher.
- Translation **files**: ATS ~98% (2,008 keys, 32 English brand terms), landing 100% key parity (~14% values still English in section copy), HRMS ~91% (3,178 keys, 285 English values).
- **Hard gap (buyer will see immediately):** HRMS `login`, `signup`, `forgot-password`, `reset-password`, `set-password`, `setup`, and `sso/login` pages are **hardcoded English** — they never call `useLocale`, even though mk strings exist in `hrms/src/lib/translations.ts`.
- Other gaps: ~16 ATS secondary screens (DEI, integrations settings, careers, assessments, embed) + ATS blog are English-only; landing login has hardcoded English headings; auth pages have no on-page language switcher.

### Feature 7 — MKD / Stripe — CONFIG
- MKD is used throughout the **display** layer (`billing-display.ts`, plan tables). Actual charge currency depends on **MKD Recurring Prices created in the Stripe dashboard** and their IDs pasted into env.
- **ATS bug:** upgrade buttons read `NEXT_PUBLIC_STRIPE_PRICE_STARTER/PRO/ENTERPRISE`, which are **not in `ats/.env.example`** — buttons stay hidden until these client env vars are set.

### Feature 8 — Landing CMS / blog admin — DONE
- Real password-protected CMS: `/admin/login` → `/admin/blog` (list/create/edit/publish/delete), Prisma `BlogPost` + `AdminSession`, HMAC cookie auth, rate-limited login. Env: `BLOG_ADMIN_PASSWORD`, `BLOG_ADMIN_SECRET`.
  - `src/app/admin/*`, `src/app/api/admin/blog/*`, `src/lib/blog-admin-auth.ts`.
- Auto-seeds demo posts so `/blog` looks populated before first use. (ATS has a separate super-admin blog, gated by role.)

---

## 4. Installation scope readiness

- **MySQL migration** — Pre-built: `schema.mysql.prisma` exists for all three apps + `detect-db-provider.js` auto-switches when `DATABASE_URL` starts with `mysql://`. Cutover uses `prisma db push` (not `migrate deploy` — existing migrations are Postgres-only SQL). Validate Json-column indexes on MySQL 8. Moderate, well-documented effort.
- **Secrets** — `HRMS_SYNC_SECRET` and `SSO_SHARED_SECRET` must match byte-for-byte across ATS + HRMS. `PLATFORM_SERVICE_SECRET` required for registration + suspend sync.
- **Cookies/SSO across subdomains** — needs `SESSION_COOKIE_DOMAIN=.workflow.mk` and aligned `JWT_SECRET`/`SESSION_SECRET`.
- **Docs** — `DEPLOYMENT_CHECKLIST.md`, `PLUG_AND_PLAY.md`, `DATABASE_SETUP.md` cover the cPanel/MySQL path. `docker-compose.yml` is Postgres-only (mismatch with the MySQL promise).
- **White-label** (buyer deferred this) — ~130 files hardcode "DevLumiq"; env + tenant settings cover app chrome, but landing marketing copy, translations, metadata, and demo content need a rebrand pass.

---

## 5. What the buyer will most likely hit during acceptance testing

Ordered by how quickly he'll notice:

1. **HRMS login screen in English** — first thing he sees on `hr.workflow.mk`. Directly contradicts "Macedonian incl. login/signup."
2. **Super Admin missing impersonation, module toggle, billing visibility, audit viewer** — he explicitly listed these; the live panel only does tenant list + suspend.
3. **Every new tenant is on FREE** regardless of plan clicked — plan selection isn't wired through signup.
4. **No working unified bundle subscription** — the landing bundle billing is an in-memory stub; only per-app Stripe works.
5. **HRMS limits not enforced** unless `billingMode` is `SAAS` — a tester on defaults will see "unlimited."
6. **ATS upgrade buttons hidden** until `NEXT_PUBLIC_STRIPE_PRICE_*` env vars are added.
7. **MKD not charged** until MKD prices are created in Stripe and IDs configured.
8. **Super-admin sees only bundle-registered tenants** in the list.

---

## 6. Delivery gap summary (what stands between "now" and "as promised")

| Area | Effort | Blocking for his test? |
|------|--------|------------------------|
| HRMS auth pages → wire `useLocale` (login/signup/SSO/etc.) | Small–Medium | Yes |
| Central Super Admin: impersonation + module toggle + plan override + billing roll-up + audit viewer (enterprise control-plane approach) | Large | Yes |
| Plan selection through signup (pass + honor plan, provision non-FREE) | Medium | Yes |
| Unified bundle billing (replace in-memory stub; add missing internal subscription endpoints) OR decide on per-app billing only | Medium–Large | Depends on promise |
| HRMS default `billingMode=SAAS` + close UI-only module gates | Medium | Yes (for real enforcement) |
| MKD Stripe prices + ATS `NEXT_PUBLIC_STRIPE_PRICE_*` env | Small (config) | Yes |
| ATS secondary screens + blog Macedonian | Medium | Nice-to-have |
| Central tenant registry (all tenants, not just bundle) | Medium | Yes (for real ops) |
| Sync: cover bulk-hire path + retry/back-link | Small–Medium | Nice-to-have |
| MySQL cutover + secrets + DNS (install service) | Medium (ops) | Yes (to run at all) |

---

*This report reflects the source code as of the audit date. Line numbers are approximate and may shift with edits.*
