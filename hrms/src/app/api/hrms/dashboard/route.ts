import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";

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

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // ── Resolve scope ────────────────────────────────────────────────────
    // EMPLOYEE: scope = self
    // MANAGER:  scope = direct reports (subordinates) including self
    // Others:   scope = whole company
    //
    // IMPORTANT: currentUserId is AuthUser.id, NOT Employee.id.
    // We must look up the Employee record via Employee.userId to get the correct Employee.id.
    let scopedEmployeeIds: string[] | null = null; // null = no restriction
    let selfEmployeeId: string | null = null;

    if ((role === "EMPLOYEE" || role === "MANAGER") && currentUserId && companyId) {
      const selfEmployee = await prisma.employee.findFirst({
        where: { userId: currentUserId, companyId },
        select: { id: true },
      });
      selfEmployeeId = selfEmployee?.id ?? null;
    }

    if (role === "EMPLOYEE" && selfEmployeeId) {
      scopedEmployeeIds = [selfEmployeeId];
    } else if (role === "MANAGER" && selfEmployeeId && companyId) {
      const subs = await prisma.employee.findMany({
        where: { managerId: selfEmployeeId, employmentStatus: "ACTIVE", companyId },
        select: { id: true },
      });
      scopedEmployeeIds = [selfEmployeeId, ...subs.map((s) => s.id)];
    }

    // Build a reusable employee filter
    const companyEmployeeFilter: Prisma.EmployeeWhereInput = companyId
      ? { companyId }
      : {};
    const employeeFilter: Prisma.EmployeeWhereInput = {
      employmentStatus: "ACTIVE",
      ...companyEmployeeFilter,
      ...(scopedEmployeeIds ? { id: { in: scopedEmployeeIds } } : {}),
    };

    // Fetch total employees within scope
    const totalEmployees = await prisma.employee.count({
      where: employeeFilter,
    });

    // Fetch new hires this month within scope
    const newHires = await prisma.employee.count({
      where: { ...employeeFilter, dateOfJoining: { gte: startOfMonth } },
    });

    // Calculate attendance rate for today within scope
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendanceWhereToday: Prisma.AttendanceWhereInput = {
      date: { gte: today },
      status: { in: ["PRESENT", "WORK_FROM_HOME", "HALF_DAY"] },
      ...(companyId ? { employee: { companyId } } : {}),
      ...(scopedEmployeeIds ? { employeeId: { in: scopedEmployeeIds } } : {}),
    };

    let attendanceRate = 0;
    if (role === "EMPLOYEE" && selfEmployeeId) {
      // For an individual, "rate" means % of working days present this month.
      const monthAttendance = await prisma.attendance.count({
        where: {
          employeeId: selfEmployeeId,
          date: { gte: startOfMonth },
          status: { in: ["PRESENT", "WORK_FROM_HOME", "HALF_DAY"] },
        },
      });
      // Count weekdays elapsed this month (Mon-Fri up to today inclusive)
      let workingDays = 0;
      const cursor = new Date(startOfMonth);
      while (cursor <= now) {
        const dow = cursor.getDay();
        if (dow !== 0 && dow !== 6) workingDays += 1;
        cursor.setDate(cursor.getDate() + 1);
      }
      attendanceRate =
        workingDays > 0
          ? Number(((monthAttendance / workingDays) * 100).toFixed(1))
          : 0;
    } else {
      const totalAttendanceToday = await prisma.attendance.count({
        where: attendanceWhereToday,
      });
      attendanceRate =
        totalEmployees > 0
          ? Number(((totalAttendanceToday / totalEmployees) * 100).toFixed(1))
          : 0;
    }

    // Fetch pending leave requests within scope
    const leaveFilter: Prisma.LeaveRequestWhereInput = {
      status: "PENDING",
      ...(companyId ? { employee: { companyId } } : {}),
      ...(scopedEmployeeIds ? { employeeId: { in: scopedEmployeeIds } } : {}),
    };
    const pendingLeaves = await prisma.leaveRequest.count({
      where: leaveFilter,
    });

    // Open positions — query JobRequisition with OPEN status
    const openPositions = await prisma.jobRequisition.count({
      where: {
        ...(companyId ? { companyId } : {}),
        status: 'OPEN',
      },
    });

    // Fetch department distribution
    const departments = await prisma.department.findMany({
      where: companyId ? { companyId } : {},
      select: {
        id: true,
        name: true,
      },
      orderBy: { name: "asc" },
    });

    const deptEmployeeCounts = await prisma.employee.groupBy({
      by: ["departmentId"],
      where: { employmentStatus: "ACTIVE", ...(companyId ? { companyId } : {}) },
      _count: { _all: true },
    });

    const departmentDistribution = departments.map((dept) => ({
      name: dept.name,
      count:
        deptEmployeeCounts.find((c) => c.departmentId === dept.id)?._count
          ._all || 0,
    }));

    // Fetch recent activities (latest leave requests, new hires, etc.)
    const recentLeaveRequests = await prisma.leaveRequest.findMany({
      where: {
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        ...(companyId ? { employee: { companyId } } : {}),
        ...(scopedEmployeeIds ? { employeeId: { in: scopedEmployeeIds } } : {}),
      },
      include: { employee: true, leaveType: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    const recentHires = await prisma.employee.findMany({
      where: {
        dateOfJoining: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        ...companyEmployeeFilter,
        ...(scopedEmployeeIds ? { id: { in: scopedEmployeeIds } } : {}),
      },
      include: { department: true },
      orderBy: { dateOfJoining: "desc" },
      take: 3,
    });

    const activities = [];

    if (recentHires.length > 0) {
      activities.push({
        id: "hire-1",
        type: "hire",
        titleKey: "activity.hire.title",
        descriptionKey: "activity.hire.description",
        params: {
          employee: recentHires[0].firstName + " " + recentHires[0].lastName,
          department: recentHires[0].department?.name || "Unknown",
        },
        time: getRelativeTime(recentHires[0].dateOfJoining),
        status: "success",
      });
    }

    if (pendingLeaves > 0) {
      activities.push({
        id: "leave-1",
        type: "leave",
        titleKey: "activity.leave.title",
        descriptionKey: "activity.leave.description",
        params: { count: pendingLeaves },
        time: recentLeaveRequests.length > 0
          ? getRelativeTime(recentLeaveRequests[0].createdAt)
          : "Recently",
        status: "pending",
      });
    }

    // Fetch upcoming events (holidays, training programs)
    const upcomingHolidays = await prisma.holiday.findMany({
      where: {
        date: { gte: now },
        ...(companyId ? { companyId } : {}),
      },
      orderBy: { date: "asc" },
      take: 3,
    });

    const upcomingTraining = await prisma.trainingProgram.findMany({
      where: {
        startDate: { gte: now },
        status: "ACTIVE",
        ...(companyId ? { companyId } : {}),
      },
      orderBy: { startDate: "asc" },
      take: 2,
    });

    const events: Array<{
      id: string;
      date: string;
      month: string;
      title: string;
      titleKey: string;
      type: string;
      time: string;
    }> = [];

    upcomingHolidays.forEach((holiday) => {
      const date = new Date(holiday.date);
      events.push({
        id: holiday.id,
        date: date.getDate().toString().padStart(2, "0"),
        month: date.toLocaleString("en-US", { month: "short" }).toUpperCase(),
        title: holiday.name,
        titleKey: "event.holiday",
        type: "holiday",
        time: "All day",
      });
    });

    upcomingTraining.forEach((training) => {
      if (!training.startDate) return;
      const date = new Date(training.startDate);
      events.push({
        id: training.id,
        date: date.getDate().toString().padStart(2, "0"),
        month: date.toLocaleString("en-US", { month: "short" }).toUpperCase(),
        title: training.title,
        titleKey: "event.training",
        type: "training",
        time: `${training.duration} hours`,
      });
    });

    // Quick tasks based on role + scope
    const quickTasks: Array<{
      id: string;
      titleKey: string;
      params: { count: number };
      ctaLabel: "Review" | "Start";
      href: string;
    }> = [];

    if (
      ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER"].includes(role)
    ) {
      if (pendingLeaves > 0) {
        quickTasks.push({
          id: "task-leave",
          titleKey: "task.leave.pending",
          params: { count: pendingLeaves },
          ctaLabel: "Review",
          href: "/hrms/leave",
        });
      }

      const pendingTimesheets = await prisma.timesheet.count({
        where: {
          status: "SUBMITTED",
          ...(companyId ? { employee: { companyId } } : {}),
          ...(scopedEmployeeIds
            ? { employeeId: { in: scopedEmployeeIds } }
            : {}),
        },
      });

      if (pendingTimesheets > 0) {
        quickTasks.push({
          id: "task-timesheet",
          titleKey: "task.timesheet.pending",
          params: { count: pendingTimesheets },
          ctaLabel: "Review",
          href: "/hrms/timesheets",
        });
      }
    }

    if (["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role)) {
      const pendingReviews = await prisma.performanceReview.count({
        where: {
          status: "SCHEDULED",
          ...(companyId ? { employee: { companyId } } : {}),
        },
      });

      if (pendingReviews > 0) {
        quickTasks.push({
          id: "task-review",
          titleKey: "task.review.pending",
          params: { count: pendingReviews },
          ctaLabel: "Start",
          href: "/hrms/performance",
        });
      }
    }

    // Employee-personal quick tasks
    if (role === "EMPLOYEE" && selfEmployeeId) {
      // Own draft timesheets to submit
      const ownDraftTimesheets = await prisma.timesheet.count({
        where: { employeeId: selfEmployeeId, status: "DRAFT" },
      });
      if (ownDraftTimesheets > 0) {
        quickTasks.push({
          id: "task-own-timesheet",
          titleKey: "task.timesheet.pending",
          params: { count: ownDraftTimesheets },
          ctaLabel: "Start",
          href: "/hrms/timesheets/my",
        });
      }
      // Own performance reviews awaiting self input
      const ownReviewsPending = await prisma.performanceReview.count({
        where: { employeeId: selfEmployeeId, status: "SCHEDULED" },
      });
      if (ownReviewsPending > 0) {
        quickTasks.push({
          id: "task-own-review",
          titleKey: "task.review.pending",
          params: { count: ownReviewsPending },
          ctaLabel: "Start",
          href: "/hrms/performance/reviews",
        });
      }
    }

    const company = await prisma.company.findUnique({
      where: { id: companyId },
      select: { isDemo: true },
    });
    const isDemo = company?.isDemo ?? false;

    let showSetupWizard = false;
    if (role === 'SUPER_ADMIN' && companyId) {
      const cs = await prisma.companySettings.findFirst({
        where: { companyId },
      }) as { setupCompleted: boolean } | null;
      showSetupWizard = !cs?.setupCompleted;
    }

    let profileIncomplete = false;
    if (role === 'EMPLOYEE' && selfEmployeeId) {
      const emp = await prisma.employee.findUnique({
        where: { id: selfEmployeeId },
        select: { emergencyContact: true, bankDetails: true },
      });
      if (emp) {
        try {
          const ec = JSON.parse(emp.emergencyContact || '{}');
          const bd = JSON.parse(emp.bankDetails || '{}');
          profileIncomplete = !ec?.name || !bd?.accountNumber;
        } catch {
          profileIncomplete = true;
        }
      }
    }

    // ── Role-specific extras ─────────────────────────────────────────────────
    let recruitmentSummary = undefined as undefined | object;
    let payrollSummary = undefined as undefined | object;
    let teamSummary = undefined as undefined | object;
    let leaveBalanceSummary = undefined as undefined | object[];
    let lastPayslip = undefined as undefined | object | null;
    let onboardingTasksLeft = undefined as undefined | number;

    // Recruitment summary: SUPER_ADMIN, HR_ADMIN, HR_MANAGER, RECRUITER
    if (['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER', 'RECRUITER'].includes(role) && companyId) {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 7);

      const [openPos, activeApps, interviewsThisWeek] = await Promise.all([
        prisma.internalJobPosting.count({ where: { companyId, status: 'ACTIVE' } }).catch(() => 0),
        prisma.internalApplication.count({ where: { posting: { companyId }, status: { notIn: ['REJECTED', 'HIRED'] } } }).catch(() => 0),
        prisma.interview.count({ where: { companyId, scheduledAt: { gte: weekStart, lt: weekEnd } } }).catch(() => 0),
      ]);
      recruitmentSummary = { openPositions: openPos, activeApplicants: activeApps, interviewsThisWeek };
    }

    // Payroll summary: SUPER_ADMIN, PAYROLL_ADMIN
    if (['SUPER_ADMIN', 'PAYROLL_ADMIN'].includes(role) && companyId) {
      const lastRun = await prisma.payrollRun.findFirst({
        where: { companyId },
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
        select: { name: true, status: true, totalNetPay: true, totalGrossPay: true, totalDeductions: true, totalEmployees: true },
      }).catch(() => null);
      if (lastRun) {
        payrollSummary = {
          lastRunName: lastRun.name,
          lastRunStatus: lastRun.status,
          netPay: lastRun.totalNetPay,
          gross: lastRun.totalGrossPay,
          deductions: lastRun.totalDeductions,
          employeeCount: lastRun.totalEmployees,
        };
      }
    }

    // Team summary: MANAGER
    if (role === 'MANAGER' && selfEmployeeId && scopedEmployeeIds && companyId) {
      const today2 = new Date(); today2.setHours(0, 0, 0, 0);
      const [onLeaveToday, pendingGoals] = await Promise.all([
        prisma.leaveRequest.count({
          where: { employeeId: { in: scopedEmployeeIds }, status: 'APPROVED', startDate: { lte: today2 }, endDate: { gte: today2 } },
        }).catch(() => 0),
        prisma.performanceGoal.count({
          where: { employeeId: { in: scopedEmployeeIds }, status: { in: ['NOT_STARTED', 'IN_PROGRESS'] } },
        }).catch(() => 0),
      ]);
      const reviews = await prisma.performanceReview.findMany({
        where: { employeeId: { in: scopedEmployeeIds }, overallRating: { not: null } },
        select: { overallRating: true },
        take: 50,
      }).catch(() => []);
      const avgRating = reviews.length
        ? Number((reviews.reduce((s, r) => s + (r.overallRating ?? 0), 0) / reviews.length).toFixed(1))
        : 0;
      teamSummary = { onLeaveToday, membersTotal: scopedEmployeeIds.length, avgPerformanceRating: avgRating, pendingGoals };
    }

    // Leave balance + last payslip: EMPLOYEE
    if (role === 'EMPLOYEE' && selfEmployeeId) {
      const year = new Date().getFullYear();
      const [balances, slip, onboarding] = await Promise.all([
        prisma.leaveBalance.findMany({
          where: { employeeId: selfEmployeeId, year },
          include: { leaveType: { select: { name: true, code: true } } },
          take: 6,
        }).catch(() => [] as Array<{ leaveType: { name: string; code: string }; available: number; totalQuota: number; used: number }>),
        prisma.paySlip.findFirst({
          where: { employeeId: selfEmployeeId },
          orderBy: { generatedAt: 'desc' },
          select: { netPay: true, grossPay: true, payrollRun: { select: { month: true, year: true } } },
        }).catch(() => null),
        prisma.onboarding.findFirst({
          where: { employeeId: selfEmployeeId },
          select: { totalTasks: true, completedTasks: true },
        }).catch(() => null),
      ]);
      leaveBalanceSummary = balances.map((b) => ({
        typeName: b.leaveType.name,
        typeCode: b.leaveType.code,
        available: b.available,
        total: b.totalQuota,
        used: b.used,
      }));
      lastPayslip = slip ? { netPay: slip.netPay, gross: slip.grossPay, month: slip.payrollRun.month, year: slip.payrollRun.year } : null;
      onboardingTasksLeft = onboarding ? Math.max(0, onboarding.totalTasks - onboarding.completedTasks) : 0;
    }

    const dashboardData = {
      role,
      stats: {
        totalEmployees,
        newHires,
        attendanceRate,
        pendingLeaves,
        openPositions,
      },
      activities,
      events,
      departments: departmentDistribution,
      quickTasks,
      showSetupWizard,
      profileIncomplete,
      isDemo,
      recruitmentSummary,
      payrollSummary,
      teamSummary,
      leaveBalanceSummary,
      lastPayslip,
      onboardingTasksLeft,
    };

    return NextResponse.json(dashboardData);
  } catch (error) {
    console.error("Dashboard API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 },
    );
  }
}

function getRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - new Date(date).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 60) {
    return `${diffMins}m ago`;
  } else if (diffHours < 24) {
    return `${diffHours}h ago`;
  } else {
    return `${diffDays}d ago`;
  }
}
