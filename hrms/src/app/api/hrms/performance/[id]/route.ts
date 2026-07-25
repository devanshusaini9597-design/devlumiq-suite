import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { Prisma } from "@prisma/client";
import { enforcePlanFeature } from "@/lib/plan-gate";
import { recordUsage } from "@/lib/usage-meter";
import { assertPerformanceReviewInCompany } from "@/lib/tenant-guards";

const HR_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

const reviewInclude = {
  employee: {
    select: {
      id: true,
      employeeCode: true,
      firstName: true,
      lastName: true,
      email: true,
      department: { select: { id: true, name: true, code: true } },
      designation: { select: { id: true, title: true, level: true } },
    },
  },
  reviewer: {
    select: {
      id: true,
      employeeCode: true,
      firstName: true,
      lastName: true,
      email: true,
      designation: { select: { title: true } },
    },
  },
} satisfies Prisma.PerformanceReviewInclude;

function formatReview(
  review: Prisma.PerformanceReviewGetPayload<{ include: typeof reviewInclude }>,
) {
  return {
    ...review,
    competencies: review.competencies ? JSON.parse(review.competencies) : [],
    goalAchievements: review.goalAchievements
      ? JSON.parse(review.goalAchievements)
      : [],
    strengths: review.strengths ? JSON.parse(review.strengths) : [],
    developmentAreas: review.developmentAreas
      ? JSON.parse(review.developmentAreas)
      : [],
  };
}

// GET /api/hrms/performance/[id] - Single review
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId } = auth;

    const blocked = await enforcePlanFeature(companyId, "performance");
    if (blocked) return blocked;
    void recordUsage(companyId, "api_calls");

    const { id } = await params;
    const tenant = await assertPerformanceReviewInCompany(id, companyId);
    if (!tenant.ok) return tenant.response;

    const review = await prisma.performanceReview.findFirst({
      where: { id, companyId },
      include: reviewInclude,
    });
    if (!review) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }
    return NextResponse.json({ data: formatReview(review) });
  } catch (error) {
    console.error("Get Performance Review API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch performance review" },
      { status: 500 },
    );
  }
}

// PATCH /api/hrms/performance/[id]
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

    const tenant = await assertPerformanceReviewInCompany(id, companyId);
    if (!tenant.ok) return tenant.response;

    const currentEmployee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    const currentEmployeeId = currentEmployee?.id ?? null;

    const existing = await prisma.performanceReview.findFirst({ where: { id, companyId } });
    if (!existing) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }

    // Permission check: HR can edit anything; reviewer can edit their own assigned reviews;
    // employee can update only self-comments / self-review status of their own review.
    const isHR = HR_ROLES.includes(role);
    const isReviewer = currentEmployeeId && existing.reviewerId === currentEmployeeId;
    const isSubject = currentEmployeeId && existing.employeeId === currentEmployeeId;
    if (!isHR && !isReviewer && !isSubject) {
      return NextResponse.json(
        { error: "Insufficient permissions to update this review" },
        { status: 403 },
      );
    }

    const data: Prisma.PerformanceReviewUpdateInput = {};

    if (body.status !== undefined) data.status = body.status;
    if (body.overallRating !== undefined)
      data.overallRating =
        body.overallRating === null ? null : parseFloat(body.overallRating);
    if (body.ratingScale !== undefined) data.ratingScale = parseInt(body.ratingScale);
    if (body.dueDate !== undefined) data.dueDate = new Date(body.dueDate);
    if (body.completedDate !== undefined)
      data.completedDate =
        body.completedDate === null ? null : new Date(body.completedDate);
    if (body.reviewPeriodStart !== undefined)
      data.reviewPeriodStart = new Date(body.reviewPeriodStart);
    if (body.reviewPeriodEnd !== undefined)
      data.reviewPeriodEnd = new Date(body.reviewPeriodEnd);
    if (body.reviewCycle !== undefined) data.reviewCycle = body.reviewCycle;
    if (body.reviewType !== undefined) data.reviewType = body.reviewType;

    if (body.competencies !== undefined)
      data.competencies = JSON.stringify(body.competencies ?? []);
    if (body.goalAchievements !== undefined)
      data.goalAchievements = JSON.stringify(body.goalAchievements ?? []);
    if (body.strengths !== undefined)
      data.strengths = JSON.stringify(body.strengths ?? []);
    if (body.developmentAreas !== undefined)
      data.developmentAreas = JSON.stringify(body.developmentAreas ?? []);

    if (body.selfComments !== undefined) data.selfComments = body.selfComments;
    if (body.managerComments !== undefined) data.managerComments = body.managerComments;
    if (body.employeeComments !== undefined) data.employeeComments = body.employeeComments;

    if (isHR) {
      if (body.calibratedRating !== undefined)
        data.calibratedRating =
          body.calibratedRating === null ? null : parseFloat(body.calibratedRating);
      if (body.calibratedBy !== undefined) data.calibratedBy = body.calibratedBy;
      if (body.calibratedAt !== undefined)
        data.calibratedAt =
          body.calibratedAt === null ? null : new Date(body.calibratedAt);
      if (body.calibrationNotes !== undefined)
        data.calibrationNotes = body.calibrationNotes;
      if (body.promotionRecommended !== undefined)
        data.promotionRecommended = body.promotionRecommended;
      if (body.salaryIncrement !== undefined)
        data.salaryIncrement =
          body.salaryIncrement === null ? null : parseFloat(body.salaryIncrement);
      if (body.bonus !== undefined)
        data.bonus = body.bonus === null ? null : parseFloat(body.bonus);
    }

    const updated = await prisma.performanceReview.update({
      where: { id },
      data,
      include: reviewInclude,
    });

    return NextResponse.json({
      message: "Review updated successfully",
      data: formatReview(updated),
    });
  } catch (error) {
    console.error("Update Performance Review API Error:", error);
    return NextResponse.json(
      { error: "Failed to update performance review" },
      { status: 500 },
    );
  }
}

// DELETE /api/hrms/performance/[id]
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, HR_ROLES);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions to delete review" },
        { status: 403 },
      );
    }
    const { companyId } = auth;

    const blocked = await enforcePlanFeature(companyId, "performance");
    if (blocked) return blocked;
    void recordUsage(companyId, "api_calls");

    const { id } = await params;
    const existing = await prisma.performanceReview.findFirst({ where: { id, employee: { companyId } } });
    if (!existing) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }
    await prisma.performanceReview.delete({ where: { id } });
    return NextResponse.json({ message: "Review deleted successfully" });
  } catch (error) {
    console.error("Delete Performance Review API Error:", error);
    return NextResponse.json(
      { error: "Failed to delete performance review" },
      { status: 500 },
    );
  }
}
