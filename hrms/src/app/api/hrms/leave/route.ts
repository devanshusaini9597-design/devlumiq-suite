import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";
import { createNotification } from "@/lib/hrms-notify";

// GET /api/hrms/leave - Get leave requests with filtering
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
    const currentUserId = auth.authUser.id;
    const { searchParams } = new URL(request.url);

    // Pagination
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    // Filters
    const employeeId = searchParams.get("employeeId") || "";
    const leaveTypeId = searchParams.get("leaveTypeId") || "";
    const status = searchParams.get("status") || "";
    const startDate = searchParams.get("startDate") || "";
    const endDate = searchParams.get("endDate") || "";
    const departmentId = searchParams.get("departmentId") || "";

    // Build where clause - MANDATORY companyId filter
    const where: Prisma.LeaveRequestWhereInput = {
      companyId, // ✅ MANDATORY: Verified by server-auth
    };

    // Role-based filtering
    if (role === "EMPLOYEE") {
      // Employees can only see their own leave requests
      where.employeeId = currentUserId;
    } else if (role === "MANAGER") {
      // Managers can see their team's leave requests + their own
      const manager = await prisma.employee.findFirst({
        where: { id: currentUserId, companyId }, // ✅ Verify company ownership
        include: {
          subordinates: {
            select: { id: true },
          },
        },
      });

      if (manager) {
        const teamIds = manager.subordinates.map((s) => s.id);
        teamIds.push(currentUserId);
        where.employeeId = { in: teamIds };
      }
    }
    // HR roles can see all leave requests (scoped by company via companyId filter above)

    // Employee filter (for HR roles)
    if (
      employeeId &&
      ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role)
    ) {
      where.employee = { id: employeeId, ...(companyId ? { companyId } : {}) };
    }

    // Department filter
    if (departmentId) {
      const deptEmployees = await prisma.employee.findMany({
        where: { departmentId, ...(companyId ? { companyId } : {}) },
        select: { id: true },
      });
      const employeeIds = deptEmployees.map((e) => e.id);
      where.employee = { id: { in: employeeIds }, ...(companyId ? { companyId } : {}) };
    }

    // Leave type filter
    if (leaveTypeId) {
      where.leaveTypeId = leaveTypeId;
    }

    // Status filter
    if (status) {
      where.status = status;
    }

    // Date range filter
    if (startDate || endDate) {
      where.OR = [];
      if (startDate && endDate) {
        where.OR.push({
          startDate: {
            gte: new Date(startDate),
            lte: new Date(endDate),
          },
        });
        where.OR.push({
          endDate: {
            gte: new Date(startDate),
            lte: new Date(endDate),
          },
        });
        where.OR.push({
          AND: [
            { startDate: { lte: new Date(startDate) } },
            { endDate: { gte: new Date(endDate) } },
          ],
        });
      } else if (startDate) {
        where.OR.push({ endDate: { gte: new Date(startDate) } });
      } else if (endDate) {
        where.OR.push({ startDate: { lte: new Date(endDate) } });
      }
    }

    // Get total count
    const total = await prisma.leaveRequest.count({ where });

    // Get leave requests
    const leaveRequests = await prisma.leaveRequest.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            email: true,
            department: {
              select: {
                id: true,
                name: true,
                code: true,
              },
            },
            designation: {
              select: {
                id: true,
                title: true,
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
        },
        leaveType: {
          select: {
            id: true,
            name: true,
            code: true,
            color: true,
            paid: true,
            requiresApproval: true,
          },
        },
      },
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    });

    // Get statistics
    const statusBreakdown = await prisma.leaveRequest.groupBy({
      by: ["status"],
      where,
      _count: {
        status: true,
      },
      _sum: {
        days: true,
      },
    });

    // Get leave types for filter dropdown
    const leaveTypes = await prisma.leaveType.findMany({
      where: { active: true, ...(companyId ? { companyId } : {}) },
      select: {
        id: true,
        name: true,
        code: true,
        color: true,
      },
      orderBy: { name: "asc" },
    });

    // Get unique statuses for filter dropdown
    const statuses = [
      "DRAFT",
      "PENDING",
      "APPROVED",
      "REJECTED",
      "CANCELLED",
      "WITHDRAWN",
    ];

    return NextResponse.json({
      data: leaveRequests,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        statusBreakdown: statusBreakdown.map((s) => ({
          status: s.status,
          count: s._count.status,
          totalDays: s._sum.days || 0,
        })),
      },
      filters: {
        leaveTypes,
        statuses,
      },
      role,
    });
  } catch (error) {
    console.error("Leave Requests API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch leave requests" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/leave - Create new leave request
export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role } = auth;

    const body = await request.json();

    // Validate required fields
    const requiredFields = [
      "employeeId",
      "leaveTypeId",
      "startDate",
      "endDate",
      "durationType",
      "days",
      "reason",
    ];

    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 },
        );
      }
    }

    // Check if employee exists
    const employee = await prisma.employee.findFirst({
      where: {
        id: body.employeeId,
        companyId,
      },
      include: {
        manager: {
          select: {
            id: true,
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

    // Check if leave type exists and is active
    const leaveType = await prisma.leaveType.findFirst({
      where: {
        id: body.leaveTypeId,
        companyId,
      },
    });

    if (!leaveType) {
      return NextResponse.json(
        { error: "Leave type not found" },
        { status: 404 },
      );
    }

    if (!leaveType.active) {
      return NextResponse.json(
        { error: "Leave type is not active" },
        { status: 400 },
      );
    }

    // Check if employee has sufficient leave balance
    const currentYear = new Date().getFullYear();
    const leaveBalance = await prisma.leaveBalance.findFirst({
      where: {
        employeeId: body.employeeId,
        leaveTypeId: body.leaveTypeId,
        year: currentYear,
        employee: { companyId },
      },
    });

    if (!leaveBalance) {
      return NextResponse.json(
        { error: "Leave balance not found for this leave type" },
        { status: 404 },
      );
    }

    if (leaveBalance.available < body.days) {
      return NextResponse.json(
        {
          error: `Insufficient leave balance. Available: ${leaveBalance.available} days, Requested: ${body.days} days`,
        },
        { status: 400 },
      );
    }

    // Check for overlapping leave requests
    const overlappingLeaves = await prisma.leaveRequest.findMany({
      where: {
        employee: { id: body.employeeId, companyId },
        status: { in: ["PENDING", "APPROVED"] },
        OR: [
          {
            AND: [
              { startDate: { lte: new Date(body.startDate) } },
              { endDate: { gte: new Date(body.startDate) } },
            ],
          },
          {
            AND: [
              { startDate: { lte: new Date(body.endDate) } },
              { endDate: { gte: new Date(body.endDate) } },
            ],
          },
          {
            AND: [
              { startDate: { gte: new Date(body.startDate) } },
              { endDate: { lte: new Date(body.endDate) } },
            ],
          },
        ],
      },
    });

    if (overlappingLeaves.length > 0) {
      return NextResponse.json(
        { error: "Leave request overlaps with existing leave" },
        { status: 409 },
      );
    }

    // Prepare leave request data
    const leaveRequestData: Prisma.LeaveRequestCreateInput = {
      employee: {
        connect: { id: body.employeeId },
      },
      leaveType: {
        connect: { id: body.leaveTypeId },
      },
      company: {
        connect: { id: companyId },
      },
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
      durationType: body.durationType,
      days: parseFloat(body.days),
      reason: body.reason,
      contactNumber: body.contactNumber || null,
      attachmentUrl: body.attachmentUrl || null,
      status: body.status || "PENDING",
      balanceDeducted: false,
    };

    // Set approval levels based on leave type
    if (leaveType.requiresApproval) {
      if (employee.manager) {
        leaveRequestData.level1ApproverId = employee.manager.id;
        leaveRequestData.level1Status = "PENDING";
      }

      // If requires multiple levels (e.g., HR after manager)
      if (leaveType.approverLevels > 1) {
        leaveRequestData.level2Status = "PENDING";
      }
    } else {
      // Auto-approve if approval not required
      leaveRequestData.status = "APPROVED";
      leaveRequestData.balanceDeducted = true;
    }

    // Create leave request
    const leaveRequest = await prisma.leaveRequest.create({
      data: leaveRequestData,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            email: true,
            department: {
              select: {
                name: true,
              },
            },
          },
        },
        leaveType: {
          select: {
            id: true,
            name: true,
            code: true,
            color: true,
            paid: true,
          },
        },
      },
    });

    // Update leave balance if auto-approved
    if (leaveRequestData.status === "APPROVED") {
      await prisma.leaveBalance.update({
        where: { id: leaveBalance.id },
        data: {
          used: { increment: body.days },
          available: { decrement: body.days },
        },
      });
    } else {
      // Mark as pending in balance
      await prisma.leaveBalance.update({
        where: { id: leaveBalance.id },
        data: {
          pending: { increment: body.days },
          available: { decrement: body.days },
        },
      });
    }

    // Notify manager about pending leave (fire-and-forget)
    if (employee.manager?.id && leaveRequestData.status === "PENDING") {
      createNotification({
        companyId,
        recipientId: employee.manager.id,
        type: 'warning',
        title: 'Leave request pending approval',
        message: `${employee.firstName} ${employee.lastName} requested ${body.days} day(s) of ${leaveType.name}`,
        href: '/hrms/leave',
      }).catch(() => {});
    }

    return NextResponse.json(
      {
        message: "Leave request created successfully",
        data: leaveRequest,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create Leave Request API Error:", error);
    return NextResponse.json(
      { error: "Failed to create leave request" },
      { status: 500 },
    );
  }
}
