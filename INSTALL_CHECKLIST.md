# DevLumiq Suite — Install & Go-Live Checklist

## Plug & play (start here)

```bash
npm run setup
```

Then: `npm run dev:landing`, `dev:ats`, `dev:hrms` — see **[PLUG_AND_PLAY.md](./PLUG_AND_PLAY.md)**.

For production, edit `suite.config.json` (URLs + `DATABASE_URL`s) and run `npm run setup` again.

---

Use this checklist when installing DevLumiq Suite on your own domain.

**Architecture:** 3 separate Next.js apps, 3 databases, 2 auth systems (bridged via bundle signup + SSO).

| App | Subdomain example | Database |
|-----|-------------------|----------|
| Landing | `devlumiq-suite.vercel.app` | PostgreSQL recommended (blog DB) |
| ATS | `devlumiq-ats-suite.vercel.app` | PostgreSQL recommended (MySQL/SQLite also supported) |
| HRMS | `devlumiq-hrms-suite.vercel.app` | PostgreSQL recommended (MySQL/SQLite also supported) |

---

## Phase 1 — Local verification

- [ ] `cd ats && cp .env.example .env` → set `DATABASE_URL` (postgresql://… or mysql://…)
- [ ] `cd hrms && cp .env.example .env` → set `DATABASE_URL`, `SESSION_SECRET`
- [ ] `cd .. && cp .env.example .env.local` → set ATS/HRMS URLs
- [ ] Run `node setup.js` in each app — all succeed
- [ ] Run `npm run build` in each app — all succeed

---

## Phase 2 — Shared secrets (must match)

Generate once (e.g. `openssl rand -hex 32`):

| Secret | Used in |
|--------|---------|
| `HRMS_SYNC_SECRET` | Landing, ATS, HRMS |
| `SSO_SHARED_SECRET` | ATS, HRMS |
| `JWT_SECRET` | ATS only |
| `SESSION_SECRET` | HRMS only |

**ATS `.env`:**
```env
HRMS_INTERNAL_URL=https://devlumiq-hrms-suite.vercel.app
HRMS_SYNC_SECRET=<same>
SSO_SHARED_SECRET=<same>
```

**HRMS `.env`:**
```env
ATS_URL=https://devlumiq-ats-suite.vercel.app
HRMS_SYNC_SECRET=<same>
SSO_SHARED_SECRET=<same>
```

**Landing `.env.local`:**
```env
NEXT_PUBLIC_ATS_URL=https://devlumiq-ats-suite.vercel.app
NEXT_PUBLIC_HRMS_URL=https://devlumiq-hrms-suite.vercel.app
HRMS_SYNC_SECRET=<same>
```

---

## Phase 3 — Platform operator (Unified Super Admin)

- [ ] Set `SUPER_ADMIN_BOOTSTRAP_SECRET` in landing `.env.local` (auto via `npm run setup`)
- [ ] Visit `https://devlumiq-suite.vercel.app/setup` → create platform operator account
- [ ] Bookmark: `https://devlumiq-suite.vercel.app/super-admin`
- [ ] ATS/HRMS `/super-admin` redirect here automatically

**Note:** One Super Admin panel on the landing site — manages all tenants across ATS + HRMS.

---

## Phase 4 — Customer onboarding (one signup → both apps)

- [ ] Point customers to `https://devlumiq-suite.vercel.app/register`
- [ ] Registration creates Platform tenant + ATS + HRMS atomically
- [ ] Customer signs in at `https://devlumiq-suite.vercel.app/login` → `/portal`
- [ ] Test: portal → ATS and HRMS open with same session (production: `SESSION_COOKIE_DOMAIN=.devlumiq-suite.vercel.app`)

---

## Phase 5 — Hired → employee sync

- [ ] Secrets configured (Phase 2)
- [ ] For bundle signups: linking is automatic
- [ ] For manual tenants: HRMS Super Admin → tenant → **Link ATS org** (`atsOrgId`)
- [ ] Test: move candidate to **Hired** in ATS → employee appears in HRMS

Sync is best-effort: ATS hire succeeds even if HRMS is down.

---

## Phase 6 — Stripe (MKD)

Create products in Stripe dashboard in **MKD**.

### A) Per-app prices (ATS / HRMS billing settings)

| Plan | MKD / month (per app list) |
|------|----------------------------|
| Starter | 1,990 ден |
| Pro | 4,990 ден |
| Enterprise | 12,990 ден |

**ATS env:** `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_*`, `NEXT_PUBLIC_STRIPE_*`  
**HRMS env:** `STRIPE_HRMS_PRICE_STARTER`, `STRIPE_HRMS_PRICE_PRO`, `STRIPE_HRMS_PRICE_ENTERPRISE`, `HRMS_DEFAULT_BILLING_MODE=SAAS`

**Webhooks:**
- `https://ats.yourdomain/api/billing/webhook`
- `https://hr.yourdomain/api/billing/webhook`

### B) Suite bundle (portal checkout for ATS+HRMS together)

| Plan | MKD / month (suite) |
|------|---------------------|
| Starter | 2,990 ден |
| Pro | 7,990 ден |
| Enterprise | 19,990 ден |

**Landing env:** `STRIPE_SECRET_KEY`, `STRIPE_BUNDLE_WEBHOOK_SECRET`, `STRIPE_BUNDLE_PRICE_STARTER|PRO|ENTERPRISE`

**Webhook:** `https://your-landing/api/platform/billing/webhook`

- [ ] Sandbox checkout tested (portal bundle and/or per-app)
- [ ] Webhook updates plan after payment (`syncToApps` for bundle)

---

## Phase 7 — Macedonia defaults (v10)

Already configured in this build:

- Default UI locale: **Македонски** (`mk`) on landing, ATS, HRMS
- New HRMS signups: **MKD** currency, country **North Macedonia**
- HRMS setup wizard: **MKD** first in currency list
- Billing UI: prices shown in **ден** (MKD)
- Payroll: North Macedonia (`MK`) compliance profile in `payroll-compliance.ts`

- [ ] Click-through main flows in Macedonian
- [ ] Note any English-only emails/toasts for buyer

---

## Phase 8 — Production (cPanel)

- [ ] Node.js 20+ for each app
- [ ] 3 databases (PostgreSQL recommended, or MySQL on cPanel)
- [ ] SSL on all subdomains
- [ ] SMTP configured (both apps)
- [ ] `NODE_ENV=production`
- [ ] Demo accounts disabled or passwords changed
- [ ] `FILE_STORAGE_PROVIDER=local` (or S3 if needed)

MySQL: use `node setup.js` / `prisma db push` — **do not** run PostgreSQL-only migrations on MySQL.

---

## Phase 9 — Smoke test before marketing

- [ ] Landing `/pricing` shows SaaS plans (MKD), not Codester licenses
- [ ] Landing loads in Macedonian by default
- [ ] Bundle registration works (`/register`)
- [ ] `/register?plan=STARTER` lands on portal billing upgrade path
- [ ] ATS: create job → candidate → hire
- [ ] HRMS: employee from hire visible
- [ ] SSO / portal switch ATS → HRMS
- [ ] Super-admin: list tenants, suspend test tenant, set plan
- [ ] Email: password reset arrives
- [ ] Stripe: upgrade plan (sandbox) — bundle and/or per-app

---

## What to tell customers honestly

| Works | Limitation |
|-------|------------|
| Full ATS + HRMS on separate subdomains | Login via landing portal + SSO handoff |
| One registration on landing `/register` | Always starts FREE; paid via Stripe or Super Admin |
| SaaS pricing page (MKD) | Configure Stripe Price IDs for live checkout |
| Auto employee on Hired | Requires sync secrets + linked orgs |
| MKD via Stripe | You create prices in Stripe dashboard |
| Macedonian UI | Verify coverage on your flows |
| Unified super-admin | Landing `/super-admin` only |
| Blog CMS on landing | Homepage sections are code-based |
| Job board “posting” | Stub unless job-board APIs configured |

---

*DevLumiq Suite v10 — install checklist for commercial deployment*
