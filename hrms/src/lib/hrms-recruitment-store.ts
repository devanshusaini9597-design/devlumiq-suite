/**
 * Recruitment data layer — Prisma-backed, tenant-isolated.
 *
 * SECURITY NOTE: this file replaces a previous implementation that stored
 * requisitions/candidates/interviews in a single shared JSON file with NO
 * companyId on any record, so every tenant on the installation could read
 * (and via PATCH/DELETE, modify) every other tenant's recruitment data.
 * Every function below requires an explicit companyId and every Prisma
 * query is scoped with `where: { companyId, ... }`. Do not add a query in
 * this file, or in any route that imports from it, without a companyId
 * filter — that filter is the entire tenant boundary for this module.
 */

import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

// ─── Re-exported enum-like string unions (kept for route compatibility) ───

export type RequisitionStatus =
  | "DRAFT" | "OPEN" | "ON_HOLD" | "FILLED" | "CLOSED" | "CANCELLED";

export type RequisitionPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type CandidateStage =
  | "APPLIED" | "SCREENING" | "INTERVIEW" | "OFFER" | "HIRED" | "REJECTED" | "WITHDRAWN";

export type CandidateSource =
  | "REFERRAL" | "JOB_BOARD" | "LINKEDIN" | "AGENCY" | "CAREER_SITE" | "WALK_IN" | "OTHER";

export type InterviewRound =
  | "PHONE_SCREEN" | "TECHNICAL" | "BEHAVIORAL" | "PANEL" | "MANAGER" | "HR_FINAL";

export type InterviewStatus =
  | "SCHEDULED" | "COMPLETED" | "CANCELLED" | "RESCHEDULED" | "NO_SHOW";

export type InterviewMode = "ONSITE" | "VIDEO" | "PHONE";

export type InterviewRecommendation =
  | "STRONG_HIRE" | "HIRE" | "NO_HIRE" | "STRONG_NO_HIRE" | "PENDING";

// ─── Plain-object shapes the API routes/UI work with (skills/interviewer ──
// lists are stored as JSON strings in the DB column; these helpers convert
// to/from real arrays at the boundary so route code never deals with the
// serialization).

export interface Requisition {
  id: string;
  title: string;
  code: string;
  departmentId: string | null;
  departmentName: string;
  designationId?: string | null;
  designationTitle?: string | null;
  hiringManagerId?: string | null;
  hiringManagerName?: string | null;
  recruiterId?: string | null;
  recruiterName?: string | null;
  location: string;
  employmentType: "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP";
  experienceMin: number;
  experienceMax: number;
  salaryMin: number;
  salaryMax: number;
  vacancies: number;
  filled: number;
  status: RequisitionStatus;
  priority: RequisitionPriority;
  description: string;
  skills: string[];
  postedDate: string;
  targetCloseDate?: string | null;
  closedDate?: string | null;
  createdAt: string;
  updatedAt?: string;
  companyId: string;
}

export interface Candidate {
  id: string;
  requisitionId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  currentCompany?: string | null;
  currentDesignation?: string | null;
  experienceYears: number;
  expectedSalary?: number | null;
  noticePeriodDays?: number | null;
  source: CandidateSource;
  resumeUrl?: string | null;
  linkedinUrl?: string | null;
  skills: string[];
  stage: CandidateStage;
  rating?: number | null;
  appliedDate: string;
  ownerId?: string | null;
  ownerName?: string | null;
  notes?: string | null;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt?: string;
  companyId: string;
}

export interface Interview {
  id: string;
  candidateId: string;
  requisitionId: string;
  round: InterviewRound;
  scheduledAt: string;
  durationMinutes: number;
  mode: InterviewMode;
  location?: string | null;
  interviewerIds: string[];
  interviewerNames: string[];
  status: InterviewStatus;
  recommendation: InterviewRecommendation;
  rating?: number | null;
  feedback?: string | null;
  strengths?: string | null;
  weaknesses?: string | null;
  createdAt: string;
  updatedAt?: string;
  companyId: string;
}

// ─── Serialization helpers ──────────────────────────────────────────────

function toJsonArray(value: unknown): string {
  return JSON.stringify(Array.isArray(value) ? value : []);
}

