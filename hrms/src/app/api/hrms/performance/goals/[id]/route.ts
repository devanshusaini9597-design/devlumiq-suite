import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { Prisma } from "@prisma/client";
import { enforcePlanFeature } from "@/lib/plan-gate";
import { recordUsage } from "@/lib/usage-meter";

const HR_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

const goalInclude = {
  employee: {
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
} satisfies Prisma.PerformanceGoalInclude;

function formatGoal(
  goal: Prisma.PerformanceGoalGetPayload<{ include: typeof goalInclude }>,
) {
  return {
    ...goal,
    milestones: goal.milestones ? JSON.parse(goal.milestones) : [],
  };
}

// GET /api/hrms/performance/goals/[id]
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
    const goal = await prisma.performanceGoal.findFirst({
      where: { id, employee: { companyId } },
      include: goalInclude,
    });
    if (!goal) {
      return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    }
    return NextResponse.json({ data: formatGoal(goal) });
  } catch (error) {
    console.error("Goal GET API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch goal" },
      { status: 500 },
    );
  }
}

// PATCH /api/hrms/performance/goals/[id]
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

    const currentEmployee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    const currentEmployeeId = currentEmployee?.id ?? null;

    const existing = await prisma.performanceGoal.findFirst({ where: { id, employee: { companyId } } });
    if (!existing) {
      return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    }

    const isHR = HR_ROLES.includes(role);
    const isManager = role === "MANAGER";
    const isOwner = currentEmployeeId && existing.employeeId === currentEmployeeId;
    if (!isHR && !isManager && !isOwner) {
      return NextResponse.json(
        { error: "Insufficient permissions to update this goal" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const data: Prisma.PerformanceGoalUpdateInput = {};

    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.category !== undefined) data.category = body.category;
    if (body.targetValue !== undefined)
      data.targetValue = parseFloat(body.targetValue);
    if (body.unit !== undefined) data.unit = body.unit;
    if (body.currentValue !== undefined)
      data.currentValue = parseFloat(body.currentValue);
    if (body.startDate !== undefined) data.startDate = new Date(body.startDate);
    if (body.endDate !== undefined) data.endDate = new Date(body.endDate);
    if (body.status !== undefined) data.status = body.status;
    if (body.progressPercentage !== undefined) {
      const pct = Math.max(0, Math.min(100, parseFloat(body.progressPercentage)));
      data.progressPercentage = pct;
      if (pct === 100 && body.status === undefined) {
        data.status = "COMPLETED";
      }
    }
    if (body.milestones !== undefined)
      data.milestones = JSON.stringify(body.milestones ?? []);

    data.lastUpdatedAt = new Date();

    const updated = await prisma.performanceGoal.update({
      where: { id },
      data,
      include: goalInclude,
    });

    return NextResponse.json({
      message: "Goal updated successfully",
      data: formatGoal(updated),
    });
  } catch (error) {
    console.error("Goal PATCH API Error:", error);
    return NextResponse.json(
      { error: "Failed to update goal" },
      { status: 500 },
    );
  }
}

// DELETE /api/hrms/performance/goals/[id]
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, [...HR_ROLES, "MANAGER"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions to delete goal" },
        { status: 403 },
      );
    }
    const { companyId } = auth;

    const blocked = await enforcePlanFeature(companyId, "performance");
    if (blocked) return blocked;
    void recordUsage(companyId, "api_calls");

    const { id } = await params;
    const existing = await prisma.performanceGoal.findFirst({ where: { id, employee: { companyId } } });
    if (!existing) {
      return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    }
    await prisma.performanceGoal.delete({ where: { id } });
    return NextResponse.json({ message: "Goal deleted successfully" });
  } catch (error) {
    console.error("Goal DELETE API Error:", error);
    return NextResponse.json(
      { error: "Failed to delete goal" },
      { status: 500 },
    );
  }
}
