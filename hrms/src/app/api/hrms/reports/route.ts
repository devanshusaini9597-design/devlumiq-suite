import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

const HR_ROLES: string[] = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

type ReportCategory =
  | "Workforce"
  | "Attendance"
  | "Leave"
  | "Payroll"
  | "Performance"
  | "Recruitment"
  | "Compliance";

interface ReportDef {
  id: string;
  title: string;
  description: string;
  category: ReportCategory;
  icon: string;
  cadence: "Daily" | "Weekly" | "Monthly" | "Quarterly" | "Yearly" | "Ad-hoc";
  formats: ("CSV" | "XLSX" | "PDF")[];
  rolesAllowed: string[];
}

const REPORTS: ReportDef[] = [
  {
    id: "headcount_by_dept",
    title: "Headcount by Department",
    description: "Active employees grouped by department with delta vs. last cycle.",
    category: "Workforce",
    icon: "Users",
    cadence: "Monthly",
    formats: ["CSV", "XLSX"],
    rolesAllowed: HR_ROLES,
  },
  {
    id: "attrition_summary",
    title: "Attrition Summary",
    description: "Voluntary/involuntary separations with rate per department.",
    category: "Workforce",
    icon: "Users",
    cadence: "Quarterly",
    formats: ["CSV", "PDF"],
    rolesAllowed: HR_ROLES,
  },
  {
    id: "attendance_register",
    title: "Attendance Register",
    description: "Daily presence register across the workforce, last 30 days.",
    category: "Attendance",
    icon: "Clock",
    cadence: "Daily",
    formats: ["CSV", "XLSX"],
    rolesAllowed: HR_ROLES,
  },
  {
    id: "leave_balance",
    title: "Leave Balance",
    description: "Available, used and carried-forward balances per employee.",
    category: "Leave",
    icon: "Calendar",
    cadence: "Monthly",
    formats: ["CSV", "XLSX"],
    rolesAllowed: HR_ROLES,
  },
  {
    id: "payroll_register",
    title: "Payroll Register",
    description: "Earnings, deductions and net pay for the most recent run.",
    category: "Payroll",
    icon: "Wallet",
    cadence: "Monthly",
    formats: ["CSV", "XLSX", "PDF"],
    rolesAllowed: ["SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN"],
  },
  {
    id: "performance_review_status",
    title: "Performance Review Status",
    description: "Open vs. closed cycles, overdue reviews, average ratings.",
    category: "Performance",
    icon: "Award",
    cadence: "Quarterly",
    formats: ["CSV", "PDF"],
    rolesAllowed: HR_ROLES,
  },
  {
    id: "recruitment_funnel",
    title: "Recruitment Funnel",
    description: "Open requisitions and candidate progression by stage.",
    category: "Recruitment",
    icon: "Briefcase",
    cadence: "Weekly",
    formats: ["CSV", "PDF"],
    rolesAllowed: HR_ROLES,
  },
  {
    id: "compliance_register",
    title: "Compliance Register",
    description: "PF, ESI, PT and statutory registers for the active month.",
    category: "Compliance",
    icon: "Shield",
    cadence: "Monthly",
    formats: ["CSV", "PDF"],
    rolesAllowed: ["SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN"],
  },
];

function csv(rows: (string | number | null | undefined)[][]) {
  return rows
    .map((r) =>
      r
        .map((v) => {
          if (v === null || v === undefined) return "";
          const s = String(v);
          if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
          return s;
        })
        .join(","),
    )
    .join("\n");
}

