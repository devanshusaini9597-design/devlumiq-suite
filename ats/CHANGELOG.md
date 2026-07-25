# Changelog

All notable changes to DevLumiq Suite ATS are documented here.

---

## [2.1.0] — 2026-07-24

Schema foundation for **standalone ATS v2.2 recruiting features**, merged into the suite without removing HRMS / platform / enterprise wiring.

### Added (schema — additive, safe for existing data)

- Take-home assessments: `accessToken`, review/reminder fields, `ProctoringSession`
- Multi-channel messaging: `MessageChannel` enum + SMS/WhatsApp fields on `Message` / sequence steps / email templates
- Skills taxonomy: `Skill`, `CandidateSkill`, `JobSkill`
- Talent pools: `TalentPool`, `TalentPoolMember` + candidate consent fields
- DEI: `CandidateSelfId`, `DiversityMetric`, `OrgDeiSettings`
- Interview AI notes: `InterviewTranscript` + recording/meeting-bot fields on `InterviewEvent`
- PWA: `PushSubscription`
- Careers chatbot FAQ override: `Company.careersFaq`
- Messaging consent fields on `Candidate` (SMS / WhatsApp / talent-pool)

### Added (Phase 2a — skills + CSV)

- APIs: `/api/skills`, `/api/skills/import`, `/api/skills/match`, candidate/job skills routes, `/api/candidates/bulk-import`
- Libs: `skills.ts`, `skills-catalog.ts`, `csv-import.ts` + bundled `data/onet-skills.json`
- UI: `/dashboard/skills`, Import CSV on Candidates, SkillEditor / JobSkillEditor / SkillMatchBadge components
- Unit tests for skill match scoring and CSV parsing

### Added (Phase 2b — talent pools)

- APIs: `/api/talent-pools` (+ members, consent, add-on-reject, suggest, seed-demo, email campaign)
- UI: `/dashboard/talent-pools` + Kanban reject → “keep warm” modal (GDPR consent)
- Demo seed pools on first visit; job-match suggestions from pool members
- Email warm campaigns via SMTP; SMS campaigns deferred until Twilio messaging lands (503)

### Added (Phase 2c — take-home assessments)

- Public take links at `/assess/[token]` with autosave, timer, optional proctoring
- Assign flow issues `accessToken`, emails invite, returns copyable take URL
- APIs: take/answer/submit/run/proctoring-event/integrity-report + recruiter assignment detail
- Judge0 / local code-runner (`ASSESSMENT_CODE_RUNNER` off by default)
- Cron `/api/cron/retention` expires overdue assignments + sends reminder emails
- Dashboard: copy take link, assignment detail grading, integrity report modals

### Added (Phase 2d — SMS / multi-channel messaging)

- Lib: `messaging.ts` (Twilio SMS + WhatsApp Cloud), `webhook-auth.ts`, `short-templates.ts`
- APIs: `/api/messages/sms/send`, `/sms/bulk`, `/whatsapp/send`; consent + phone verify on candidates
- Webhooks: `/api/webhooks/twilio`, `/api/webhooks/whatsapp` (signature-checked in production)
- Inbox UI: channel reply (Email / SMS / WhatsApp) + `ChannelMessageComposer` with TCPA opt-in
- Talent-pool SMS campaigns unlocked when Twilio env is set (requires `smsOptIn`)
- WhatsApp prefers suite org BYOK (`Settings → Integrations`) then env fallback
- Keeps existing `/api/whatsapp/send` template path and `integrations/whatsapp.ts`

### Added (Phase 2e — DEI / blind screening)

- Lib: `blind-screening.ts` (mask PII for non-admin roles when org toggle is on)
- APIs: `/api/dei/settings`, `/api/dei/metrics` (+ OFCCP/EEO CSV export), public `/api/dei/self-id`
- UI: `/dashboard/dei` (compliance-gated) + careers apply voluntary self-ID form
- Blind mode wired into candidates list/detail/search and applications (kanban) payloads
- Self-ID stored in `CandidateSelfId` only — never joined into scoring/ranking

### Added (Phase 2f — careers chatbot)

