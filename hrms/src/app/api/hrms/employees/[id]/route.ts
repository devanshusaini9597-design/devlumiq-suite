import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

// GET /api/hrms/employees/[id] - Get single employee
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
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
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Employee ID is required" },
        { status: 400 },
      );
    }

    // ✅ PHASE A5: Verify company ownership before returning data
    const employee = await prisma.employee.findFirst({
      where: { 
        id,
        companyId, // ✅ MANDATORY: Verify record belongs to this company
      },
      include: {
        department: {
          select: {
            id: true,
            name: true,
            code: true,
            description: true,
            location: true,
          },
        },
        designation: {
          select: {
            id: true,
            title: true,
            code: true,
            level: true,
            description: true,
          },
        },
        manager: {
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
        shift: {
          select: {
            id: true,
            name: true,
            startTime: true,
            endTime: true,
            gracePeriod: true,
            breakDuration: true,
          },
        },
        salaryStructure: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        _count: {
          select: {
            subordinates: true,
          },
        },
      },
    });

    if (!employee) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 },
      );
    }

    // Get additional stats if HR role
    let additionalData: any = {};

    if (["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER"].includes(role)) {
      // Get leave balance
      const currentYear = new Date().getFullYear();
      const leaveBalances = await prisma.leaveBalance.findMany({
        where: {
          employeeId: id,
          year: currentYear,
          ...(companyId ? { employee: { companyId } } : {}),
        },
        include: {
          leaveType: {
            select: {
              name: true,
              code: true,
              color: true,
            },
          },
        },
      });

      // Get attendance stats for current month
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const attendanceStats = await prisma.attendance.groupBy({
        by: ["status"],
        where: {
          employeeId: id,
          date: { gte: startOfMonth },
          ...(companyId ? { employee: { companyId } } : {}),
        },
        _count: {
          status: true,
        },
      });

      // Get recent leave requests
      const recentLeaves = await prisma.leaveRequest.findMany({
        where: { employeeId: id, ...(companyId ? { employee: { companyId } } : {}) },
        include: {
          leaveType: {
            select: {
              name: true,
              code: true,
              color: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      });

      additionalData = {
        leaveBalances,
        attendanceStats,
        recentLeaves,
      };
    }

    return NextResponse.json({
      data: employee,
      ...additionalData,
      role,
    });
  } catch (error) {
    console.error("Get Employee API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch employee" },
      { status: 500 },
    );
  }
}

// PUT /api/hrms/employees/[id] - Update employee
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request, ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions to update employee" },
        { status: 403 },
      );
    }

    const { companyId, role } = auth;
    const { id } = await context.params;
    const body = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: "Employee ID is required" },
        { status: 400 },
      );
    }

    // ✅ PHASE A5: Verify company ownership before updating
    const existingEmployee = await prisma.employee.findFirst({
      where: { 
        id,
        companyId, // ✅ MANDATORY: Verify record belongs to this company
      },
    });

    if (!existingEmployee) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 },
      );
    }

    // ✅ PHASE C: Check email uniqueness with company scope
    if (body.email && body.email !== existingEmployee.email) {
      const emailExists = await prisma.employee.findFirst({
        where: {
          companyId, // ✅ MANDATORY: Only check within this company
          email: body.email,
          id: { not: id },
        },
      });

      if (emailExists) {
        return NextResponse.json(
          { error: "Email already exists in your company" },
          { status: 409 },
        );
      }
    }

    // Prepare update data
    const updateData: any = {};

    // Basic fields
    if (body.firstName !== undefined) updateData.firstName = body.firstName;
    if (body.lastName !== undefined) updateData.lastName = body.lastName;
    if (body.email !== undefined) updateData.email = body.email;
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.dateOfBirth !== undefined)
      updateData.dateOfBirth = new Date(body.dateOfBirth);
    if (body.gender !== undefined) updateData.gender = body.gender;

    // Employment details
    if (body.departmentId !== undefined)
      updateData.departmentId = body.departmentId;
    if (body.designationId !== undefined)
      updateData.designationId = body.designationId;
    if (body.managerId !== undefined) updateData.managerId = body.managerId;
    if (body.employmentType !== undefined)
      updateData.employmentType = body.employmentType;
    if (body.employmentStatus !== undefined)
      updateData.employmentStatus = body.employmentStatus;
    if (body.dateOfJoining !== undefined)
      updateData.dateOfJoining = new Date(body.dateOfJoining);
    if (body.probationEndDate !== undefined)
      updateData.probationEndDate = body.probationEndDate
        ? new Date(body.probationEndDate)
        : null;
    if (body.confirmationDate !== undefined)
      updateData.confirmationDate = body.confirmationDate
        ? new Date(body.confirmationDate)
        : null;
    if (body.terminationDate !== undefined)
      updateData.terminationDate = body.terminationDate
        ? new Date(body.terminationDate)
        : null;

    // Work details
    if (body.workLocation !== undefined)
      updateData.workLocation = body.workLocation;
    if (body.shiftId !== undefined) updateData.shiftId = body.shiftId;

    // Compensation (only for authorized roles)
    if (["SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN"].includes(role)) {
      if (body.salaryStructureId !== undefined)
        updateData.salaryStructureId = body.salaryStructureId;
      if (body.annualCTC !== undefined)
        updateData.annualCTC = parseFloat(body.annualCTC);
    }

    // Personal details
    if (body.address !== undefined)
      updateData.address = JSON.stringify(body.address);
    if (body.emergencyContact !== undefined)
      updateData.emergencyContact = JSON.stringify(body.emergencyContact);
    if (
      body.bankDetails !== undefined &&
      ["SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN"].includes(role)
    )
      updateData.bankDetails = JSON.stringify(body.bankDetails);
    if (body.documents !== undefined)
      updateData.documents = JSON.stringify(body.documents);

    // System fields (only super admin can update role)
    if (body.role !== undefined && role === "SUPER_ADMIN")
      updateData.role = body.role;
    if (body.userId !== undefined && role === "SUPER_ADMIN")
      updateData.userId = body.userId;

    // Update employee
    const employee = await prisma.employee.update({
      where: { id },
      data: updateData,
      include: {
        department: true,
        designation: true,
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
          },
        },
        shift: true,
        salaryStructure: ["SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN"].includes(
          role,
        )
          ? true
          : false,
      },
    });

    // E3: Sync AuthUser email & role if changed
    if (employee.userId) {
      if (body.email !== undefined) {
        try {
          await prisma.authUser.update({
            where: { id: employee.userId },
            data: { email: body.email.toLowerCase().trim() },
          });
        } catch (syncErr) {
          console.error("AuthUser email sync failed:", syncErr);
        }
      }
      if (body.role !== undefined) {
        try {
          await prisma.authUser.update({
            where: { id: employee.userId },
            data: { role: body.role },
          });
        } catch (syncErr) {
          console.error("AuthUser role sync failed:", syncErr);
        }
      }
    }

    return NextResponse.json({
      message: "Employee updated successfully",
      data: employee,
    });
  } catch (error) {
    console.error("Update Employee API Error:", error);
    return NextResponse.json(
      { error: "Failed to update employee" },
      { status: 500 },
    );
  }
}

