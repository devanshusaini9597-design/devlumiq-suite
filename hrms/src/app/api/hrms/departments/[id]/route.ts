import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

// GET /api/hrms/departments/[id] - Get single department
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const { companyId, role } = auth;
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Department ID is required" },
        { status: 400 },
      );
    }

    const includeEmployees = searchParams.get("includeEmployees") === "true";

    const department = await prisma.department.findFirst({
      where: {
        id,
        companyId,
      },
      include: {
        head: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            email: true,
            phone: true,
            designation: {
              select: {
                title: true,
                level: true,
              },
            },
          },
        },
        parentDepartment: {
          select: {
            id: true,
            name: true,
            code: true,
            location: true,
          },
        },
        subDepartments: {
          select: {
            id: true,
            name: true,
            code: true,
            _count: {
              select: {
                employees: true,
              },
            },
          },
        },
        designations: {
          select: {
            id: true,
            title: true,
            code: true,
            level: true,
            _count: {
              select: {
                employees: true,
              },
            },
          },
          orderBy: {
            level: "asc",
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

    if (!department) {
      return NextResponse.json(
        { error: "Department not found" },
        { status: 404 },
      );
    }

    // Get additional stats
    let additionalData: any = {};

    if (["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role)) {
      // Get employee statistics
      const activeEmployees = await prisma.employee.count({
        where: {
          departmentId: id,
          companyId,
          employmentStatus: "ACTIVE",
        },
      });

      const employmentTypeBreakdown = await prisma.employee.groupBy({
        by: ["employmentType"],
        where: {
          departmentId: id,
          companyId,
          employmentStatus: "ACTIVE",
        },
        _count: {
          employmentType: true,
        },
      });

      // Get average salary if authorized
      let avgSalary = null;
      let totalPayroll = null;
      if (["SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN"].includes(role)) {
        const salaryStats = await prisma.employee.aggregate({
          where: {
            departmentId: id,
            companyId,
            employmentStatus: "ACTIVE",
          },
          _avg: {
            annualCTC: true,
          },
          _sum: {
            annualCTC: true,
          },
        });
        avgSalary = salaryStats._avg.annualCTC;
        totalPayroll = salaryStats._sum.annualCTC;
      }

      // Get recent hires (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentHires = await prisma.employee.findMany({
        where: {
          departmentId: id,
          companyId,
          dateOfJoining: { gte: thirtyDaysAgo },
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          employeeCode: true,
          dateOfJoining: true,
          designation: {
            select: {
              title: true,
            },
          },
        },
        orderBy: {
          dateOfJoining: "desc",
        },
        take: 10,
      });

      // Get attendance rate for current month
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const departmentEmployees = await prisma.employee.findMany({
        where: {
          departmentId: id,
          companyId,
          employmentStatus: "ACTIVE",
        },
        select: { id: true },
      });

      const employeeIds = departmentEmployees.map((e) => e.id);

      const attendanceStats = await prisma.attendance.groupBy({
        by: ["status"],
        where: {
          employeeId: { in: employeeIds },
          date: { gte: startOfMonth },
        },
        _count: {
          status: true,
        },
      });

      additionalData = {
        stats: {
          activeEmployees,
          avgSalary,
          totalPayroll,
          employmentTypeBreakdown,
          attendanceStats,
        },
        recentHires,
      };

      // Include employee list if requested
      if (includeEmployees) {
        const employees = await prisma.employee.findMany({
          where: {
            departmentId: id,
            companyId,
          },
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            email: true,
            employmentStatus: true,
            employmentType: true,
            dateOfJoining: true,
            designation: {
              select: {
                title: true,
                level: true,
              },
            },
            manager: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
          orderBy: {
            firstName: "asc",
          },
        });

        additionalData.employees = employees;
      }
    }

    return NextResponse.json({
      data: department,
      ...additionalData,
      role,
    });
  } catch (error) {
    console.error("Get Department API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch department" },
      { status: 500 },
    );
  }
}

