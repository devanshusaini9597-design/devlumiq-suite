# Workflow.mk Suite — Production Readiness Checklist
_Audited & partially fixed: June 26, 2026 — v5-COMPLETE → v6 (this delivery)_

Legend: ✅ Fixed this session · 🔴 Blocker · 🟠 High priority · 🟡 Medium · ⚪ Nice-to-have

---

## ✅ FIXED THIS SESSION (verified)

| # | Item | What was wrong | What was done | Verified how |
|---|---|---|---|---|
| 1 | **Run Payroll wizard / payroll engine** | `POST /api/hrms/payroll/[id]/step` didn't exist anywhere. No code ever created a `PaySlip` outside the demo seed script. Clicking through any step in the wizard 404'd. | Built `src/lib/payroll-engine.ts` (pure, unit-testable calculation function) + `src/app/api/hrms/payroll/[id]/step/route.ts` implementing all 7 wizard steps: lock attendance → validate → compute earnings → apply deductions → **generate real payslips** → disburse → notify (emails via existing `lib/email.ts`, no-ops gracefully without SMTP). | Ran the engine standalone (no DB) against an MK example (600,000 MKD/yr) and an India example — hand-verified the math, including bracket-based income tax via the existing (previously unused) `computeTax()` helper. Output matched expected net pay to the rupee/denar. Also esbuild-syntax-checked every new/edited file. |
| 2 | **Payroll run creation was unreachable** | `POST /api/hrms/payroll` required `startDate`/`endDate`/`payDate`, but the wizard's "Start run" button only ever sends `{ name, month, year }` — every new run would 400. | Made those fields optional; auto-derives a calendar-month cycle when omitted. | Code review of both sides of the contract (frontend call site vs. route validation). |
| 3 | **North Macedonia personal income tax overcalculated** | The MK tax regime had `standardDeduction: 0`, so PIT didn't subtract the statutory monthly personal allowance — net pay was understated by roughly 1,000 MKD/month per employee. | Set `standardDeduction` to MKD 123,240/year (2025 PRO figure). | Hand-calculation cross-check: 50,000 MKD gross → net 33,427 MKD, matching independently-sourced MK payroll examples. |
| 4 | **MySQL deployment would silently corrupt JSON data** | 28 fields across the MySQL schema variant store JSON in a `String` column with no `@db.Text` — Prisma defaults `String` to `VARCHAR(191)` on MySQL, so anything past 191 characters (salary structure components, employee documents, payslip earnings/deductions — especially with the new richer payroll engine output) gets truncated and fails to parse. | Added `@db.Text` to all 28 affected fields in `schema.mysql.prisma`. | Grep-verified all 28 occurrences before/after; this is a well-documented Prisma+MySQL default behavior. |
| 5 | **Next.js had a known, patched vulnerability** | All three apps pinned `next@15.1.9`. `npm install` itself flagged it — the Dec 11 2025 advisory (DoS + source-code exposure) requires 15.1.11+ on the 15.1.x line. | Bumped to `15.1.11` in all three `package.json`, reinstalled, regenerated lockfiles. | `npm install` no longer reports a Next.js advisory; lockfiles confirmed resolving 15.1.11. |
| 6 | **Demo/seed data didn't match real output** | The seed script hardcoded a fake India payslip breakdown (flat 10% tax, no ESI, no real PF ceiling) instead of using any real engine — because none existed. | Seed script now calls the same `payroll-engine.ts` used in production, so a fresh install's demo payroll already shows correct, real numbers. | Code review + the same standalone engine test. |

> ⚠️ **You must run `npx prisma generate` and `npx prisma db push` (or `migrate dev`) in your real environment before deploying.** This sandbox can't reach `binaries.prisma.sh` to fetch the Prisma engine, so I verified the engine logic with isolated unit tests but could **not** run a full Next.js build or hit a live database here. Do a full `npm run build` on your machine/server before going live — don't skip this.

---

## 🔴 BLOCKERS — must fix before calling this "production ready"

| # | Item | Why it matters | Rough effort |
|---|---|---|---|
| 1 | **Macedonian UI wiring — HRMS** | Dictionary is 100% complete (0 missing keys vs. English), but only **21 of 67 pages** (~31%) actually call `useLocale()`/`t()`. The entire Payroll module UI (the pages I just fixed the backend for), Settings, Recruitment, Performance, and Onboarding are still hardcoded English. A Macedonian customer switching the language toggle will see most of the app still in English. | Large — 46 pages. See prioritized list below. |
| 2 | **Macedonian UI wiring — Landing site (workflow.mk)** | Only ~88 translation keys exist total (vs. 3,000+ in the apps) and only 1 of 20 pages uses them. The marketing site is effectively English-only. | Medium-large — needs a translation pass + wiring ~19 pages. |
| 3 | **Verify the payroll engine against a real database** | I built and unit-tested the calculation logic in isolation, but couldn't run it against Postgres/MySQL with real Employee/SalaryStructure/Attendance rows end-to-end (sandbox can't reach Prisma's binary host). | Small — run through one full payroll cycle in a staging environment before disbursing real money. |

