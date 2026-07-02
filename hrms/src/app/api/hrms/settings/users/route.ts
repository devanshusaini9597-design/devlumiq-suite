import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";

const ALLOWED_ROLES: string[] = [
  "SUPER_ADMIN",
  "HR_ADMIN",
  "HR_MANAGER",
  "PAYROLL_ADMIN",
  "MANAGER",
  "EMPLOYEE",
];
const VIEW_ROLES: string[] = ["SUPER_ADMIN", "HR_ADMIN"];
const ROLE_VALUES = [
  "SUPER_ADMIN",
  "HR_ADMIN",
  "HR_MANAGER",
  "PAYROLL_ADMIN",
  "MANAGER",
  "RECRUITER",
  "EMPLOYEE",
];

const userInclude = {
  department: { select: { id: true, name: true, code: true } },
  designation: { select: { id: true, title: true, level: true } },
} satisfies Prisma.EmployeeInclude;

function format(emp: Prisma.EmployeeGetPayload<{ include: typeof userInclude }>) {
  return {
    id: emp.id,
    employeeCode: emp.employeeCode,
    name: `${emp.firstName} ${emp.lastName}`,
    firstName: emp.firstName,
    lastName: emp.lastName,
    email: emp.email,
    phone: emp.phone,
    role: emp.role,
    employmentStatus: emp.employmentStatus,
    employmentType: emp.employmentType,
    workLocation: emp.workLocation,
    dateOfJoining: emp.dateOfJoining,
    updatedAt: emp.updatedAt,
    department: emp.department,
    designation: emp.designation,
  };
}

export async function GET(request: Request) {
  try {
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request, VIEW_ROLES);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;
    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "25"), 200);
    const skip = (page - 1) * limit;
    const search = searchParams.get("search") || "";
    const roleFilter = searchParams.get("roleFilter") || "";
    const status = searchParams.get("status") || "";
    const includeStats = searchParams.get("includeStats") === "true";

    const where: Prisma.EmployeeWhereInput = { companyId }; // ✅ MANDATORY tenant filter
    if (roleFilter) where.role = roleFilter;
    if (status) where.employmentStatus = status;
    if (search) {
      where.AND = {
        OR: [
          { firstName: { contains: search } },
          { lastName: { contains: search } },
          { email: { contains: search } },
          { employeeCode: { contains: search } },
        ],
      };
    }

    const total = await prisma.employee.count({ where });
    const employees = await prisma.employee.findMany({
      where,
      include: userInclude,
      orderBy: { updatedAt: "desc" },
      skip,
      take: limit,
    });

    let stats: Record<string, unknown> | null = null;
    if (includeStats) {
      const [active, terminated, byRole] = await Promise.all([
        prisma.employee.count({ where: { ...where, employmentStatus: "ACTIVE" } }),
        prisma.employee.count({ where: { ...where, employmentStatus: "TERMINATED" } }),
        prisma.employee.groupBy({
          by: ["role"],
          where,
          _count: { role: true },
        }),
      ]);
      const adminRoles = ["SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN"];
      const admins = byRole
        .filter((b) => adminRoles.includes(role))
        .reduce((sum, b) => sum + b._count.role, 0);
      stats = {
        total,
        active,
        terminated,
        admins,
        byRole: byRole.map((b) => ({ role: b.role, count: b._count.role })),
      };
    }

    return NextResponse.json({
      data: employees.map(format),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: { roles: ROLE_VALUES },
      role,
      ...(stats ? { stats } : {}),
    });
  } catch (error) {
    console.error("Settings Users GET Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 },
    );
  }
}