- Public assistant API `/api/careers/chatbot` (FAQ + job suggest + optional org AI + recruiter handoff)
- Floating widget on `/careers` + embeddable iframe (`/embed/careers-chatbot` + `/careers-chatbot.js`)
- Settings → Workspace: FAQ editor + copyable embed snippet (`data-company` slug)
- Company `careersFaq` sanitized on PATCH; embed routes allow `frame-ancestors *`
- Guided apply flow inside chat posts to existing `/api/careers/apply`

### Added (Phase 2g — interview transcripts / Recall)

- Libs: `meeting-bot.ts` (Recall BYOK), `transcript-retention.ts`
- APIs: `/api/interviews/[id]/transcript`, `/meeting-bot`, `/ai-summary`
- Webhook: `/api/webhooks/recall` (bot.done / transcript.data; secret-gated in prod)
- UI: `InterviewTranscriptPanel` on calendar interview events (consent, paste/save, bot, AI notes)
- Cron retention now also purges expired transcripts (`transcriptRetentionDays`, default 90)
- AI summary uses org BYOK OpenAI when available; never auto-submits scorecards

### Added (Phase 2h — PWA / web-push)

- `public/sw.js` + `manifest.webmanifest`; root layout registers SW via `PwaRegister`
- Lib: `push.ts` / `push-client.ts`; API `/api/push/subscribe`
- Settings → Notifications: opt-in `PushNotificationSettings` (no auto-prompt)
- Fan-out on new careers/candidate applications + interview reminders in cron (no-op without VAPID)
- Env: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`

### Preserved (suite-only — do not remove)

- HRMS hire sync (`hrms-sync` on stage → `HIRED`)
- Cross-app SSO, platform provisioning, MFA, SCIM, `SsoProvider`, `TenantModule`, `BlogPost`
- Multi-DB schemas (`schema.mysql.prisma` / `schema.sqlite.prisma`) via `npm run schema:sync-variants`

### Dependencies

- `exceljs` (CSV/spreadsheet import)
- `web-push` (PWA push — APIs next)
- Next.js remains **15.5.21** (not downgraded to standalone’s older pin)

### Buyer note

Run `npx prisma generate` then `npx prisma db push` (or migrate) after upgrade. Standalone recruiting feature parity packs (skills → PWA) are complete for suite ATS 2.1.

---

## [2.0.2] — 2026-07-23

Part of **suite v1.1.0**. Same security/packaging work described in the root [CHANGELOG.md](../CHANGELOG.md).

### For buyers (plain English)

- Apps no longer use hidden fallback secrets if env vars are missing — they fail loudly instead.
- MFA backup-code hashing requires a real `JWT_SECRET`.
- Content Security Policy uses script **nonces** (stronger XSS defense for marketing/blog pages).
- Nodemailer and DOMPurify upgraded; blog HTML sanitization uses current libraries.
- Next.js pinned to **15.5.21**.
- Build the Codester zip from the **repo root** with `npm run release:zip` so secrets never ship.

### Technical

- Fail-closed secret helpers in `totp.ts` (and suite HRMS OAuth state signing)
- `serverExternalPackages` for `isomorphic-dompurify` / `jsdom` (Vercel build stability)
- `EmailSequence.organizationId` added for tenant-scoped email sequences
- Env validation skips file-storage checks during `next build` (`NEXT_PHASE`)

---

## v1 vs v2 — What's New

### v1 (Original Product)

v1 included everything you need to run recruitment operations:

**Marketing Website**
- Homepage, Features, Pricing, About, Contact, FAQ, Careers portal
- 10 language support (EN, ES, AR, FR, DE, PT, HI, ZH, JA, RU)
- SEO-ready with sitemap, robots.txt, Open Graph

**Dashboard**
- Live stats, candidate CRUD, Kanban pipeline, Jobs management
- Calendar, Analytics & Reports, Inbox & Messages
- Settings, Background Checks, Referrals, Assessments, E-Signature pages

**Premium Tools**
- Smart Search, Email Studio, Interview Scoring, Offer Letters
- Team Comments with @mentions, Resume Parser
- Job Board stubs, WhatsApp Messaging

**Tech Stack**
- Next.js 15, React 19, TypeScript, Prisma ORM, PostgreSQL
- JWT auth with bcrypt, 5 user roles
- 100+ API routes, Framer Motion, Tailwind CSS

---

### v2 (Upgraded Product)

v2 adds enterprise-grade security, multi-tenancy, and optional AI on top of everything in v1.

**Security Hardening**
- CSRF protection with origin validation
- Redis-backed rate limiting (falls back to memory)
- API key hashing for secure storage
- Session token versioning with `UserSession` table for instant invalidation
- Email verification, password reset, and invite token flows
- Security headers: CSP, HSTS, X-Frame-Options, X-Content-Type-Options

**RBAC (Role-Based Access Control)**
- 5 roles: ADMIN, RECRUITER, HIRING_MANAGER, INTERVIEWER, VIEWER
- 30+ granular permissions enforced on 44+ API routes
- Permission guards via `withPermission()` middleware

**Multi-Tenancy**
- `organizationId` added to User, Candidate, Job, and 8+ models
- Organization-scoped queries throughout the API
- Data isolation between companies

**AI Integration (Optional — works with AND without API key)**
- AI Resume Parsing (fallback: regex extraction)
- AI Candidate Ranking (fallback: skill-match scoring)
- AI Candidate Screening (fallback: rule-based verdict)
- AI Job Description Generator (fallback: structured template)
- AI Email Drafting (fallback: pre-built templates)

**Integrations**
- Checkr background checks with HMAC webhook verification
- Zapier webhook triggers
- Chrome Extension token auth for LinkedIn import
- WhatsApp Business API messaging
- DocuSign stub workflow (SDK integration required for live signing)
- Job board posting stub (DB records, board APIs not connected)

**Infrastructure**
- S3 / Cloudflare R2 file storage with local fallback
- GitHub Actions CI/CD pipeline
- Complete API reference (`docs/API.md`)

**Marketing Fixes**
- Removed false AI claims ("AI screening" → "Smart screening")
- Removed false `connected: true` on unimplemented integrations
- Removed hardcoded sample data from all API routes

---

## Upgrade from v1 to v2

### Your Data Is Safe

**The upgrade script NEVER deletes data.** It only creates missing tables and backfills new fields. All your existing candidates, jobs, applications, users, and settings are preserved.

### One-Command Upgrade

```bash
# 1. Back up your database first (always)
# 2. Run the upgrade helper
node scripts/upgrade-v1-to-v2.js
```

This script does everything automatically:
1. Generates the Prisma client with new v2 models
2. Runs `prisma migrate deploy` to safely create missing tables
3. Runs `prisma db push` to sync remaining schema changes
4. Creates a default Company
5. Backfills `organizationId` on all existing Users, Candidates, and Jobs
6. Creates a FREE subscription for your company
7. Marks all existing users as email-verified

### After Upgrade

- **All your data is still there.** Candidates, jobs, applications, messages — everything.
- **Users must reset passwords.** Existing v1 users need to click "Forgot Password" once to set a new password before logging in.
- **Do NOT run `npm run seed`.** The seed script detects real data and refuses to run to protect your data.
- Log in as admin and review company settings at `/dashboard/settings`.

### Manual Upgrade (if you prefer)

1. Back up your database.
2. Run `npx prisma db push` to sync new tables and columns.
3. Run `npx prisma migrate deploy` to record migration history.
4. Create a Company in the database.
5. Assign `organizationId` to existing users, candidates, and jobs.
6. Create a FREE subscription for the company.
7. Do NOT run `npm run seed` — it will refuse because real data exists.

---

## [2.0.1] — 2026-05-20

### Migration & Upgrade Safety

**Comprehensive Migration**
- Added `prisma/migrations/20260520000000_v2_schema_complete` — creates ALL v2 tables with `IF NOT EXISTS`
- Covers 49 tables: Company, Subscription, CandidatePortalUser, ScorecardTemplate, AssessmentTemplate, Webhook, CalendarIntegration, EmailSequence, PipelineMetric, and 40+ more
- Every `CREATE TABLE`, `CREATE INDEX`, and `ALTER TABLE ADD FOREIGN KEY` uses `IF NOT EXISTS` guards
- Combined with `db push`, migrations now cover both fresh DBs and v1 upgrades safely

**Seed Script Guard**
- `prisma/seed.js` detects real data before any destructive operations
- Refuses to run if non-demo users exist OR candidate/job counts exceed demo thresholds
- Prevents accidental data loss for existing buyers

**Upgrade Helper Script**
- Added `scripts/upgrade-v1-to-v2.js` — one-command safe upgrade
- Runs `generate` → `migrate deploy` → `db push` → backfills all `organizationId` fields
- Auto-creates default Company + FREE subscription
- Marks all existing users as email-verified
- **Never deletes data**

---

## [2.0.0] — 2026-05-19

### Major Release — v1 to v2 Upgrade

See "v1 vs v2" and "Upgrade from v1 to v2" sections above for full details.

---

## [1.1.0] — 2026-05-14

### Audit & Hardening Release

**Security**
- Removed `unsafe-eval` from Content Security Policy
- Added origin-based CSRF protection utility (`src/lib/csrf.ts`)
- Redis-backed rate limiting with automatic in-memory fallback (`src/lib/rate-limit.ts`)

**Integrations**
- DocuSign clearly labeled as stub with integration instructions
- Job board posting labeled as stub (DB records only, no live board APIs)
- LinkedIn import labeled as passthrough mapper (no AI processing)
- Google Calendar labeled as local-only (no external sync)
- Slack and Outlook marked as "Coming Soon" on marketing pages

**Infrastructure**
- S3 / Cloudflare R2 file storage utility with local fallback (`src/lib/file-storage.ts`)
- GitHub Actions CI/CD pipeline (lint, type check, build, test)
- API reference documentation (`docs/API.md`)

**Marketing**
- Fixed testimonial "AI screening" → "smart screening"
- Fixed false `connected: true` on Slack, Outlook, and other unimplemented integrations

**Documentation**
- README: Added Integration Status table, security & file storage notes
- Documentation.md: Added AI Features, File Storage, Integrations, Security sections
- CREDITS.md: Added all missing dependency attributions
- API.md: Complete endpoint reference with permissions and error codes

**Testing**
- Added rate limiter unit tests
- Added CSRF protection unit tests
- Added file storage unit tests

---

## [1.0.0] — 2026-04-13

### Initial Release

**Marketing Website**
- Homepage with hero, feature bento grid, testimonials, pricing preview, and CTA sections
- Features page with categorized feature cards and comparison table
- Pricing page with three plans, FAQ, and annual/monthly toggle
- About page with company story, values, and team timeline
- Careers portal with job listings, search, filters, benefits section, and application form
- Contact page with form, topics dropdown, and sidebar links
- FAQ page with categorized questions and search
- Enterprise, Integrations, AI Automation, Customers, Security pages
- Privacy Policy and Terms of Service pages
- Announcement bar, cookie consent, mega-menu navigation, responsive mobile menu
- 10 locale support (EN, ES, AR, FR, DE, PT, HI, ZH, JA, RU)

**Dashboard**
- Overview with live stats (candidates, jobs, pipeline), recent activity, upcoming interviews
- Candidates — full CRUD, table with filters, pagination, export to PDF/Excel
- Kanban pipeline — drag-and-drop board, stage changes persist to database
- Jobs — create, edit, manage postings
- Calendar — FullCalendar integration, interview events from database
- Analytics — charts (pipeline funnel, source breakdown, hire rate)
- Reports — PDF export
- Inbox & Messages — threads and messages with API backend
- Settings — profile, notifications, branding preferences
- Background Checks, Referrals, Assessments, E-Signature pages

**Premium Tools**
- Smart Search — Advanced candidate search with 5+ filters
- Email Studio — templates with variable substitution and instant send
- Interview Scoring — 5-criteria star rating system
- Offer Letter Generator — one-click professional offer creation
- Team Collaboration — candidate comments with @mentions
- Resume Parser — Rule-based PDF/DOCX text extraction for skills, experience, education, and contact info
- Job Board Integrations — post to LinkedIn, Indeed, Glassdoor
- WhatsApp Messaging — candidate communication via WhatsApp

**Technical**
- Next.js 15 App Router, React 19, TypeScript
- Prisma ORM with PostgreSQL (default)
- JWT-based authentication with bcrypt, token versioning, and session invalidation
- REST API with 100+ route handlers across 37 endpoint directories
- Framer Motion animations throughout
- Fully responsive — mobile, tablet, desktop
- SEO: metadata, Open Graph, Twitter cards, sitemap.xml, robots.txt
- Accessibility: skip-to-main, semantic landmarks, 44px touch targets, reduced-motion support
