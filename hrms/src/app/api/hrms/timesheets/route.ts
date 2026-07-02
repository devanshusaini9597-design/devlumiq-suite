import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";

function safeJsonParse<T>(str: string | null | undefined, fallback: T): T {
  if (!str) return fallback;
  try { return JSON.parse(str) as T; } catch { return fallback; }
}

// GET /api/hrms/timesheets - Get timesheets with filtering
export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    const status = searchParams.get("status") || "";
    const weekStartDate = searchParams.get("weekStartDate") || "";
    const startDate = searchParams.get("startDate") || "";
    const endDate = searchParams.get("endDate") || "";
    const departmentId = searchParams.get("departmentId") || "";
    const includeStats = searchParams.get("includeStats") === "true";

    // Build where clause
    const where: Prisma.TimesheetWhereInput = {};

    // Role-based filtering
    if (role === "EMPLOYEE" && currentUserId) {
      // Employees can only see their own timesheets
      where.employee = { id: currentUserId, companyId };
    } else if (role === "MANAGER" && currentUserId) {
      // Managers can see their team's timesheets
      const manager = await prisma.employee.findFirst({
        where: { userId: currentUserId, companyId },
        include: {
          subordinates: {
            select: { id: true },
          },
        },
      });

      if (manager) {
        const teamIds = manager.subordinates.map((s) => s.id);
        teamIds.push(currentUserId);
        where.employee = { id: { in: teamIds }, companyId };
      }
    }
    // HR roles can see all timesheets (scoped by company)

    // Employee filter (for HR roles)
    if (
      employeeId &&
      ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "PAYROLL_ADMIN"].includes(role)
    ) {
      where.employee = { id: employeeId, companyId };
    }

    // Department filter
    if (departmentId) {
      const deptEmployees = await prisma.employee.findMany({
        where: { departmentId, companyId },
        select: { id: true },
      });
      const employeeIds = deptEmployees.map((e) => e.id);
      where.employee = { id: { in: employeeIds }, companyId };
    }

    // Status filter
    if (status) {
      where.status = status;
    }

    // Week start date filter
    if (weekStartDate) {
      where.weekStartDate = new Date(weekStartDate);
    }

    // Date range filter
    if (startDate || endDate) {
      where.weekStartDate = {};
      if (startDate) {
        where.weekStartDate.gte = new Date(startDate);
      }
      if (endDate) {
        where.weekStartDate.lte = new Date(endDate);
      }
    }

    // Get total count
    const total = await prisma.timesheet.count({ where });

    // Get timesheets
    const timesheets = await prisma.timesheet.findMany({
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
          },
        },
      },
      skip,
      take: limit,
      orderBy: { weekStartDate: "desc" },
    });

    // Parse JSON entries
    const formattedTimesheets = timesheets.map((timesheet) => ({
      ...timesheet,
      entries: safeJsonParse<unknown[]>(timesheet.entries, []),
    }));

    // Calculate statistics if requested
    let stats: Record<string, any> | null = null;
    if (includeStats) {
      const statusBreakdown = await prisma.timesheet.groupBy({
        by: ["status"],
        where,
        _count: {
          status: true,
        },
      });

      const hoursStats = await prisma.timesheet.aggregate({
        where,
        _avg: {
          totalHours: true,
          billableHours: true,
        },
        _sum: {
          totalHours: true,
          billableHours: true,
        },
      });

      // Get pending approvals count
      const pendingApprovals = await prisma.timesheet.count({
        where: {
          ...where,
          status: "SUBMITTED",
        },
      });

      stats = {
        total,
        statusBreakdown: statusBreakdown.map((s) => ({
          status: s.status,
          count: s._count.status,
        })),
        avgTotalHours: hoursStats._avg.totalHours || 0,
        avgBillableHours: hoursStats._avg.billableHours || 0,
        totalHours: hoursStats._sum.totalHours || 0,
        totalBillableHours: hoursStats._sum.billableHours || 0,
        pendingApprovals,
        utilizationRate: hoursStats._sum.totalHours
          ? (
              ((hoursStats._sum.billableHours || 0) /
                hoursStats._sum.totalHours) *
              100
            ).toFixed(1)
          : "0",
      };
    }

    // Get unique statuses for filter dropdown
    const statuses = ["DRAFT", "SUBMITTED", "APPROVED", "REJECTED"];

    const response: Record<string, any> = {
      data: formattedTimesheets,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        statuses,
      },
      role,
    };

    if (stats) {
      response.stats = stats;
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("Timesheets API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch timesheets" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/timesheets - Create new timesheet
export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role } = auth;

    const body = await request.json();

    // Validate required fields
    const requiredFields = ["employeeId", "weekStartDate", "entries"];

    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 },
        );
      }
    }

    // Validate entries is an array
    if (!Array.isArray(body.entries)) {
      return NextResponse.json(
        { error: "Entries must be an array" },
        { status: 400 },
      );
    }

    // Check if employee exists
    const employee = await prisma.employee.findFirst({
      where: {
        id: body.employeeId,
        companyId,
      },
    });

    if (!employee) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 },
      );
    }

    // Check if timesheet already exists for this week
    const weekStart = new Date(body.weekStartDate);
    weekStart.setHours(0, 0, 0, 0);

    const existingTimesheet = await prisma.timesheet.findFirst({
      where: {
        employee: { id: body.employeeId, companyId },
        weekStartDate: weekStart,
      },
    });

    if (existingTimesheet) {
      return NextResponse.json(
        { error: "Timesheet already exists for this week" },
        { status: 409 },
      );
    }

    // Calculate total hours and billable hours from entries
    let totalHours = 0;
    let billableHours = 0;

    body.entries.forEach((entry: Record<string, any>) => {
      const hours = parseFloat(entry.hours || 0);
      totalHours += hours;
      if (entry.billable) {
        billableHours += hours;
      }
    });

    // Override with provided values if present
    if (body.totalHours !== undefined) {
      totalHours = parseFloat(body.totalHours);
    }
    if (body.billableHours !== undefined) {
      billableHours = parseFloat(body.billableHours);
    }

    // Prepare timesheet data
    const timesheetData: Prisma.TimesheetCreateInput = {
      employee: {
        connect: { id: body.employeeId },
      },
      company: {
        connect: { id: companyId },
      },
      weekStartDate: weekStart,
      entries: JSON.stringify(body.entries),
      totalHours,
      billableHours,
      status: body.status || "DRAFT",
      notes: body.notes || null,
    };

    // If status is submitted, set submitted timestamp
    if (timesheetData.status === "SUBMITTED") {
      timesheetData.submittedAt = new Date();
    }

    // HR can approve while creating
    if (
      ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "PAYROLL_ADMIN"].includes(role)
    ) {
      if (body.status === "APPROVED" && body.approvedBy) {
        timesheetData.approvedBy = body.approvedBy;
        timesheetData.approvedAt = new Date();
      }
    }

    // Create timesheet
    const timesheet = await prisma.timesheet.create({
      data: timesheetData,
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
                code: true,
              },
            },
            designation: {
              select: {
                title: true,
              },
            },
          },
        },
      },
    });

    // Parse entries for response
    const formattedTimesheet = {
      ...timesheet,
      entries: safeJsonParse<unknown[]>(timesheet.entries, []),
    };

    return NextResponse.json(
      {
        message: "Timesheet created successfully",
        data: formattedTimesheet,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create Timesheet API Error:", error);
    return NextResponse.json(
      { error: "Failed to create timesheet" },
      { status: 500 },
    );
  }
}
