# Workflow.mk / commercial SaaS — go-live guide

This build is configured as a **multi-tenant SaaS suite** (landing + ATS + HRMS), not a Codester license storefront.

## Architecture

| Host | App | Database |
|------|-----|----------|
| `workflow.mk` | Landing + Super Admin + portal + blog | MySQL / Postgres / SQLite |
| `ats.workflow.mk` | ATS | separate DB |
| `hr.workflow.mk` | HRMS | separate DB |

**MySQL is fully supported.** Set `DATABASE_URL=mysql://...` on each app; Prisma picks `schema.mysql.prisma` automatically.

## Customer flow (what buyers experience)

1. Visit `/pricing` → choose Free / Starter / Pro / Enterprise (MKD).
2. CTA → `/register` or `/register?plan=STARTER`.
3. Signup **always creates the company on FREE** (security: no client-side paid bypass).
4. If a paid plan was selected → redirect to `/portal/billing?upgrade=PLAN` → Stripe checkout when Price IDs are set.
5. Portal opens ATS + HRMS; hire in ATS → draft employee in HRMS (sync secrets required).
6. Operator manages everything at `/super-admin` (including **Create organization**).

## Install order (cPanel + MySQL)

1. DNS + SSL for the three hosts.
2. Create **3 MySQL databases**.
3. Deploy three Node 20+ apps (separate processes).
4. Copy env from `.env.example` / `ats/.env.example` / `hrms/.env.example`.
5. Generate matching secrets once:
   - `HRMS_SYNC_SECRET`
   - `SSO_SHARED_SECRET`
   - `PLATFORM_SERVICE_SECRET`
   - `PLATFORM_SESSION_SECRET`
6. Set URLs:
   - Landing: `NEXT_PUBLIC_LANDING_URL=https://workflow.mk`
   - `NEXT_PUBLIC_ATS_URL=https://ats.workflow.mk`
   - `NEXT_PUBLIC_HRMS_URL=https://hr.workflow.mk`
   - `SESSION_COOKIE_DOMAIN=.workflow.mk`
   - Auth redirects ignore `http://localhost:300x` behind Apache. After pulling this code you must **rebuild** landing (`next build`) then restart. A systemd restart of an old `.next` bundle is not enough.
   - Optional Apache: `ProxyPreserveHost On` plus `RequestHeader set X-Forwarded-Proto "https"` and `RequestHeader set X-Forwarded-Host "workflow.mk"`
7. SMTP on **all three** app `.env` files (do not commit the mailbox password):
   - `SMTP_HOST=mail.workflow.mk`
   - `SMTP_PORT=465`
   - `SMTP_SECURE=true`
   - `SMTP_USER=admin@workflow.mk`
   - `SMTP_PASS=<mailbox password>`
   - `SMTP_FROM=admin@workflow.mk`
8. HRMS: `HRMS_DEFAULT_BILLING_MODE=SAAS`
9. Run setup / `db push` per app (MySQL path — do not use Postgres-only migrations).
10. Bootstrap Super Admin: `https://workflow.mk/setup`
11. Stripe (test first), then live.

## Stripe (MKD) checklist

### Per-app (in-app upgrade buttons)

| App | Env vars |
|-----|----------|
| ATS | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_STARTER/PRO/ENTERPRISE`, matching `NEXT_PUBLIC_STRIPE_PRICE_*` |
| HRMS | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_HRMS_PRICE_STARTER/PRO/ENTERPRISE` |

Webhooks:

- `https://ats.workflow.mk/api/billing/webhook`
- `https://hr.workflow.mk/api/billing/webhook`

### Suite bundle (portal one-checkout for ATS+HRMS)

On **landing** `.env`:

```env
STRIPE_SECRET_KEY=sk_...
STRIPE_BUNDLE_WEBHOOK_SECRET=whsec_...
STRIPE_BUNDLE_PRICE_STARTER=price_...
STRIPE_BUNDLE_PRICE_PRO=price_...
STRIPE_BUNDLE_PRICE_ENTERPRISE=price_...
```

Webhook:

- `https://workflow.mk/api/platform/billing/webhook`

Suggested list prices (MKD / month, suite): Free 0 · Starter 2,990 · Pro 7,990 · Enterprise 19,990.

## Smoke test before marketing

- [ ] `/pricing` shows SaaS plans (not Codester licenses)
- [ ] `/register` creates ATS + HRMS + portal session
- [ ] `/register?plan=STARTER` → billing upgrade path
- [ ] Super Admin: create tenant, list, suspend, modules, impersonate, plan override
- [ ] Hire → employee sync
- [ ] Portal SSO / app launch
- [ ] MK locale on landing + apps
- [ ] Blog admin publish
- [ ] Stripe test checkout (bundle and/or per-app)

## Plan CMS / white-label / job boards (v10+)

- **Plan CMS:** Super Admin → **Plans** tab edits MKD list prices & limits (`PlatformSiteConfig`). Run DB push so `PlatformSiteConfig` exists.
- **Careers white-label:** Enterprise tenants set `customDomain` + `customCss` in Company Builder; careers injects sanitized CSS and resolves company by host.
- **Job boards:** Website post activates job + returns careers URL. LinkedIn/Indeed/Naukri need BYOK keys for live partner APIs.

## Honest limits (still true)

- Full visual rebrand (custom logos/CSS across every marketing surface) may still need a light install-time pass; set `productName` in `suite.config.json` → `NEXT_PUBLIC_PRODUCT_NAME` for name/title white-label.
- LinkedIn/Indeed/Naukri live posts need real partner API credentials; without them the API fails closed (or stubs only if `ALLOW_INTEGRATION_STUBS`).
- Stripe checkout amounts follow Stripe Price IDs — Plan CMS can store those IDs and sync seat/job/employee limits into ATS + HRMS.
- Cross-app SSO: use sidebar “Open HRMS / Open ATS”, or suite portal login. Linked orgs auto-provision the matching user on first SSO jump.
