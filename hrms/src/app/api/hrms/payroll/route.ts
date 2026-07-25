import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";
import { enforcePlanFeature } from "@/lib/plan-gate";
import { assertApiQuotaAvailable, meterApiCall } from "@/lib/usage-meter";
import { writeServerAudit } from "@/lib/server-audit";

// GET /api/hrms/payroll - Get payroll runs with filtering
export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request, ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "PAYROLL_ADMIN"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Unauthorized or insufficient permissions to view payroll data" },
        { status: 403 },
      );
    }
    const { companyId, role } = auth;

    const blocked = await enforcePlanFeature(companyId, "payroll");
    if (blocked) return blocked;
    const quota = await assertApiQuotaAvailable(companyId);
    if (!quota.ok) {
      return NextResponse.json(
        { error: quota.error, limit: quota.limit, used: quota.used },
        { status: quota.status },
      );
    }
    void meterApiCall(companyId);

    const { searchParams } = new URL(request.url);

    // Pagination
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    // Filters
    const month = searchParams.get("month") || "";
    const year = searchParams.get("year") || "";
    const status = searchParams.get("status") || "";
    const startDate = searchParams.get("startDate") || "";
    const endDate = searchParams.get("endDate") || "";
    const includePayslips = searchParams.get("includePayslips") === "true";

    // Build where clause
    const where: Prisma.PayrollRunWhereInput = {
      companyId,
    };

    // Month filter
    if (month) {
      where.month = parseInt(month);
    }

    // Year filter — omit (or pass year=all) to get all years
    if (year && year !== 'all') {
      where.year = parseInt(year);
    }

    // Status filter
    if (status) {
      where.status = status;
    }

    // Date range filter (by payDate)
    if (startDate || endDate) {
      where.payDate = {};
      if (startDate) {
        where.payDate.gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.payDate.lte = end;
      }
    }

    // Get total count
    const total = await prisma.payrollRun.count({ where });

    // Get payroll runs
    const payrollRuns = await prisma.payrollRun.findMany({
      where,
      include: {
        _count: {
          select: {
            paySlips: true,
          },
        },
      },
      skip,
      take: limit,
      orderBy: [{ year: "desc" }, { month: "desc" }],
    });

    // Format payroll runs with additional details
    const formattedPayrollRuns = await Promise.all(
      payrollRuns.map(async (run) => {
        let paySlips = null;

        // Include payslips if requested (only for single runs or small datasets)
        if (includePayslips && payrollRuns.length === 1) {
          paySlips = await prisma.paySlip.findMany({
            where: { payrollRunId: run.id },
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
            orderBy: {
              employee: {
                firstName: "asc",
              },
            },
          });

          // Parse JSON fields in payslips
          paySlips = paySlips.map((slip) => ({
            ...slip,
            earnings: JSON.parse(slip.earnings),
            deductions: JSON.parse(slip.deductions),
            employerContributions: JSON.parse(slip.employerContributions),
          }));
        }

        // Parse the step-machine processing state (stepStatuses,
        // validationFlags, attendance/earnings/deductions summaries) so the
        // Run Payroll wizard can resume exactly where it left off.
        let processingFields: Record<string, unknown> = {};
        if ((run as any).processingState) {
          try { processingFields = JSON.parse((run as any).processingState); } catch { /* ignore */ }
        }
        const { processingState: _omit, ...runRest } = run as any;

        return {
          ...runRest,
          ...processingFields,
          paySlips,
        };
      }),
    );

    // Calculate statistics
    const stats = await prisma.payrollRun.aggregate({
      where,
      _sum: {
        totalEmployees: true,
        totalGrossPay: true,
        totalDeductions: true,
        totalNetPay: true,
        totalEmployerContributions: true,
      },
      _avg: {
        totalGrossPay: true,
        totalNetPay: true,
      },
    });

    // Get status breakdown
    const statusBreakdown = await prisma.payrollRun.groupBy({
      by: ["status"],
      where,
      _count: {
        status: true,
      },
      _sum: {
        totalEmployees: true,
        totalNetPay: true,
      },
    });

    // Get monthly trend (last 12 months)
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const monthlyTrend = await prisma.payrollRun.findMany({
      where: {
        OR: [
          {
            year: { gte: twelveMonthsAgo.getFullYear() },
          },
        ],
        status: "DISBURSED",
      },
      select: {
        month: true,
        year: true,
        totalEmployees: true,
        totalGrossPay: true,
        totalDeductions: true,
        totalNetPay: true,
        totalEmployerContributions: true,
      },
      orderBy: [{ year: "asc" }, { month: "asc" }],
      take: 12,
    });

    // Get unique statuses for filter dropdown
    const statuses = ["DRAFT", "PROCESSING", "COMPLETED", "DISBURSED"];

    // Get unique years for filter dropdown
    const years = await prisma.payrollRun.findMany({
      select: {
        year: true,
      },
      distinct: ["year"],
      orderBy: {
        year: "desc",
      },
    });

    return NextResponse.json({
      data: formattedPayrollRuns,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        summary: {
          totalPayrollRuns: total,
          totalEmployeesPaid: stats._sum.totalEmployees || 0,
          totalGrossPay: stats._sum.totalGrossPay || 0,
          totalDeductions: stats._sum.totalDeductions || 0,
          totalNetPay: stats._sum.totalNetPay || 0,
          totalEmployerContributions:
            stats._sum.totalEmployerContributions || 0,
          avgGrossPay: stats._avg.totalGrossPay || 0,
          avgNetPay: stats._avg.totalNetPay || 0,
        },
        statusBreakdown: statusBreakdown.map((s) => ({
          status: s.status,
          count: s._count.status,
          totalEmployees: s._sum.totalEmployees || 0,
          totalNetPay: s._sum.totalNetPay || 0,
        })),
        monthlyTrend,
      },
      filters: {
        statuses,
        years: years.map((y) => y.year),
        months: [
          { value: 1, label: "January" },
          { value: 2, label: "February" },
          { value: 3, label: "March" },
          { value: 4, label: "April" },
          { value: 5, label: "May" },
          { value: 6, label: "June" },
          { value: 7, label: "July" },
          { value: 8, label: "August" },
          { value: 9, label: "September" },
          { value: 10, label: "October" },
          { value: 11, label: "November" },
          { value: 12, label: "December" },
        ],
      },
      role,
    });
  } catch (error) {
    console.error("Payroll API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch payroll data" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/payroll - Create new payroll run
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate required fields
    // NOTE: startDate/endDate/payDate are optional — the Run Payroll wizard
    // only sends { name, month, year }. When omitted we derive a standard
    // calendar-month cycle (1st → last day, paid same day) below.
    const requiredFields = ["name", "month", "year"];

    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 },
        );
      }
    }

    // Validate month and year
    const month = parseInt(body.month);
    const year = parseInt(body.year);

    if (month < 1 || month > 12) {
      return NextResponse.json(
        { error: "Invalid month. Must be between 1 and 12" },
        { status: 400 },
      );
    }

    // Derive the cycle dates when the caller didn't supply them.
    const derivedStart = new Date(year, month - 1, 1);
    const derivedEnd = new Date(year, month, 0, 23, 59, 59); // last day of month
    const derivedPay = new Date(year, month, 0); // pay on last day of month by default
    const startDate = body.startDate ? new Date(body.startDate) : derivedStart;
    const endDate = body.endDate ? new Date(body.endDate) : derivedEnd;
    const payDate = body.payDate ? new Date(body.payDate) : derivedPay;

    const auth = await requireAuth(request, ["SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Unauthorized or insufficient permissions to create payroll run" },
        { status: 403 },
      );
    }
    const { companyId, authUser } = auth;

    const blocked = await enforcePlanFeature(companyId, "payroll");
    if (blocked) return blocked;
    const quota = await assertApiQuotaAvailable(companyId);
    if (!quota.ok) {
      return NextResponse.json(
        { error: quota.error, limit: quota.limit, used: quota.used },
        { status: quota.status },
      );
    }
    void meterApiCall(companyId);

    // Check if payroll run already exists for this month/year
    const existingPayroll = await prisma.payrollRun.findFirst({
      where: {
        month,
        year,
        companyId,
      },
    });

    if (existingPayroll) {
      return NextResponse.json(
        { error: `Payroll run already exists for ${month}/${year}` },
        { status: 409 },
      );
    }

    // Get active employees for payroll calculation
    const activeEmployees = await prisma.employee.findMany({
      where: {
        employmentStatus: "ACTIVE",
        companyId,
      },
      include: {
        salaryStructure: true,
      },
    });

    // Prepare payroll run data
    const payrollRunData: Prisma.PayrollRunCreateInput = {
      name: body.name,
      month,
      year,
      startDate,
      endDate,
      payDate,
      status: "DRAFT",
      company: { connect: { id: companyId } },
      totalEmployees: activeEmployees.length,
      totalGrossPay: 0,
      totalDeductions: 0,
      totalNetPay: 0,
      totalEmployerContributions: 0,
    };

    // Create payroll run
    const payrollRun = await prisma.payrollRun.create({
      data: payrollRunData,
    });

    void writeServerAudit({
      companyId,
      authUserId: authUser.id,
      action: "CREATE",
      module: "payroll",
      entityType: "PayrollRun",
      entityId: payrollRun.id,
      description: `Created payroll run "${payrollRun.name}" for ${month}/${year}`,
      newValues: { id: payrollRun.id, name: payrollRun.name, month, year, status: payrollRun.status },
    });

    return NextResponse.json(
      {
        message: "Payroll run created successfully",
        data: payrollRun,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create Payroll Run API Error:", error);
    return NextResponse.json(
      { error: "Failed to create payroll run" },
      { status: 500 },
    );
  }
}
