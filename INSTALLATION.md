# DevLumiq Suite — Installation Guide

Quick reference for license holders. For the full checklist see [INSTALL_CHECKLIST.md](./INSTALL_CHECKLIST.md).

---

## Prerequisites

- **Node.js** 20+ (recommended)
- **npm** 9+
- **PostgreSQL** (recommended for production) — Neon, Supabase, or self-hosted
- Optional: SMTP, OpenAI API key, Stripe keys

---

## One-command setup (recommended)

From the repo root:

```bash
npm install
npm run setup
```

This creates `suite.config.json`, generates shared secrets, writes `.env` files for all three apps, installs dependencies, and links demo orgs.

Then start each app on a different port:

```bash
npm run dev:landing   # http://localhost:3000
npm run dev:ats       # http://localhost:3001
npm run dev:hrms      # http://localhost:3002
```

---

## Manual setup

### Landing site

```bash
cp .env.example .env.local
node setup.js
npm run dev
```

### ATS

```bash
cd ats
cp .env.example .env
npm run setup
npm run dev -- --port 3001
```

### HRMS

```bash
cd hrms
cp .env.example .env
npm run setup
npm run dev -- --port 3002
```

---

## Customer signup

Customers register once at **`{LANDING_URL}/register`**, or a Super Admin creates them from **`/super-admin` → Create organization**. Self-serve signup always starts on **FREE**. Paid plans are activated via Portal → Billing, Stripe, or Super Admin plan override.

Standalone ATS/HRMS signup is disabled by design.

See **[WORKFLOW_MK_GO_LIVE.md](./WORKFLOW_MK_GO_LIVE.md)** for commercial SaaS / MySQL / Stripe go-live steps.

---

## Demo accounts

Password for all demo accounts: **`Demo@1234`**

| App | Example email |
|-----|---------------|
| ATS | `recruiter@demo.devlumiq.com` |
| HRMS | `hradmin@demo.devlumiq.com` |

Demo workspaces are **read-only** — mutating API calls return `DEMO_READONLY`.

---

## Production deployment

See [PRODUCTION_DEPLOY.md](./PRODUCTION_DEPLOY.md) and [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md).

Deploy three separate Vercel projects (or Node hosts):

| App | Root directory |
|-----|----------------|
| Landing | `.` |
| ATS | `ats` |
| HRMS | `hrms` |

After first deploy, run `npm run prod:setup` in each app against production `DATABASE_URL`.

### Building a Codester zip

```bash
npm run release:zip
```

Never zip the working folder by hand — secrets can leak. Details: [CODESTER_RELEASE.md](./CODESTER_RELEASE.md).

---

## Chrome extension

1. Open Chrome → `chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → select `ats/chrome-extension/`
4. Set your ATS URL and API key in the extension popup

---

## Documentation index

| File | Purpose |
|------|---------|
| [README.md](./README.md) | Overview & tech stack |
| [INSTALL_CHECKLIST.md](./INSTALL_CHECKLIST.md) | Go-live checklist |
| [PLUG_AND_PLAY.md](./PLUG_AND_PLAY.md) | Suite config reference |
| [PRODUCTION_DEPLOY.md](./PRODUCTION_DEPLOY.md) | Production env vars |
| [DATABASE_SETUP.md](./DATABASE_SETUP.md) | Database options |
| [ats/Documentation.md](./ats/Documentation.md) | ATS buyer guide |
| [hrms/documentation/index.html](./hrms/documentation/index.html) | HRMS HTML docs |
| [ats/docs/API.md](./ats/docs/API.md) | ATS API reference |
| [CHANGELOG.md](./CHANGELOG.md) | What changed (buyer-facing) |
| [CODESTER_RELEASE.md](./CODESTER_RELEASE.md) | Safe zip for Codester upload |
| [LICENSE](./LICENSE) | License terms |
| [ats/CREDITS.md](./ats/CREDITS.md) | Third-party credits |
| [CREDITS.md](./CREDITS.md) | Suite credits |

---

## Support

Email: **support@devlumiq.com**
