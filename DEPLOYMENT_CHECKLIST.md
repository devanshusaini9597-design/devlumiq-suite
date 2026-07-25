# DevLumiq Suite — Deployment Checklist
**Version 8 — June 2026**

Follow this checklist in order for a clean deployment.

---

## Step 1 — Database Setup

The schemas for ATS and HRMS work with **PostgreSQL, MySQL, and SQLite** automatically —
just set `DATABASE_URL` to the right connection string. No schema file swapping needed.

### MySQL (cPanel shared hosting)
```bash
# Create two databases in cPanel → MySQL Databases
cpanelusername_ats
cpanelusername_hrms
# Create user cpanelusername_devlumiq with full privileges on both
```

```env
# ATS .env.local
DATABASE_URL="mysql://cpanelusername_devlumiq:password@localhost:3306/cpanelusername_ats"

# HRMS .env.local
DATABASE_URL="mysql://cpanelusername_devlumiq:password@localhost:3306/cpanelusername_hrms"
```

### PostgreSQL (Neon / Supabase / Railway / self-hosted)
```env
# ATS .env.local
DATABASE_URL="postgresql://user:password@host:5432/devlumiq_ats?sslmode=require"

# HRMS .env.local
DATABASE_URL="postgresql://user:password@host:5432/devlumiq_hrms?sslmode=require"
# Only add DIRECT_URL if using a connection pooler (e.g. Supabase pgBouncer):
# DIRECT_URL="postgresql://user:password@host:5432/devlumiq_hrms?sslmode=require"
```

### SQLite (local dev / single-server)
```env
DATABASE_URL="file:./prisma/dev.db"
```

See **DATABASE_SETUP.md** for full details and troubleshooting per database type.

---

## Step 2 — Environment Variables

### ATS (`ats/.env.local`)
Copy `ats/.env.example` → `ats/.env.local` and fill in:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | `mysql://user:pass@localhost:3306/devlumiq_ats` |
| `JWT_SECRET` | `openssl rand -hex 48` |
| `NEXT_PUBLIC_APP_URL` | `https://devlumiq-ats-suite.vercel.app` |
| `SMTP_HOST/PORT/USER/PASS/FROM` | Your mail server |
| `HRMS_INTERNAL_URL` | `https://devlumiq-hrms-suite.vercel.app` |
| `HRMS_SYNC_SECRET` | `openssl rand -hex 32` **(must match HRMS)** |
| `SSO_SHARED_SECRET` | `openssl rand -hex 32` **(must match HRMS)** |
| `STRIPE_SECRET_KEY` | From Stripe dashboard |
| `STRIPE_WEBHOOK_SECRET` | From Stripe dashboard after webhook registration |
| `STRIPE_PRICE_STARTER/PRO/ENTERPRISE` | Create MKD price objects in Stripe dashboard |
| `SUPER_ADMIN_BOOTSTRAP_SECRET` | `openssl rand -hex 32` |

### HRMS (`hrms/.env.local`)
Copy `hrms/.env.example` → `hrms/.env.local` and fill in:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | `mysql://user:pass@localhost:3306/devlumiq_hrms` |
| `SESSION_SECRET` | `openssl rand -hex 48` ← **SESSION_SECRET not JWT_SECRET** |
| `NEXT_PUBLIC_APP_URL` | `https://devlumiq-hrms-suite.vercel.app` |
| `SMTP_HOST/PORT/USER/PASS/FROM` | Your mail server |
| `ATS_URL` | `https://devlumiq-ats-suite.vercel.app` |
| `HRMS_SYNC_SECRET` | Same value as ATS |
| `SSO_SHARED_SECRET` | Same value as ATS |
| `STRIPE_SECRET_KEY` | From Stripe dashboard |
| `STRIPE_WEBHOOK_SECRET` | From Stripe dashboard |
| `STRIPE_PRICE_STARTER/PRO/ENTERPRISE` | From Stripe dashboard |
| `SUPER_ADMIN_BOOTSTRAP_SECRET` | Same value as ATS |

### Landing Site (`.env.local` in root)
Copy `.env.example` → `.env.local`:

