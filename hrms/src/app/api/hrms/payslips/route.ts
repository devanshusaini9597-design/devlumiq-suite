import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";

const ALLOWED_ROLES: string[] = [
  "SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "PAYROLL_ADMIN", "MANAGER", "EMPLOYEE",
];

// GET /api/hrms/payslips
// Returns PaySlip records for the requesting employee (or any employee for
// admins).  Always requires a currentUserId so the API knows whose
// payslips to return.
export async function GET(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    // PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;
    const { searchParams } = new URL(request.url);

    const employeeIdParam = searchParams.get("employeeId") || "";
    const payrollRunId = searchParams.get("payrollRunId") || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get("limit") || "12")));
    const skip = (page - 1) * limit;

    // Resolve viewer employee id from authUser.id for self-service
    let viewerEmployeeId: string | null = null;
    if (role === "EMPLOYEE" || role === "MANAGER") {
      const emp = await prisma.employee.findFirst({
        where: { userId: auth.authUser.id, companyId },
        select: { id: true },
      });
      if (emp) viewerEmployeeId = emp.id;
    }

    const isAdmin = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "PAYROLL_ADMIN"].includes(role);

    // Build where clause — always scoped to company
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = { companyId };
    if (payrollRunId) {
      // Admins can view all payslips for a run; employees only see their own
      where.payrollRunId = payrollRunId;
      if (!isAdmin) {
        if (!viewerEmployeeId) return NextResponse.json({ error: "Employee profile not found" }, { status: 400 });
        where.employeeId = viewerEmployeeId;
      }
    } else {
      // No run filter — scope to a specific employee
      let targetEmployeeId: string | null = null;
      if (isAdmin && employeeIdParam) { targetEmployeeId = employeeIdParam; }
      else if (viewerEmployeeId) { targetEmployeeId = viewerEmployeeId; }
      else { return NextResponse.json({ error: "Employee profile required" }, { status: 400 }); }
      where.employeeId = targetEmployeeId;
    }

    const total = await prisma.paySlip.count({ where });

    const slips = await prisma.paySlip.findMany({
      where,
      include: {
        payrollRun: {
          select: { id: true, name: true, month: true, year: true, status: true, payDate: true },
        },
        employee: {
          select: {
            id: true, firstName: true, lastName: true, employeeCode: true,
            designation: { select: { title: true } },
            department: { select: { id: true, name: true } },
          },
        },
      },
      skip,
      take: limit,
      orderBy: [
        { payrollRun: { year: "desc" } },
        { payrollRun: { month: "desc" } },
      ],
    });

    // Parse JSON earnings / deductions blobs
    const data = slips.map((s) => ({
      ...s,
      earnings: (() => { try { return JSON.parse(s.earnings); } catch { return []; } })(),
      deductions: (() => { try { return JSON.parse(s.deductions); } catch { return []; } })(),
      employerContributions: (() => { try { return JSON.parse(s.employerContributions); } catch { return []; } })(),
    }));

    // YTD from the most-recent slip (already stored on the record)
    const ytdEarnings = data[0]?.ytdEarnings ?? 0;
    const ytdDeductions = data[0]?.ytdDeductions ?? 0;
    const ytdTax = data[0]?.ytdTax ?? 0;

    return NextResponse.json({
      data,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
      ytd: { ytdEarnings, ytdDeductions, ytdTax },
    });
  } catch (err) {
    console.error("[payslips GET]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
