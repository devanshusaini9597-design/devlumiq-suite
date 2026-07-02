import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

// GET /api/hrms/team?managerId=...
// Returns the manager's team roster, KPIs, and pending approvals.
export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId } = auth;

    const { searchParams } = new URL(request.url);
    const managerId = searchParams.get("managerId");
    if (!managerId) {
      return NextResponse.json(
        { error: "managerId is required" },
        { status: 400 },
      );
    }

    const manager = await prisma.employee.findFirst({
      where: { id: managerId, companyId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        employeeCode: true,
        designation: { select: { title: true } },
        department: { select: { id: true, name: true } },
      },
    });
    if (!manager)
      return NextResponse.json(
        { error: "Manager not found" },
        { status: 404 },
      );

    const directs = await prisma.employee.findMany({
      where: { managerId, companyId },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        workLocation: true,
        employmentStatus: true,
        dateOfJoining: true,
        department: { select: { id: true, name: true } },
        designation: { select: { id: true, title: true, level: true } },
      },
      orderBy: { firstName: "asc" },
    });

    const directIds = directs.map((d) => d.id);

    // Attendance (last 30d) per employee
    const since = new Date();
    since.setDate(since.getDate() - 30);

    const attendance = await prisma.attendance.groupBy({
      by: ["employeeId", "status"],
      where: { employeeId: { in: directIds }, date: { gte: since }, employee: { companyId } },
      _count: { status: true },
    });

    // Today's status for each direct
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);

    const todayAttendance = await prisma.attendance.findMany({
      where: {
        employeeId: { in: directIds },
        date: { gte: todayStart, lt: todayEnd },
        employee: { companyId },
      },
      select: { employeeId: true, status: true },
    });
    const todayMap = new Map(
      todayAttendance.map((a) => [a.employeeId, a.status]),
    );

    // Compute attendance % over last 30d (working days assumed)
    const perEmpAttendance = new Map<
      string,
      { present: number; total: number }
    >();
    attendance.forEach((row) => {
      const cur = perEmpAttendance.get(row.employeeId) || {
        present: 0,
        total: 0,
      };
      cur.total += row._count.status;
      if (row.status === "PRESENT" || row.status === "WORK_FROM_HOME")
        cur.present += row._count.status;
      perEmpAttendance.set(row.employeeId, cur);
    });

    // Performance latest review per direct
    const latestReviews = await prisma.performanceReview.findMany({
      where: { employeeId: { in: directIds }, employee: { companyId } },
      orderBy: { createdAt: "desc" },
      select: { employeeId: true, overallRating: true, status: true },
    });
    const reviewMap = new Map<string, number>();
    latestReviews.forEach((r) => {
      if (!reviewMap.has(r.employeeId) && r.overallRating != null) {
        reviewMap.set(r.employeeId, r.overallRating);
      }
    });

    const directReports = directs.map((d) => {
      const att = perEmpAttendance.get(d.id);
      const attendance30d = att && att.total > 0
        ? Math.round((att.present / att.total) * 100)
        : 0;
      const todayStatus = todayMap.get(d.id) || null;
      return {
        ...d,
        attendance30d,
        todayStatus,
        performance: reviewMap.get(d.id) ?? null,
      };
    });

    // Pending approvals — leave requests from the team awaiting this manager
    const pendingLeaves = await prisma.leaveRequest.findMany({
      where: {
        employeeId: { in: directIds },
        status: "PENDING",
        ...(companyId ? { employee: { companyId } } : {}),
      },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
          },
        },
        leaveType: { select: { id: true, name: true, code: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    });

    // Pending timesheet approvals
    const pendingTimesheets = await prisma.timesheet.findMany({
      where: {
        employeeId: { in: directIds },
        status: "SUBMITTED",
        ...(companyId ? { employee: { companyId } } : {}),
      },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
          },
        },
      },
      orderBy: { submittedAt: "desc" },
      take: 25,
    });

    const presentToday = directReports.filter(
      (d) =>
        d.todayStatus === "PRESENT" || d.todayStatus === "WORK_FROM_HOME",
    ).length;
    const onLeaveToday = directReports.filter(
      (d) => d.todayStatus === "ON_LEAVE",
    ).length;
    const probation = directReports.filter(
      (d) => d.employmentStatus === "PROBATION",
    ).length;
    const avgAttendance = directReports.length
      ? Math.round(
          directReports.reduce((s, r) => s + (r.attendance30d || 0), 0) /
            directReports.length,
        )
      : 0;
    const topPerformer = [...directReports]
      .filter((d) => d.performance != null)
      .sort((a, b) => (b.performance || 0) - (a.performance || 0))[0] || null;

    return NextResponse.json({
      data: {
        manager,
        directReports,
        kpis: {
          teamSize: directReports.length,
          presentToday,
          onLeaveToday,
          probation,
          avgAttendance,
          topPerformer: topPerformer
            ? {
                id: topPerformer.id,
                name: `${topPerformer.firstName} ${topPerformer.lastName}`,
                rating: topPerformer.performance,
              }
            : null,
        },
        pendingApprovals: {
          leaves: pendingLeaves,
          timesheets: pendingTimesheets,
          total: pendingLeaves.length + pendingTimesheets.length,
        },
      },
    });
  } catch (error) {
    console.error("Team API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch team" },
      { status: 500 },
    );
  }
}
