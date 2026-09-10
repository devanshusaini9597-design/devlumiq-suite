import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";
import { Prisma } from "@prisma/client";

const HR_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

// PATCH /api/hrms/training/[id]?type=program|enrollment
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "program";
    const { id } = await params;
    const body = await request.json();

    const currentEmployee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    const currentEmployeeId = currentEmployee?.id ?? null;

    if (type === "enrollment") {
      const enrollment = await prisma.trainingEnrollment.findFirst({
        where: { id, employee: { companyId } },
      });
      if (!enrollment) {
        return NextResponse.json(
          { error: "Enrollment not found" },
          { status: 404 },
        );
      }
      const isHR = HR_ROLES.includes(role);
      const isOwner = currentEmployeeId && currentEmployeeId === enrollment.employeeId;
      if (!isHR && !isOwner) {
        return NextResponse.json(
          { error: "Insufficient permissions to update this enrollment" },
          { status: 403 },
        );
      }

      const data: Prisma.TrainingEnrollmentUpdateInput = {};
      if (body.status !== undefined) data.status = body.status;
      if (body.progressPercentage !== undefined) {
        const pct = Math.max(0, Math.min(100, parseFloat(body.progressPercentage)));
        data.progressPercentage = pct;
        if (pct >= 100 && body.status === undefined) {
          data.status = "COMPLETED";
          data.completionDate = new Date();
        }
      }
      if (body.assessmentScore !== undefined && isHR)
        data.assessmentScore = body.assessmentScore === null ? null : parseFloat(body.assessmentScore);
      if (body.passed !== undefined && isHR) data.passed = body.passed === true;
      if (body.certificateUrl !== undefined && isHR)
        data.certificateUrl = body.certificateUrl || null;
      if (body.certificateIssuedAt !== undefined && isHR)
        data.certificateIssuedAt =
          body.certificateIssuedAt === null ? null : new Date(body.certificateIssuedAt);
      if (body.rating !== undefined && isOwner)
        data.rating = body.rating === null ? null : parseFloat(body.rating);
      if (body.feedback !== undefined && isOwner) data.feedback = body.feedback;
      if (body.mandatory !== undefined && isHR) data.mandatory = body.mandatory === true;
      if (body.completionDate !== undefined && isHR)
        data.completionDate =
          body.completionDate === null ? null : new Date(body.completionDate);

      const updated = await prisma.trainingEnrollment.update({
        where: { id },
        data,
        include: {
          training: { select: { id: true, title: true, category: true, duration: true } },
          employee: {
            select: {
              id: true,
              employeeCode: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      });
      return NextResponse.json({
        message: "Enrollment updated successfully",
        data: updated,
      });
    }

    // Default: program
    if (!HR_ROLES.includes(role)) {
      return NextResponse.json(
        { error: "Insufficient permissions to update training program" },
        { status: 403 },
      );
    }
    const program = await prisma.trainingProgram.findFirst({ where: { id, companyId } });
    if (!program) {
      return NextResponse.json(
        { error: "Training program not found" },
        { status: 404 },
      );
    }

    const data: Prisma.TrainingProgramUpdateInput = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.category !== undefined) data.category = body.category;
    if (body.deliveryMode !== undefined) data.deliveryMode = body.deliveryMode;
    if (body.duration !== undefined) data.duration = parseFloat(body.duration);
    if (body.provider !== undefined) data.provider = body.provider;
    if (body.providerName !== undefined) data.providerName = body.providerName;
    if (body.trainerId !== undefined) data.trainerId = body.trainerId;
    if (body.startDate !== undefined)
      data.startDate = body.startDate === null ? null : new Date(body.startDate);
    if (body.endDate !== undefined)
      data.endDate = body.endDate === null ? null : new Date(body.endDate);
    if (body.isRecurring !== undefined) data.isRecurring = body.isRecurring === true;
    if (body.recurringPattern !== undefined) data.recurringPattern = body.recurringPattern;
    if (body.maxParticipants !== undefined)
      data.maxParticipants =
        body.maxParticipants === null ? null : parseInt(body.maxParticipants, 10);
    if (body.costPerEmployee !== undefined)
      data.costPerEmployee =
        body.costPerEmployee === null ? null : parseFloat(body.costPerEmployee);
    if (body.objectives !== undefined)
      data.objectives = JSON.stringify(body.objectives ?? []);
    if (body.prerequisites !== undefined)
      data.prerequisites = body.prerequisites
        ? JSON.stringify(body.prerequisites)
        : null;
    if (body.materials !== undefined)
      data.materials = body.materials ? JSON.stringify(body.materials) : null;
    if (body.status !== undefined) data.status = body.status;

    const updated = await prisma.trainingProgram.update({
      where: { id },
      data,
      include: { _count: { select: { enrollments: true } } },
    });
    return NextResponse.json({
      message: "Training program updated successfully",
      data: {
        ...updated,
        objectives: updated.objectives ? JSON.parse(updated.objectives) : [],
        prerequisites: updated.prerequisites ? JSON.parse(updated.prerequisites) : null,
        materials: updated.materials ? JSON.parse(updated.materials) : null,
      },
    });
  } catch (error) {
    console.error("Training PATCH API Error:", error);
    return NextResponse.json(
      { error: "Failed to update training" },
      { status: 500 },
    );
  }
}

// DELETE /api/hrms/training/[id]?type=program|enrollment
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "program";
    const { id } = await params;

    const currentEmployee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    const currentEmployeeId = currentEmployee?.id ?? null;

    if (type === "enrollment") {
      const enrollment = await prisma.trainingEnrollment.findFirst({
        where: { id, employee: { companyId } },
      });
      if (!enrollment) {
        return NextResponse.json(
          { error: "Enrollment not found" },
          { status: 404 },
        );
      }
      const isHR = HR_ROLES.includes(role);
      const isOwner = currentEmployeeId && currentEmployeeId === enrollment.employeeId;
      if (!isHR && !isOwner) {
        return NextResponse.json(
          { error: "Insufficient permissions to remove this enrollment" },
          { status: 403 },
        );
      }
      await prisma.trainingEnrollment.delete({ where: { id } });
      return NextResponse.json({ message: "Enrollment removed successfully" });
    }

    if (!HR_ROLES.includes(role)) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }
    const program = await prisma.trainingProgram.findFirst({ where: { id, companyId } });
    if (!program) {
      return NextResponse.json(
        { error: "Training program not found" },
        { status: 404 },
      );
    }
    await prisma.trainingProgram.delete({ where: { id } });
    return NextResponse.json({ message: "Training program deleted successfully" });
  } catch (error) {
    console.error("Training DELETE API Error:", error);
    return NextResponse.json(
      { error: "Failed to delete training" },
      { status: 500 },
    );
  }
}
