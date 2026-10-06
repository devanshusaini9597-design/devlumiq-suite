import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";
import {
  addInvestment, verifyAllPending, currentFY, summarise,
  TAX_ADMIN_ROLES, TAX_VERIFY_ROLES,
  type InvestmentSection, type ProofStatus,
} from "@/lib/hrms-tax-store";

const VALID_SECTIONS: InvestmentSection[] = ["80C", "80D", "80E", "HRA", "NPS", "80CCD1B", "80G"];
const VALID_PROOFS: ProofStatus[] = ["Verified", "Pending", "Rejected", "Not uploaded"];

/**
 * POST /api/hrms/tax/investments
 * Self users can add to their own record, admins can add for anyone
 * in their own company.
 */
export async function POST(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;

    const body = await request.json();

    if (!body.employeeId) {
      return NextResponse.json({ error: "employeeId is required" }, { status: 400 });
    }
    if (!body.name || typeof body.name !== "string" || !body.name.trim()) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }
    if (!VALID_SECTIONS.includes(body.section)) {
      return NextResponse.json({ error: "Invalid section" }, { status: 400 });
    }
    const declared = Number(body.declared);
    if (!Number.isFinite(declared) || declared < 0) {
      return NextResponse.json({ error: "declared must be a positive number" }, { status: 400 });
    }

    // Verify employee belongs to company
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
    const isSelf = !!viewerEmployeeId && viewerEmployeeId === body.employeeId;
    if (!isAdmin && !isSelf) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const fy = body.financialYear || currentFY();
    const result = await addInvestment(companyId, body.employeeId, fy, {
      name: body.name,
      section: body.section,
      declared,
      proof: VALID_PROOFS.includes(body.proof) ? body.proof : undefined,
      proofUrl: body.proofUrl ? String(body.proofUrl) : null,
      remarks: body.remarks ? String(body.remarks) : null,
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.error.includes("locked") ? 423 : 404 });
    }

    return NextResponse.json(
      { message: "Investment added", data: { investment: result.investment, summary: summarise(result.record) } },
      { status: 201 },
    );
  } catch (error) {
    console.error("Tax investment POST Error:", error);
    return NextResponse.json({ error: "Failed to add investment" }, { status: 500 });
  }
}

/**
 * PATCH /api/hrms/tax/investments  — bulk verify (verifyAllPending).
 * Restricted to TAX_VERIFY_ROLES AND scoped to the caller's own company
 * via verifyAllPending's internal employee/company check (this previously
 * had no companyId check at all).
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
    if (!TAX_VERIFY_ROLES.includes(role)) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }
    const body = await request.json();
    if (!body.employeeId) {
      return NextResponse.json({ error: "employeeId is required" }, { status: 400 });
    }
    const fy = body.financialYear || currentFY();

    if (body.action === "verifyAllPending") {
      const result = await verifyAllPending(companyId, body.employeeId, fy);
      if ("error" in result) {
        return NextResponse.json({ error: result.error }, { status: 404 });
      }
      return NextResponse.json({
        message: `${result.updated} investment(s) verified`,
        data: { summary: summarise(result.record) },
      });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    console.error("Tax investment bulk PATCH Error:", error);
    return NextResponse.json({ error: "Failed to update investments" }, { status: 500 });
  }
}
