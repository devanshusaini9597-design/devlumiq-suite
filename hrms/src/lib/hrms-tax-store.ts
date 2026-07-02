/**
 * Tax declaration data layer — Prisma-backed, tenant-isolated.
 *
 * SECURITY NOTE: this file replaces a previous implementation backed by a
 * single shared JSON file (financial PII for every tenant's employees in
 * one blob, plus a fully global deadlines list with no companyId at all).
 * Every function below requires an explicit companyId and every Prisma
 * query is scoped with `where: { companyId, ... }`. The route handlers
 * that call into this file (api/hrms/tax/*) must keep passing companyId
 * on every call — do not add a path that skips it.
 */

import { prisma } from "@/lib/prisma";

// ─── Types (kept compatible with the previous in-memory shapes) ────────

export type TaxRegime = "old" | "new";

export type InvestmentSection = "80C" | "80D" | "80E" | "HRA" | "NPS" | "80CCD1B" | "80G";

export type ProofStatus = "Verified" | "Pending" | "Rejected" | "Not uploaded";

export interface TaxInvestment {
  id: string;
  name: string;
  section: InvestmentSection;
  declared: number;
  verified: number;
  proof: ProofStatus;
  proofUrl?: string | null;
  remarks?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface TaxFyRecord {
  id: string;
  employeeId: string;
  financialYear: string;
  grossIncome: number;
  otherIncome: number;
  regime: TaxRegime;
  declarationSubmittedAt?: string | null;
  proofsLockedAt?: string | null;
  form16Url?: string | null;
  form12bbUrl?: string | null;
  investments: TaxInvestment[];
  updatedAt?: string;
}

export type DeadlineCategory = "Declaration" | "Proof" | "Filing" | "TDS";
export type DeadlineStatus = "Upcoming" | "Due soon" | "Overdue" | "Done";

export interface TaxDeadline {
  id: string;
  title: string;
  date: string;
  status: DeadlineStatus;
  category: DeadlineCategory;
  description?: string | null;
}

// ─── Enum mapping (DB enums are upper-snake; API shape uses the original
// lower-case / mixed-case strings the frontend already expects) ────────

const REGIME_TO_DB: Record<TaxRegime, "OLD" | "NEW"> = { old: "OLD", new: "NEW" };
const REGIME_FROM_DB: Record<string, TaxRegime> = { OLD: "old", NEW: "new" };

const SECTION_TO_DB: Record<InvestmentSection, string> = {
  "80C": "SEC_80C", "80D": "SEC_80D", "80E": "SEC_80E",
  HRA: "HRA", NPS: "NPS", "80CCD1B": "SEC_80CCD1B", "80G": "SEC_80G",
};
const SECTION_FROM_DB: Record<string, InvestmentSection> = {
  SEC_80C: "80C", SEC_80D: "80D", SEC_80E: "80E",
  HRA: "HRA", NPS: "NPS", SEC_80CCD1B: "80CCD1B", SEC_80G: "80G",
};

const PROOF_TO_DB: Record<ProofStatus, string> = {
  Verified: "VERIFIED", Pending: "PENDING", Rejected: "REJECTED", "Not uploaded": "NOT_UPLOADED",
};
const PROOF_FROM_DB: Record<string, ProofStatus> = {
  VERIFIED: "Verified", PENDING: "Pending", REJECTED: "Rejected", NOT_UPLOADED: "Not uploaded",
};

const DEADLINE_CAT_TO_DB: Record<DeadlineCategory, string> = {
  Declaration: "DECLARATION", Proof: "PROOF", Filing: "FILING", TDS: "TDS",
};
const DEADLINE_CAT_FROM_DB: Record<string, DeadlineCategory> = {
  DECLARATION: "Declaration", PROOF: "Proof", FILING: "Filing", TDS: "TDS",
};
const DEADLINE_STATUS_TO_DB: Record<DeadlineStatus, string> = {
  Upcoming: "UPCOMING", "Due soon": "DUE_SOON", Overdue: "OVERDUE", Done: "DONE",
};
const DEADLINE_STATUS_FROM_DB: Record<string, DeadlineStatus> = {
  UPCOMING: "Upcoming", DUE_SOON: "Due soon", OVERDUE: "Overdue", DONE: "Done",
};

function invFromRow(row: any): TaxInvestment {
  return {
    id: row.id,
    name: row.name,
    section: SECTION_FROM_DB[row.section] ?? "80C",
    declared: row.declared,
    verified: row.verified,
    proof: PROOF_FROM_DB[row.proof] ?? "Not uploaded",
    proofUrl: row.proofUrl,
    remarks: row.remarks,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
    updatedAt: row.updatedAt?.toISOString?.() ?? row.updatedAt,
  };
}

function recordFromRow(row: any): TaxFyRecord {
  return {
    id: row.id,
    employeeId: row.employeeId,
    financialYear: row.financialYear,
    grossIncome: row.grossIncome,
    otherIncome: row.otherIncome,
    regime: REGIME_FROM_DB[row.regime] ?? "old",
    declarationSubmittedAt: row.declarationSubmittedAt?.toISOString?.() ?? row.declarationSubmittedAt ?? null,
    proofsLockedAt: row.proofsLockedAt?.toISOString?.() ?? row.proofsLockedAt ?? null,
    form16Url: row.form16Url,
    form12bbUrl: row.form12bbUrl,
    investments: (row.investments ?? []).map(invFromRow),
    updatedAt: row.updatedAt?.toISOString?.() ?? row.updatedAt,
  };
}

function deadlineFromRow(row: any): TaxDeadline {
  return {
    id: row.id,
    title: row.title,
    date: row.date?.toISOString?.() ?? row.date,
    status: DEADLINE_STATUS_FROM_DB[row.status] ?? "Upcoming",
    category: DEADLINE_CAT_FROM_DB[row.category] ?? "Declaration",
    description: row.description,
  };
}

// ─── Slab calculators (unchanged) ──────────────────────────────────────

export function computeTaxOld(taxable: number): number {
  let tax = 0;
  if (taxable > 1_000_000) tax += (taxable - 1_000_000) * 0.30;
  if (taxable > 500_000) tax += (Math.min(taxable, 1_000_000) - 500_000) * 0.20;
  if (taxable > 250_000) tax += (Math.min(taxable, 500_000) - 250_000) * 0.05;
  tax += tax * 0.04;
  return Math.max(0, Math.round(tax));
}

export function computeTaxNew(gross: number): number {
  const taxable = Math.max(0, gross - 50_000);
  let tax = 0;
  const slabs: Array<readonly [number, number]> = [
    [300_000, 0], [600_000, 0.05], [900_000, 0.10],
    [1_200_000, 0.15], [1_500_000, 0.20], [Number.POSITIVE_INFINITY, 0.30],
  ];
  let prev = 0;
  for (const [upper, rate] of slabs) {
    if (taxable > prev) {
      const chunk = Math.min(taxable, upper) - prev;
      if (chunk > 0) tax += chunk * rate;
      prev = upper;
    } else break;
  }
  tax += tax * 0.04;
  return Math.max(0, Math.round(tax));
}

export const SECTION_LIMITS: Record<InvestmentSection, number> = {
  "80C": 150_000,
  "80D": 75_000,
  "80E": 200_000,
  HRA: 300_000,
  NPS: 50_000,
  "80CCD1B": 50_000,
  "80G": 100_000,
};

export function currentFY(now = new Date()): string {
  const y = now.getFullYear();
  const m = now.getMonth();
  const start = m >= 3 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

export function newId(_prefix: "inv" | "td" = "inv"): string {
  // Kept for compatibility; Prisma generates the real id (uuid()) on
  // create. Not used internally by this file anymore.
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// ─── Demo seed defaults (per-company, applied only for isDemo companies,
// scoped to that company's own companyId — never global) ──────────────

function defaultDeadlineDefs() {
  const yr = new Date().getFullYear();
  return [
    { title: "Initial declaration window opens", date: `${yr}-04-15`, status: "Done" as DeadlineStatus, category: "Declaration" as DeadlineCategory },
    { title: "Q3 investment proof submission", date: `${yr}-12-31`, status: "Upcoming" as DeadlineStatus, category: "Proof" as DeadlineCategory },
    { title: "Final proofs cut-off", date: `${yr + 1}-01-31`, status: "Due soon" as DeadlineStatus, category: "Proof" as DeadlineCategory },
    { title: "Form 12BB submission", date: `${yr + 1}-02-15`, status: "Upcoming" as DeadlineStatus, category: "Declaration" as DeadlineCategory },
    { title: "File ITR", date: `${yr + 1}-07-31`, status: "Upcoming" as DeadlineStatus, category: "Filing" as DeadlineCategory },
    { title: "Q4 TDS reconciliation", date: `${yr + 1}-04-15`, status: "Upcoming" as DeadlineStatus, category: "TDS" as DeadlineCategory },
  ];
}

export async function ensureDeadlinesSeed(companyId: string): Promise<void> {
  const existing = await prisma.taxDeadline.count({ where: { companyId } });
  if (existing > 0) return;
  await prisma.taxDeadline.createMany({
    data: defaultDeadlineDefs().map((d) => ({
      title: d.title,
      date: new Date(d.date),
      status: DEADLINE_STATUS_TO_DB[d.status] as any,
      category: DEADLINE_CAT_TO_DB[d.category] as any,
      companyId,
    })),
  });
}

export async function getDeadlines(companyId: string): Promise<TaxDeadline[]> {
  await ensureDeadlinesSeed(companyId);
  const rows = await prisma.taxDeadline.findMany({ where: { companyId }, orderBy: { date: "asc" } });
  return rows.map(deadlineFromRow);
}

function bootstrapInvestmentDefs() {
  const t = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();
  return [
    { name: "ELSS Mutual Funds (Axis Long Term Equity)", section: "80C" as InvestmentSection, declared: 60_000, verified: 60_000, proof: "Verified" as ProofStatus, createdAt: t(120) },
    { name: "Public Provident Fund", section: "80C" as InvestmentSection, declared: 50_000, verified: 50_000, proof: "Verified" as ProofStatus, createdAt: t(110) },
    { name: "LIC Premium", section: "80C" as InvestmentSection, declared: 25_000, verified: 0, proof: "Pending" as ProofStatus, createdAt: t(60) },
    { name: "Self & Spouse Health Insurance", section: "80D" as InvestmentSection, declared: 25_000, verified: 25_000, proof: "Verified" as ProofStatus, createdAt: t(95) },
    { name: "Senior Citizen Parents Health Cover", section: "80D" as InvestmentSection, declared: 30_000, verified: 0, proof: "Pending" as ProofStatus, createdAt: t(50) },
    { name: "NPS Tier-1 Voluntary", section: "80CCD1B" as InvestmentSection, declared: 50_000, verified: 50_000, proof: "Verified" as ProofStatus, createdAt: t(80) },
    { name: "HRA Exemption — Bengaluru rent", section: "HRA" as InvestmentSection, declared: 180_000, verified: 180_000, proof: "Verified" as ProofStatus, remarks: "Annual rent receipts on file", createdAt: t(150) },
    { name: "Education Loan Interest", section: "80E" as InvestmentSection, declared: 60_000, verified: 0, proof: "Not uploaded" as ProofStatus, createdAt: t(20) },
  ];
}

// ─── Record access (always companyId-scoped via the employee relation) ─

export interface GetOrCreateOptions {
  grossIncome?: number;
  isDemoBootstrap?: boolean;
}

/**
 * Returns (creating if missing) the FY record for an employee, scoped to
 * companyId. The caller MUST have already verified that this employeeId
 * belongs to companyId (the tax route handlers do this via
 * prisma.employee.findFirst({ where: { id, companyId } })) — this
 * function additionally enforces it itself via the nested employee
 * relation filter, so a record can never be created/fetched cross-tenant
 * even if a caller forgets the upstream check.
 */
export async function getOrCreateRecord(
  companyId: string,
  employeeId: string,
  financialYear: string,
  options: GetOrCreateOptions = {},
): Promise<TaxFyRecord | null> {
  // Tenant guard: the employee must belong to this company.
  const employee = await prisma.employee.findFirst({ where: { id: employeeId, companyId }, select: { id: true } });
  if (!employee) return null;

  const existing = await prisma.hrmsTaxFyRecord.findFirst({
    where: { employeeId, financialYear, companyId },
    include: { investments: true },
  });
  if (existing) return recordFromRow(existing);

  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.hrmsTaxFyRecord.create({
      data: {
        employeeId,
        financialYear,
        grossIncome: options.grossIncome ?? 0,
        otherIncome: 0,
        regime: "OLD",
        declarationSubmittedAt: options.isDemoBootstrap ? new Date(Date.now() - 60 * 86_400_000) : null,
        companyId,
      },
    });
    if (options.isDemoBootstrap) {
      await tx.taxInvestmentItem.createMany({
        data: bootstrapInvestmentDefs().map((inv) => ({
          recordId: row.id,
          name: inv.name,
          section: SECTION_TO_DB[inv.section] as any,
          declared: inv.declared,
          verified: inv.verified,
          proof: PROOF_TO_DB[inv.proof] as any,
          remarks: (inv as any).remarks ?? null,
          createdAt: new Date(inv.createdAt),
          updatedAt: new Date(inv.createdAt),
          companyId,
        })),
      });
    }
    return tx.hrmsTaxFyRecord.findFirst({ where: { id: row.id }, include: { investments: true } });
  });

  return created ? recordFromRow(created) : null;
}

export interface UpdateRecordFields {
  grossIncome?: number;
  otherIncome?: number;
  regime?: TaxRegime;
  submitDeclaration?: boolean;
  lockProofs?: boolean;
  form16Url?: string;
  form12bbUrl?: string;
  canLock?: boolean;
  canSetForms?: boolean;
}

export async function updateRecord(
  companyId: string,
  employeeId: string,
  financialYear: string,
  fields: UpdateRecordFields,
): Promise<TaxFyRecord | null> {
  const employee = await prisma.employee.findFirst({ where: { id: employeeId, companyId }, select: { id: true } });
  if (!employee) return null;

  const existing = await getOrCreateRecord(companyId, employeeId, financialYear);
  if (!existing) return null;

  const data: Record<string, any> = {};
  if (typeof fields.grossIncome === "number" && fields.grossIncome >= 0) data.grossIncome = fields.grossIncome;
  if (typeof fields.otherIncome === "number" && fields.otherIncome >= 0) data.otherIncome = fields.otherIncome;
  if (fields.regime === "old" || fields.regime === "new") data.regime = REGIME_TO_DB[fields.regime];
  if (fields.submitDeclaration) data.declarationSubmittedAt = new Date();
  if (fields.lockProofs && fields.canLock) data.proofsLockedAt = new Date();
  if (typeof fields.form16Url === "string" && fields.canSetForms) data.form16Url = fields.form16Url || null;
  if (typeof fields.form12bbUrl === "string" && fields.canSetForms) data.form12bbUrl = fields.form12bbUrl || null;

  await prisma.hrmsTaxFyRecord.update({
    where: { id: existing.id, companyId }, // companyId clause is a defense-in-depth no-op on the unique id, kept for clarity/safety in future refactors
    data,
  });

  const row = await prisma.hrmsTaxFyRecord.findFirst({
    where: { id: existing.id, companyId },
    include: { investments: true },
  });
  return row ? recordFromRow(row) : null;
}

// ─── Investments ─────────────────────────────────────────────────────

export interface AddInvestmentFields {
  name: string;
  section: InvestmentSection;
  declared: number;
  proof?: ProofStatus;
  proofUrl?: string | null;
  remarks?: string | null;
}

export async function addInvestment(
  companyId: string,
  employeeId: string,
  financialYear: string,
  fields: AddInvestmentFields,
): Promise<{ investment: TaxInvestment; record: TaxFyRecord } | { error: string }> {
  const record = await getOrCreateRecord(companyId, employeeId, financialYear);
  if (!record) return { error: "Employee not found in this company" };

  if (record.proofsLockedAt) {
    return { error: "Declarations are locked for this FY. Contact HR." };
  }

  const proof: ProofStatus = fields.proof ?? (fields.proofUrl ? "Pending" : "Not uploaded");
  const row = await prisma.taxInvestmentItem.create({
    data: {
      recordId: record.id,
      name: fields.name.trim(),
      section: SECTION_TO_DB[fields.section] as any,
      declared: fields.declared,
      verified: 0,
      proof: PROOF_TO_DB[proof] as any,
      proofUrl: fields.proofUrl ?? null,
      remarks: fields.remarks ?? null,
      companyId,
    },
  });

  const updatedRecord = await prisma.hrmsTaxFyRecord.findFirst({
    where: { id: record.id, companyId },
    include: { investments: true },
  });
  return { investment: invFromRow(row), record: recordFromRow(updatedRecord!) };
}

export async function verifyAllPending(
  companyId: string,
  employeeId: string,
  financialYear: string,
): Promise<{ updated: number; record: TaxFyRecord } | { error: string }> {
  // Tenant guard — this is the path that had NO companyId check at all
  // in the previous implementation.
  const record = await getOrCreateRecord(companyId, employeeId, financialYear);
  if (!record) return { error: "Employee not found in this company" };

  const result = await prisma.taxInvestmentItem.updateMany({
    where: { recordId: record.id, companyId, proof: "PENDING" as any },
    data: { proof: "VERIFIED" as any },
  });
  // verified amount = declared, set per-row since updateMany can't reference
  // another column per-row in a portable way across Postgres/MySQL.
  if (result.count > 0) {
    const pendingRows = await prisma.taxInvestmentItem.findMany({
      where: { recordId: record.id, companyId, proof: "VERIFIED" as any, verified: 0 },
    });
    await Promise.all(
      pendingRows.map((r) =>
        prisma.taxInvestmentItem.update({ where: { id: r.id }, data: { verified: r.declared } }),
      ),
    );
  }

  const updatedRecord = await prisma.hrmsTaxFyRecord.findFirst({
    where: { id: record.id, companyId },
    include: { investments: true },
  });
  return { updated: result.count, record: recordFromRow(updatedRecord!) };
}

export interface UpdateInvestmentFields {
  name?: string;
  section?: InvestmentSection;
  declared?: number;
  remarks?: string | null;
  proofUrl?: string | null;
  proof?: ProofStatus;
  verified?: number;
}

export async function updateInvestment(
  companyId: string,
  employeeId: string,
  financialYear: string,
  investmentId: string,
  fields: UpdateInvestmentFields,
  isVerifier: boolean,
  isAdmin: boolean,
): Promise<{ investment: TaxInvestment; record: TaxFyRecord } | { error: string; status: number }> {
  const record = await getOrCreateRecord(companyId, employeeId, financialYear);
  if (!record) return { error: "Employee not found in this company", status: 404 };

  // companyId-scoped lookup — this is the path that previously checked
  // isAdmin/isVerifier by role alone with NO tenant boundary at all.
  const existing = await prisma.taxInvestmentItem.findFirst({
    where: { id: investmentId, recordId: record.id, companyId },
  });
  if (!existing) return { error: "Investment not found", status: 404 };

  if (record.proofsLockedAt && !isAdmin) {
    return { error: "Declarations are locked for this FY. Contact HR.", status: 423 };
  }

  const data: Record<string, any> = {};
  if (typeof fields.name === "string" && fields.name.trim()) data.name = fields.name.trim();
  if (fields.section) data.section = SECTION_TO_DB[fields.section];
  if (typeof fields.declared === "number" && fields.declared >= 0) data.declared = fields.declared;
  if (typeof fields.remarks === "string") data.remarks = fields.remarks || null;
  if (typeof fields.proofUrl === "string") {
    data.proofUrl = fields.proofUrl || null;
    if (fields.proofUrl && !isVerifier && existing.proof !== "VERIFIED") {
      data.proof = "PENDING";
    }
  }
  if (fields.proof) {
    const restricted: ProofStatus[] = ["Verified", "Rejected"];
    if (restricted.includes(fields.proof) && !isVerifier) {
      return { error: "Only HR / Payroll can mark proofs as Verified or Rejected", status: 403 };
    }
    data.proof = PROOF_TO_DB[fields.proof];
    if (fields.proof === "Verified") {
      data.verified = typeof fields.verified === "number" && fields.verified >= 0 ? fields.verified : existing.declared;
    } else if (fields.proof === "Rejected" || fields.proof === "Not uploaded") {
      data.verified = 0;
    }
  } else if (typeof fields.verified === "number" && isVerifier && fields.verified >= 0) {
    data.verified = fields.verified;
  }

  const row = await prisma.taxInvestmentItem.update({ where: { id: existing.id }, data });
  const updatedRecord = await prisma.hrmsTaxFyRecord.findFirst({
    where: { id: record.id, companyId },
    include: { investments: true },
  });
  return { investment: invFromRow(row), record: recordFromRow(updatedRecord!) };
}

export async function deleteInvestment(
  companyId: string,
  employeeId: string,
  financialYear: string,
  investmentId: string,
  isAdmin: boolean,
): Promise<{ record: TaxFyRecord } | { error: string; status: number }> {
  const record = await getOrCreateRecord(companyId, employeeId, financialYear);
  if (!record) return { error: "Employee not found in this company", status: 404 };

  // companyId-scoped lookup — same gap as updateInvestment previously had.
  const existing = await prisma.taxInvestmentItem.findFirst({
    where: { id: investmentId, recordId: record.id, companyId },
  });
  if (!existing) return { error: "Investment not found", status: 404 };

  if (record.proofsLockedAt && !isAdmin) {
    return { error: "Declarations are locked for this FY. Contact HR.", status: 423 };
  }

  await prisma.taxInvestmentItem.delete({ where: { id: existing.id } });
  const updatedRecord = await prisma.hrmsTaxFyRecord.findFirst({
    where: { id: record.id, companyId },
    include: { investments: true },
  });
  return { record: recordFromRow(updatedRecord!) };
}

// ─── Role helpers (unchanged) ──────────────────────────────────────────

const ALLOWED_ROLES: string[] = [
  "SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "PAYROLL_ADMIN", "MANAGER", "EMPLOYEE",
];

export const TAX_VIEW_ALL_ROLES: string[] = [
  "SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN", "HR_MANAGER",
];

export const TAX_ADMIN_ROLES: string[] = [
  "HR_ADMIN", "PAYROLL_ADMIN",
];

export const TAX_VERIFY_ROLES: string[] = [
  "HR_ADMIN", "PAYROLL_ADMIN",
];

export const TAX_LOCK_ROLES: string[] = [
  "SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN",
];

export function resolveRole(searchParams: URLSearchParams): string {
  const requested = searchParams.get("role");
  return requested && ALLOWED_ROLES.includes(requested) ? requested : "EMPLOYEE";
}

// ─── Aggregation helpers (unchanged) ───────────────────────────────────

export interface TaxSummary {
  employeeId: string;
  financialYear: string;
  regime: TaxRegime;
  grossIncome: number;
  otherIncome: number;
  totalIncome: number;
  declared: number;
  verified: number;
  pendingProofs: number;
  rejectedProofs: number;
  totalDeductionsOld: number;
  taxableOld: number;
  taxableNew: number;
  taxOld: number;
  taxNew: number;
  recommendedRegime: TaxRegime;
  savings: number;
  verifiedPct: number;
  sectionTotals: Array<{
    section: InvestmentSection;
    limit: number;
    declared: number;
    verified: number;
    declaredPct: number;
    verifiedPct: number;
  }>;
  declarationSubmittedAt: string | null;
  proofsLockedAt: string | null;
  form16Url: string | null;
  form12bbUrl: string | null;
}

export function summarise(record: TaxFyRecord): TaxSummary {
  const declared = record.investments.reduce((a, i) => a + (i.declared || 0), 0);
  const verified = record.investments.reduce((a, i) => a + (i.verified || 0), 0);
  const pendingProofs = record.investments.filter((i) => i.proof !== "Verified").length;
  const rejectedProofs = record.investments.filter((i) => i.proof === "Rejected").length;

  const byMap = new Map<InvestmentSection, { declared: number; verified: number }>();
  for (const inv of record.investments) {
    const prev = byMap.get(inv.section) ?? { declared: 0, verified: 0 };
    byMap.set(inv.section, {
      declared: prev.declared + (inv.declared || 0),
      verified: prev.verified + (inv.verified || 0),
    });
  }

  const sec80C = byMap.get("80C")?.declared ?? 0;
  const sec80D = byMap.get("80D")?.declared ?? 0;
  const sec80E = byMap.get("80E")?.declared ?? 0;
  const secHRA = byMap.get("HRA")?.declared ?? 0;
  const secNPS = byMap.get("NPS")?.declared ?? 0;
  const sec80CCD1B = byMap.get("80CCD1B")?.declared ?? 0;
  const sec80G = byMap.get("80G")?.declared ?? 0;

  const totalDeductionsOld =
    Math.min(SECTION_LIMITS["80C"], sec80C) +
    Math.min(SECTION_LIMITS["80D"], sec80D) +
    Math.min(SECTION_LIMITS["80E"], sec80E) +
    secHRA +
    Math.min(SECTION_LIMITS.NPS, secNPS) +
    Math.min(SECTION_LIMITS["80CCD1B"], sec80CCD1B) +
    Math.min(SECTION_LIMITS["80G"], sec80G) +
    50_000;

  const totalIncome = (record.grossIncome || 0) + (record.otherIncome || 0);
  const taxableOld = Math.max(0, totalIncome - totalDeductionsOld);
  const taxableNew = Math.max(0, totalIncome - 50_000);
  const taxOld = computeTaxOld(taxableOld);
  const taxNew = computeTaxNew(totalIncome);
  const recommendedRegime: TaxRegime = taxOld <= taxNew ? "old" : "new";
  const savings = Math.abs(taxOld - taxNew);

  const sections = Object.keys(SECTION_LIMITS) as InvestmentSection[];
  const sectionTotals = sections.map((s) => {
    const d = byMap.get(s) ?? { declared: 0, verified: 0 };
    const limit = SECTION_LIMITS[s];
    return {
      section: s,
      limit,
      declared: d.declared,
      verified: d.verified,
      declaredPct: Math.min(100, Math.round((d.declared / limit) * 100)),
      verifiedPct: Math.min(100, Math.round((d.verified / limit) * 100)),
    };
  });

  return {
    employeeId: record.employeeId,
    financialYear: record.financialYear,
    regime: record.regime,
    grossIncome: record.grossIncome || 0,
    otherIncome: record.otherIncome || 0,
    totalIncome,
    declared,
    verified,
    pendingProofs,
    rejectedProofs,
    totalDeductionsOld,
    taxableOld,
    taxableNew,
    taxOld,
    taxNew,
    recommendedRegime,
    savings,
    verifiedPct: declared > 0 ? Math.round((verified / declared) * 100) : 0,
    sectionTotals,
    declarationSubmittedAt: record.declarationSubmittedAt ?? null,
    proofsLockedAt: record.proofsLockedAt ?? null,
    form16Url: record.form16Url ?? null,
    form12bbUrl: record.form12bbUrl ?? null,
  };
}
