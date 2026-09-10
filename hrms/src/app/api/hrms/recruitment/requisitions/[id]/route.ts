import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";
import {
  getRequisitionById, updateRequisition, deleteRequisition,
  listCandidates, listInterviews,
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
    // companyId-scoped lookup — a requisition belonging to another tenant
    // is indistinguishable from a nonexistent one here, by design.
    const req = await getRequisitionById(companyId, id);
    if (!req) return NextResponse.json({ error: "Requisition not found" }, { status: 404 });

    const candidates = await listCandidates(companyId, { requisitionId: id });
    const interviews = await listInterviews(companyId, { requisitionId: id });
    return NextResponse.json({ data: { ...req, candidates, interviews } });
  } catch (error) {
    console.error("Requisition GET error:", error);
    return NextResponse.json({ error: "Failed to fetch requisition" }, { status: 500 });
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
    const updated = await updateRequisition(companyId, id, body);
    if (!updated) return NextResponse.json({ error: "Requisition not found" }, { status: 404 });
    return NextResponse.json({ message: "Requisition updated", data: updated });
  } catch (error) {
    console.error("Requisition PATCH error:", error);
    return NextResponse.json({ error: "Failed to update requisition" }, { status: 500 });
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
    const ok = await deleteRequisition(companyId, id);
    if (!ok) return NextResponse.json({ error: "Requisition not found" }, { status: 404 });
    return NextResponse.json({ message: "Requisition deleted" });
  } catch (error) {
    console.error("Requisition DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete requisition" }, { status: 500 });
  }
}
