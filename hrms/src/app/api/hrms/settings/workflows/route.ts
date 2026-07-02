import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

/**
 * SECURITY NOTE: this file replaces a previous implementation backed by a
 * single shared JSON file with NO companyId on any record — any tenant's
 * HR_ADMIN/SUPER_ADMIN could read, edit, or delete every other tenant's
 * workflow definitions. Every query below is scoped with companyId; the
 * id-based PATCH/DELETE additionally re-verify companyId before mutating.
 */

const WRITE_ROLES: string[] = ["SUPER_ADMIN", "HR_ADMIN"];

export interface WorkflowStep {
  id: string;
  name: string;
  type: "approval" | "notification" | "action" | "condition";
  assignee?: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  module: "Leave" | "Payroll" | "Recruitment" | "Expenses" | "Attendance";
  status: "Active" | "Paused" | "Draft";
  trigger: "manual" | "auto" | "scheduled";
  steps: WorkflowStep[];
  lastRun?: string | null;
  createdAt: string;
  updatedAt?: string;
}

const MODULE_TO_DB: Record<Workflow["module"], string> = {
  Leave: "LEAVE", Payroll: "PAYROLL", Recruitment: "RECRUITMENT",
  Expenses: "EXPENSES", Attendance: "ATTENDANCE",
};
const MODULE_FROM_DB: Record<string, Workflow["module"]> = {
  LEAVE: "Leave", PAYROLL: "Payroll", RECRUITMENT: "Recruitment",
  EXPENSES: "Expenses", ATTENDANCE: "Attendance",
};
const STATUS_TO_DB: Record<Workflow["status"], string> = {
  Active: "ACTIVE", Paused: "PAUSED", Draft: "DRAFT",
};
const STATUS_FROM_DB: Record<string, Workflow["status"]> = {
  ACTIVE: "Active", PAUSED: "Paused", DRAFT: "Draft",
};
const TRIGGER_TO_DB: Record<Workflow["trigger"], string> = {
  manual: "MANUAL", auto: "AUTO", scheduled: "SCHEDULED",
};
const TRIGGER_FROM_DB: Record<string, Workflow["trigger"]> = {
  MANUAL: "manual", AUTO: "auto", SCHEDULED: "scheduled",
};

function fromRow(row: any): Workflow {
  let steps: WorkflowStep[] = [];
  try {
    const parsed = JSON.parse(row.steps);
    if (Array.isArray(parsed)) steps = parsed;
  } catch {
    steps = [];
  }
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    module: MODULE_FROM_DB[row.module] ?? "Leave",
    status: STATUS_FROM_DB[row.status] ?? "Draft",
    trigger: TRIGGER_FROM_DB[row.trigger] ?? "manual",
    steps,
    lastRun: row.lastRun?.toISOString?.() ?? row.lastRun ?? null,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
    updatedAt: row.updatedAt?.toISOString?.() ?? row.updatedAt,
  };
}

const DEFAULT_WORKFLOW_DEFS: Array<Omit<Workflow, "id" | "createdAt" | "updatedAt" | "lastRun">> = [
  {
    name: "Leave Approval — Standard",
    description: "Manager approval followed by HR verification for all leave requests.",
    module: "Leave", status: "Active", trigger: "auto",
    steps: [
      { id: "s1", name: "Manager Review", type: "approval", assignee: "Reporting Manager" },
      { id: "s2", name: "HR Verification", type: "approval", assignee: "HR Team" },
      { id: "s3", name: "Employee Notification", type: "notification" },
    ],
  },
  {
    name: "Payroll Processing",
    description: "Monthly payroll validation and disbursement workflow.",
    module: "Payroll", status: "Active", trigger: "scheduled",
    steps: [
      { id: "s1", name: "Data Validation", type: "action" },
      { id: "s2", name: "Finance Approval", type: "approval", assignee: "Finance Head" },
      { id: "s3", name: "Process Payroll", type: "action" },
    ],
  },
  {
    name: "Offer Letter Generation",
    description: "Auto-generate offer letters after candidate selection.",
    module: "Recruitment", status: "Active", trigger: "manual",
    steps: [
      { id: "s1", name: "HR Review", type: "approval", assignee: "HR Manager" },
      { id: "s2", name: "Generate Document", type: "action" },
      { id: "s3", name: "Send to Candidate", type: "notification" },
    ],
  },
  {
    name: "Expense Approval — High Value",
    description: "Additional CFO approval for expenses above ₹50,000.",
    module: "Expenses", status: "Paused", trigger: "auto",
    steps: [
      { id: "s1", name: "Manager Approval", type: "approval", assignee: "Manager" },
      { id: "s2", name: "CFO Review", type: "approval", assignee: "CFO" },
      { id: "s3", name: "Financing", type: "action", assignee: "Finance" },
    ],
  },
  {
    name: "Attendance Regularization",
    description: "Approval flow for missed punch and shift changes.",
    module: "Attendance", status: "Draft", trigger: "manual",
    steps: [
      { id: "s1", name: "Employee Request", type: "action" },
      { id: "s2", name: "Manager Approval", type: "approval", assignee: "Manager" },
    ],
  },
];

