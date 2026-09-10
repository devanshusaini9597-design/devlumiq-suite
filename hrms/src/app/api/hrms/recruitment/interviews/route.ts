import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";
import { prisma } from "@/lib/prisma";
import {
  listInterviews, createInterview,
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
    const interviews = await listInterviews(companyId, {
      candidateId: searchParams.get("candidateId"),
      requisitionId: searchParams.get("requisitionId"),
      status: searchParams.get("status"),
      round: searchParams.get("round"),
      upcoming: searchParams.get("upcoming") === "true",
    });

    // Annotate with candidate + requisition summary (companyId-scoped)
    const candIds = [...new Set(interviews.map((i) => i.candidateId))];
    const reqIds = [...new Set(interviews.map((i) => i.requisitionId))];
    const [candidates, requisitions] = await Promise.all([
      candIds.length
        ? prisma.candidate.findMany({
            where: { id: { in: candIds }, companyId },
            select: { id: true, firstName: true, lastName: true, email: true, stage: true },
          })
        : Promise.resolve([]),
      reqIds.length
        ? prisma.jobRequisition.findMany({
            where: { id: { in: reqIds }, companyId },
            select: { id: true, title: true, code: true },
          })
        : Promise.resolve([]),
    ]);
    const candMap = new Map(candidates.map((c) => [c.id, c]));
    const reqMap = new Map(requisitions.map((r) => [r.id, r]));

    const data = interviews.map((i) => {
      const c = candMap.get(i.candidateId);
      const r = reqMap.get(i.requisitionId);
      return {
        ...i,
        candidate: c ? { id: c.id, firstName: c.firstName, lastName: c.lastName, email: c.email, stage: c.stage } : null,
        requisition: r ? { id: r.id, title: r.title, code: r.code } : null,
      };
    });

    const now = Date.now();
    const stats = {
      total: interviews.length,
      scheduled: interviews.filter((i) => i.status === "SCHEDULED").length,
      completed: interviews.filter((i) => i.status === "COMPLETED").length,
      upcoming: interviews.filter((i) => i.status === "SCHEDULED" && new Date(i.scheduledAt).getTime() >= now).length,
      thisWeek: interviews.filter((i) => {
        const t = new Date(i.scheduledAt).getTime();
        return t >= now && t <= now + 7 * 86_400_000;
      }).length,
      avgRating: (() => {
        const rated = interviews.filter((i) => typeof i.rating === "number");
        if (!rated.length) return 0;
        return rated.reduce((s, i) => s + (i.rating || 0), 0) / rated.length;
      })(),
    };

    return NextResponse.json({ data, stats });
  } catch (error) {
    console.error("Interviews GET error:", error);
    return NextResponse.json({ error: "Failed to fetch interviews" }, { status: 500 });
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
    if (!body.candidateId || !body.scheduledAt || !body.round) {
      return NextResponse.json(
        { error: "Missing required fields: candidateId, scheduledAt, round" },
        { status: 400 },
      );
    }
    const result = await createInterview(companyId, body);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }
    return NextResponse.json({ message: "Interview scheduled", data: result }, { status: 201 });
  } catch (error) {
    console.error("Interviews POST error:", error);
    return NextResponse.json({ error: "Failed to schedule interview" }, { status: 500 });
  }
}
