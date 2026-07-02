import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

const WRITE_ROLES = ["SUPER_ADMIN", "HR_ADMIN"];

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, WRITE_ROLES);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }
    const { companyId } = auth;

    const { id } = await context.params;
    const body = await request.json();

    const existing = await prisma.leaveType.findFirst({ where: { id, companyId } });
    if (!existing)
      return NextResponse.json(
        { error: "Leave type not found" },
        { status: 404 },
      );

    if (body.code && body.code !== existing.code) {
      const conflict = await prisma.leaveType.findFirst({
        where: { code: body.code, id: { not: id }, companyId },
      });
      if (conflict)
        return NextResponse.json(
          { error: "Leave type code already exists" },
          { status: 409 },
        );
    }

    const updated = await prisma.leaveType.update({
      where: { id, companyId },
      data: {
        name: body.name ?? undefined,
        code: body.code ? String(body.code).toUpperCase() : undefined,
        description: body.description ?? undefined,
        annualQuota: body.annualQuota !== undefined ? Number(body.annualQuota) : undefined,
        carryForward: body.carryForward !== undefined ? !!body.carryForward : undefined,
        maxCarryForward: body.maxCarryForward !== undefined
          ? (body.maxCarryForward === null ? null : Number(body.maxCarryForward))
          : undefined,
        encashable: body.encashable !== undefined ? !!body.encashable : undefined,
        probationPeriod: body.probationPeriod !== undefined ? Number(body.probationPeriod) : undefined,
        gender: body.gender !== undefined
          ? (body.gender ? JSON.stringify(body.gender) : null)
          : undefined,
        employmentTypes: body.employmentTypes !== undefined
          ? JSON.stringify(body.employmentTypes)
          : undefined,
        requiresApproval: body.requiresApproval !== undefined ? !!body.requiresApproval : undefined,
        approverLevels: body.approverLevels !== undefined ? Number(body.approverLevels) : undefined,
        paid: body.paid !== undefined ? !!body.paid : undefined,
        color: body.color ?? undefined,
        active: body.active !== undefined ? !!body.active : undefined,
      },
    });

    return NextResponse.json({ message: "Leave type updated", data: updated });
  } catch (error) {
    console.error("Update Leave Type Error:", error);
    return NextResponse.json(
      { error: "Failed to update leave type" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, WRITE_ROLES);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }
    const { companyId } = auth;

    const { id } = await context.params;

    const existing = await prisma.leaveType.findFirst({
      where: { id, companyId },
      include: { _count: { select: { leaveRequests: true, leaveBalances: true } } },
    });
    if (!existing)
      return NextResponse.json(
        { error: "Leave type not found" },
        { status: 404 },
      );

    if (existing._count.leaveRequests > 0 || existing._count.leaveBalances > 0) {
      // Soft delete (deactivate) when in use
      await prisma.leaveType.update({
        where: { id, companyId },
        data: { active: false },
      });
      return NextResponse.json({
        message: "Leave type has existing data and was deactivated instead of deleted.",
      });
    }

    await prisma.leaveType.delete({ where: { id, companyId } });
    return NextResponse.json({ message: "Leave type deleted" });
  } catch (error) {
    console.error("Delete Leave Type Error:", error);
    return NextResponse.json(
      { error: "Failed to delete leave type" },
      { status: 500 },
    );
  }
}
