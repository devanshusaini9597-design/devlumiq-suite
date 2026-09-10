import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";
import { prisma } from "@/lib/prisma";
import {
  listCandidates, createCandidate,
  RECRUITMENT_READ_ROLES, RECRUITMENT_WRITE_ROLES,
} from "@/lib/hrms-recruitment-store";

export async function GET(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { role, companyId } = auth;
    if (!RECRUITMENT_READ_ROLES.includes(role)) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const candidates = await listCandidates(companyId, {
      requisitionId: searchParams.get("requisitionId"),
      stage: searchParams.get("stage"),
      source: searchParams.get("source"),
      search: searchParams.get("search"),
    });

    // Annotate with requisition title for the UI (companyId-scoped lookup)
    const reqIds = [...new Set(candidates.map((c) => c.requisitionId))];
    const requisitions = reqIds.length
      ? await prisma.jobRequisition.findMany({
          where: { id: { in: reqIds }, companyId },
          select: { id: true, title: true, code: true, departmentName: true },
        })
      : [];
    const reqMap = new Map(requisitions.map((r) => [r.id, r]));

    const data = candidates.map((c) => ({
      ...c,
      requisition: reqMap.get(c.requisitionId)
        ? {
            id: c.requisitionId,
            title: reqMap.get(c.requisitionId)!.title,
            code: reqMap.get(c.requisitionId)!.code,
            departmentName: reqMap.get(c.requisitionId)!.departmentName,
          }
        : null,
    }));

    const stats = {
      total: candidates.length,
      applied: candidates.filter((c) => c.stage === "APPLIED").length,
      screening: candidates.filter((c) => c.stage === "SCREENING").length,
      interview: candidates.filter((c) => c.stage === "INTERVIEW").length,
      offer: candidates.filter((c) => c.stage === "OFFER").length,
      hired: candidates.filter((c) => c.stage === "HIRED").length,
      rejected: candidates.filter((c) => c.stage === "REJECTED").length,
    };

    return NextResponse.json({ data, stats });
  } catch (error) {
    console.error("Candidates GET error:", error);
    return NextResponse.json({ error: "Failed to fetch candidates" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { role, companyId } = auth;
    if (!RECRUITMENT_WRITE_ROLES.includes(role)) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }
    const body = await request.json();
    if (!body.firstName || !body.lastName || !body.email || !body.requisitionId) {
      return NextResponse.json(
        { error: "Missing required fields: firstName, lastName, email, requisitionId" },
        { status: 400 },
      );
    }
    const result = await createCandidate(companyId, body);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }
    return NextResponse.json({ message: "Candidate created", data: result }, { status: 201 });
  } catch (error) {
    console.error("Candidates POST error:", error);
    return NextResponse.json({ error: "Failed to create candidate" }, { status: 500 });
  }
}