function fromJsonArray(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function reqFromRow(row: any): Requisition {
  return {
    id: row.id,
    title: row.title,
    code: row.code,
    departmentId: row.departmentId,
    departmentName: row.departmentName,
    designationId: row.designationId,
    designationTitle: row.designationTitle,
    hiringManagerId: row.hiringManagerId,
    hiringManagerName: row.hiringManagerName,
    recruiterId: row.recruiterId,
    recruiterName: row.recruiterName,
    location: row.location,
    employmentType: row.employmentType,
    experienceMin: row.experienceMin,
    experienceMax: row.experienceMax,
    salaryMin: row.salaryMin,
    salaryMax: row.salaryMax,
    vacancies: row.vacancies,
    filled: row.filled,
    status: row.status,
    priority: row.priority,
    description: row.description,
    skills: fromJsonArray(row.skills),
    postedDate: row.postedDate?.toISOString?.() ?? row.postedDate,
    targetCloseDate: row.targetCloseDate?.toISOString?.() ?? row.targetCloseDate ?? null,
    closedDate: row.closedDate?.toISOString?.() ?? row.closedDate ?? null,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
    updatedAt: row.updatedAt?.toISOString?.() ?? row.updatedAt,
    companyId: row.companyId,
  };
}

function candFromRow(row: any): Candidate {
  return {
    id: row.id,
    requisitionId: row.requisitionId,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    phone: row.phone,
    location: row.location,
    currentCompany: row.currentCompany,
    currentDesignation: row.currentDesignation,
    experienceYears: row.experienceYears,
    expectedSalary: row.expectedSalary,
    noticePeriodDays: row.noticePeriodDays,
    source: row.source,
    resumeUrl: row.resumeUrl,
    linkedinUrl: row.linkedinUrl,
    skills: fromJsonArray(row.skills),
    stage: row.stage,
    rating: row.rating,
    appliedDate: row.appliedDate?.toISOString?.() ?? row.appliedDate,
    ownerId: row.ownerId,
    ownerName: row.ownerName,
    notes: row.notes,
    rejectionReason: row.rejectionReason,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
    updatedAt: row.updatedAt?.toISOString?.() ?? row.updatedAt,
    companyId: row.companyId,
  };
}

function intFromRow(row: any): Interview {
  return {
    id: row.id,
    candidateId: row.candidateId,
    requisitionId: row.requisitionId,
    round: row.round,
    scheduledAt: row.scheduledAt?.toISOString?.() ?? row.scheduledAt,
    durationMinutes: row.durationMinutes,
    mode: row.mode,
    location: row.location,
    interviewerIds: fromJsonArray(row.interviewerIds),
    interviewerNames: fromJsonArray(row.interviewerNames),
    status: row.status,
    recommendation: row.recommendation,
    rating: row.rating,
    feedback: row.feedback,
    strengths: row.strengths,
    weaknesses: row.weaknesses,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
    updatedAt: row.updatedAt?.toISOString?.() ?? row.updatedAt,
    companyId: row.companyId,
  };
}

// ─── Role helpers (unchanged from the previous implementation) ─────────

const ALLOWED_ROLES: string[] = [
  "SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "PAYROLL_ADMIN", "MANAGER", "EMPLOYEE",
];

export const RECRUITMENT_READ_ROLES: string[] = [
  "SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER",
];

export const RECRUITMENT_WRITE_ROLES: string[] = [
  "SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER",
];

export function resolveRole(searchParams: URLSearchParams): string {
  const requested = searchParams.get("role");
  return requested && ALLOWED_ROLES.includes(requested) ? requested : "EMPLOYEE";
}

// ─── Demo seeding (per-company, not global) ────────────────────────────
// Demo companies (Company.isDemo = true) get a realistic seeded pipeline
// the first time they load the recruitment module. Unlike the old global
// JSON file, this data is written with that company's own companyId, so
// it can never be seen by any other tenant.

function nowIso(daysAgo = 0): string {
  return new Date(Date.now() - daysAgo * 86_400_000).toISOString();
}

function inDaysIso(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

export async function ensureDemoSeed(companyId: string): Promise<void> {
  const existing = await prisma.jobRequisition.count({ where: { companyId } });
  if (existing > 0) return;

  const reqDefs = [
    {
      key: "req_1", title: "Senior Frontend Engineer", code: "REQ-2025-001",
      departmentId: "seed-dept-engineering", departmentName: "Engineering",
      designationTitle: "Senior Software Engineer", hiringManagerName: "Priya Sharma",
      recruiterName: "Anjali Mehta", location: "Bengaluru / Remote", employmentType: "FULL_TIME",
      experienceMin: 5, experienceMax: 8, salaryMin: 2200000, salaryMax: 3500000,
      vacancies: 2, filled: 0, status: "OPEN" as RequisitionStatus, priority: "HIGH" as RequisitionPriority,
      description: "Build the next generation of our HR product UI in Next.js, TypeScript and Tailwind. Mentor mid-level engineers and own design-system contributions.",
      skills: ["React", "Next.js", "TypeScript", "Tailwind", "GraphQL"],
      postedDate: nowIso(14), targetCloseDate: inDaysIso(30), createdAt: nowIso(14),
    },
    {
      key: "req_2", title: "Product Designer", code: "REQ-2025-002",
      departmentId: "seed-dept-product", departmentName: "Product",
      designationTitle: "Senior Designer", hiringManagerName: "Rahul Verma",
      recruiterName: "Anjali Mehta", location: "Mumbai", employmentType: "FULL_TIME",
      experienceMin: 4, experienceMax: 7, salaryMin: 1800000, salaryMax: 2800000,
      vacancies: 1, filled: 0, status: "OPEN" as RequisitionStatus, priority: "MEDIUM" as RequisitionPriority,
      description: "Lead end-to-end design for new HRMS modules. Strong systems thinking, Figma fluency, prototyping and user-research chops required.",
      skills: ["Figma", "Design Systems", "Prototyping", "UX Research"],
      postedDate: nowIso(9), targetCloseDate: inDaysIso(45), createdAt: nowIso(9),
    },
    {
      key: "req_3", title: "Payroll Specialist", code: "REQ-2025-003",
      departmentId: "seed-dept-finance", departmentName: "Finance",
      designationTitle: "Payroll Analyst", hiringManagerName: "Vikram Singh",
      recruiterName: "Sneha Iyer", location: "Pune", employmentType: "FULL_TIME",
      experienceMin: 3, experienceMax: 6, salaryMin: 900000, salaryMax: 1500000,
      vacancies: 1, filled: 0, status: "ON_HOLD" as RequisitionStatus, priority: "LOW" as RequisitionPriority,
      description: "Run monthly payroll cycles, reconcile statutory filings (PF/ESI/TDS) and partner with Finance on audits.",
      skills: ["Payroll", "Compliance", "Excel", "SAP"],
      postedDate: nowIso(20), targetCloseDate: inDaysIso(20), createdAt: nowIso(20),
    },
    {
      key: "req_4", title: "QA Engineer", code: "REQ-2025-004",
      departmentId: "seed-dept-engineering", departmentName: "Engineering",
      designationTitle: "QA Engineer", hiringManagerName: "Priya Sharma",
      recruiterName: "Anjali Mehta", location: "Remote", employmentType: "FULL_TIME",
      experienceMin: 2, experienceMax: 5, salaryMin: 800000, salaryMax: 1400000,
      vacancies: 3, filled: 1, status: "OPEN" as RequisitionStatus, priority: "URGENT" as RequisitionPriority,
      description: "Build test automation across web + mobile. Strong Playwright / Cypress experience required.",
      skills: ["Playwright", "Cypress", "Jest", "API Testing"],
      postedDate: nowIso(5), targetCloseDate: inDaysIso(15), createdAt: nowIso(5),
    },
  ];

  await prisma.$transaction(async (tx) => {
    const reqIdByKey = new Map<string, string>();
    for (const r of reqDefs) {
      const created = await tx.jobRequisition.create({
        data: {
          title: r.title,
          code: r.code,
          departmentId: r.departmentId,
          departmentName: r.departmentName,
          designationTitle: r.designationTitle,
          hiringManagerName: r.hiringManagerName,
          recruiterName: r.recruiterName,
          location: r.location,
          employmentType: r.employmentType,
          experienceMin: r.experienceMin,
          experienceMax: r.experienceMax,
          salaryMin: r.salaryMin,
          salaryMax: r.salaryMax,
          vacancies: r.vacancies,
          filled: r.filled,
          status: r.status as any,
          priority: r.priority as any,
          description: r.description,
          skills: toJsonArray(r.skills),
          postedDate: new Date(r.postedDate),
          targetCloseDate: new Date(r.targetCloseDate),
          createdAt: new Date(r.createdAt),
          updatedAt: new Date(r.createdAt),
          companyId,
        },
      });
      reqIdByKey.set(r.key, created.id);
    }

    const candDefs = [
      mkCandDef("req_1", "Aarav", "Khanna", "INTERVIEW", 6, 5, "REFERRAL", 7, 0),
      mkCandDef("req_1", "Diya", "Patel", "OFFER", 7, 5, "LINKEDIN", 14, 1),
      mkCandDef("req_1", "Kabir", "Joshi", "SCREENING", 5, 4, "JOB_BOARD", 4, 0),
      mkCandDef("req_1", "Ishaan", "Reddy", "APPLIED", 6, null, "CAREER_SITE", 2, 1),
      mkCandDef("req_1", "Meera", "Bose", "REJECTED", 4, 2, "AGENCY", 18, 0),
      mkCandDef("req_2", "Anaya", "Gupta", "INTERVIEW", 5, 4, "LINKEDIN", 6, 1),
      mkCandDef("req_2", "Rohan", "Nair", "SCREENING", 6, 4, "REFERRAL", 3, 0),
      mkCandDef("req_2", "Aditi", "Rao", "APPLIED", 4, null, "CAREER_SITE", 1, 1),
      mkCandDef("req_3", "Sahil", "Kapoor", "INTERVIEW", 4, 3, "JOB_BOARD", 12, 0),
      mkCandDef("req_3", "Riya", "Menon", "OFFER", 5, 5, "REFERRAL", 21, 1),
      mkCandDef("req_4", "Aditya", "Bhat", "HIRED", 3, 5, "LINKEDIN", 30, 0),
      mkCandDef("req_4", "Sara", "Pillai", "INTERVIEW", 4, 4, "CAREER_SITE", 8, 1),
      mkCandDef("req_4", "Karan", "Desai", "APPLIED", 3, null, "AGENCY", 2, 0),
    ];

    const candIdByName = new Map<string, string>();
    for (const c of candDefs) {
      const created = await tx.candidate.create({
        data: {
          requisitionId: reqIdByKey.get(c.reqKey)!,
          firstName: c.firstName,
          lastName: c.lastName,
          email: `${c.firstName.toLowerCase()}.${c.lastName.toLowerCase()}@example.com`,
          phone: `+91-9${String(98000000 + c.ownerSeed * 1000 + c.daysAgo).slice(-9)}`,
          location: ["Bengaluru", "Mumbai", "Pune", "Hyderabad", "Remote"][c.ownerSeed % 5],
          currentCompany: ["Acme Corp", "TechWave", "InnovateX", "Globex", "Momentum"][c.ownerSeed % 5],
          currentDesignation: "Senior Engineer",
          experienceYears: c.exp,
          expectedSalary: 1500000 + c.ownerSeed * 200000,
          noticePeriodDays: [30, 60, 90][c.ownerSeed % 3],
          source: c.source as any,
          linkedinUrl: `https://linkedin.com/in/${c.firstName.toLowerCase()}-${c.lastName.toLowerCase()}`,
          skills: toJsonArray(["JavaScript", "React", "Node.js"].slice(0, 2 + (c.ownerSeed % 2))),
          stage: c.stage as any,
          rating: c.rating,
          appliedDate: new Date(nowIso(c.daysAgo)),
          ownerName: ["Anjali Mehta", "Sneha Iyer"][c.ownerSeed % 2],
          rejectionReason: c.stage === "REJECTED" ? "Below experience bar" : null,
          createdAt: new Date(nowIso(c.daysAgo)),
          updatedAt: new Date(nowIso(c.daysAgo)),
          companyId,
        },
      });
      candIdByName.set(`${c.firstName}_${c.lastName}`, created.id);
    }

    const intDefs = [
      mkIntDef("Aarav_Khanna", "req_1", "TECHNICAL", -1, "VIDEO", "COMPLETED", "HIRE", 4, "Strong React fundamentals."),
      mkIntDef("Aarav_Khanna", "req_1", "MANAGER", 2, "VIDEO", "SCHEDULED", "PENDING", null, null),
      mkIntDef("Diya_Patel", "req_1", "HR_FINAL", -3, "ONSITE", "COMPLETED", "STRONG_HIRE", 5, "Excellent culture fit, deep TS expertise."),
      mkIntDef("Anaya_Gupta", "req_2", "TECHNICAL", -2, "VIDEO", "COMPLETED", "HIRE", 4, "Solid systems thinking, great portfolio."),
      mkIntDef("Anaya_Gupta", "req_2", "PANEL", 1, "ONSITE", "SCHEDULED", "PENDING", null, null),
      mkIntDef("Sahil_Kapoor", "req_3", "TECHNICAL", -5, "PHONE", "COMPLETED", "NO_HIRE", 2, "Limited statutory exposure."),
      mkIntDef("Sara_Pillai", "req_4", "TECHNICAL", -1, "VIDEO", "COMPLETED", "HIRE", 4, "Strong Playwright depth."),
      mkIntDef("Sara_Pillai", "req_4", "MANAGER", 3, "VIDEO", "SCHEDULED", "PENDING", null, null),
    ];

    for (const i of intDefs) {
      const at = new Date(Date.now() + i.daysOffset * 86_400_000);
      at.setHours(11 + (Math.abs(i.daysOffset) % 5), 0, 0, 0);
      await tx.interview.create({
        data: {
          candidateId: candIdByName.get(i.candKey)!,
          requisitionId: reqIdByKey.get(i.reqKey)!,
          round: i.round as any,
          scheduledAt: at,
          durationMinutes: i.round === "PHONE_SCREEN" ? 30 : i.round === "PANEL" ? 90 : 60,
          mode: i.mode as any,
          location: i.mode === "VIDEO" ? "https://meet.google.com/abc-defg-hij" : i.mode === "ONSITE" ? "Conference Room 3" : null,
          interviewerIds: toJsonArray([]),
          interviewerNames: toJsonArray(["Priya Sharma", "Rahul Verma"].slice(0, i.round === "PANEL" ? 2 : 1)),
          status: i.status as any,
          recommendation: i.recommendation as any,
          rating: i.rating,
          feedback: i.feedback,
          strengths: i.rating && i.rating >= 4 ? "Clear communication, deep technical skill" : null,
          weaknesses: i.rating && i.rating <= 3 ? "Needs more system design experience" : null,
          createdAt: new Date(nowIso(Math.max(0, -i.daysOffset + 2))),
          updatedAt: new Date(nowIso(Math.max(0, -i.daysOffset + 2))),
          companyId,
        },
      });
    }
  });
}

function mkCandDef(
  reqKey: string, firstName: string, lastName: string, stage: CandidateStage,
  exp: number, rating: number | null, source: CandidateSource, daysAgo: number, ownerSeed: number,
) {
  return { reqKey, firstName, lastName, stage, exp, rating, source, daysAgo, ownerSeed };
}

function mkIntDef(
  candKey: string, reqKey: string, round: InterviewRound, daysOffset: number,
  mode: InterviewMode, status: InterviewStatus, recommendation: InterviewRecommendation,
  rating: number | null, feedback: string | null,
) {
  return { candKey, reqKey, round, daysOffset, mode, status, recommendation, rating, feedback };
}

export function newId(_prefix: "req" | "cand" | "int"): string {
  // Kept only for any external callers that might still import it;
  // Prisma generates the real id (uuid()) on create. Not used internally
  // by this file anymore.
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// ─── Requisitions ────────────────────────────────────────────────────────

export interface RequisitionFilters {
  status?: string | null;
  priority?: string | null;
  departmentId?: string | null;
  search?: string | null;
}

export async function listRequisitions(companyId: string, filters: RequisitionFilters = {}): Promise<Requisition[]> {
  const where: Prisma.JobRequisitionWhereInput = { companyId };
  if (filters.status && filters.status !== "all") where.status = filters.status as any;
  if (filters.priority && filters.priority !== "all") where.priority = filters.priority as any;
  if (filters.departmentId) where.departmentId = filters.departmentId;

  const rows = await prisma.jobRequisition.findMany({ where, orderBy: { postedDate: "desc" } });
  let reqs = rows.map(reqFromRow);

  const search = filters.search?.trim().toLowerCase();
  if (search) {
    reqs = reqs.filter((r) =>
      r.title.toLowerCase().includes(search) ||
      r.code.toLowerCase().includes(search) ||
      r.location.toLowerCase().includes(search) ||
      r.skills.some((s) => s.toLowerCase().includes(search)),
    );
  }
  return reqs;
}

export async function getRequisitionById(companyId: string, id: string): Promise<Requisition | null> {
  const row = await prisma.jobRequisition.findFirst({ where: { id, companyId } });
  return row ? reqFromRow(row) : null;
}

export async function createRequisition(companyId: string, body: any): Promise<Requisition> {
  const count = await prisma.jobRequisition.count({ where: { companyId } });
  const seq = String(count + 1).padStart(3, "0");
  const row = await prisma.jobRequisition.create({
    data: {
      title: String(body.title),
      code: body.code || `REQ-${new Date().getFullYear()}-${seq}`,
      departmentId: body.departmentId || null,
      departmentName: String(body.departmentName),
      designationId: body.designationId ?? null,
      designationTitle: body.designationTitle ?? null,
      hiringManagerId: body.hiringManagerId ?? null,
      hiringManagerName: body.hiringManagerName ?? null,
      recruiterId: body.recruiterId ?? null,
      recruiterName: body.recruiterName ?? null,
      location: body.location || "Remote",
      employmentType: body.employmentType || "FULL_TIME",
      experienceMin: Number(body.experienceMin) || 0,
      experienceMax: Number(body.experienceMax) || 0,
      salaryMin: Number(body.salaryMin) || 0,
      salaryMax: Number(body.salaryMax) || 0,
      vacancies: Number(body.vacancies) || 1,
      filled: 0,
      status: (body.status as RequisitionStatus) || "DRAFT",
      priority: (body.priority as RequisitionPriority) || "MEDIUM",
      description: body.description || "",
      skills: toJsonArray(body.skills),
      postedDate: new Date(body.postedDate || new Date().toISOString()),
      targetCloseDate: body.targetCloseDate ? new Date(body.targetCloseDate) : null,
      closedDate: null,
      companyId,
    } as any,
  });
  return reqFromRow(row);
}

export async function updateRequisition(companyId: string, id: string, body: any): Promise<Requisition | null> {
  const existing = await prisma.jobRequisition.findFirst({ where: { id, companyId } });
  if (!existing) return null;

  const data: Record<string, any> = {};
  for (const key of [
    "title", "code", "departmentId", "departmentName", "designationId", "designationTitle",
    "hiringManagerId", "hiringManagerName", "recruiterId", "recruiterName", "location",
    "employmentType", "experienceMin", "experienceMax", "salaryMin", "salaryMax",
    "vacancies", "filled", "status", "priority", "description",
  ]) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  if (body.skills !== undefined) data.skills = toJsonArray(body.skills);
  if (body.postedDate !== undefined) data.postedDate = new Date(body.postedDate);
  if (body.targetCloseDate !== undefined) {
    data.targetCloseDate = body.targetCloseDate ? new Date(body.targetCloseDate) : null;
  }
  if (body.status === "FILLED" || body.status === "CLOSED" || body.status === "CANCELLED") {
    data.closedDate = existing.closedDate ?? new Date();
  }

  const row = await prisma.jobRequisition.update({ where: { id }, data });
  return reqFromRow(row);
}

export async function deleteRequisition(companyId: string, id: string): Promise<boolean> {
  const existing = await prisma.jobRequisition.findFirst({ where: { id, companyId } });
  if (!existing) return false;
  // onDelete: Cascade on Candidate.requisitionId and Interview.requisitionId
  // (and Interview.candidateId) handles cleanup at the DB level.
  await prisma.jobRequisition.delete({ where: { id } });
  return true;
}

// ─── Candidates ──────────────────────────────────────────────────────────

export interface CandidateFilters {
  requisitionId?: string | null;
  stage?: string | null;
  source?: string | null;
  search?: string | null;
}

export async function listCandidates(companyId: string, filters: CandidateFilters = {}): Promise<Candidate[]> {
  const where: Prisma.CandidateWhereInput = { companyId };
  if (filters.requisitionId) where.requisitionId = filters.requisitionId;
  if (filters.stage && filters.stage !== "all") where.stage = filters.stage as any;
  if (filters.source && filters.source !== "all") where.source = filters.source as any;

  const rows = await prisma.candidate.findMany({ where, orderBy: { appliedDate: "desc" } });
  let cands = rows.map(candFromRow);

  const search = filters.search?.trim().toLowerCase();
  if (search) {
    cands = cands.filter((c) =>
      `${c.firstName} ${c.lastName}`.toLowerCase().includes(search) ||
      c.email.toLowerCase().includes(search) ||
      c.phone.toLowerCase().includes(search) ||
      (c.currentCompany ?? "").toLowerCase().includes(search) ||
      c.skills.some((s) => s.toLowerCase().includes(search)),
    );
  }
  return cands;
}

export async function getCandidateById(companyId: string, id: string): Promise<Candidate | null> {
  const row = await prisma.candidate.findFirst({ where: { id, companyId } });
  return row ? candFromRow(row) : null;
}

export async function createCandidate(companyId: string, body: any): Promise<Candidate | { error: string }> {
  const requisition = await prisma.jobRequisition.findFirst({
    where: { id: body.requisitionId, companyId },
  });
  if (!requisition) return { error: "Requisition not found" };

  const row = await prisma.candidate.create({
    data: {
      requisitionId: String(body.requisitionId),
      firstName: String(body.firstName).trim(),
      lastName: String(body.lastName).trim(),
      email: String(body.email).trim().toLowerCase(),
      phone: String(body.phone || ""),
      location: body.location || "",
      currentCompany: body.currentCompany ?? null,
      currentDesignation: body.currentDesignation ?? null,
      experienceYears: Number(body.experienceYears) || 0,
      expectedSalary: body.expectedSalary != null ? Number(body.expectedSalary) : null,
      noticePeriodDays: body.noticePeriodDays != null ? Number(body.noticePeriodDays) : null,
      source: (body.source as CandidateSource) || "CAREER_SITE",
      resumeUrl: body.resumeUrl ?? null,
      linkedinUrl: body.linkedinUrl ?? null,
      skills: toJsonArray(body.skills),
      stage: (body.stage as CandidateStage) || "APPLIED",
      rating: body.rating != null ? Number(body.rating) : null,
      appliedDate: new Date(body.appliedDate || new Date().toISOString()),
      ownerId: body.ownerId ?? null,
      ownerName: body.ownerName ?? null,
      notes: body.notes ?? null,
      rejectionReason: body.rejectionReason ?? null,
      companyId,
    } as any,
  });
  return candFromRow(row);
}

export async function updateCandidate(companyId: string, id: string, body: any): Promise<Candidate | null> {
  const existing = await prisma.candidate.findFirst({ where: { id, companyId } });
  if (!existing) return null;

  const data: Record<string, any> = {};
  for (const key of [
    "requisitionId", "firstName", "lastName", "email", "phone", "location",
    "currentCompany", "currentDesignation", "experienceYears", "expectedSalary",
    "noticePeriodDays", "source", "resumeUrl", "linkedinUrl", "stage", "rating",
    "ownerId", "ownerName", "notes", "rejectionReason",
  ]) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  if (body.skills !== undefined) data.skills = toJsonArray(body.skills);
  if (body.appliedDate !== undefined) data.appliedDate = new Date(body.appliedDate);

  await prisma.$transaction(async (tx) => {
    const updated = await tx.candidate.update({ where: { id }, data });

    // Auto-bump requisition.filled when a candidate transitions to HIRED,
    // and reverse it if they move back out — scoped to the same company's
    // requisition only (findFirst with companyId guards this).
    if (existing.stage !== "HIRED" && updated.stage === "HIRED") {
      const req = await tx.jobRequisition.findFirst({ where: { id: updated.requisitionId, companyId } });
      if (req) {
        const newFilled = req.filled + 1;
        await tx.jobRequisition.update({
          where: { id: req.id },
          data: {
            filled: newFilled,
            ...(newFilled >= req.vacancies ? { status: "FILLED" as any, closedDate: new Date() } : {}),
          },
        });
      }
    } else if (existing.stage === "HIRED" && updated.stage !== "HIRED") {
      const req = await tx.jobRequisition.findFirst({ where: { id: updated.requisitionId, companyId } });
      if (req) {
        await tx.jobRequisition.update({
          where: { id: req.id },
          data: {
            filled: Math.max(0, req.filled - 1),
            ...(req.status === "FILLED" ? { status: "OPEN" as any, closedDate: null } : {}),
          },
        });
      }
    }
  });

  const row = await prisma.candidate.findUnique({ where: { id } });
  return row ? candFromRow(row) : null;
}

export async function deleteCandidate(companyId: string, id: string): Promise<boolean> {
  const existing = await prisma.candidate.findFirst({ where: { id, companyId } });
  if (!existing) return false;
  // onDelete: Cascade on Interview.candidateId handles cleanup.
  await prisma.candidate.delete({ where: { id } });
  return true;
}

// ─── Interviews ──────────────────────────────────────────────────────────

export interface InterviewFilters {
  candidateId?: string | null;
  requisitionId?: string | null;
  status?: string | null;
  round?: string | null;
  upcoming?: boolean;
}

export async function listInterviews(companyId: string, filters: InterviewFilters = {}): Promise<Interview[]> {
  const where: Prisma.InterviewWhereInput = { companyId };
  if (filters.candidateId) where.candidateId = filters.candidateId;
  if (filters.requisitionId) where.requisitionId = filters.requisitionId;
  if (filters.status && filters.status !== "all") where.status = filters.status as any;
  if (filters.round && filters.round !== "all") where.round = filters.round as any;
  if (filters.upcoming) {
    where.status = "SCHEDULED" as any;
    where.scheduledAt = { gte: new Date() };
  }

  const rows = await prisma.interview.findMany({ where, orderBy: { scheduledAt: "asc" } });
  return rows.map(intFromRow);
}

export async function getInterviewById(companyId: string, id: string): Promise<Interview | null> {
  const row = await prisma.interview.findFirst({ where: { id, companyId } });
  return row ? intFromRow(row) : null;
}

export async function createInterview(companyId: string, body: any): Promise<Interview | { error: string }> {
  const candidate = await prisma.candidate.findFirst({ where: { id: body.candidateId, companyId } });
  if (!candidate) return { error: "Candidate not found" };

  let created!: any;
  await prisma.$transaction(async (tx) => {
    created = await tx.interview.create({
      data: {
        candidateId: String(body.candidateId),
        requisitionId: candidate.requisitionId,
        round: body.round as any,
        scheduledAt: new Date(body.scheduledAt),
        durationMinutes: Number(body.durationMinutes) || 60,
        mode: (body.mode as InterviewMode) || "VIDEO",
        location: body.location ?? null,
        interviewerIds: toJsonArray(body.interviewerIds),
        interviewerNames: toJsonArray(body.interviewerNames),
        status: (body.status as InterviewStatus) || "SCHEDULED",
        recommendation: (body.recommendation as InterviewRecommendation) || "PENDING",
        rating: body.rating != null ? Number(body.rating) : null,
        feedback: body.feedback ?? null,
        strengths: body.strengths ?? null,
        weaknesses: body.weaknesses ?? null,
        companyId,
      } as any,
    });

    if (candidate.stage === "APPLIED" || candidate.stage === "SCREENING") {
      await tx.candidate.update({ where: { id: candidate.id }, data: { stage: "INTERVIEW" as any } });
    }
  });
  return intFromRow(created);
}

export async function updateInterview(companyId: string, id: string, body: any): Promise<Interview | null> {
  const existing = await prisma.interview.findFirst({ where: { id, companyId } });
  if (!existing) return null;

  const data: Record<string, any> = {};
  for (const key of [
    "round", "durationMinutes", "mode", "location", "status", "recommendation",
    "rating", "feedback", "strengths", "weaknesses",
  ]) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  if (body.scheduledAt !== undefined) data.scheduledAt = new Date(body.scheduledAt);
  if (body.interviewerIds !== undefined) data.interviewerIds = toJsonArray(body.interviewerIds);
  if (body.interviewerNames !== undefined) data.interviewerNames = toJsonArray(body.interviewerNames);

  const row = await prisma.interview.update({ where: { id }, data });
  return intFromRow(row);
}

export async function deleteInterview(companyId: string, id: string): Promise<boolean> {
  const existing = await prisma.interview.findFirst({ where: { id, companyId } });
  if (!existing) return false;
  await prisma.interview.delete({ where: { id } });
  return true;
}
