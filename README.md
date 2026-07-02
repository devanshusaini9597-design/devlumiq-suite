# Workflow.mk Suite

**Workflow.mk Suite** is a full-stack HR technology platform that includes two production-ready applications and a unified landing page:

- **ATS (Applicant Tracking System)** — Recruitment and hiring platform with AI features, Kanban pipeline, interview scheduling, email automation, and a Chrome extension for LinkedIn import
- **HRMS (Human Resource Management System)** — Employee management with attendance, payroll, leaves, performance reviews, training, expenses, and onboarding/offboarding workflows
- **Landing Page** — Marketing site showcasing both applications

Each application is fully independent with its own database, authentication, and deployment.

---

## Project Structure

```
workflow-suite/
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

- **Node.js** 18+
- **npm** 9+
- **PostgreSQL** database (can use Neon, Supabase, or self-hosted)

### 1. Landing Page

```bash
cd workflow-suite
npm install
npm run dev
```

Opens at [http://localhost:3000](http://localhost:3000)

### 2. ATS (Applicant Tracking System)

```bash
cd workflow-suite/ats
npm install
cp .env.example .env          # Fill in your DATABASE_URL and other values
npx prisma generate
npx prisma db push
npm run seed                   # Load demo data (optional)
npm run dev
```

Or use the one-command setup:

```bash
cd workflow-suite/ats
npm run setup                  # Installs, generates Prisma client, pushes schema & seeds
```

Opens at [http://localhost:3000](http://localhost:3000) (or the port shown in terminal)

### 3. HRMS (Human Resource Management System)

```bash
cd workflow-suite/hrms
npm install
cp .env.example .env          # Fill in your DATABASE_URL and other values
npx prisma generate
npx prisma db push
npm run db:seed                # Load demo data (optional)
npm run dev
```

Opens at [http://localhost:3000](http://localhost:3000) (or the port shown in terminal)

> **Note:** When running multiple apps locally, start each on a different port using `npm run dev -- --port 3001` etc.

---

## Environment Variables

Each application has its own `.env.example` file with all required and optional variables documented. Copy it to `.env` and fill in the values:

- **ATS** → `ats/.env.example`
- **HRMS** → `hrms/.env.example`
- **Landing Page** → `.env.local` in root (if needed)

Key variables include `DATABASE_URL`, `JWT_SECRET`, `OPENAI_API_KEY` (optional for AI features), and SMTP settings for email.

---

## Deployment

Each application can be deployed independently on Vercel, Netlify, or any Node.js hosting provider.

### Vercel

1. **ATS** — Set root directory to `ats`. Has its own `vercel.json`.
2. **HRMS** — Set root directory to `hrms`. Has its own `vercel.json`.
3. **Landing Page** — Deploy from the root directory.

Set environment variables in the Vercel dashboard for each project.

### Netlify

Each app includes a `netlify.toml` configuration file.

### Self-Hosted

Any server running Node.js 18+ can host these apps. Build with `npm run build`, then start with `npm run start`.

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
| Excel Export | SheetJS (xlsx) |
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
- 10-language i18n support
- Analytics dashboards with PDF/Excel export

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

This is a premium product. See individual `LICENSE` files in `ats/` and `hrms/` directories for terms.