// DELETE /api/hrms/employees/[id] - Delete/Deactivate employee
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request, ["SUPER_ADMIN", "HR_ADMIN"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions to delete employee" },
        { status: 403 },
      );
    }

    const { companyId, role } = auth;
    const { id } = await context.params;
    const hardDelete = new URL(request.url).searchParams.get("hardDelete") === "true";

    if (!id) {
      return NextResponse.json(
        { error: "Employee ID is required" },
        { status: 400 },
      );
    }

    // ✅ PHASE A5: Verify company ownership before deleting
    const existingEmployee = await prisma.employee.findFirst({
      where: { 
        id,
        companyId, // ✅ MANDATORY: Verify record belongs to this company
      },
      select: {
        id: true,
        userId: true,
        email: true,
        _count: {
          select: {
            subordinates: true,
          },
        },
      },
    });

    if (!existingEmployee) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 },
      );
    }

    // Check if employee has subordinates
    if (existingEmployee._count.subordinates > 0) {
      return NextResponse.json(
        {
          error:
            "Cannot delete employee with active subordinates. Please reassign subordinates first.",
        },
        { status: 400 },
      );
    }

    if (hardDelete && role === "SUPER_ADMIN") {
      // Hard delete - permanently remove from database
      // Also clean up the linked AuthUser and tokens so the person cannot log in
      const userId = existingEmployee.userId;
      const employeeEmail = existingEmployee.email;

      await prisma.$transaction([
        prisma.employee.delete({ where: { id } }),
        ...(userId ? [prisma.authUser.delete({ where: { id: userId } })] : []),
        ...(employeeEmail ? [prisma.passwordResetToken.deleteMany({ where: { email: employeeEmail, companyId } })] : []),
      ]);

      return NextResponse.json({
        message: "Employee permanently deleted",
      });
    } else {
      // Soft delete - mark as terminated
      // Also invalidate login access by deleting the linked AuthUser + tokens
      const userId = existingEmployee.userId;
      const employeeEmail = existingEmployee.email;

      const [employee] = await prisma.$transaction([
        prisma.employee.update({
          where: { id },
          data: {
            employmentStatus: "TERMINATED",
            terminationDate: new Date(),
            userId: null, // unlink auth account
          },
        }),
        ...(userId ? [prisma.authUser.delete({ where: { id: userId } })] : []),
        ...(employeeEmail ? [prisma.passwordResetToken.deleteMany({ where: { email: employeeEmail, companyId } })] : []),
      ]);

      return NextResponse.json({
        message: "Employee marked as terminated",
        data: employee,
      });
    }
  } catch (error) {
    console.error("Delete Employee API Error:", error);
    return NextResponse.json(
      { error: "Failed to delete employee" },
      { status: 500 },
    );
  }
}
