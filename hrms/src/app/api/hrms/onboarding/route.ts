import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";

const ALLOWED_ROLES: string[] = [
  "SUPER_ADMIN",
  "HR_ADMIN",
  "HR_MANAGER",
  "PAYROLL_ADMIN",
  "MANAGER",
  "EMPLOYEE",
];

const HR_ROLES: string[] = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

const STATUSES = [
  "NOT_STARTED",
  "DOCUMENTS_PENDING",
  "IN_PROGRESS",
  "COMPLETED",
  "OVERDUE",
] as const;

const onboardingInclude = {
  employee: {
    select: {
      id: true,
      employeeCode: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      dateOfJoining: true,
      workLocation: true,
      department: { select: { id: true, name: true, code: true } },
      designation: { select: { id: true, title: true, level: true } },
      manager: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          employeeCode: true,
        },
      },
    },
  },
} satisfies Prisma.OnboardingInclude;

function formatOnboarding(
  onb: Prisma.OnboardingGetPayload<{ include: typeof onboardingInclude }>,
) {
  return {
    ...onb,
    checklist: onb.checklist ? JSON.parse(onb.checklist) : [],
  };
}

// GET /api/hrms/onboarding
export async function GET(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { companyId, role } = auth;
    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const status = searchParams.get("status") || "";
    const departmentId = searchParams.get("departmentId") || "";
    const employeeId = searchParams.get("employeeId") || "";
    const includeStats = searchParams.get("includeStats") === "true";
    const search = searchParams.get("search") || "";

    // Resolve employee id from authUser.id for role-based filtering
    let viewerEmployeeId: string | null = null;
    if (role === "EMPLOYEE" || role === "MANAGER") {
      const emp = await prisma.employee.findFirst({
        where: { userId: auth.authUser.id, companyId },
        select: { id: true },
      });
      if (emp) viewerEmployeeId = emp.id;
    }

    const where: Prisma.OnboardingWhereInput = { companyId }; // ✅ MANDATORY tenant filter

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

    if (employeeId && HR_ROLES.includes(role)) where.employeeId = employeeId;
    if (status) where.status = status;
    if (departmentId) {
      const deptEmployees = await prisma.employee.findMany({
        where: { departmentId, companyId },
        select: { id: true },
      });
      where.employeeId = { in: deptEmployees.map((e) => e.id) };
    }

    if (search) {
      const matchingEmployees = await prisma.employee.findMany({
        where: {
          companyId,
          OR: [
            { firstName: { contains: search } },
            { lastName: { contains: search } },
            { employeeCode: { contains: search } },
            { department: { name: { contains: search } } },
          ],
        },
        select: { id: true },
      });
      const searchIds = matchingEmployees.map((e) => e.id);
      if (searchIds.length === 0) {
        const emptyResponse: Record<string, any> = {
          data: [],
          pagination: { total: 0, page, limit, totalPages: 0 },
          filters: { statuses: STATUSES },
          role,
        };
        if (includeStats) {
          emptyResponse.stats = {
            total: 0,
            avgProgress: 0,
            completed: 0,
            inFlight: 0,
            overdue: 0,
            statusBreakdown: [],
          };
        }
        return NextResponse.json(emptyResponse);
      }
      if (where.employeeId) {
        if (typeof where.employeeId === "string") {
          where.employeeId = searchIds.includes(where.employeeId)
            ? where.employeeId
            : { in: [] };
        } else if (
          typeof where.employeeId === "object" &&
          "in" in where.employeeId
        ) {
          const existing = (where.employeeId as { in: string[] }).in;
          where.employeeId = {
            in: existing.filter((id) => searchIds.includes(id)),
          };
        }
      } else {
        where.employeeId = { in: searchIds };
      }
    }

    const total = await prisma.onboarding.count({ where });
    const items = await prisma.onboarding.findMany({
      where,
      include: onboardingInclude,
      skip,
      take: limit,
      orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
    });
    const formatted = items.map(formatOnboarding);

    let stats: Record<string, any> | null = null;
    if (includeStats) {
      const statusBreakdown = await prisma.onboarding.groupBy({
        by: ["status"],
        where,
        _count: { status: true },
      });
      const progress = await prisma.onboarding.aggregate({
        where,
        _avg: { progressPercentage: true },
      });
      const today = new Date();
      const overdueCount = await prisma.onboarding.count({
        where: {
          ...where,
          targetCompletionDate: { lt: today },
          status: { notIn: ["COMPLETED"] },
        },
      });
      const completedCount = await prisma.onboarding.count({
        where: { ...where, status: "COMPLETED" },
      });
      const inFlight = await prisma.onboarding.count({
        where: { ...where, status: { notIn: ["COMPLETED", "OVERDUE"] } },
      });
      stats = {
        total,
        avgProgress: progress._avg.progressPercentage || 0,
        completed: completedCount,
        inFlight,
        overdue: overdueCount,
        statusBreakdown: statusBreakdown.map((s) => ({
          status: s.status,
          count: s._count.status,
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
      filters: { statuses: STATUSES },
      role,
    };
    if (stats) response.stats = stats;
    return NextResponse.json(response);
  } catch (error) {
    console.error("Onboarding GET API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch onboarding records" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/onboarding
export async function POST(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { companyId, role } = auth;

    if (!HR_ROLES.includes(role)) {
      return NextResponse.json(
        { error: "Insufficient permissions to create onboarding" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const required = [
      "employeeId",
      "startDate",
      "targetCompletionDate",
      "hrPartnerId",
      "checklist",
    ];
    for (const f of required) {
      if (body[f] === undefined || body[f] === null || body[f] === "") {
        return NextResponse.json(
          { error: `Missing required field: ${f}` },
          { status: 400 },
        );
      }
    }

    // Reject duplicates (employeeId is unique on Onboarding)
    const existing = await prisma.onboarding.findFirst({
      where: { employeeId: body.employeeId, companyId }, // ✅ MANDATORY tenant filter
    });
    if (existing) {
      return NextResponse.json(
        { error: "Onboarding already exists for this employee" },
        { status: 409 },
      );
    }

    const tasks = Array.isArray(body.checklist) ? body.checklist : [];
    const completedTasks = tasks.filter(
      (t: any) => t.status === "COMPLETED",
    ).length;
    const totalTasks = tasks.length || 0;
    const progressPercentage =
      body.progressPercentage !== undefined
        ? parseFloat(body.progressPercentage)
        : totalTasks
          ? Math.round((completedTasks / totalTasks) * 100)
          : 0;

    const created = await prisma.onboarding.create({
      data: {
        employeeId: body.employeeId,
        status: body.status || "IN_PROGRESS",
        checklist: JSON.stringify(tasks),
        startDate: new Date(body.startDate),
        targetCompletionDate: new Date(body.targetCompletionDate),
        actualCompletionDate: body.actualCompletionDate
          ? new Date(body.actualCompletionDate)
          : null,
        hrPartnerId: body.hrPartnerId,
        buddyId: body.buddyId || null,
        orientationScheduled: body.orientationScheduled === true,
        orientationDate: body.orientationDate
          ? new Date(body.orientationDate)
          : null,
        orientationCompleted: body.orientationCompleted === true,
        completedTasks,
        totalTasks,
        progressPercentage,
        notes: body.notes || null,
        companyId, // ✅ MANDATORY tenant filter
      },
      include: onboardingInclude,
    });

    return NextResponse.json(
      {
        message: "Onboarding created successfully",
        data: formatOnboarding(created),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Onboarding POST API Error:", error);
    return NextResponse.json(
      { error: "Failed to create onboarding" },
      { status: 500 },
    );
  }
}
