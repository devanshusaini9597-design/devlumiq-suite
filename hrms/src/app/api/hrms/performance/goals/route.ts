import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";
import { enforcePlanFeature } from "@/lib/plan-gate";
import { recordUsage } from "@/lib/usage-meter";

const ALLOWED_ROLES: string[] = [
  "SUPER_ADMIN",
  "HR_ADMIN",
  "HR_MANAGER",
  "PAYROLL_ADMIN",
  "MANAGER",
  "EMPLOYEE",
];

const HR_ROLES: string[] = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

const GOAL_CATEGORIES = [
  "ORGANIZATIONAL",
  "DEPARTMENTAL",
  "INDIVIDUAL",
  "DEVELOPMENT",
] as const;
const GOAL_STATUSES = [
  "DRAFT",
  "APPROVED",
  "ACTIVE",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
] as const;

const goalInclude = {
  employee: {
    select: {
      id: true,
      employeeCode: true,
      firstName: true,
      lastName: true,
      email: true,
      department: { select: { id: true, name: true, code: true } },
      designation: { select: { id: true, title: true } },
    },
  },
} satisfies Prisma.PerformanceGoalInclude;

function formatGoal(
  goal: Prisma.PerformanceGoalGetPayload<{ include: typeof goalInclude }>,
) {
  return {
    ...goal,
    milestones: goal.milestones ? JSON.parse(goal.milestones) : [],
  };
}

// GET /api/hrms/performance/goals
export async function GET(request: Request) {
  try {
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;

    const blocked = await enforcePlanFeature(companyId, "performance");
    if (blocked) return blocked;
    void recordUsage(companyId, "api_calls");

    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const employeeId = searchParams.get("employeeId") || "";
    const category = searchParams.get("category") || "";
    const status = searchParams.get("status") || "";
    const departmentId = searchParams.get("departmentId") || "";
    const includeStats = searchParams.get("includeStats") === "true";

    // Resolve viewer employee id from authUser.id for role-based filtering
    let viewerEmployeeId: string | null = null;
    if (role === "EMPLOYEE" || role === "MANAGER") {
      const emp = await prisma.employee.findFirst({
        where: { userId: auth.authUser.id, companyId },
        select: { id: true },
      });
      if (emp) viewerEmployeeId = emp.id;
    }

    const where: Prisma.PerformanceGoalWhereInput = { companyId }; // ✅ MANDATORY tenant filter

    if (role === "EMPLOYEE" && viewerEmployeeId) {
      where.employeeId = viewerEmployeeId;
    } else if (role === "MANAGER" && viewerEmployeeId) {
      const manager = await prisma.employee.findUnique({
        where: { id: viewerEmployeeId, companyId },
        include: { subordinates: { select: { id: true } } },
      });
      if (manager) {
        const teamIds = manager.subordinates.map((s) => s.id);
        teamIds.push(viewerEmployeeId);
        where.employeeId = { in: teamIds };
      }
    }

    if (employeeId && ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER"].includes(role)) {
      where.employeeId = employeeId;
    }
    if (category) where.category = category;
    if (status) where.status = status;
    if (departmentId) {
      const deptEmployees = await prisma.employee.findMany({
        where: { departmentId, companyId },
        select: { id: true },
      });
      where.employeeId = { in: deptEmployees.map((e) => e.id) };
    }

    const total = await prisma.performanceGoal.count({ where });
    const goals = await prisma.performanceGoal.findMany({
      where,
      include: goalInclude,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    });

    const formatted = goals.map(formatGoal);

    let stats: Record<string, any> | null = null;
    if (includeStats) {
      const statusBreakdown = await prisma.performanceGoal.groupBy({
        by: ["status"],
        where,
        _count: { status: true },
      });
      const categoryBreakdown = await prisma.performanceGoal.groupBy({
        by: ["category"],
        where,
        _count: { category: true },
      });
      const progress = await prisma.performanceGoal.aggregate({
        where,
        _avg: { progressPercentage: true },
      });
      const completedCount = await prisma.performanceGoal.count({
        where: { ...where, status: "COMPLETED" },
      });
      const atRiskCount = await prisma.performanceGoal.count({
        where: {
          ...where,
          status: { in: ["ACTIVE", "APPROVED"] },
          endDate: { lt: new Date() },
          NOT: { progressPercentage: 100 },
        },
      });
      stats = {
        total,
        avgProgress: progress._avg.progressPercentage || 0,
        completed: completedCount,
        atRisk: atRiskCount,
        statusBreakdown: statusBreakdown.map((s) => ({
          status: s.status,
          count: s._count.status,
        })),
        categoryBreakdown: categoryBreakdown.map((c) => ({
          category: c.category,
          count: c._count.category,
        })),
      };
    }

    const response: Record<string, any> = {
      data: formatted,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        categories: GOAL_CATEGORIES,
        statuses: GOAL_STATUSES,
      },
      role,
    };
    if (stats) response.stats = stats;
    return NextResponse.json(response);
  } catch (error) {
    console.error("Goals GET API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch goals" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/performance/goals
export async function POST(request: Request) {
  try {
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;

    const blocked = await enforcePlanFeature(companyId, "performance");
    if (blocked) return blocked;
    void recordUsage(companyId, "api_calls");

    if (!["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER"].includes(role)) {
      return NextResponse.json(
        { error: "Insufficient permissions to create goal" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const required = [
      "employeeId",
      "assignedBy",
      "title",
      "category",
      "targetValue",
      "unit",
      "startDate",
      "endDate",
    ];
    for (const f of required) {
      if (body[f] === undefined || body[f] === null || body[f] === "") {
        return NextResponse.json(
          { error: `Missing required field: ${f}` },
          { status: 400 },
        );
      }
    }

    const employee = await prisma.employee.findUnique({
      where: { id: body.employeeId, companyId }, // ✅ MANDATORY tenant filter
    });
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const goal = await prisma.performanceGoal.create({
      data: {
        employeeId: body.employeeId,
        assignedBy: body.assignedBy,
        title: body.title,
        description: body.description ?? null,
        category: body.category,
        targetValue: parseFloat(body.targetValue),
        unit: body.unit,
        currentValue:
          body.currentValue !== undefined ? parseFloat(body.currentValue) : 0,
        startDate: new Date(body.startDate),
        endDate: new Date(body.endDate),
        status: body.status || "ACTIVE",
        progressPercentage:
          body.progressPercentage !== undefined
            ? parseFloat(body.progressPercentage)
            : 0,
        milestones: body.milestones
          ? JSON.stringify(body.milestones)
          : JSON.stringify([]),
        companyId, // ✅ MANDATORY tenant filter
      },
      include: goalInclude,
    });

    return NextResponse.json(
      { message: "Goal created successfully", data: formatGoal(goal) },
      { status: 201 },
    );
  } catch (error) {
    console.error("Goals POST API Error:", error);
    return NextResponse.json(
      { error: "Failed to create goal" },
      { status: 500 },
    );
  }
}