async function runReport(id: string, companyId: string) {
  switch (id) {
    case "headcount_by_dept": {
      const depts = await prisma.department.findMany({
        where: { companyId },
        select: {
          id: true,
          name: true,
          code: true,
          _count: { select: { employees: true } },
        },
        orderBy: { name: "asc" },
      });
      return {
        columns: ["Department", "Code", "Headcount"],
        rows: depts.map((d) => [d.name, d.code, d._count.employees]),
      };
    }
    case "attrition_summary": {
      const since = new Date();
      since.setMonth(since.getMonth() - 12);
      const terminated = await prisma.employee.findMany({
        where: {
          employmentStatus: "TERMINATED",
          updatedAt: { gte: since },
          companyId,
        },
        include: {
          department: { select: { name: true } },
        },
      });
      return {
        columns: [
          "Employee Code",
          "Name",
          "Department",
          "Date of Joining",
          "Termination Date",
        ],
        rows: terminated.map((e) => [
          e.employeeCode,
          `${e.firstName} ${e.lastName}`,
          e.department?.name || "",
          e.dateOfJoining.toISOString().slice(0, 10),
          e.terminationDate
            ? e.terminationDate.toISOString().slice(0, 10)
            : "",
        ]),
      };
    }
    case "attendance_register": {
      const since = new Date();
      since.setDate(since.getDate() - 30);
      const records = await prisma.attendance.findMany({
        where: { date: { gte: since }, employee: { companyId } },
        include: {
          employee: {
            select: { employeeCode: true, firstName: true, lastName: true },
          },
        },
        orderBy: { date: "desc" },
        take: 5000,
      });
      return {
        columns: ["Date", "Employee Code", "Name", "Status", "Hours"],
        rows: records.map((r) => [
          r.date.toISOString().slice(0, 10),
          r.employee.employeeCode,
          `${r.employee.firstName} ${r.employee.lastName}`,
          r.status,
          (r.workingHours ?? 0).toFixed(2),
        ]),
      };
    }
    case "leave_balance": {
      const year = new Date().getFullYear();
      const balances = await prisma.leaveBalance.findMany({
        where: { year, employee: { companyId } },
        include: {
          employee: {
            select: { employeeCode: true, firstName: true, lastName: true },
          },
          leaveType: { select: { name: true, code: true } },
        },
        orderBy: [{ employeeId: "asc" }],
      });
      return {
        columns: [
          "Employee Code",
          "Name",
          "Leave Type",
          "Total",
          "Used",
          "Available",
          "Carried Forward",
        ],
        rows: balances.map((b) => [
          b.employee.employeeCode,
          `${b.employee.firstName} ${b.employee.lastName}`,
          b.leaveType.name,
          b.totalQuota,
          b.used,
          b.available,
          b.carriedForward,
        ]),
      };
    }
    case "payroll_register": {
      const latestRun = await prisma.payrollRun.findFirst({
        where: { companyId },
        orderBy: [{ year: "desc" }, { month: "desc" }],
      });
      if (!latestRun) return { columns: [], rows: [] };
      const slips = await prisma.paySlip.findMany({
        where: { payrollRunId: latestRun.id, employee: { companyId } },
        include: {
          employee: {
            select: { employeeCode: true, firstName: true, lastName: true },
          },
        },
      });
      return {
        meta: { runId: latestRun.id, name: latestRun.name },
        columns: [
          "Employee Code",
          "Name",
          "Gross",
          "Deductions",
          "Net Pay",
        ],
        rows: slips.map((s) => [
          s.employee.employeeCode,
          `${s.employee.firstName} ${s.employee.lastName}`,
          s.grossPay.toFixed(2),
          s.totalDeductions.toFixed(2),
          s.netPay.toFixed(2),
        ]),
      };
    }
    case "performance_review_status": {
      const reviews = await prisma.performanceReview.findMany({
        where: { employee: { companyId } },
        include: {
          employee: {
            select: { employeeCode: true, firstName: true, lastName: true },
          },
        },
        take: 1000,
        orderBy: { createdAt: "desc" },
      });
      return {
        columns: [
          "Cycle",
          "Employee Code",
          "Name",
          "Status",
          "Rating",
          "Completed Date",
        ],
        rows: reviews.map((r) => [
          r.reviewCycle,
          r.employee.employeeCode,
          `${r.employee.firstName} ${r.employee.lastName}`,
          r.status,
          r.overallRating ?? "",
          r.completedDate ? r.completedDate.toISOString().slice(0, 10) : "",
        ]),
      };
    }
    case "recruitment_funnel": {
      // No recruitment model in HRMS DB; return placeholder summary
      return {
        columns: ["Stage", "Count"],
        rows: [
          ["Applied", 0],
          ["Screened", 0],
          ["Interviewed", 0],
          ["Offered", 0],
          ["Hired", 0],
        ],
        meta: { note: "Recruitment module is configured separately." },
      };
    }
    case "compliance_register": {
      const settings = await prisma.companySettings.findFirst({ where: { companyId } });
      return {
        columns: ["Field", "Value"],
        rows: [
          ["PF Registration", settings?.pfRegistration ?? ""],
          ["ESI Registration", settings?.esiRegistration ?? ""],
          ["PT Registration", settings?.ptRegistration ?? ""],
          ["LWF Registration", settings?.lwfRegistration ?? ""],
          ["Tax ID", settings?.taxId ?? ""],
        ],
      };
    }
    default:
      return { columns: [], rows: [], meta: { note: "Unknown report" } };
  }
}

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

    const id = searchParams.get("id");
    const format = (searchParams.get("format") || "json").toLowerCase();
    const includeStats = searchParams.get("includeStats") === "true";

    if (id) {
      const def = REPORTS.find((r) => r.id === id);
      if (!def)
        return NextResponse.json({ error: "Report not found" }, { status: 404 });
      if (!def.rolesAllowed.includes(role))
        return NextResponse.json(
          { error: "Insufficient permissions for this report" },
          { status: 403 },
        );

      // ✅ PHASE A2: companyId is already verified by server-auth
      const result = await runReport(id, companyId);
      if (format === "csv") {
        const body = csv([
          result.columns,
          ...result.rows.map((r) => r as (string | number | null | undefined)[]),
        ]);
        return new Response(body, {
          status: 200,
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="${id}.csv"`,
          },
        });
      }
      return NextResponse.json({ data: { def, result }, role });
    }

    // Catalog mode
    const catalog = REPORTS.filter((r) => r.rolesAllowed.includes(role));

    let stats: Record<string, unknown> | null = null;
    if (includeStats) {
      const [headcount, leavesPending, latestPayroll] = await Promise.all([
        prisma.employee.count({ where: { employmentStatus: "ACTIVE", companyId } }),
        prisma.leaveRequest.count({ where: { status: "PENDING", employee: { companyId } } }),
        prisma.payrollRun.findFirst({
          where: { companyId },
          orderBy: [{ year: "desc" }, { month: "desc" }],
          select: { name: true, status: true },
        }),
      ]);
      stats = {
        standardCount: catalog.length,
        headcount,
        leavesPending,
        latestPayroll,
      };
    }

    return NextResponse.json({
      data: catalog,
      role,
      ...(stats ? { stats } : {}),
    });
  } catch (error) {
    console.error("Reports GET Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch reports" },
      { status: 500 },
    );
  }
}
