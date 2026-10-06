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

const VIEW_ROLES: string[] = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

const ACTIONS = [
  "CREATE",
  "UPDATE",
  "DELETE",
  "HARD_DELETE",
  "TERMINATE",
  "VIEW",
  "LOGIN",
  "LOGOUT",
  "EXPORT",
  "IMPORT",
  "ASSIGN",
  "RETURN",
  "APPROVE",
  "REJECT",
  "DOWNLOAD",
] as const;

const MODULES = [
  "Auth",
  "People",
  "Payroll",
  "Leave",
  "Settings",
  "Documents",
  "Performance",
  "Onboarding",
  "Assets",
  "Training",
  "Recruitment",
] as const;

function severityFromAction(action: string): "info" | "warn" | "critical" {
  if (["DELETE", "HARD_DELETE", "TERMINATE", "REJECT"].includes(action)) return "critical";
  if (["UPDATE", "APPROVE", "EXPORT", "LOGOUT"].includes(action)) return "warn";
  return "info";
}

const auditInclude = {
  employee: {
    select: {
      id: true,
      employeeCode: true,
      firstName: true,
      lastName: true,
      email: true,
    },
  },
} satisfies Prisma.AuditLogInclude;

function format(
  log: Prisma.AuditLogGetPayload<{ include: typeof auditInclude }>,
) {
  return {
    id: log.id,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    module: log.module,
    description: log.description,
    performedBy: log.performedBy,
    performedAt: log.performedAt,
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
    severity: severityFromAction(log.action),
    actor: log.employee
      ? {
          id: log.employee.id,
          name: `${log.employee.firstName} ${log.employee.lastName}`,
          email: log.employee.email,
          employeeCode: log.employee.employeeCode,
        }
      : null,
    oldValues: log.oldValues ? safeParse(log.oldValues) : null,
    newValues: log.newValues ? safeParse(log.newValues) : null,
  };
}

function safeParse(s: string | null) {
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

// GET /api/hrms/audit-logs
export async function GET(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    // PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request, VIEW_ROLES);
    if (!auth) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { companyId, role } = auth;
    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "25"), 200);
    const skip = (page - 1) * limit;

    const search = searchParams.get("search") || "";
    const action = searchParams.get("action") || "";
    const module = searchParams.get("module") || "";
    const entityType = searchParams.get("entityType") || "";
    const severity = searchParams.get("severity") as
      | "info"
      | "warn"
      | "critical"
      | null;
    const performedBy = searchParams.get("performedBy") || "";
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const includeStats = searchParams.get("includeStats") === "true";

    const where: Prisma.AuditLogWhereInput = { companyId }; // MANDATORY tenant filter
    if (action) where.action = action;
    if (module) where.module = module;
    if (entityType) where.entityType = entityType;
    if (performedBy) where.performedBy = performedBy;
    if (from || to) {
      where.performedAt = {};
      if (from) (where.performedAt as Prisma.DateTimeFilter).gte = new Date(from);
      if (to) (where.performedAt as Prisma.DateTimeFilter).lte = new Date(to);
    }
    if (severity) {
      const map: Record<string, string[]> = {
        critical: ["DELETE", "REJECT"],
        warn: ["UPDATE", "APPROVE", "EXPORT", "LOGOUT"],
        info: ["CREATE", "VIEW", "LOGIN"],
      };
      where.action = { in: map[severity] || [] };
    }
    if (search) {
      where.AND = {
        OR: [
          { description: { contains: search } },
          { entityType: { contains: search } },
          { module: { contains: search } },
        ],
      };
    }

    const total = await prisma.auditLog.count({ where });
    const logs = await prisma.auditLog.findMany({
      where,
      include: auditInclude,
      orderBy: { performedAt: "desc" },
      skip,
      take: limit,
    });

    let stats: Record<string, unknown> | null = null;
    if (includeStats) {
      const now = new Date();
      const since24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const since7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const [last24h, last7d, signIns24h, criticals7d, distinctActors] =
        await Promise.all([
          prisma.auditLog.count({ where: { ...where, performedAt: { gte: since24h } } }),
          prisma.auditLog.count({ where: { ...where, performedAt: { gte: since7d } } }),
          prisma.auditLog.count({
            where: { ...where, action: "LOGIN", performedAt: { gte: since24h } },
          }),
          prisma.auditLog.count({
            where: {
              ...where,
              action: { in: ["DELETE", "HARD_DELETE", "TERMINATE", "REJECT"] },
              performedAt: { gte: since7d },
            },
          }),
          prisma.auditLog.findMany({
            where: { ...where, performedAt: { gte: since7d } },
            select: { performedBy: true },
            distinct: ["performedBy"],
          }),
        ]);

      const actionBreakdown = await prisma.auditLog.groupBy({
        by: ["action"],
        where,
        _count: { action: true },
      });
      const moduleBreakdown = await prisma.auditLog.groupBy({
        by: ["module"],
        where,
        _count: { module: true },
      });

      stats = {
        total,
        last24h,
        last7d,
        signIns24h,
        criticals7d,
        uniqueActors7d: distinctActors.length,
        actionBreakdown: actionBreakdown.map((a) => ({
          action: a.action,
          count: a._count.action,
        })),
        moduleBreakdown: moduleBreakdown.map((m) => ({
          module: m.module,
          count: m._count.module,
        })),
      };
    }

    return NextResponse.json({
      data: logs.map(format),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: { actions: ACTIONS, modules: MODULES },
      role,
      ...(stats ? { stats } : {}),
    });
  } catch (error) {
    console.error("Audit Logs GET API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch audit logs" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/audit-logs — emit a log entry
export async function POST(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    // PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { companyId, role } = auth;

    const body = await request.json();
    const required = [
      "action",
      "entityType",
      "performedBy",
      "module",
      "description",
    ];
    for (const f of required) {
      if (!body[f]) {
        return NextResponse.json(
          { error: `Missing required field: ${f}` },
          { status: 400 },
        );
      }
    }
    if (!ACTIONS.includes(body.action)) {
      return NextResponse.json(
        { error: `Invalid action: ${body.action}` },
        { status: 400 },
      );
    }

    const employee = await prisma.employee.findFirst({
      where: { id: body.performedBy, companyId }, // ✅ MANDATORY tenant filter
      select: { id: true },
    });
    if (!employee) {
      return NextResponse.json(
        { error: "performedBy employee not found" },
        { status: 404 },
      );
    }

    const created = await prisma.auditLog.create({
      data: {
        action: body.action,
        entityType: body.entityType,
        entityId: body.entityId || null,
        performedBy: body.performedBy,
        oldValues: body.oldValues ? JSON.stringify(body.oldValues) : null,
        newValues: body.newValues ? JSON.stringify(body.newValues) : null,
        ipAddress:
          body.ipAddress ||
          request.headers.get("x-forwarded-for") ||
          request.headers.get("x-real-ip") ||
          null,
        userAgent: body.userAgent || request.headers.get("user-agent") || null,
        module: body.module,
        description: body.description,
        companyId, // ✅ C4: Add companyId to AuditLog
      },
      include: auditInclude,
    });

    return NextResponse.json(
      { message: "Audit log recorded", data: format(created), role },
      { status: 201 },
    );
  } catch (error) {
    console.error("Audit Logs POST API Error:", error);
    return NextResponse.json(
      { error: "Failed to record audit log" },
      { status: 500 },
    );
  }
}
