# DevLumiq Suite

A full-stack, multi-tenant Human Resource Management System built with Next.js 15, Prisma ORM, and Tailwind CSS. Designed for HR teams at small-to-mid-size organisations that need a self-hosted or cloud-deployed platform covering the complete employee lifecycle.

**Live demo:** https://devlumiq-hrms-suite.vercel.app

---

## Who It Is For

- **HR teams** at companies of 10–500 employees who need a unified platform for people operations.
- **Startups** that want a customisable, open-architecture HR system they can deploy and extend without per-seat SaaS pricing.
- **Software agencies** building HR portals for clients on a project basis.
- Organisations in **India and the APAC region** that need India-specific payroll features (CTC breakdowns, 80C / HRA / LTA / TDS tax declarations).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| UI | React 19, Tailwind CSS, Framer Motion, Lucide Icons |
| Language | TypeScript (strict mode) |
| ORM | Prisma 6 |
| Database | PostgreSQL (Neon, Supabase, Railway, or self-hosted) |
| Charts | Chart.js + react-chartjs-2 |
| Tables | TanStack Table v8 |
| Rich text | Tiptap |
| PDF | jsPDF + jspdf-autotable |
| Spreadsheets | SheetJS (`xlsx` from official CDN build) |
| Auth | Cookie-based sessions (HMAC-signed, httpOnly) + optional MFA / SSO |
| Email | Nodemailer (any SMTP provider) |

---

## Modules

| Module | Description |
|---|---|
| Employee Directory | Profiles, org chart, search, department / designation management |
| Attendance | Daily check-in / check-out records, status tracking |
| Timesheets | Weekly timesheet submission and approval workflow |
| Leave Management | Leave types, balance tracking, multi-level approvals, calendar view |
| Payroll | Salary structures, CTC breakdown, payslip generation |
| Tax Declarations | 80C, HRA, LTA, other deductions — employee self-declaration |
| Performance Reviews | Scheduled reviews, ratings, 360-degree feedback |
| Recruitment | Job requisitions, candidate pipeline, internal job postings |
| Onboarding / Offboarding | Checklists and task tracking for joiners and leavers |
| Training Programs | Training catalogue, enrolments, attendance |
| Asset Management | Asset assignment, tracking, and return |
| Expense Claims | Submission, approval, currency-aware claims |
| Benefits & Compensation | Benefit plans linked to employees |
| Company Calendar | Company events, holidays, training schedules |
| Help Desk | Internal ticketing system with priority and status tracking |
| Surveys | Pulse surveys and anonymous feedback |
| Document Templates | HR document templates with placeholders |
| Announcements | Company-wide and department-scoped announcements |
| Audit Logs | Immutable log of all significant user actions |
| Role-Based Access Control | Seven built-in roles with granular permission checks |

---

## Roles

| Role | Scope |
|---|---|
| **Super Admin** | Full platform control — company settings, user management, all data |
| **HR Admin** | People operations, org structure, policies, all employee data |
| **HR Manager** | Performance, onboarding, training, culture |
| **Payroll Admin** | Salary structures, payroll runs, tax compliance |
| **Manager** | Own team — attendance, leave approvals, timesheets, 1:1 notes |
| **Recruiter** | Recruitment pipeline — job postings, candidates, interviews |
| **Employee** | Self-service — profile, payslips, leave, tax, expense, training |

---

## Quick Start (Development)

