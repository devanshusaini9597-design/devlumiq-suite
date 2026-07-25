import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { Prisma } from "@prisma/client";
import { enforcePlanFeature } from "@/lib/plan-gate";
import { recordUsage } from "@/lib/usage-meter";

const HR_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

const feedbackInclude = {
  subjectEmployee: {
    select: {
      id: true,
      employeeCode: true,
      firstName: true,
      lastName: true,
      email: true,
      department: { select: { id: true, name: true, code: true } },
      designation: { select: { id: true, title: true } },
    },
  },
  reviewerEmployee: {
    select: {
      id: true,
      employeeCode: true,
      firstName: true,
      lastName: true,
      email: true,
      department: { select: { id: true, name: true, code: true } },
      designation: { select: { id: true, title: true } },
    },
  },
} satisfies Prisma.Feedback360Include;

function formatFeedback(
  fb: Prisma.Feedback360GetPayload<{ include: typeof feedbackInclude }>,
  viewerRole: string,
  viewerId: string,
) {
  const ratings = fb.ratings ? JSON.parse(fb.ratings) : null;
  const canSeeReviewer =
    !fb.isAnonymous ||
    HR_ROLES.includes(viewerRole) ||
    viewerId === fb.subjectEmployeeId;
  return {
    ...fb,
    ratings,
    reviewerEmployee: canSeeReviewer
      ? fb.reviewerEmployee
      : {
          id: "anonymous",
          employeeCode: null,
          firstName: "Anonymous",
          lastName: "",
          email: null,
          department: null,
          designation: null,
        },
  };
}

// GET /api/hrms/performance/feedback/[id]
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;

    const blocked = await enforcePlanFeature(companyId, "performance");
    if (blocked) return blocked;
    void recordUsage(companyId, "api_calls");

    const { id } = await params;

    const currentEmployee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    const currentEmployeeId = currentEmployee?.id ?? null;

    const fb = await prisma.feedback360.findFirst({
      where: { id, subjectEmployee: { companyId } },
      include: feedbackInclude,
    });
    if (!fb) {
      return NextResponse.json({ error: "Feedback not found" }, { status: 404 });
    }

    const isHR = HR_ROLES.includes(role);
    const isReviewer = currentEmployeeId === fb.reviewerEmployeeId;
    const isSubject = currentEmployeeId === fb.subjectEmployeeId;
    if (!isHR && !isReviewer && !isSubject) {
      return NextResponse.json(
        { error: "Insufficient permissions to view feedback" },
        { status: 403 },
      );
    }

    return NextResponse.json({
      data: formatFeedback(fb, role, currentEmployeeId ?? ''),
    });
  } catch (error) {
    console.error("Feedback GET single API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch feedback" },
      { status: 500 },
    );
  }
}

// PATCH /api/hrms/performance/feedback/[id]
// - Reviewer can edit content while status is PENDING.
// - Subject can mark as VIEWED.
// - HR can update anything.
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;

    const blocked = await enforcePlanFeature(companyId, "performance");
    if (blocked) return blocked;
    void recordUsage(companyId, "api_calls");

    const { id } = await params;
    const body = await request.json();

    const currentEmployee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    const currentEmployeeId = currentEmployee?.id ?? null;

    const existing = await prisma.feedback360.findFirst({ where: { id, subjectEmployee: { companyId } } });
    if (!existing) {
      return NextResponse.json({ error: "Feedback not found" }, { status: 404 });
    }

    const isHR = HR_ROLES.includes(role);
    const isReviewer = currentEmployeeId === existing.reviewerEmployeeId;
    const isSubject = currentEmployeeId === existing.subjectEmployeeId;
    if (!isHR && !isReviewer && !isSubject) {
      return NextResponse.json(
        { error: "Insufficient permissions to update feedback" },
        { status: 403 },
      );
    }

    const data: Prisma.Feedback360UpdateInput = {};

    // Subject-only path: mark as VIEWED.
    if (!isHR && !isReviewer && isSubject) {
      if (body.markViewed !== true) {
        return NextResponse.json(
          { error: "Subject can only mark feedback as viewed" },
          { status: 403 },
        );
      }
      if (existing.status === "SUBMITTED") {
        data.status = "VIEWED";
      }
    } else {
      if (existing.status === "PENDING" || isHR) {
        if (body.strengths !== undefined) data.strengths = body.strengths;
        if (body.areasForImprovement !== undefined)
          data.areasForImprovement = body.areasForImprovement;
        if (body.feedback !== undefined) data.feedback = body.feedback;
        if (body.relationship !== undefined) data.relationship = body.relationship;
        if (body.isAnonymous !== undefined)
          data.isAnonymous = body.isAnonymous === true;
        if (body.ratings !== undefined)
          data.ratings = body.ratings ? JSON.stringify(body.ratings) : null;
      }
      if (body.status !== undefined) {
        data.status = body.status;
        if (body.status === "SUBMITTED" && !existing.submittedAt) {
          data.submittedAt = new Date();
        }
      } else if (body.submitNow === true && existing.status === "PENDING") {
        data.status = "SUBMITTED";
        data.submittedAt = new Date();
      }
    }

    const updated = await prisma.feedback360.update({
      where: { id },
      data,
      include: feedbackInclude,
    });

    return NextResponse.json({
      message: "Feedback updated successfully",
      data: formatFeedback(updated, role, currentEmployeeId ?? ''),
    });
  } catch (error) {
    console.error("Feedback PATCH API Error:", error);
    return NextResponse.json(
      { error: "Failed to update feedback" },
      { status: 500 },
    );
  }
}

// DELETE /api/hrms/performance/feedback/[id]
// Reviewer can delete their own pending feedback. HR can delete any.
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;

    const blocked = await enforcePlanFeature(companyId, "performance");
    if (blocked) return blocked;
    void recordUsage(companyId, "api_calls");

    const { id } = await params;

    const currentEmployee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    const currentEmployeeId = currentEmployee?.id ?? null;

    const existing = await prisma.feedback360.findFirst({ where: { id, subjectEmployee: { companyId } } });
    if (!existing) {
      return NextResponse.json({ error: "Feedback not found" }, { status: 404 });
    }

    const isHR = HR_ROLES.includes(role);
    const isReviewer = currentEmployeeId === existing.reviewerEmployeeId;
    if (!isHR && !(isReviewer && existing.status === "PENDING")) {
      return NextResponse.json(
        { error: "Insufficient permissions to delete feedback" },
        { status: 403 },
      );
    }

    await prisma.feedback360.delete({ where: { id } });
    return NextResponse.json({ message: "Feedback deleted successfully" });
  } catch (error) {
    console.error("Feedback DELETE API Error:", error);
    return NextResponse.json(
      { error: "Failed to delete feedback" },
      { status: 500 },
    );
  }
}
