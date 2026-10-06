import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";
import {
  updateInvestment, deleteInvestment, currentFY, summarise,
  TAX_ADMIN_ROLES, TAX_VERIFY_ROLES,
  type InvestmentSection, type ProofStatus,
} from "@/lib/hrms-tax-store";

const VALID_SECTIONS: InvestmentSection[] = ["80C", "80D", "80E", "HRA", "NPS", "80CCD1B", "80G"];
const VALID_PROOFS: ProofStatus[] = ["Verified", "Pending", "Rejected", "Not uploaded"];

/**
 * PATCH /api/hrms/tax/investments/[id]
 * Body must include employeeId + financialYear (or default FY) so the
 * record can be located. Every lookup below is scoped to companyId —
 * previously isAdmin/isVerifier were role-only checks with NO tenant
 * boundary, so an HR_ADMIN at one company could edit another company's
 * employee's tax investment by id.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;
    const { id } = await params;
    const body = await request.json();

    if (!body.employeeId) {
      return NextResponse.json({ error: "employeeId is required" }, { status: 400 });
    }

    // Tenant guard — employee must belong to this company.
    const emp = await prisma.employee.findFirst({
      where: { id: body.employeeId, companyId },
      select: { id: true },
    });
    if (!emp) {
      return NextResponse.json({ error: "Employee not found in this company" }, { status: 404 });
    }

    let viewerEmployeeId: string | null = null;
    const viewer = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    if (viewer) viewerEmployeeId = viewer.id;

    const isAdmin = TAX_ADMIN_ROLES.includes(role);
    const isVerifier = TAX_VERIFY_ROLES.includes(role);
    const isSelf = !!viewerEmployeeId && viewerEmployeeId === body.employeeId;
    if (!isAdmin && !isSelf) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    if (body.section !== undefined && !VALID_SECTIONS.includes(body.section)) {
      return NextResponse.json({ error: "Invalid section" }, { status: 400 });
    }
    if (body.proof !== undefined && !VALID_PROOFS.includes(body.proof)) {
      return NextResponse.json({ error: "Invalid proof status" }, { status: 400 });
    }

    const fy = body.financialYear || currentFY();
    const result = await updateInvestment(
      companyId,
      body.employeeId,
      fy,
      id,
      {
        name: body.name,
        section: body.section,
        declared: body.declared !== undefined ? Number(body.declared) : undefined,
        remarks: body.remarks,
        proofUrl: body.proofUrl,
        proof: body.proof,
        verified: body.verified !== undefined ? Number(body.verified) : undefined,
      },
      isVerifier,
      isAdmin,
    );

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      message: "Investment updated",
      data: { investment: result.investment, summary: summarise(result.record) },
    });
  } catch (error) {
    console.error("Tax investment PATCH Error:", error);
    return NextResponse.json({ error: "Failed to update investment" }, { status: 500 });
  }
}

/**
 * DELETE /api/hrms/tax/investments/[id]?employeeId=...&financialYear=...
 * Same tenant-guard fix as PATCH above — isAdmin previously had no
 * companyId check at all.
 */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get("employeeId");
    const financialYear = searchParams.get("financialYear") || currentFY();

    if (!employeeId) {
      return NextResponse.json({ error: "employeeId is required" }, { status: 400 });
    }

    // Tenant guard — employee must belong to this company.
    const emp = await prisma.employee.findFirst({
      where: { id: employeeId, companyId },
      select: { id: true },
    });
    if (!emp) {
      return NextResponse.json({ error: "Employee not found in this company" }, { status: 404 });
    }

    let viewerEmployeeId: string | null = null;
    const viewer = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    if (viewer) viewerEmployeeId = viewer.id;

    const isAdmin = TAX_ADMIN_ROLES.includes(role);
    const isSelf = !!viewerEmployeeId && viewerEmployeeId === employeeId;
    if (!isAdmin && !isSelf) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const result = await deleteInvestment(companyId, employeeId, financialYear, id, isAdmin);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      message: "Investment deleted",
      data: { summary: summarise(result.record) },
    });
  } catch (error) {
    console.error("Tax investment DELETE Error:", error);
    return NextResponse.json({ error: "Failed to delete investment" }, { status: 500 });
  }
}
