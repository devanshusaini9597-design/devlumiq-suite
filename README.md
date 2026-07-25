# DevLumiq Suite

**DevLumiq Suite** is a unified HR technology platform sold as one bundle:

- **Landing** — Marketing site, unified signup at `/register`, super-admin command center, and customer portal
- **ATS (Applicant Tracking System)** — Recruitment and hiring with AI features, Kanban pipeline, interview scheduling, email automation, and a Chrome extension for LinkedIn import
- **HRMS (Human Resource Management System)** — Employee management with attendance, payroll, leaves, performance reviews, training, expenses, and onboarding/offboarding workflows

**Customers sign up once** on the landing site. That provisions linked ATS + HRMS tenants with unified login, super-admin visibility, and hire sync. Standalone ATS/HRMS signup is disabled by design.

**Billing:** ATS and HRMS use separate Stripe subscriptions today — document as two subscriptions unless you wire unified billing later.

---

## Project Structure

```
devlumiq-suite/
├── ats/              # Applicant Tracking System (Next.js + Prisma + PostgreSQL)
│   ├── chrome-extension/   # Chrome extension for LinkedIn candidate import
│   ├── prisma/             # Database schema, migrations & seed data
│   ├── src/                # Application source code
│   ├── tests/              # Unit & integration tests
│   ├── setup.js            # One-command setup script
│   └── .env.example        # Environment variable template
├── hrms/             # HR Management System (Next.js + Prisma + PostgreSQL)
│   ├── prisma/             # Database schema, migrations & seed data
│   ├── src/                # Application source code
│   ├── e2e/                # End-to-end tests (Playwright)
│   └── .env.example        # Environment variable template
├── src/              # Landing page (Next.js)
│   └── app/
│       ├── page.tsx        # Main landing page
│       ├── layout.tsx      # Root layout
│       └── globals.css     # Global styles
├── package.json      # Landing page dependencies
└── README.md         # This file
```

---

## Quick Start

### Prerequisites

- **Node.js** 20+ (recommended; required for current Next.js / sanitizer stack)
- **npm** 9+
- **PostgreSQL** database (can use Neon, Supabase, or self-hosted)

### Unified setup (recommended for buyers)

From the repo root:

```bash
npm install
npm run setup          # links ATS + HRMS, seeds demo orgs, sets platform URLs
```

Then run all three apps (different ports):

```bash
npm run dev:landing   # http://localhost:3000
npm run dev:ats       # http://localhost:3001
npm run dev:hrms      # http://localhost:3002
```

**Customer signup:** `{LANDING_URL}/register` — never direct ATS/HRMS `/signup`.

### 1. Landing Page (alone)

```bash
cd devlumiq-suite
npm install
npm run dev:landing
```