| Variable | Value |
|----------|-------|
| `NEXT_PUBLIC_ATS_URL` | `https://devlumiq-ats-suite.vercel.app` |
| `NEXT_PUBLIC_HRMS_URL` | `https://devlumiq-hrms-suite.vercel.app` |
| `ATS_INTERNAL_URL` | `https://devlumiq-ats-suite.vercel.app` |
| `HRMS_INTERNAL_URL` | `https://devlumiq-hrms-suite.vercel.app` |
| `HRMS_SYNC_SECRET` | Same value as HRMS |
| `BLOG_ADMIN_PASSWORD` | A secure password for `/admin/blog` |

> ⚠️ **Cross-app secrets check:** `HRMS_SYNC_SECRET` and `SSO_SHARED_SECRET` must be byte-for-byte identical in both ATS and HRMS `.env.local` files. A typo causes silent 401 errors.

---

## Step 3 — Build & Deploy

### Run Prisma setup (both apps)

**PostgreSQL** (supports migration history):
```bash
cd ats  && npx prisma generate && npx prisma migrate deploy && node prisma/seed.js
cd hrms && npx prisma generate && npx prisma migrate deploy
```

**MySQL or SQLite** (use db push — migration files contain PostgreSQL-specific SQL):
```bash
cd ats  && npx prisma generate && npx prisma db push && node prisma/seed.js
cd hrms && npx prisma generate && npx prisma db push
```

### ATS
```bash
cd ats
npm install
npm run build
npm start   # or: pm2 start npm --name "ats" -- start
```

### HRMS
```bash
cd hrms
npm install
npm run build
npm start   # or: pm2 start npm --name "hrms" -- start
```

### Landing Site
```bash
npm install
npm run db:push   # initialises the blog SQLite database (one-time)
npm run build
npm start         # or: pm2 start npm --name "landing" -- start
```

---

## Step 4 — Create Super Admin

1. Set `SUPER_ADMIN_BOOTSTRAP_SECRET` in both `ats/.env.local` and `hrms/.env.local`
2. Visit `https://devlumiq-ats-suite.vercel.app/setup` → fill in the form → Super Admin created ✓
3. Repeat at `https://devlumiq-hrms-suite.vercel.app/setup` for HRMS
4. Log in at `/super-admin` in each app

> After a Super Admin exists `/setup` is permanently disabled and cannot be re-used.

---

## Step 5 — ATS ↔ HRMS Company Link (per client company)

Before the first candidate can be hired-and-synced, each company must be linked. Use the Super Admin UI:

1. **ATS Super Admin → Tenants** — find the tenant row, copy the small mono ID shown under the tenant name.
2. **HRMS Super Admin → Tenants** — click the chain-link (🔗) icon on the matching company row.
3. Paste the ATS org ID into the panel and click **Link Organisation**.

> **Fallback (direct DB):** If you prefer SQL, run in the HRMS database:
> ```sql
> UPDATE "Company"
> SET "atsOrgId" = '<ats-org-id>'
> WHERE "id" = '<hrms-company-id>';
> ```

See **docs/INTEGRATIONS_SETUP.md** and **PRODUCTION_DEPLOY.md** for hire sync setup, troubleshooting, and required HRMS pre-requisites (Department / Designation / Salary Structure must exist before first hire sync).

---

## Step 6 — Register Stripe Webhooks

In the Stripe dashboard, create a webhook pointing to:
- `https://devlumiq-hrms-suite.vercel.app/api/billing/webhook` (HRMS billing)
- `https://devlumiq-ats-suite.vercel.app/api/billing/webhook` (ATS billing)

Copy the signing secret into `STRIPE_WEBHOOK_SECRET` in each app's `.env.local`.

> **MKD pricing:** Create Starter / Pro / Enterprise price objects denominated in MKD in the Stripe dashboard. Confirm your Stripe account supports MKD payouts for a North Macedonia–registered business before going live.

---

## Step 7 — Verify Key Features

