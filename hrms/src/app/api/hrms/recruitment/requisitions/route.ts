import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";
import { prisma } from "@/lib/prisma";
import {
  listRequisitions, createRequisition, ensureDemoSeed,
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

    const company = await prisma.company.findUnique({
      where: { id: companyId },
      select: { isDemo: true },
    });
    if (company?.isDemo) {
      await ensureDemoSeed(companyId);
    }

    const { searchParams } = new URL(request.url);
    const requisitions = await listRequisitions(companyId, {
      status: searchParams.get("status"),
      priority: searchParams.get("priority"),
      departmentId: searchParams.get("departmentId"),
      search: searchParams.get("search"),
    });

    // Stats over the filtered set
    const stats = {
      total: requisitions.length,
      open: requisitions.filter((r) => r.status === "OPEN").length,
      onHold: requisitions.filter((r) => r.status === "ON_HOLD").length,
      filled: requisitions.filter((r) => r.status === "FILLED").length,
      urgent: requisitions.filter((r) => r.priority === "URGENT").length,
      vacancies: requisitions.reduce((sum, r) => sum + Math.max(0, r.vacancies - r.filled), 0),
      active: requisitions.filter((r) => r.status === "OPEN" || r.status === "ON_HOLD").length,
    };

    // Per-requisition pipeline counts (companyId-scoped candidates only)
    const allCandidates = await prisma.candidate.findMany({
      where: { companyId },
      select: { requisitionId: true, stage: true },
    });
    const pipeline = new Map<string, { applied: number; screening: number; interview: number; offer: number; hired: number }>();
    for (const c of allCandidates) {
      const cur = pipeline.get(c.requisitionId) ?? { applied: 0, screening: 0, interview: 0, offer: 0, hired: 0 };
      if (c.stage === "APPLIED") cur.applied++;
      else if (c.stage === "SCREENING") cur.screening++;
      else if (c.stage === "INTERVIEW") cur.interview++;
      else if (c.stage === "OFFER") cur.offer++;
      else if (c.stage === "HIRED") cur.hired++;
      pipeline.set(c.requisitionId, cur);
    }
    const data = requisitions.map((r) => ({
      ...r,
      pipeline: pipeline.get(r.id) ?? { applied: 0, screening: 0, interview: 0, offer: 0, hired: 0 },
    }));

    return NextResponse.json({ data, stats });
  } catch (error) {
    console.error("Requisitions GET error:", error);
    return NextResponse.json({ error: "Failed to fetch requisitions" }, { status: 500 });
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
    if (!body.title || !body.departmentName || !body.vacancies) {
      return NextResponse.json(
        { error: "Missing required fields: title, departmentName, vacancies" },
        { status: 400 },
      );
    }
    const newReq = await createRequisition(companyId, body);
    return NextResponse.json({ message: "Requisition created", data: newReq }, { status: 201 });
  } catch (error) {
    console.error("Requisitions POST error:", error);
    return NextResponse.json({ error: "Failed to create requisition" }, { status: 500 });
  }
}