---

## 🟠 HIGH PRIORITY — should fix before heavy marketing/onboarding

| # | Item | Detail |
|---|---|---|
| 4 | **CMS for landing site is blog-only** | There's a real, working Blog CMS (login + CRUD), but Pricing/Features/Docs/Sales pages are hardcoded React, not editable without a code deploy. If you told Stambol "CMS available," clarify the scope. |
| 5 | **MKD Stripe pricing not yet configured** | Code fully supports MKD (Stripe does support it as a currency). You still need to create the actual MKD-denominated Price objects in your Stripe dashboard — this is a dashboard task, not code. |
| 6 | **ATS↔HRMS sync setup is manual per company** | Works correctly, but requires manually setting `Company.atsOrgId` and ensuring the HRMS company already has a department/designation/salary structure, or the sync 422s. Worth a short setup-checklist doc for Stambol so his onboarding doesn't stall on this. |
| 7 | **No per-employee tax-regime election** | For countries with multiple regimes (e.g., India old vs. new), the engine defaults to one regime company-wide. Real payroll tools let each employee elect. Not relevant to North Macedonia (single flat regime) but matters if you sell into India. |
| 8 | **Job board posting is a stub** | Explicitly marked as not implemented (`ats/src/app/api/jobboards/post/route.ts`) — needs real LinkedIn/Indeed integration if you advertise this feature. |
| 9 | **`npm audit` findings in transitive deps** | Moderate-severity advisories in `dompurify`, `@babel/core`, `esbuild` (dev dependency). Run `npm audit fix` and re-test; the `dompurify` ones are worth prioritizing since it's used for sanitizing user-generated HTML. |

---

## 🟡 MEDIUM — improve before scaling, not blocking for v1

| # | Item | Detail |
|---|---|---|
| 10 | Salary structure builder UI only supports `PERCENTAGE` calculation type — no toggle for `FIXED` amounts, even though the engine and data model support it. |
| 11 | Bank disbursement step marks the run `DISBURSED` but doesn't generate an actual bank file (NACHA/SEPA/local format) for upload to a bank portal — currently a manual step outside the app. |
| 12 | Attendance-based proration (loss-of-pay days) isn't applied to payroll — `lock_attendance` now correctly aggregates present/leave/absent days for display, but the engine still pays full monthly CTC regardless. Add LOP proration if your customers need it. |
| 13 | Prisma client versions differ between ATS (`^6.1.0`) and HRMS (`^5.22.0`) — not breaking since they're separate apps, but worth aligning for maintenance sanity. |
| 14 | Only English and Macedonian have full dictionary parity; the other 9 languages (Arabic, Spanish, French, German, Portuguese, Hindi, Chinese, Japanese, Russian) are ~12% behind — irrelevant for this buyer, but don't market "10-language support" without finishing them. |

---

## ⚪ NICE-TO-HAVE

- Per-employee email notification preferences (opt out of payslip emails)
- Downloadable disbursement CSV/PDF from the Run Payroll wizard
- Audit log entries specifically for payroll runs (who ran/disbursed each cycle)

---

## Macedonian i18n wiring — prioritized page list (HRMS, 46 pages remaining)

**Tier 1 — do first (high-traffic, directly tied to the payroll fix):**
`payroll/process`, `payroll/structures`, `payroll/reports`, `payroll/[runId]`, `payslips`, `settings/company`, `settings/billing`

**Tier 2 — core daily-use modules:**
`employees/*`, `attendance/*`, `leave/*`, `recruitment/*` (if shared with ATS terminology)

**Tier 3 — lower-traffic admin/reporting modules:**
`performance/*`, `onboarding/*`, `offboarding/*`, `training/*`, `benefits/*`, `expenses/*`, `assets/*`, `surveys/*`, `announcements/*`, `help-tickets/*`

I can keep wiring these in focused batches (the dictionary already has the words — Tier 1's `payroll.*` namespace alone has ~98 keys ready) — say the word and I'll start with Tier 1 next.

## Macedonian i18n — landing site (19 pages)

Needs a translation pass first (current dictionary only covers nav/hero/footer), then wiring into Pricing, Features, Docs, and Sales pages.

---

## Before you tell Stambol "100%"

Honest one-line status per his original 6 questions:

1. **Super Admin Panel** — ✅ Done.
2. **ATS↔HRMS sync** — ✅ Done (manual one-time setup per company).
3. **Billing/subscription** — ✅ Done (needs MKD Price objects created in Stripe dashboard).
4. **Macedonian language** — ⚠️ Dictionary 100%, UI wiring ~31% (HRMS) / ~5% (landing). Real remaining work.
5. **MKD currency** — ✅ Code-complete, needs Stripe dashboard config.
6. **CMS for landing** — ⚠️ Blog only, not full-page CMS.
7. **Payroll** (not on his list, but the thing I fixed) — ✅ Now actually generates real payslips with correct North Macedonia statutory deductions.