**Prerequisites:** Node.js 20+, a PostgreSQL database (or [Neon](https://neon.tech) free tier).

```bash
# 1. Install dependencies
npm install

# 2. Copy and configure environment variables
cp .env.example .env.local
# Edit .env.local — set DATABASE_URL and SESSION_SECRET at minimum

# 3. Push the schema to your database
npx prisma db push

# 4. Seed the demo company and demo accounts
npm run db:seed

# 5. Start the development server (use 3002 when landing + ATS are also running)
npm run dev -- --port 3002
```

Open `http://localhost:3002`. Use the **Demo Login** buttons on the sign-in page to
explore each role instantly without registering.

---

## Demo Accounts

All demo accounts use password **`Demo@1234`** and belong to company slug **`devlumiq-demo`** (`isDemo: true`).

| Role | Email |
|---|---|
| Super Admin | superadmin@demo.devlumiq.com |
| HR Admin | hradmin@demo.devlumiq.com |
| HR Manager | hrmanager@demo.devlumiq.com |
| Payroll Admin | payroll@demo.devlumiq.com |
| Manager | manager@demo.devlumiq.com |
| Recruiter | recruiter@demo.devlumiq.com |
| Employee | employee@demo.devlumiq.com |

Login via **`POST /api/auth/login`** (same as real users). Seed **refuses to run** if non-demo customer data exists.

> Demo sessions are **read-only** — writes return `DEMO_READONLY` (403).

See [PRODUCTION_DEPLOY.md](../PRODUCTION_DEPLOY.md) and [INSTALLATION.md](../INSTALLATION.md) for production Postgres + Vercel setup.

---

## NPM Scripts

| Script | Description |
|---|---|
| `npm run dev` | Development server with Turbopack |
| `npm run build` | Production build |
| `npm start` | Start the production server |
| `npm run db:push` | Push schema changes to the database |
| `npm run db:seed` | Seed the demo company and accounts (empty DB only) |
| `npm run prod:setup` | Production: push schema + seed demo workspace |
| `npm run prisma:generate` | Regenerate the Prisma client |
| `npm run prisma:migrate` | Run pending Prisma migrations |
| `npm run prisma:studio` | Open Prisma Studio (database GUI) |
| `npm run verify-db` | Check database integrity |

---

## Project Structure

```
prisma/
  schema.prisma          Database schema (PostgreSQL)
  seed.ts                Demo data seed script
  migrations/            SQL migration files

src/
  app/
    api/hrms/            REST API routes (one file per resource)
    hrms/                Application pages (HRMS workspace)
    login/               Authentication pages
    signup/
    forgot-password/
  components/
    hrms/                Shared HRMS UI components and design system
    ui/                  Base UI primitives
    providers/           React context providers
  lib/
    server-auth.ts       Server-side session verification
    hrms-api.ts          Typed API client (fetch wrapper)
    hrms-permissions.ts  Role permission matrix
    email.ts             Nodemailer email templates
    rate-limit.ts        In-memory rate limiter (auth endpoints)
    prisma.ts            Prisma client singleton
  hooks/                 Custom React hooks
  middleware.ts          Route protection + demo read-only guard
```

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in the required values.
See `DEPLOYMENT.md` for a full description of each variable.

---

## Production Deployment

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for:

- Vercel deployment walkthrough
- Self-hosted Node.js / PM2 setup
- Database migration instructions
- Rate limiting upgrade (in-memory → Upstash Redis)
- SMTP / transactional email configuration
- File upload setup (Vercel Blob)
- Pre-launch security checklist

---

## Recent Changes

- **Dashboard enhancements** — role-specific widgets: RECRUITER hiring pipeline, MANAGER team capacity bar, EMPLOYEE upcoming training, PAYROLL_ADMIN compliance checklist.
- **Welcome modal** — fixed overflow/cut-off on short screens; `flex-shrink-0` headers and footers, `min-h-0` on scrollable body.
- **Landing page** — added Integrations, Security & Trust, and FAQ sections. All footer links are valid (section anchors or `mailto:`). Nav updated with FAQ entry.
- **Dashboard API** — RECRUITER role now receives `recruitmentSummary` data.

---

## Known Limitations / Next Updates

- Rate limiting uses an **in-memory store** — not shared across serverless instances. Upgrade to Upstash Redis for multi-instance production (see `DEPLOYMENT.md § Rate Limiting`).
- File uploads require **Vercel Blob** (`BLOB_READ_WRITE_TOKEN`) — without it, the upload endpoint accepts externally hosted URLs only.
- Transactional emails are **logged to the console** if `SMTP_HOST` is not configured — no emails are sent.
- The included seed data is for the **demo company only**. A fresh signup creates an empty company; the setup wizard guides the admin through initial configuration.

---

## Credits

Built with the following open-source libraries:

| Library | Use |
|---|---|
| [Next.js](https://nextjs.org) | React framework (App Router) |
| [Prisma](https://prisma.io) | ORM and migrations |
| [Tailwind CSS](https://tailwindcss.com) | Utility-first styling |
| [Framer Motion](https://www.framer.com/motion/) | Animations |
| [Lucide Icons](https://lucide.dev) | Icon set |
| [Chart.js](https://www.chartjs.org) + [react-chartjs-2](https://react-chartjs-2.js.org) | Charts |
| [TanStack Table](https://tanstack.com/table) | Data tables |
| [Tiptap](https://tiptap.dev) | Rich text editor |
| [jsPDF](https://github.com/parallax/jsPDF) + jspdf-autotable | PDF generation |
| [SWR](https://swr.vercel.app) | Client-side data fetching |
| [Nodemailer](https://nodemailer.com) | Transactional email |

---

## License

See [LICENSE](LICENSE) for licensing terms.