| Feature | How to verify |
|---------|---------------|
| Super Admin | Log in → `/super-admin` |
| Tenant suspension | Super Admin → Tenants → Suspend → try logging in as that tenant |
| ATS → HRMS hire sync | Move a candidate to HIRED → check HRMS Employees |
| SSO | ATS sidebar → "Open HRMS" button (no re-login) |
| Macedonian language | Profile → Language → Македонски → verify nav/headings switch |
| MKD currency | HRMS → Settings → Company → Currency → MKD |
| All-language coverage | Switch to any of 11 languages — no missing key errors |
| Blog CMS | `/admin/blog` on landing site |
| Unified signup | `https://devlumiq-suite.vercel.app/register` → creates ATS + HRMS accounts |
| Payroll engine | Run Payroll end-to-end in staging with real employee data |
| XSS protection | Blog posts with `<script>` tags should be stripped by DOMPurify |

---

## Step 8 — Optional Integrations

All integrations are off by default and activate only when their `.env` variables are set.

| Integration | Variables needed | Notes |
|-------------|-----------------|-------|
| DocuSign e-signature | `DOCUSIGN_CLIENT_ID`, `DOCUSIGN_CLIENT_SECRET`, `DOCUSIGN_ACCOUNT_ID` | Bring your own account |
| OpenAI (AI features) | `OPENAI_API_KEY` | Resume parsing, JD generation |
| Checkr background checks | `CHECKR_API_KEY` | Bring your own account |
| Google Calendar | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | OAuth consent screen required |
| Zoom / Teams meetings | `ZOOM_CLIENT_ID/SECRET`, `TEAMS_CLIENT_ID/SECRET` | OAuth apps required |
| S3 / R2 file storage | `FILE_STORAGE_PROVIDER=s3` + `AWS_*` vars | Default is local disk |
| Job board posting | See `ats/src/app/api/jobboards/post/route.ts` | Live HTTP when partner API keys set; otherwise stub response |

---

## What Changed in v7

| Fix | Status |
|-----|--------|
| HRMS i18n wiring — all 67/67 pages now use `useLocale()` | ✅ |
| 132 new EN + MK translation keys for page headings | ✅ |
| All 9 non-EN/MK languages filled to 100% key parity | ✅ (EN fallback) |
| Landing site: 13 pages wired with `useLandingLocale()` | ✅ |
| 20 new EN + MK landing page keys added | ✅ |
| Salary structure builder: FIXED amount toggle added | ✅ |
| `isomorphic-dompurify` added; all `dangerouslySetInnerHTML` sanitized | ✅ |
| HRMS Prisma aligned to `^6.1.0` (matched ATS) | ✅ |
| Job board stub clearly documented with integration guide | ✅ |
| ATS ↔ HRMS sync setup | ✅ Documented in `docs/INTEGRATIONS_SETUP.md` and `PRODUCTION_DEPLOY.md` |

---

## Known Remaining Items (not blocking v1)

| Item | Notes |
|------|-------|
| Job board live posting | Stub documented. Needs per-board API partnership |
| Bank disbursement (RazorpayX / Cashfree / NACHA / SEPA) | Wired in payroll `bank_disbursement` step via IntegrationConfig |
| LOP proration | Applied from ABSENT attendance days in payroll engine |
| Per-employee tax-regime election | Uses `HrmsTaxFyRecord.regime` (OLD/NEW) when generating payslips |
| ATS ↔ HRMS company link UI | ✅ Done — HRMS Super Admin → Tenants → chain-link icon per tenant |
| 9-language human translations | Currently EN fallback; functional, not client-facing localised |
| Stripe MKD payout eligibility | Confirm with Stripe for MK-registered business |

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `SESSION_SECRET` error in HRMS | Use `SESSION_SECRET`, not `JWT_SECRET`, in HRMS `.env.local` |
| `"Bootstrap is disabled"` at `/setup` | Set `SUPER_ADMIN_BOOTSTRAP_SECRET` and restart |
| ATS → HRMS sync returns 422 | Create Dept / Designation / Salary Structure in HRMS first |
| ATS → HRMS sync returns 401 | `HRMS_SYNC_SECRET` mismatch — check both `.env.local` files |
| Language switcher has no effect on a page | That page's component may not consume `useLocale()` — report as bug |
| Blog `<script>` tags not stripped | Confirm `isomorphic-dompurify` installed (`npm install`) |
| DocuSign stub message | Normal without credentials. Set `DOCUSIGN_*` vars to activate |
| Landing `/register` returns 502 | Check `ATS_INTERNAL_URL` and `HRMS_INTERNAL_URL` point to running apps |
