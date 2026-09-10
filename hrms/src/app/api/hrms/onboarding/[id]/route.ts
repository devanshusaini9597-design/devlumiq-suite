import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";
import { Prisma } from "@prisma/client";

const HR_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

const onboardingInclude = {
  employee: {
    select: {
      id: true,
      employeeCode: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      dateOfJoining: true,
      workLocation: true,
      department: { select: { id: true, name: true, code: true } },
      designation: { select: { id: true, title: true, level: true } },
      manager: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          employeeCode: true,
        },
      },
    },
  },
} satisfies Prisma.OnboardingInclude;

function formatOnboarding(
  onb: Prisma.OnboardingGetPayload<{ include: typeof onboardingInclude }>,
) {
  return {
    ...onb,
    checklist: onb.checklist ? JSON.parse(onb.checklist) : [],
  };
}

// GET /api/hrms/onboarding/[id]
export async function GET(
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
    const { companyId } = auth;
    const { id } = await params;

    const onb = await prisma.onboarding.findFirst({
      where: { id, employee: { companyId } },
      include: onboardingInclude,
    });
    if (!onb) {
      return NextResponse.json({ error: "Onboarding not found" }, { status: 404 });
    }
    return NextResponse.json({ data: formatOnboarding(onb) });
  } catch (error) {
    console.error("Onboarding GET single API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch onboarding" },
      { status: 500 },
    );
  }
}

// PATCH /api/hrms/onboarding/[id]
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
    const { id } = await params;

    const currentEmployee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    const currentEmployeeId = currentEmployee?.id ?? null;

    const existing = await prisma.onboarding.findFirst({ where: { id, employee: { companyId } } });
    if (!existing) {
      return NextResponse.json({ error: "Onboarding not found" }, { status: 404 });
    }

    const isHR = HR_ROLES.includes(role);
    const isOwner = currentEmployeeId && existing.employeeId === currentEmployeeId;
    if (!isHR && !isOwner) {
      return NextResponse.json(
        { error: "Insufficient permissions to update this onboarding" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const data: Prisma.OnboardingUpdateInput = {};

    if (body.status !== undefined && isHR) data.status = body.status;
    if (body.startDate !== undefined && isHR)
      data.startDate = new Date(body.startDate);
    if (body.targetCompletionDate !== undefined && isHR)
      data.targetCompletionDate = new Date(body.targetCompletionDate);
    if (body.actualCompletionDate !== undefined && isHR)
      data.actualCompletionDate =
        body.actualCompletionDate === null
          ? null
          : new Date(body.actualCompletionDate);
    if (body.buddyId !== undefined && isHR) data.buddyId = body.buddyId || null;
    if (body.hrPartnerId !== undefined && isHR)
      data.hrPartnerId = body.hrPartnerId;
    if (body.orientationScheduled !== undefined && isHR)
      data.orientationScheduled = body.orientationScheduled === true;
    if (body.orientationDate !== undefined && isHR)
      data.orientationDate =
        body.orientationDate === null ? null : new Date(body.orientationDate);
    if (body.orientationCompleted !== undefined)
      data.orientationCompleted = body.orientationCompleted === true;
    if (body.notes !== undefined) data.notes = body.notes;

    if (body.checklist !== undefined) {
      const tasks = Array.isArray(body.checklist) ? body.checklist : [];
      const completedTasks = tasks.filter(
        (t: any) => t.status === "COMPLETED",
      ).length;
      const totalTasks = tasks.length;
      data.checklist = JSON.stringify(tasks);
      data.completedTasks = completedTasks;
      data.totalTasks = totalTasks;
      data.progressPercentage = totalTasks
        ? Math.round((completedTasks / totalTasks) * 100)
        : 0;
      // Auto-flip status to COMPLETED when checklist hits 100% (HR-only).
      if (totalTasks > 0 && completedTasks === totalTasks && body.status === undefined && isHR) {
        data.status = "COMPLETED";
        data.actualCompletionDate = new Date();
      }
    } else if (body.progressPercentage !== undefined) {
      data.progressPercentage = Math.max(
        0,
        Math.min(100, parseFloat(body.progressPercentage)),
      );
    }

    const updated = await prisma.onboarding.update({
      where: { id },
      data,
      include: onboardingInclude,
    });

    return NextResponse.json({
      message: "Onboarding updated successfully",
      data: formatOnboarding(updated),
    });
  } catch (error) {
    console.error("Onboarding PATCH API Error:", error);
    return NextResponse.json(
      { error: "Failed to update onboarding" },
      { status: 500 },
    );
  }
}

// DELETE /api/hrms/onboarding/[id]
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, HR_ROLES);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }
    const { companyId } = auth;
    const { id } = await params;

    const existing = await prisma.onboarding.findFirst({ where: { id, employee: { companyId } } });
    if (!existing) {
      return NextResponse.json({ error: "Onboarding not found" }, { status: 404 });
    }
    await prisma.onboarding.delete({ where: { id } });
    return NextResponse.json({ message: "Onboarding deleted successfully" });
  } catch (error) {
    console.error("Onboarding DELETE API Error:", error);
    return NextResponse.json(
      { error: "Failed to delete onboarding" },
      { status: 500 },
    );
  }
}