async function ensureDefaultsSeed(companyId: string): Promise<void> {
  const existing = await prisma.hrmsWorkflow.count({ where: { companyId } });
  if (existing > 0) return;
  await prisma.hrmsWorkflow.createMany({
    data: DEFAULT_WORKFLOW_DEFS.map((w) => ({
      name: w.name,
      description: w.description,
      module: MODULE_TO_DB[w.module] as any,
      status: STATUS_TO_DB[w.status] as any,
      trigger: TRIGGER_TO_DB[w.trigger] as any,
      steps: JSON.stringify(w.steps),
      companyId,
    })),
  });
}

export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { role, companyId } = auth;

    await ensureDefaultsSeed(companyId);
    const rows = await prisma.hrmsWorkflow.findMany({ where: { companyId }, orderBy: { createdAt: "asc" } });
    const workflows = rows.map(fromRow);

    const stats = {
      total: workflows.length,
      active: workflows.filter((w) => w.status === "Active").length,
      paused: workflows.filter((w) => w.status === "Paused").length,
      draft: workflows.filter((w) => w.status === "Draft").length,
      modules: new Set(workflows.map((w) => w.module)).size,
      autoTriggered: workflows.filter((w) => w.trigger === "auto").length,
      scheduled: workflows.filter((w) => w.trigger === "scheduled").length,
    };
    return NextResponse.json({ data: workflows, stats, role });
  } catch (error) {
    console.error("Workflows GET Error:", error);
    return NextResponse.json({ error: "Failed to fetch workflows" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request, WRITE_ROLES);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { role, companyId } = auth;
    const body = await request.json();
    if (!body.name || !body.module) {
      return NextResponse.json({ error: "Missing required fields: name, module" }, { status: 400 });
    }
    if (!MODULE_TO_DB[body.module as Workflow["module"]]) {
      return NextResponse.json({ error: "Invalid module" }, { status: 400 });
    }

    const row = await prisma.hrmsWorkflow.create({
      data: {
        name: body.name,
        description: body.description || "",
        module: MODULE_TO_DB[body.module as Workflow["module"]] as any,
        status: STATUS_TO_DB[(body.status as Workflow["status"]) || "Draft"] as any,
        trigger: TRIGGER_TO_DB[(body.trigger as Workflow["trigger"]) || "manual"] as any,
        steps: JSON.stringify(Array.isArray(body.steps) ? body.steps : []),
        companyId,
      },
    });

    return NextResponse.json({ message: "Workflow created", data: fromRow(row), role }, { status: 201 });
  } catch (error) {
    console.error("Workflows POST Error:", error);
    return NextResponse.json({ error: "Failed to create workflow" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAuth(request, WRITE_ROLES);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { role, companyId } = auth;
    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ error: "Workflow id is required" }, { status: 400 });
    }

    // companyId-scoped lookup — this is the path that previously had no
    // tenant check at all (any WRITE_ROLES user could edit any company's
    // workflow by guessing/knowing its id).
    const existing = await prisma.hrmsWorkflow.findFirst({ where: { id: body.id, companyId } });
    if (!existing) {
      return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
    }

    const data: Record<string, any> = {};
    if (typeof body.name === "string") data.name = body.name;
    if (typeof body.description === "string") data.description = body.description;
    if (body.module && MODULE_TO_DB[body.module as Workflow["module"]]) {
      data.module = MODULE_TO_DB[body.module as Workflow["module"]];
    }
    if (body.status && STATUS_TO_DB[body.status as Workflow["status"]]) {
      data.status = STATUS_TO_DB[body.status as Workflow["status"]];
    }
    if (body.trigger && TRIGGER_TO_DB[body.trigger as Workflow["trigger"]]) {
      data.trigger = TRIGGER_TO_DB[body.trigger as Workflow["trigger"]];
    }
    if (Array.isArray(body.steps)) data.steps = JSON.stringify(body.steps);
    if (body.lastRun !== undefined) data.lastRun = body.lastRun ? new Date(body.lastRun) : null;

    const row = await prisma.hrmsWorkflow.update({ where: { id: existing.id }, data });
    return NextResponse.json({ message: "Workflow updated", data: fromRow(row), role });
  } catch (error) {
    console.error("Workflows PATCH Error:", error);
    return NextResponse.json({ error: "Failed to update workflow" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAuth(request, WRITE_ROLES);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { role, companyId } = auth;
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Workflow id is required" }, { status: 400 });
    }

    // companyId-scoped delete — same fix as PATCH above.
    const existing = await prisma.hrmsWorkflow.findFirst({ where: { id, companyId } });
    if (!existing) {
      return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
    }

    await prisma.hrmsWorkflow.delete({ where: { id: existing.id } });
    return NextResponse.json({ message: "Workflow deleted", role });
  } catch (error) {
    console.error("Workflows DELETE Error:", error);
    return NextResponse.json({ error: "Failed to delete workflow" }, { status: 500 });
  }
}
