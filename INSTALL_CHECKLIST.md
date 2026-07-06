# DevLumiq Suite — Install & Go-Live Checklist

## Plug & play (start here)

```bash
npm run setup
```

Then: `npm run dev:landing`, `dev:ats`, `dev:hrms` — see **[PLUG_AND_PLAY.md](./PLUG_AND_PLAY.md)**.

For production, edit `suite.config.json` (URLs + MySQL `DATABASE_URL`s) and run `npm run setup` again.

---

Use this before handing the platform to a commercial buyer (e.g. ATSFlow.mk on `workflow.mk`).

**Architecture:** 3 separate Next.js apps, 3 databases, 2 auth systems (bridged via bundle signup + SSO).

| App | Subdomain example | Database |
|-----|-------------------|----------|
| Landing | `workflow.mk` | MySQL / SQLite blog DB |
| ATS | `ats.workflow.mk` | MySQL `*_ats` |
| HRMS | `hr.workflow.mk` | MySQL `*_hrms` |

---

## Phase 1 — Local verification (MySQL)

- [ ] `cd ats && cp .env.example .env` → set `DATABASE_URL` (mysql://…)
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
HRMS_INTERNAL_URL=https://hr.workflow.mk
HRMS_SYNC_SECRET=<same>
SSO_SHARED_SECRET=<same>
```

**HRMS `.env`:**
```env
ATS_URL=https://ats.workflow.mk
HRMS_SYNC_SECRET=<same>
SSO_SHARED_SECRET=<same>
```

**Landing `.env.local`:**
```env
NEXT_PUBLIC_ATS_URL=https://ats.workflow.mk
NEXT_PUBLIC_HRMS_URL=https://hr.workflow.mk
HRMS_SYNC_SECRET=<same>
```

---

## Phase 3 — Platform operator (Unified Super Admin)

- [ ] Set `SUPER_ADMIN_BOOTSTRAP_SECRET` in landing `.env.local` (auto via `npm run setup`)
- [ ] Visit `https://workflow.mk/setup` → create platform operator account
- [ ] Bookmark: `https://workflow.mk/super-admin`
- [ ] ATS/HRMS `/super-admin` redirect here automatically

**Note:** One Super Admin panel on the landing site — manages all tenants across ATS + HRMS.

---

## Phase 4 — Customer onboarding (one signup → both apps)

- [ ] Point customers to `https://workflow.mk/register`
- [ ] Registration creates Platform tenant + ATS + HRMS atomically
- [ ] Customer signs in at `https://workflow.mk/login` → `/portal`
- [ ] Test: portal → ATS and HRMS open with same session (production: `SESSION_COOKIE_DOMAIN=.workflow.mk`)

---

## Phase 5 — Hired → employee sync

- [ ] Secrets configured (Phase 2)
- [ ] For bundle signups: linking is automatic
- [ ] For manual tenants: HRMS Super Admin → tenant → **Link ATS org** (`atsOrgId`)
- [ ] Test: move candidate to **Hired** in ATS → employee appears in HRMS

Sync is best-effort: ATS hire succeeds even if HRMS is down.

---

## Phase 6 — Stripe (MKD)

Create products in Stripe dashboard in **MKD**. List prices in code (align Stripe to these):

| Plan | MKD / month |
|------|-------------|
| Starter | 1,990 ден |
| Pro | 4,990 ден |
| Enterprise | 12,990 ден |

**ATS env:** `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_*`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`

**HRMS env:** `STRIPE_HRMS_PRICE_STARTER`, `STRIPE_HRMS_PRICE_PRO`, `STRIPE_HRMS_PRICE_ENTERPRISE`

**Webhooks:**
- `https://ats.workflow.mk/api/billing/webhook`
- `https://hr.workflow.mk/api/billing/webhook`

- [ ] Sandbox checkout tested on both apps
- [ ] Webhook updates plan after payment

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

- [ ] Node.js 18+ for each app
- [ ] 3 MySQL databases
- [ ] SSL on all subdomains
- [ ] SMTP configured (both apps)
- [ ] `NODE_ENV=production`
- [ ] Demo accounts disabled or passwords changed
- [ ] `FILE_STORAGE_PROVIDER=local` (or S3 if needed)

MySQL: use `node setup.js` / `prisma db push` — **do not** run PostgreSQL-only migrations on MySQL.

---

## Phase 9 — Smoke test before marketing

- [ ] Landing loads in Macedonian
- [ ] Bundle registration works
- [ ] ATS: create job → candidate → hire
- [ ] HRMS: employee from hire visible
- [ ] SSO switch ATS → HRMS
- [ ] Super-admin: list tenants, suspend test tenant
- [ ] Email: password reset arrives
- [ ] Stripe: upgrade plan (sandbox)

---

## What to tell customers honestly

| Works | Limitation |
|-------|------------|
| Full ATS + HRMS on separate subdomains | Single login via workflow.mk |
| One registration on workflow.mk | Platform user table + atomic provision |
| Auto employee on Hired | Automatic — platform links ATS↔HRMS orgs |
| MKD via Stripe | You configure prices in Stripe |
| Macedonian UI | Verify coverage on your flows |
| Unified super-admin | workflow.mk/super-admin only |
| Blog CMS on landing | Homepage/pricing still code-based |
| Job board “posting” | Stub — DB record only, not live LinkedIn/Indeed |

---

*DevLumiq Suite v10 — install checklist for commercial deployment*
