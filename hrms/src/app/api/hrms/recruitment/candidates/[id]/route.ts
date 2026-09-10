import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";
import {
  getCandidateById, updateCandidate, deleteCandidate,
  getRequisitionById, listInterviews,
  RECRUITMENT_READ_ROLES, RECRUITMENT_WRITE_ROLES,
} from "@/lib/hrms-recruitment-store";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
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

    const { id } = await params;
    const cand = await getCandidateById(companyId, id);
    if (!cand) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });

    const req = await getRequisitionById(companyId, cand.requisitionId);
    const interviews = (await listInterviews(companyId, { candidateId: id }))
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

    return NextResponse.json({ data: { ...cand, requisition: req, interviews } });
  } catch (error) {
    console.error("Candidate GET error:", error);
    return NextResponse.json({ error: "Failed to fetch candidate" }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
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
    const { id } = await params;
    const body = await request.json();
    const updated = await updateCandidate(companyId, id, body);
    if (!updated) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    return NextResponse.json({ message: "Candidate updated", data: updated });
  } catch (error) {
    console.error("Candidate PATCH error:", error);
    return NextResponse.json({ error: "Failed to update candidate" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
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
    const { id } = await params;
    const ok = await deleteCandidate(companyId, id);
    if (!ok) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    return NextResponse.json({ message: "Candidate deleted" });
  } catch (error) {
    console.error("Candidate DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete candidate" }, { status: 500 });
  }
}
