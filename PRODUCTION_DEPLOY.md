# DevLumiq Suite — Production Deployment Guide

This document provides complete environment variable references and configuration steps for deploying the unified platform.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        devlumiq-suite.vercel.app (Landing)                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐    │
│  │   /login    │  │  /register  │  │   /portal   │  │ /super-admin│    │
│  │   Unified   │  │   Unified   │  │ App Launcher│  │ Operator Hub│    │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘    │
│                          │                                              │
│                   Platform DB (PlatformTenant, PlatformUser)           │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    │                               │
                    ▼                               ▼
┌─────────────────────────────────┐  ┌─────────────────────────────────┐
│    devlumiq-ats-suite.vercel.app (ATS)        │  │    devlumiq-hrms-suite.vercel.app (HRMS)        │
│    Recruitment DB               │  │    HR Data DB                   │
│    /api/platform/internal/*     │  │    /api/platform/internal/*     │
└─────────────────────────────────┘  └─────────────────────────────────┘
```

---

## Phase 3: Environment Variables

### Shared Secrets (MUST be identical across all apps that use them)

Generate these once and use the same values:
```bash
# Generate secrets
openssl rand -hex 32  # for HRMS_SYNC_SECRET
openssl rand -hex 32  # for PLATFORM_SERVICE_SECRET
openssl rand -hex 48  # for PLATFORM_SESSION_SECRET
openssl rand -hex 48  # for JWT_SECRET (Landing + ATS)
openssl rand -hex 48  # for SESSION_SECRET (Landing + HRMS)
openssl rand -hex 32  # for SSO_SHARED_SECRET (ATS + HRMS)
openssl rand -hex 32  # for SUPER_ADMIN_BOOTSTRAP_SECRET (Landing only, optional legacy in ATS/HRMS)
```

### Landing (devlumiq-suite.vercel.app) — Complete .env

```env
# ── Public URLs ──────────────────────────────────────────────────────────────
NEXT_PUBLIC_LANDING_URL="https://devlumiq-suite.vercel.app"
NEXT_PUBLIC_ATS_URL="https://devlumiq-ats-suite.vercel.app"
NEXT_PUBLIC_HRMS_URL="https://devlumiq-hrms-suite.vercel.app"

# ── Internal URLs (server-to-server calls) ───────────────────────────────────
ATS_INTERNAL_URL="https://devlumiq-ats-suite.vercel.app"
HRMS_INTERNAL_URL="https://devlumiq-hrms-suite.vercel.app"

# ── Database ─────────────────────────────────────────────────────────────────
# PostgreSQL (recommended):
DATABASE_URL="postgresql://user:pass@host:5432/devlumiq_landing?sslmode=require"
# MySQL:
# DATABASE_URL="mysql://user:pass@localhost:3306/devlumiq_landing"

# ── Blog CMS ─────────────────────────────────────────────────────────────────
BLOG_ADMIN_PASSWORD="<strong-random-password>"

# ── Shared Secrets (same across all 3 apps) ──────────────────────────────────
HRMS_SYNC_SECRET="<shared-32-hex>"
PLATFORM_SERVICE_SECRET="<shared-32-hex>"
PLATFORM_SESSION_SECRET="<shared-48-hex>"

# ── Auth Secrets ─────────────────────────────────────────────────────────────
JWT_SECRET="<shared-with-ats-48-hex>"
SESSION_SECRET="<shared-with-hrms-48-hex>"
SSO_SHARED_SECRET="<shared-with-ats-hrms-32-hex>"

# ── Super Admin Bootstrap ────────────────────────────────────────────────────
SUPER_ADMIN_BOOTSTRAP_SECRET="<strong-32-hex>"

# ── Cookie Domain (CRITICAL for cross-subdomain SSO) ─────────────────────────
SESSION_COOKIE_DOMAIN=".yourdomain.com"

# ── Optional: SMTP ───────────────────────────────────────────────────────────
SMTP_HOST="smtp.yourprovider.com"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER="noreply@yourdomain.com"
SMTP_PASS="<smtp-password>"
SMTP_FROM="noreply@yourdomain.com"
```

### ATS (devlumiq-ats-suite.vercel.app) — Complete .env

```env
# ── Database ─────────────────────────────────────────────────────────────────
DATABASE_URL="postgresql://user:pass@host:5432/devlumiq_ats?sslmode=require"

# ── Required ─────────────────────────────────────────────────────────────────
JWT_SECRET="<same-as-landing-jwt-secret>"
NEXT_PUBLIC_APP_URL="https://devlumiq-ats-suite.vercel.app"
NEXT_PUBLIC_PRODUCT_NAME="DevLumiq ATS"

# ── Platform URLs ────────────────────────────────────────────────────────────
NEXT_PUBLIC_LANDING_URL="https://devlumiq-suite.vercel.app"
LANDING_URL="https://devlumiq-suite.vercel.app"

# ── ATS → HRMS Sync ──────────────────────────────────────────────────────────
HRMS_INTERNAL_URL="https://devlumiq-hrms-suite.vercel.app"
HRMS_SYNC_SECRET="<same-as-landing>"

# ── Cross-App SSO ────────────────────────────────────────────────────────────
SSO_SHARED_SECRET="<same-as-hrms>"

# ── Unified Platform Identity ────────────────────────────────────────────────
PLATFORM_SERVICE_SECRET="<same-as-landing>"
PLATFORM_SESSION_SECRET="<same-as-landing>"

# ── Email / SMTP ─────────────────────────────────────────────────────────────
SMTP_HOST="smtp.yourprovider.com"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER="noreply@yourdomain.com"
SMTP_PASS="<smtp-password>"
SMTP_FROM="noreply@yourdomain.com"
FROM_NAME="DevLumiq ATS"

# ── Stripe Billing (MKD) ─────────────────────────────────────────────────────
STRIPE_SECRET_KEY="sk_live_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_PRICE_STARTER="price_..."
STRIPE_PRICE_PRO="price_..."
STRIPE_PRICE_ENTERPRISE="price_..."

# ── File Storage ─────────────────────────────────────────────────────────────
FILE_STORAGE_PROVIDER="local"

# ── Super Admin Bootstrap (optional legacy) ──────────────────────────────────
SUPER_ADMIN_BOOTSTRAP_SECRET="<same-as-landing>"
```

### HRMS (devlumiq-hrms-suite.vercel.app) — Complete .env

```env
# ── Database ─────────────────────────────────────────────────────────────────
DATABASE_URL="postgresql://user:pass@host:5432/devlumiq_hrms?sslmode=require"

# ── Required ─────────────────────────────────────────────────────────────────
SESSION_SECRET="<same-as-landing-session-secret>"
NEXT_PUBLIC_APP_URL="https://devlumiq-hrms-suite.vercel.app"
NEXT_PUBLIC_PRODUCT_NAME="DevLumiq HRMS"

# ── Platform URLs ────────────────────────────────────────────────────────────
NEXT_PUBLIC_LANDING_URL="https://devlumiq-suite.vercel.app"
LANDING_URL="https://devlumiq-suite.vercel.app"

# ── ATS ↔ HRMS Sync ──────────────────────────────────────────────────────────
ATS_URL="https://devlumiq-ats-suite.vercel.app"
HRMS_SYNC_SECRET="<same-as-landing>"
SSO_SHARED_SECRET="<same-as-ats>"

# ── Unified Platform Identity ────────────────────────────────────────────────
PLATFORM_SERVICE_SECRET="<same-as-landing>"
PLATFORM_SESSION_SECRET="<same-as-landing>"

# ── Email / SMTP ─────────────────────────────────────────────────────────────
SMTP_HOST="smtp.yourprovider.com"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER="noreply@yourdomain.com"
SMTP_PASS="<smtp-password>"
SMTP_FROM="noreply@yourdomain.com"

# ── Stripe Billing (MKD) ─────────────────────────────────────────────────────
STRIPE_SECRET_KEY="sk_live_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_HRMS_PRICE_STARTER="price_..."
STRIPE_HRMS_PRICE_PRO="price_..."
STRIPE_HRMS_PRICE_ENTERPRISE="price_..."

# ── File Storage ─────────────────────────────────────────────────────────────
FILE_STORAGE_PROVIDER="local"

# ── Super Admin Bootstrap (optional legacy) ──────────────────────────────────
SUPER_ADMIN_BOOTSTRAP_SECRET="<same-as-landing>"
```

---

## Phase 4: Domains & SSL

### DNS Configuration

| Record Type | Host | Value |
|-------------|------|-------|
| A or CNAME | devlumiq-suite.vercel.app | Landing host IP/CNAME |
| A or CNAME | devlumiq-ats-suite.vercel.app | ATS host IP/CNAME |
| A or CNAME | devlumiq-hrms-suite.vercel.app | HRMS host IP/CNAME |

### Vercel Deployment

1. Create 3 Vercel projects (one per app)
2. Add custom domains to each project
3. SSL is automatic

### cPanel Deployment

1. Create Node.js 20+ app for each subdomain
2. Create 3 MySQL databases:
   - `yourprefix_landing`
   - `yourprefix_ats`
   - `yourprefix_hrms`
3. Configure reverse proxy for each subdomain
4. Install Let's Encrypt SSL certificates
5. Create `suite.config.json` with production URLs:

```json
{
  "productName": "Workflow",
  "urls": {
    "landing": "https://devlumiq-suite.vercel.app",
    "ats": "https://devlumiq-ats-suite.vercel.app",
    "hrms": "https://devlumiq-hrms-suite.vercel.app"
  },
  "database": {
    "landing": "mysql://user:pass@localhost:3306/yourprefix_landing",
    "ats": "mysql://user:pass@localhost:3306/yourprefix_ats",
    "hrms": "mysql://user:pass@localhost:3306/yourprefix_hrms"
  },
  "cookieDomain": ".yourdomain.com",
  "installDependencies": true,
  "linkDemoOrgs": false
}
```

---

## Phase 5: Databases

### Initial Setup

```bash
# Landing
cd /path/to/landing
node scripts/detect-db-provider.js
npx prisma db push

# ATS
cd /path/to/ats
node scripts/detect-db-provider.js
npx prisma db push
npx prisma db seed  # Optional: seed demo data

# HRMS
cd /path/to/hrms
node scripts/detect-db-provider.js
npx prisma db push
npx tsx prisma/seed.ts  # Optional: seed demo data
```

### Database Provider Detection

The `detect-db-provider.js` script automatically selects the correct Prisma schema:
- `postgresql://` → `schema.prisma` (PostgreSQL)
- `mysql://` → `schema.mysql.prisma`
- `file:./` → `schema.sqlite.prisma` (local dev only)

---

## Phase 6: Platform Operator Setup

### One-Time Bootstrap

1. Visit `https://devlumiq-suite.vercel.app/setup`
2. Enter your `SUPER_ADMIN_BOOTSTRAP_SECRET`
3. Create platform operator account (email + password)
4. Verify `/setup` is now disabled (shows "already exists")

### Operator Dashboard

Bookmark: `https://devlumiq-suite.vercel.app/super-admin`

**Capabilities:**
- View all tenants
- Suspend/reinstate tenants
- View aggregated stats (jobs, candidates, employees)
- Monitor platform health

---

## Phase 7: Customer Journey Verification

### Signup Flow
1. ✅ Homepage "Get Started" → `devlumiq-suite.vercel.app/register`
2. ✅ Registration form creates PlatformTenant + PlatformUser
3. ✅ Atomic provisioning: ATS org + HRMS company created
4. ✅ Redirect to `/portal` with both app cards

### Login Flow
1. ✅ Homepage "Login" → `devlumiq-suite.vercel.app/login`
2. ✅ Same email/password works
3. ✅ Cookies set on `.devlumiq-suite.vercel.app` domain
4. ✅ Redirect to `/portal` (tenants) or `/super-admin` (operators)

### Daily Use
1. ✅ Portal → ATS → create job, add candidate
2. ✅ Move candidate to "Hired" status
3. ✅ HRMS → new employee appears (synced from ATS)
4. ✅ No re-login required when switching apps

---

## Phase 8: Billing (Stripe MKD)

### Stripe Products/Prices

| Plan | MKD/month | ATS Price ID | HRMS Price ID |
|------|-----------|--------------|---------------|
| Starter | 1,990 ден | `price_...` | `price_...` |
| Pro | 4,990 ден | `price_...` | `price_...` |
| Enterprise | 12,990 ден | `price_...` | `price_...` |

### Webhook Endpoints

- ATS: `https://devlumiq-ats-suite.vercel.app/api/billing/webhook`
- HRMS: `https://devlumiq-hrms-suite.vercel.app/api/billing/webhook`

---

## Phase 9: Email & Branding

### SMTP Setup

Configure on ATS + HRMS:
- Password reset
- Team invitations
- Email verification (if enabled)

### Branding Customization

- `NEXT_PUBLIC_PRODUCT_NAME` — shown in UI and emails
- Company logos/colors configured per tenant in Settings
- Macedonian UI translations available

---

## Phase 10: Security Checklist

- [ ] `NODE_ENV=production` on all apps
- [ ] Demo accounts disabled or passwords changed
- [ ] `SUPER_ADMIN_BOOTSTRAP_SECRET` rotated after first setup
- [ ] Rate limits verified on login/register
- [ ] HTTPS only (redirect HTTP)
- [ ] No secrets in `NEXT_PUBLIC_*` except URLs and Stripe publishable key
- [ ] File uploads configured (local or S3/R2)
- [ ] Database backups scheduled (daily minimum)

**Rate limiting note:** Auth rate limits use an in-process counter by default (fine for single-Node / typical cPanel). If you run multiple app instances behind a load balancer, set `REDIS_URL` (ATS) or `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (HRMS) so limits are shared; otherwise each instance keeps its own counter and limits are weaker.

---

## Phase 11: Pre-Marketing Smoke Test

| # | Test | Pass |
|---|------|------|
| 1 | devlumiq-suite.vercel.app loads in Macedonian | ☐ |
| 2 | Register new company | ☐ |
| 3 | Login → portal | ☐ |
| 4 | Open ATS from portal | ☐ |
| 5 | Open HRMS from portal (no re-login) | ☐ |
| 6 | Create job + hire candidate | ☐ |
| 7 | Employee in HRMS | ☐ |
| 8 | Super-admin lists new tenant | ☐ |
| 9 | Suspend tenant works | ☐ |
| 10 | Password reset email arrives | ☐ |
| 11 | Stripe upgrade (sandbox) | ☐ |

**Only start marketing when all 11 pass.**

---

## Quick Reference: Secret Sharing Matrix

| Secret | Landing | ATS | HRMS |
|--------|---------|-----|------|
| HRMS_SYNC_SECRET | ✅ | ✅ | ✅ |
| PLATFORM_SERVICE_SECRET | ✅ | ✅ | ✅ |
| PLATFORM_SESSION_SECRET | ✅ | ✅ | ✅ |
| JWT_SECRET | ✅ | ✅ | — |
| SESSION_SECRET | ✅ | — | ✅ |
| SSO_SHARED_SECRET | ✅ | ✅ | ✅ |
| SUPER_ADMIN_BOOTSTRAP_SECRET | ✅ | (optional) | (optional) |

---

## Support

- Support email: support@devlumiq.com
- Status page: devlumiq-suite.vercel.app/status
