import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";

// GET /api/hrms/attendance - Get attendance records with filtering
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
    const departmentId = searchParams.get("departmentId") || "";
    const status = searchParams.get("status") || "";
    const startDate = searchParams.get("startDate") || "";
    const endDate = searchParams.get("endDate") || "";
    const includeStats = searchParams.get("includeStats") === "true";

    // Build where clause
    const where: Prisma.AttendanceWhereInput = {};

    // Role-based filtering
    if (role === "EMPLOYEE" && currentUserId) {
      // Employees can only see their own attendance
      where.employee = { id: currentUserId, companyId };
    } else if (role === "MANAGER" && currentUserId) {
      // Managers can see their team's attendance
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
        teamIds.push(currentUserId); // Include manager's own attendance
        where.employee = { id: { in: teamIds }, companyId };
      }
    }
    // HR roles can see all attendance (scoped by company below)

    // Employee filter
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

    // Date range filter
    if (startDate || endDate) {
      where.date = {};
      if (startDate) {
        where.date.gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.date.lte = end;
      }
    } else {
      // Default to current month if no date range specified
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      endOfMonth.setHours(23, 59, 59, 999);
      where.date = {
        gte: startOfMonth,
        lte: endOfMonth,
      };
    }

    // Get total count
    const total = await prisma.attendance.count({ where });

    // Get attendance records
    const attendanceRecords = await prisma.attendance.findMany({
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
            shift: {
              select: {
                id: true,
                name: true,
                startTime: true,
                endTime: true,
              },
            },
          },
        },
      },
      skip,
      take: limit,
      orderBy: { date: "desc" },
    });

    // Format attendance records
    const formattedRecords = attendanceRecords.map((record) => ({
      id: record.id,
      date: record.date,
      status: record.status,
      checkIn: record.checkIn,
      checkOut: record.checkOut,
      breakDuration: record.breakDuration,
      workingHours: record.workingHours,
      overtimeHours: record.overtimeHours,
      notes: record.notes,
      location: record.location ? JSON.parse(record.location) : null,
      approvedBy: record.approvedBy,
      approvedAt: record.approvedAt,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      employee: record.employee,
    }));

    // Calculate statistics if requested
    let stats: Record<string, any> | null = null;
    if (includeStats) {
      const statusBreakdown = await prisma.attendance.groupBy({
        by: ["status"],
        where,
        _count: {
          status: true,
        },
      });

      const workingHoursStats = await prisma.attendance.aggregate({
        where: {
          ...where,
          workingHours: { not: null },
        },
        _avg: {
          workingHours: true,
          overtimeHours: true,
        },
        _sum: {
          workingHours: true,
          overtimeHours: true,
        },
      });

      // Calculate attendance rate
      const presentStatuses = ["PRESENT", "WORK_FROM_HOME", "HALF_DAY"];
      const presentCount = statusBreakdown
        .filter((s) => presentStatuses.includes(s.status))
        .reduce((sum, s) => sum + s._count.status, 0);
      const attendanceRate =
        total > 0 ? ((presentCount / total) * 100).toFixed(1) : "0";

      stats = {
        total,
        statusBreakdown: statusBreakdown.map((s) => ({
          status: s.status,
          count: s._count.status,
        })),
        attendanceRate: parseFloat(attendanceRate),
        avgWorkingHours: workingHoursStats._avg.workingHours || 0,
        avgOvertimeHours: workingHoursStats._avg.overtimeHours || 0,
        totalWorkingHours: workingHoursStats._sum.workingHours || 0,
        totalOvertimeHours: workingHoursStats._sum.overtimeHours || 0,
      };
    }

    // Get unique statuses for filter dropdown
    const statuses = await prisma.attendance.findMany({
      where: {},
      select: {
        status: true,
      },
      distinct: ["status"],
    });

    const response: Record<string, any> = {
      data: formattedRecords,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        statuses: statuses.map((s) => s.status),
      },
      role,
    };

    if (stats) {
      response.stats = stats;
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("Attendance API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch attendance records" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/attendance - Create/Mark attendance
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate required fields
    if (!body.employeeId) {
      return NextResponse.json(
        { error: "Employee ID is required" },
        { status: 400 },
      );
    }

    if (!body.date) {
      return NextResponse.json({ error: "Date is required" }, { status: 400 });
    }

    if (!body.status) {
      return NextResponse.json(
        { error: "Status is required" },
        { status: 400 },
      );
    }

    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role } = auth;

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

    // Check if attendance already exists for this date
    const attendanceDate = new Date(body.date);
    attendanceDate.setHours(0, 0, 0, 0);

    const existingAttendance = await prisma.attendance.findFirst({
      where: {
        employee: { id: body.employeeId, companyId },
        date: attendanceDate,
      },
    });

    if (existingAttendance) {
      return NextResponse.json(
        { error: "Attendance already marked for this date" },
        { status: 409 },
      );
    }

    // Calculate working hours if check-in and check-out are provided
    let workingHours = body.workingHours || null;
    let overtimeHours = body.overtimeHours || null;

    if (body.checkIn && body.checkOut) {
      const checkIn = new Date(body.checkIn);
      const checkOut = new Date(body.checkOut);
      const breakDuration = body.breakDuration || 0;

      const totalMinutes =
        (checkOut.getTime() - checkIn.getTime()) / (1000 * 60);
      workingHours = (totalMinutes - breakDuration) / 60;

      // Calculate overtime (assuming 8 hours is standard)
      const standardHours = 8;
      overtimeHours =
        workingHours > standardHours ? workingHours - standardHours : 0;
    }

    // Prepare attendance data
    const attendanceData: Prisma.AttendanceCreateInput = {
      employee: {
        connect: { id: body.employeeId },
      },
      company: {
        connect: { id: companyId },
      },
      date: attendanceDate,
      status: body.status,
      checkIn: body.checkIn ? new Date(body.checkIn) : null,
      checkOut: body.checkOut ? new Date(body.checkOut) : null,
      breakDuration: body.breakDuration || null,
      workingHours,
      overtimeHours,
      notes: body.notes || null,
      location: body.location ? JSON.stringify(body.location) : null,
    };

    // HR can approve while creating
    if (
      ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role) &&
      body.approvedBy
    ) {
      attendanceData.approvedBy = body.approvedBy;
      attendanceData.approvedAt = new Date();
    }

    // Create attendance record
    const attendance = await prisma.attendance.create({
      data: attendanceData,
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
            designation: {
              select: {
                title: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Attendance marked successfully",
        data: attendance,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create Attendance API Error:", error);
    return NextResponse.json(
      { error: "Failed to mark attendance" },
      { status: 500 },
    );
  }
}