Opens at [http://localhost:3000](http://localhost:3000)

### 2. ATS (Applicant Tracking System)

```bash
cd devlumiq-suite/ats
npm install
cp .env.example .env          # Fill in your DATABASE_URL and other values
npx prisma generate
npx prisma db push
npm run seed                   # ATS demo data (empty DB only)
npm run dev -- --port 3001
```

Or use the one-command setup:

```bash
cd devlumiq-suite/ats
npm run setup                  # Installs, generates Prisma client, pushes schema & seeds
npm run dev -- --port 3001
```

Opens at [http://localhost:3001](http://localhost:3001)

### 3. HRMS (Human Resource Management System)

```bash
cd devlumiq-suite/hrms
npm install
cp .env.example .env          # Fill in your DATABASE_URL and other values
npx prisma generate
npx prisma db push
npm run db:seed                # Load demo data (optional)
npm run dev -- --port 3002
```

Opens at [http://localhost:3002](http://localhost:3002)

> Always use different ports when running Landing + ATS + HRMS together (`3000` / `3001` / `3002`).

---

## Environment Variables

Each application has its own `.env.example` file with all required and optional variables documented. Copy it to `.env` (or `.env.local` for the landing app) and fill in the values:

- **Landing** → `.env.example` (root) → `.env` / `.env.local`
- **ATS** → `ats/.env.example`
- **HRMS** → `hrms/.env.example`

Key variables include `DATABASE_URL`, `JWT_SECRET` / `SESSION_SECRET`, `OPENAI_API_KEY` (optional for AI features), and SMTP settings for email. Never commit real `.env` files — ship only `.env.example`.

---

## Deployment

Each application deploys independently on Vercel (recommended), Netlify, or any Node.js host.

### Vercel (production)

| Vercel project | Root directory |
|----------------|----------------|
| Landing | `.` (repo root) |
| ATS | `ats` |
| HRMS | `hrms` |

1. Create separate PostgreSQL databases for ATS and HRMS (e.g. Neon or Supabase).
2. Copy each app's `.env.example` into the Vercel dashboard environment variables.
3. Set `NEXT_PUBLIC_PRODUCT_NAME=DevLumiq Suite` on ATS and HRMS.
4. After first deploy, run `npm run prod:setup` in `ats/` and `hrms/` against each production `DATABASE_URL` to seed demo data.

Each application can also be deployed on Netlify or self-hosted **Node.js 20+**.

### Codester / source zip

Always build the buyer zip with:

```bash
npm run release:zip
```

Do not zip the folder manually — that can include secret `.env` files. See [CODESTER_RELEASE.md](./CODESTER_RELEASE.md).

---

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Runtime | React 19 |
| Styling | Tailwind CSS 3 |
| Database | PostgreSQL via Prisma ORM |
| Auth | Custom JWT (bcryptjs + jsonwebtoken) |
| UI Components | Custom-built + Lucide Icons |
| Tables | TanStack React Table |
| Rich Text | Tiptap Editor |
| Calendar | FullCalendar |
| Charts | Chart.js + react-chartjs-2 |
| Drag & Drop | dnd-kit |
| Animation | Framer Motion |
| State | Zustand |
| PDF Export | jsPDF + jspdf-autotable |
| Excel Export | SheetJS (xlsx via official CDN) |
| Email | Nodemailer |
| Testing | Vitest + Playwright |

---

## Key Features

### ATS
- Kanban drag-and-drop candidate pipeline
- AI resume parsing & candidate ranking (works with or without OpenAI key)
- Interview scheduling with calendar integration
- Email sequences & templates
- Chrome extension for LinkedIn profile import
- Careers portal with public job listings
- Multi-tenant architecture (company-level data isolation)
- Role-based access control (RBAC)
- 10-language i18n in ATS/HRMS (landing site: EN + MK)
- Analytics dashboards with PDF/Excel export
- MFA (TOTP) + optional org MFA policy
- SSO (OIDC / SAML) when you configure an IdP
- BYOK integrations (Checkr, DocuSign, job boards, etc.) — live only with your keys

### HRMS
- Employee directory & org chart
- Attendance tracking & shift management
- Leave management with multi-level approvals
- Payroll with CTC breakdown & tax declarations
- Performance reviews & 360-degree feedback
- Onboarding & offboarding checklists
- Training programs & certificates
- Expense claims & benefit management
- Asset management & help desk
- Company calendar & announcements

---

## License

This is a premium product. See [LICENSE](./LICENSE) and individual `LICENSE` files in `ats/` and `hrms/` directories for terms.

## Documentation

- **[INSTALLATION.md](./INSTALLATION.md)** — Quick start for buyers
- **[INSTALL_CHECKLIST.md](./INSTALL_CHECKLIST.md)** — Go-live checklist
- **[PRODUCTION_DEPLOY.md](./PRODUCTION_DEPLOY.md)** — Production environment reference
- **[CREDITS.md](./CREDITS.md)** — Third-party libraries
- **[CHANGELOG.md](./CHANGELOG.md)** — Release history (start here after each update)
- **[CODESTER_RELEASE.md](./CODESTER_RELEASE.md)** — How to build a safe buyer zip
