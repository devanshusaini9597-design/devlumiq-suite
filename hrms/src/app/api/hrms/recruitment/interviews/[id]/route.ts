import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";
import {
  getInterviewById, updateInterview, deleteInterview,
  getCandidateById, getRequisitionById,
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
    const intv = await getInterviewById(companyId, id);
    if (!intv) return NextResponse.json({ error: "Interview not found" }, { status: 404 });

    const cand = await getCandidateById(companyId, intv.candidateId);
    const req = await getRequisitionById(companyId, intv.requisitionId);
    return NextResponse.json({ data: { ...intv, candidate: cand, requisition: req } });
  } catch (error) {
    console.error("Interview GET error:", error);
    return NextResponse.json({ error: "Failed to fetch interview" }, { status: 500 });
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
    const updated = await updateInterview(companyId, id, body);
    if (!updated) return NextResponse.json({ error: "Interview not found" }, { status: 404 });
    return NextResponse.json({ message: "Interview updated", data: updated });
  } catch (error) {
    console.error("Interview PATCH error:", error);
    return NextResponse.json({ error: "Failed to update interview" }, { status: 500 });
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
    const ok = await deleteInterview(companyId, id);
    if (!ok) return NextResponse.json({ error: "Interview not found" }, { status: 404 });
    return NextResponse.json({ message: "Interview deleted" });
  } catch (error) {
    console.error("Interview DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete interview" }, { status: 500 });
  }
}
