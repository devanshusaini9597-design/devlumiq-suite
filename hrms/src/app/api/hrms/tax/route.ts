import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getOrCreateRecord, updateRecord, summarise, getDeadlines,
  currentFY,
  TAX_ADMIN_ROLES, TAX_VIEW_ALL_ROLES, TAX_LOCK_ROLES,
  type TaxRegime,
} from "@/lib/hrms-tax-store";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";

/**
 * GET /api/hrms/tax
 *   ?employeeId=<id>             (optional — defaults to currentUserId)
 *   ?financialYear=2024-25       (optional — defaults to current FY)
 *
 *   Returns: { data: { record, summary, deadlines } }
 *
 * Self users can only fetch their own record; admins can fetch anyone's
 * (within their own company — getOrCreateRecord enforces that boundary).
 */
export async function GET(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;
    const { searchParams } = new URL(request.url);
    const requestedEmployeeId = searchParams.get("employeeId");
    const financialYear = searchParams.get("financialYear") || currentFY();

    let viewerEmployeeId: string | null = null;
    const emp = await prisma.employee.findFirst({
      where: { userId: auth.authUser.id, companyId },
      select: { id: true },
    });
    if (emp) viewerEmployeeId = emp.id;

    const employeeId = requestedEmployeeId || viewerEmployeeId;
    if (!employeeId) {
      return NextResponse.json({ error: "employeeId is required" }, { status: 400 });
    }

    if (
      requestedEmployeeId &&
      requestedEmployeeId !== viewerEmployeeId &&
      !TAX_VIEW_ALL_ROLES.includes(role)
    ) {
      return NextResponse.json(
        { error: "Insufficient permissions to view this employee's tax record" },
        { status: 403 },
      );
    }

    const employee = await prisma.employee.findFirst({
      where: { id: employeeId, companyId }, // MANDATORY tenant filter
      select: { id: true, firstName: true, lastName: true, employeeCode: true, email: true },
    });
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const latestPayslip = await prisma.paySlip.findFirst({
      where: { employeeId, companyId }, // MANDATORY tenant filter
      orderBy: { generatedAt: "desc" },
      select: { grossPay: true, ytdEarnings: true },
    });
    const computedGross = latestPayslip
      ? Math.max(latestPayslip.ytdEarnings || 0, (latestPayslip.grossPay || 0) * 12)
      : 0;

    const company = await prisma.company.findUnique({ where: { id: companyId }, select: { isDemo: true } });
    const isDemo = company?.isDemo ?? false;
    const fallbackGross = computedGross > 0 ? computedGross : (isDemo ? 1_800_000 : 0);

    const record = await getOrCreateRecord(companyId, employeeId, financialYear, {
      grossIncome: fallbackGross,
      isDemoBootstrap: isDemo,
    });
    if (!record) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const summary = summarise(record);
    const deadlines = await getDeadlines(companyId);

    return NextResponse.json({
      data: {
        record,
        summary,
        deadlines,
        employee: {
          id: employee.id,
          firstName: employee.firstName,
          lastName: employee.lastName,
          employeeCode: employee.employeeCode,
          email: employee.email,
        },
      },
      role,
    });
  } catch (error) {
    console.error("Tax GET Error:", error);
    return NextResponse.json({ error: "Failed to fetch tax record" }, { status: 500 });
  }
}

/**
 * PATCH /api/hrms/tax
 *   Body: {
 *     employeeId, financialYear?, grossIncome?, otherIncome?, regime?,
 *     submitDeclaration?, lockProofs?, form16Url?, form12bbUrl?,
 *   }
 */
export async function PATCH(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;
    const body = await request.json() as {
      employeeId: string;
      financialYear?: string;
      grossIncome?: number;
      otherIncome?: number;
      regime?: TaxRegime;
      submitDeclaration?: boolean;
      lockProofs?: boolean;
      form16Url?: string;
      form12bbUrl?: string;
    };

    if (!body.employeeId) {
      return NextResponse.json({ error: "employeeId is required" }, { status: 400 });
    }

    let viewerEmployeeId: string | null = null;
    const emp = await prisma.employee.findFirst({
      where: { userId: auth.authUser.id, companyId },
      select: { id: true },
    });
    if (emp) viewerEmployeeId = emp.id;

    const isAdmin = TAX_ADMIN_ROLES.includes(role);
    const isSelf = !!viewerEmployeeId && viewerEmployeeId === body.employeeId;
    if (!isAdmin && !isSelf) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const fy = body.financialYear || currentFY();
    const record = await updateRecord(companyId, body.employeeId, fy, {
      grossIncome: body.grossIncome,
      otherIncome: body.otherIncome,
      regime: body.regime,
      submitDeclaration: body.submitDeclaration,
      lockProofs: body.lockProofs,
      form16Url: body.form16Url,
      form12bbUrl: body.form12bbUrl,
      canLock: TAX_LOCK_ROLES.includes(role),
      canSetForms: isAdmin,
    });

    if (!record) {
      return NextResponse.json({ error: "Employee not found in this company" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Tax record updated",
      data: { record, summary: summarise(record) },
      role,
    });
  } catch (error) {
    console.error("Tax PATCH Error:", error);
    return NextResponse.json({ error: "Failed to update tax record" }, { status: 500 });
  }
}
