# DevLumiq Suite — Plug & Play Setup

## One command (local dev)

From the **repo root**:

```bash
npm run setup
```

This will:

1. Create `suite.config.json` from the example (if missing)
2. Generate shared secrets in `.suite-secrets.json`
3. Write **synced** `.env` files for landing, ATS, and HRMS (same sync/SSO secrets)
4. `npm install` in all three apps
5. Run database setup + demo seed in each app
6. Link demo ATS ↔ HRMS orgs so **Hired → employee** works immediately

Then start the three apps (three terminals):

```bash
npm run dev:landing   # http://localhost:3000
npm run dev:ats       # http://localhost:3001
npm run dev:hrms      # http://localhost:3002
```

| What | URL |
|------|-----|
| Unified signup (ATS + HRMS) | http://localhost:3000/register → /portal |
| Unified login | http://localhost:3000/login |
| Platform operator setup | http://localhost:3000/setup |
| Super Admin (unified) | http://localhost:3000/super-admin |
| Blog admin | http://localhost:3000/admin/login |

---

## Production (cPanel / subdomains)

1. Copy and edit `suite.config.json`:

```json
{
  "productName": "DevLumiq Suite",
  "urls": {
    "landing": "https://devlumiq-suite.vercel.app",
    "ats": "https://devlumiq-ats-suite.vercel.app",
    "hrms": "https://devlumiq-hrms-suite.vercel.app"
  },
  "database": {
    "landing": "mysql://user:pass@localhost:3306/cpanel_landing",
    "ats": "mysql://user:pass@localhost:3306/cpanel_ats",
    "hrms": "mysql://user:pass@localhost:3306/cpanel_hrms"
  }
}
```

2. Run `npm run setup` on the server (or locally, then deploy).
3. Add **SMTP** and **Stripe** keys to each `.env` (optional for first boot).
4. Visit `/setup` on ATS and HRMS to create platform operator accounts.

---

## Macedonia defaults (built in)

- UI default language: **Македонски**
- New HRMS companies: **MKD**, country **North Macedonia**
- Billing UI list prices in **ден** (align Stripe Price IDs to match)

---

## Checklist status

| Item | Status |
|------|--------|
| MKD + North Macedonia on HRMS signup | Done |
| MKD in setup wizard | Done |
| Default locale `mk` (3 apps) | Done |
| MKD billing display | Done |
| Shared secrets auto-sync | Done (`npm run setup`) |
| Bundle registration wired | Done |
| ATS ↔ HRMS hire sync | Done (automatic via platform tenant linking) |
| SSO secrets synced | Done |
| Unified Super Admin | Done (`devlumiq-suite.vercel.app/super-admin`) |
| Single login + user table | Done (`/login` + Platform DB) |
| One-command suite setup | Done |
| Stripe / SMTP | **You configure** (optional until go-live) |

---

## Flags

```bash
npm run setup -- --no-install   # skip npm install
npm run setup -- --no-link      # skip demo org linking
```

See also: [INSTALL_CHECKLIST.md](./INSTALL_CHECKLIST.md) · [DATABASE_SETUP.md](./DATABASE_SETUP.md)
