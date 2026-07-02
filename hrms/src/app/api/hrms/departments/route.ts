import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";

// GET /api/hrms/departments - Get all departments
export async function GET(request: Request) {
  try {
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

    // Pagination
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    // Filters
    const search = searchParams.get("search") || "";
    const parentDepartmentId = searchParams.get("parentDepartmentId") || "";
    const location = searchParams.get("location") || "";
    const includeInactive = searchParams.get("includeInactive") === "true";
    const includeStats = searchParams.get("includeStats") === "true";

    // Build where clause - MANDATORY companyId filter
    const where: Prisma.DepartmentWhereInput = {
      companyId, // ✅ MANDATORY: Verified by server-auth
    };

    // Search filter (contains-only; portable across Postgres/MySQL)
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { code: { contains: search } },
        { description: { contains: search } },
      ];
    }

    // Parent department filter
    if (parentDepartmentId) {
      if (parentDepartmentId === "null") {
        where.parentDepartmentId = null;
      } else {
        where.parentDepartmentId = parentDepartmentId;
      }
    }

    // Location filter
    if (location) {
      where.location = location;
    }

    // Get total count
    const total = await prisma.department.count({ where });

    // Get departments
    const departments = await prisma.department.findMany({
      where,
      include: {
        head: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            email: true,
            designation: {
              select: {
                title: true,
              },
            },
          },
        },
        parentDepartment: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        _count: {
          select: {
            employees: true,
            subDepartments: true,
            designations: true,
          },
        },
      },
      skip,
      take: limit,
      orderBy: { name: "asc" },
    });

    // Add additional stats if requested
    let departmentsWithStats = departments;

    if (
      includeStats &&
      ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role)
    ) {
      departmentsWithStats = await Promise.all(
        departments.map(async (dept) => {
          // Get active employee count
          const activeEmployees = await prisma.employee.count({
            where: {
              departmentId: dept.id,
              employmentStatus: "ACTIVE",
              companyId, // ✅ MANDATORY tenant filter
            },
          });

          // Get average salary if authorized
          let avgSalary = null;
          if (["SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN"].includes(role)) {
            const salaryStats = await prisma.employee.aggregate({
              where: {
                departmentId: dept.id,
                employmentStatus: "ACTIVE",
                companyId, // ✅ MANDATORY tenant filter
              },
              _avg: {
                annualCTC: true,
              },
            });
            avgSalary = salaryStats._avg.annualCTC;
          }

          // Get recent hires (last 30 days)
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

          const recentHires = await prisma.employee.count({
            where: {
              departmentId: dept.id,
              dateOfJoining: { gte: thirtyDaysAgo },
              companyId, // ✅ MANDATORY tenant filter
            },
          });

          return {
            ...dept,
            stats: {
              activeEmployees,
              avgSalary,
              recentHires,
            },
          };
        }),
      );
    }

    // Get unique locations for filtering
    const locations = await prisma.department.findMany({
      where: {
        location: { not: null },
        companyId, // ✅ MANDATORY tenant filter
      },
      select: {
        location: true,
      },
      distinct: ["location"],
    });

    return NextResponse.json({
      data: departmentsWithStats,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        locations: locations
          .map((l) => l.location)
          .filter((l): l is string => l !== null),
      },
      role,
    });
  } catch (error) {
    console.error("Departments API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch departments" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/departments - Create new department
export async function POST(request: Request) {
  try {
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;

    // Check permissions
    if (!["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role)) {
      return NextResponse.json(
        { error: "Insufficient permissions to create department" },
        { status: 403 },
      );
    }

    const body = await request.json();

    // Validate required fields
    if (!body.name) {
      return NextResponse.json(
        { error: "Department name is required" },
        { status: 400 },
      );
    }

    if (!body.code) {
      return NextResponse.json(
        { error: "Department code is required" },
        { status: 400 },
      );
    }

    // Check if code already exists
    const existingDepartment = await prisma.department.findFirst({
      where: {
        code: body.code,
        companyId, // ✅ MANDATORY tenant filter
      },
    });

    if (existingDepartment) {
      return NextResponse.json(
        { error: "Department code already exists" },
        { status: 409 },
      );
    }

    // Validate parent department if provided (must be in same company)
    if (body.parentDepartmentId) {
      const parentDept = await prisma.department.findFirst({
        where: { id: body.parentDepartmentId, companyId }, // ✅ MANDATORY tenant filter
      });

      if (!parentDept) {
        return NextResponse.json(
          { error: "Parent department not found" },
          { status: 404 },
        );
      }
    }

    // Validate head if provided (must be in same company)
    if (body.headId) {
      const head = await prisma.employee.findFirst({
        where: { id: body.headId, companyId }, // ✅ MANDATORY tenant filter
      });

      if (!head) {
        return NextResponse.json(
          { error: "Department head employee not found" },
          { status: 404 },
        );
      }
    }

    // Prepare department data
    const departmentData: Prisma.DepartmentCreateInput = {
      name: body.name,
      code: body.code,
      description: body.description || null,
      location: body.location || null,
      costCenter: body.costCenter || null,
      company: { connect: { id: companyId } }, // ✅ MANDATORY tenant filter
      head: body.headId ? { connect: { id: body.headId } } : undefined,
      parentDepartment: body.parentDepartmentId
        ? { connect: { id: body.parentDepartmentId } }
        : undefined,
    };

    // Create department
    const department = await prisma.department.create({
      data: departmentData,
      include: {
        head: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            email: true,
          },
        },
        parentDepartment: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        _count: {
          select: {
            employees: true,
            subDepartments: true,
            designations: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Department created successfully",
        data: department,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create Department API Error:", error);
    return NextResponse.json(
      { error: "Failed to create department" },
      { status: 500 },
    );
  }
}
