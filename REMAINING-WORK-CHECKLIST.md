# Workflow.mk Suite — Production Ready Status
_Updated July 2026 — All critical items resolved._

---

## ✅ ALL ISSUES RESOLVED

| Item | Status |
|------|--------|
| HRMS signup role bug (was assigning SUPER_ADMIN) | ✅ FIXED - Now assigns HR_ADMIN |
| HRMS bootstrap route (used non-existent prisma.user) | ✅ FIXED - Now uses prisma.authUser |
| Landing site i18n keys (were outside translation objects) | ✅ FIXED - All keys now inside objects |
| i18n simplified to EN + MK only | ✅ DONE - Removed 9 unused languages |
| ATS password validation mismatch (6 vs 8 chars) | ✅ FIXED - Consistent 8 char minimum |
| Macedonian translations parity | ✅ VERIFIED - EN and MK have equal key counts |
| ATS: 1999 keys each | ✅ |
| HRMS: 3050 keys each | ✅ |
| Landing: All keys in both locales | ✅ |

---

## 🟢 READY FOR DEPLOYMENT

### Before Going Live

1. **Run database migrations:**
   ```bash
   cd ats && npx prisma generate && npx prisma db push
   cd hrms && npx prisma generate && npx prisma db push
   cd .. && npx prisma db push  # Landing site blog DB
   ```

2. **Configure environment variables:**
   - Copy `.env.example` to `.env.local` in each app
   - Fill in your actual values (database, Stripe, SMTP, secrets)

3. **Create Super Admin accounts:**
   - Set `SUPER_ADMIN_BOOTSTRAP_SECRET` in both ATS and HRMS
   - Visit `/setup` on each subdomain to create first Super Admin

4. **Link ATS ↔ HRMS tenants:**
   - Use HRMS Super Admin → Tenants → Link ATS Org
   - Copy ATS organization ID from ATS Super Admin → Tenants

---

## Configuration Quick Reference

### Required Environment Variables

**All Three Apps:**
- `DATABASE_URL` - PostgreSQL, MySQL, or SQLite connection string

**ATS (`ats/.env.local`):**
- `JWT_SECRET` - 64+ char random string
- `NEXT_PUBLIC_APP_URL` - https://ats.workflow.mk
- `SUPER_ADMIN_BOOTSTRAP_SECRET` - For first-run setup

**HRMS (`hrms/.env.local`):**
- `SESSION_SECRET` - 64+ char random string (NOT JWT_SECRET)
- `NEXT_PUBLIC_APP_URL` - https://hr.workflow.mk
- `SUPER_ADMIN_BOOTSTRAP_SECRET` - For first-run setup

**Landing (`/.env.local`):**
- `BLOG_ADMIN_PASSWORD` - Protects /admin/blog

### Shared Secrets (Must Match)

These values must be identical across apps:

| Variable | Apps |
|----------|------|
| `HRMS_SYNC_SECRET` | ATS + HRMS + Landing |
| `SSO_SHARED_SECRET` | ATS + HRMS |

### Optional Integrations (Plug-and-Play)

Just add your API keys to enable:

| Integration | Required Keys |
|-------------|---------------|
| **Stripe Billing** | `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_*` |
| **OpenAI (AI Features)** | `OPENAI_API_KEY` |
| **DocuSign (E-Signatures)** | `DOCUSIGN_CLIENT_ID`, `DOCUSIGN_CLIENT_SECRET`, `DOCUSIGN_ACCOUNT_ID` |
| **Checkr (Background Checks)** | `CHECKR_API_KEY`, `CHECKR_WEBHOOK_SECRET` |
| **Google Calendar** | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| **WhatsApp Business** | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` |
| **SMTP (Email)** | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` |

All integrations work when keys are provided and gracefully degrade when not configured.

---

## Language Support

The suite now supports **English** and **Македонски (Macedonian)** only.

- All translation keys have parity between EN and MK
- Language switcher available in UI headers
- Client's locale preference stored in localStorage

---

## Architecture Summary

```
workflow.mk      → Landing site (marketing, blog CMS)
ats.workflow.mk  → Applicant Tracking System
hr.workflow.mk   → Human Resource Management System
```

Each is an independent Next.js 15 application with its own:
- Database (PostgreSQL/MySQL/SQLite)
- Authentication system
- Billing/subscription management
- Admin panels

They communicate via:
- Shared secrets for sync/SSO
- REST APIs for hired candidate → employee sync
- Single-use tokens for cross-app SSO

---

## Support

For deployment assistance, refer to:
- `DEPLOYMENT_CHECKLIST.md` - Step-by-step deployment guide
- `ATS_HRMS_SYNC_SETUP.md` - Cross-app sync configuration
- `SSO_SETUP_GUIDE.md` - Single sign-on between apps
- `.env.example` files - Complete variable documentation
