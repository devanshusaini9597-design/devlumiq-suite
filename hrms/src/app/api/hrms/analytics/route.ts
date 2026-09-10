import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";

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
    const range = searchParams.get("range") || "90d";

    const now = new Date();
    let startDate: Date;

    // Calculate date range
    switch (range) {
      case "30d":
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case "90d":
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case "12m":
        startDate = new Date(
          now.getFullYear() - 1,
          now.getMonth(),
          now.getDate(),
        );
        break;
      default:
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    }

    // Calculate previous period for comparison
    const periodLength = now.getTime() - startDate.getTime();
    const previousPeriodStart = new Date(startDate.getTime() - periodLength);
    const previousPeriodEnd = startDate;

    // 1. HEADCOUNT ANALYTICS
    const totalEmployees = await prisma.employee.count({
      where: { employmentStatus: "ACTIVE", ...(companyId ? { companyId } : {}) },
    });

    const previousTotalEmployees = await prisma.employee.count({
      where: {
        employmentStatus: "ACTIVE",
        dateOfJoining: { lt: previousPeriodEnd },
        ...(companyId ? { companyId } : {}),
      },
    });

    const headcountChange =
      previousTotalEmployees > 0
        ? Number(
            (
              ((totalEmployees - previousTotalEmployees) /
                previousTotalEmployees) *
              100
            ).toFixed(1),
          )
        : 0;

    // 2. ATTRITION RATE
    const terminatedEmployees = await prisma.employee.count({
      where: {
        employmentStatus: "TERMINATED",
        updatedAt: { gte: startDate, lte: now },
        ...(companyId ? { companyId } : {}),
      },
    });

    const avgActiveEmployees = Math.round(
      (totalEmployees + previousTotalEmployees) / 2,
    );
    const attritionRate =
      avgActiveEmployees > 0
        ? Number(((terminatedEmployees / avgActiveEmployees) * 100).toFixed(1))
        : 0;

    const previousTerminated = await prisma.employee.count({
      where: {
        employmentStatus: "TERMINATED",
        updatedAt: { gte: previousPeriodStart, lt: previousPeriodEnd },
        ...(companyId ? { companyId } : {}),
      },
    });

    const previousAttrition =
      previousTotalEmployees > 0
        ? Number(
            ((previousTerminated / previousTotalEmployees) * 100).toFixed(1),
          )
        : 0;

    const attritionChange = Number(
      (attritionRate - previousAttrition).toFixed(1),
    );

    // 3. AVERAGE TENURE
    const activeEmployees = await prisma.employee.findMany({
      where: { employmentStatus: "ACTIVE", ...(companyId ? { companyId } : {}) },
      select: { dateOfJoining: true },
    });

    const totalTenureMonths = activeEmployees.reduce((sum, emp) => {
      const months = Math.floor(
        (now.getTime() - new Date(emp.dateOfJoining).getTime()) /
          (30 * 24 * 60 * 60 * 1000),
      );
      return sum + months;
    }, 0);

    const avgTenureMonths =
      activeEmployees.length > 0
        ? totalTenureMonths / activeEmployees.length
        : 0;

    const avgTenureYears = Number((avgTenureMonths / 12).toFixed(1));

    // 4. PERFORMANCE AVERAGE
    const recentReviews = await prisma.performanceReview.findMany({
      where: {
        completedDate: { gte: startDate },
        status: { in: ["COMPLETED", "CLOSED"] },
        ...(companyId ? { employee: { companyId } } : {}),
      },
      select: { overallRating: true },
    });

    const avgPerformance =
      recentReviews.length > 0
        ? Number(
            (
              recentReviews.reduce(
                (sum, r) => sum + (r.overallRating || 0),
                0,
              ) / recentReviews.length
            ).toFixed(1),
          )
        : 0;

    const previousReviews = await prisma.performanceReview.findMany({
      where: {
        completedDate: { gte: previousPeriodStart, lt: previousPeriodEnd },
        status: { in: ["COMPLETED", "CLOSED"] },
        ...(companyId ? { employee: { companyId } } : {}),
      },
      select: { overallRating: true },
    });

    const previousAvgPerformance =
      previousReviews.length > 0
        ? Number(
            (
              previousReviews.reduce(
                (sum, r) => sum + (r.overallRating || 0),
                0,
              ) / previousReviews.length
            ).toFixed(1),
          )
        : 0;

    const performanceChange = Number(
      (avgPerformance - previousAvgPerformance).toFixed(1),
    );

    // 5. DEPARTMENT DISTRIBUTION
    const departments = await prisma.department.findMany({
      where: { ...(companyId ? { companyId } : {}) },
      select: {
        id: true,
        name: true,
        code: true,
        _count: {
          select: { employees: true },
        },
      },
      orderBy: { name: "asc" },
    });

    const departmentDistribution = departments.map((dept) => ({
      id: dept.id,
      name: dept.name,
      code: dept.code,
      members: dept._count.employees,
      total: dept._count.employees,
    }));

    // 6. ATTRITION BY DEPARTMENT
    const attritionByDept = await prisma.employee.groupBy({
      by: ["departmentId"],
      where: {
        employmentStatus: "TERMINATED",
        updatedAt: { gte: startDate },
        ...(companyId ? { companyId } : {}),
      },
      _count: true,
    });

    const attritionDetails = await Promise.all(
      departments.map(async (dept) => {
        const attritionCount =
          attritionByDept.find((a) => a.departmentId === dept.id)?._count || 0;
        return {
          department: dept.name,
          count: attritionCount,
          rate:
            dept._count.employees > 0
              ? Number(
                  ((attritionCount / dept._count.employees) * 100).toFixed(1),
                )
              : 0,
        };
      }),
    );

    // 7. ATTENDANCE RATE
    const totalAttendanceRecords = await prisma.attendance.count({
      where: {
        date: { gte: startDate, lte: now },
        ...(companyId ? { employee: { companyId } } : {}),
      },
    });

    const presentRecords = await prisma.attendance.count({
      where: {
        date: { gte: startDate, lte: now },
        status: { in: ["PRESENT", "WORK_FROM_HOME", "HALF_DAY"] },
        ...(companyId ? { employee: { companyId } } : {}),
      },
    });

    const attendanceRate =
      totalAttendanceRecords > 0
        ? Number(((presentRecords / totalAttendanceRecords) * 100).toFixed(1))
        : 0;

    // 8. LEAVE STATISTICS
    const approvedLeaves = await prisma.leaveRequest.count({
      where: {
        status: "APPROVED",
        startDate: { gte: startDate },
        ...(companyId ? { employee: { companyId } } : {}),
      },
    });

    const pendingLeaves = await prisma.leaveRequest.count({
      where: { status: "PENDING", ...(companyId ? { employee: { companyId } } : {}) },
    });

    const rejectedLeaves = await prisma.leaveRequest.count({
      where: {
        status: "REJECTED",
        startDate: { gte: startDate },
        ...(companyId ? { employee: { companyId } } : {}),
      },
    });

    // 9. GENDER DIVERSITY
    const genderDistribution = await prisma.employee.groupBy({
      by: ["gender"],
      where: { employmentStatus: "ACTIVE", ...(companyId ? { companyId } : {}) },
      _count: true,
    });

    const diversity = genderDistribution.map((g) => ({
      gender: g.gender || "Not Specified",
      count: g._count,
      percentage:
        totalEmployees > 0
          ? Number(((g._count / totalEmployees) * 100).toFixed(1))
          : 0,
    }));

    // 10. NEW HIRES TREND
    const monthlyHires = await getMonthlyHires(startDate, now, companyId);

    // 11. TRAINING COMPLETION
    const completedTraining = await prisma.trainingEnrollment.count({
      where: {
        status: "COMPLETED",
        updatedAt: { gte: startDate },
        ...(companyId ? { employee: { companyId } } : {}),
      },
    });

    const totalTrainingEnrolled = await prisma.trainingEnrollment.count({
      where: {
        enrolledAt: { gte: startDate },
        ...(companyId ? { employee: { companyId } } : {}),
      },
    });

    const trainingCompletionRate =
      totalTrainingEnrolled > 0
        ? Number(((completedTraining / totalTrainingEnrolled) * 100).toFixed(1))
        : 0;

    // Compile response
    const analyticsData = {
      role,
      range,
      summary: {
        headcount: {
          current: totalEmployees,
          change: headcountChange,
          trend: headcountChange >= 0 ? "up" : "down",
        },
        attrition: {
          rate: attritionRate,
          change: attritionChange,
          trend: attritionChange <= 0 ? "up" : "down",
        },
        tenure: {
          years: avgTenureYears,
          months: Math.round(avgTenureMonths),
        },
        performance: {
          average: avgPerformance,
          outOf: 5,
          change: performanceChange,
          trend: performanceChange >= 0 ? "up" : "down",
        },
      },
      departments: departmentDistribution,
      attritionByDepartment: attritionDetails,
      attendance: {
        rate: attendanceRate,
        totalRecords: totalAttendanceRecords,
        presentRecords,
      },
      leaves: {
        approved: approvedLeaves,
        pending: pendingLeaves,
        rejected: rejectedLeaves,
        total: approvedLeaves + pendingLeaves + rejectedLeaves,
      },
      diversity,
      hiring: {
        monthlyTrend: monthlyHires,
      },
      training: {
        completionRate: trainingCompletionRate,
        completed: completedTraining,
        total: totalTrainingEnrolled,
      },
    };

    return NextResponse.json(analyticsData);
  } catch (error) {
    console.error("Analytics API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics data" },
      { status: 500 },
    );
  }
}

async function getMonthlyHires(startDate: Date, endDate: Date, companyId: string | null) {
  const hires = await prisma.employee.findMany({
    where: {
      dateOfJoining: { gte: startDate, lte: endDate },
      employmentStatus: "ACTIVE",
      ...(companyId ? { companyId } : {}),
    },
    select: { dateOfJoining: true },
  });

  const monthlyData: Record<string, number> = {};

  hires.forEach((hire) => {
    const date = new Date(hire.dateOfJoining);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    monthlyData[key] = (monthlyData[key] || 0) + 1;
  });

  return Object.entries(monthlyData)
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => a.month.localeCompare(b.month));
}