// PUT /api/hrms/departments/[id] - Update department
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions to update department" },
        { status: 403 },
      );
    }

    const { companyId, role } = auth;
    const { id } = await context.params;
    const body = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: "Department ID is required" },
        { status: 400 },
      );
    }

    const existingDepartment = await prisma.department.findFirst({
      where: {
        id,
        companyId,
      },
    });

    if (!existingDepartment) {
      return NextResponse.json(
        { error: "Department not found" },
        { status: 404 },
      );
    }

    // Check for code uniqueness if code is being updated
    if (body.code && body.code !== existingDepartment.code) {
      const codeExists = await prisma.department.findFirst({
        where: {
          code: body.code,
          id: { not: id },
          companyId,
        },
      });

      if (codeExists) {
        return NextResponse.json(
          { error: "Department code already exists" },
          { status: 409 },
        );
      }
    }

    // Validate parent department if being updated
    if (
      body.parentDepartmentId !== undefined &&
      body.parentDepartmentId !== null
    ) {
      // Prevent circular reference
      if (body.parentDepartmentId === id) {
        return NextResponse.json(
          { error: "Department cannot be its own parent" },
          { status: 400 },
        );
      }

      const parentDept = await prisma.department.findFirst({
        where: { id: body.parentDepartmentId, companyId },
      });

      if (!parentDept) {
        return NextResponse.json(
          { error: "Parent department not found" },
          { status: 404 },
        );
      }

      // Check if the new parent is a descendant (would create circular reference)
      const checkCircular = async (
        deptId: string,
        ancestorId: string,
      ): Promise<boolean> => {
        const dept = await prisma.department.findUnique({
          where: { id: deptId },
          select: { parentDepartmentId: true },
        });

        if (!dept || !dept.parentDepartmentId) return false;
        if (dept.parentDepartmentId === ancestorId) return true;
        return checkCircular(dept.parentDepartmentId, ancestorId);
      };

      const wouldCreateCircular = await checkCircular(
        body.parentDepartmentId,
        id,
      );
      if (wouldCreateCircular) {
        return NextResponse.json(
          { error: "Cannot create circular department hierarchy" },
          { status: 400 },
        );
      }
    }

    // Validate head if being updated
    if (body.headId !== undefined && body.headId !== null) {
      const head = await prisma.employee.findFirst({
        where: { id: body.headId, companyId },
      });

      if (!head) {
        return NextResponse.json(
          { error: "Department head employee not found" },
          { status: 404 },
        );
      }
    }

    // Prepare update data
    const updateData: any = {};

    if (body.name !== undefined) updateData.name = body.name;
    if (body.code !== undefined) updateData.code = body.code;
    if (body.description !== undefined)
      updateData.description = body.description;
    if (body.location !== undefined) updateData.location = body.location;
    if (body.costCenter !== undefined) updateData.costCenter = body.costCenter;
    if (body.headId !== undefined) updateData.headId = body.headId;
    if (body.parentDepartmentId !== undefined)
      updateData.parentDepartmentId = body.parentDepartmentId;

    // Update department
    const department = await prisma.department.update({
      where: { id },
      data: updateData,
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
        subDepartments: {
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

    return NextResponse.json({
      message: "Department updated successfully",
      data: department,
    });
  } catch (error) {
    console.error("Update Department API Error:", error);
    return NextResponse.json(
      { error: "Failed to update department" },
      { status: 500 },
    );
  }
}

// DELETE /api/hrms/departments/[id] - Delete department
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, ["SUPER_ADMIN", "HR_ADMIN"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions to delete department" },
        { status: 403 },
      );
    }

    const { companyId } = auth;
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Department ID is required" },
        { status: 400 },
      );
    }

    // Check if department exists
    const existingDepartment = await prisma.department.findFirst({
      where: {
        id,
        companyId,
      },
      include: {
        _count: {
          select: {
            employees: true,
            subDepartments: true,
            designations: true,
          },
        },
      },
    });

    if (!existingDepartment) {
      return NextResponse.json(
        { error: "Department not found" },
        { status: 404 },
      );
    }

    // Check if department has employees
    if (existingDepartment._count.employees > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete department with ${existingDepartment._count.employees} active employees. Please reassign employees first.`,
        },
        { status: 400 },
      );
    }

    // Check if department has sub-departments
    if (existingDepartment._count.subDepartments > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete department with ${existingDepartment._count.subDepartments} sub-departments. Please reassign or delete sub-departments first.`,
        },
        { status: 400 },
      );
    }

    // Check if department has designations
    if (existingDepartment._count.designations > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete department with ${existingDepartment._count.designations} designations. Please delete designations first.`,
        },
        { status: 400 },
      );
    }

    // Delete department
    await prisma.department.delete({
      where: { id },
    });

    return NextResponse.json({
      message: "Department deleted successfully",
    });
  } catch (error) {
    console.error("Delete Department API Error:", error);
    return NextResponse.json(
      { error: "Failed to delete department" },
      { status: 500 },
    );
  }
}
