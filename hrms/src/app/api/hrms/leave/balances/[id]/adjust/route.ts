import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

const MANAGE_BALANCE_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, MANAGE_BALANCE_ROLES);
    if (!auth) {
      return NextResponse.json(
        { error: "Permission denied. HR and admin roles only." },
        { status: 403 },
      );
    }
    const { companyId } = auth;
    const { id } = await params;

    const body = await request.json();
    const {
      adjustmentType,
      days,
      reason,
      performedBy,
    }: {
      adjustmentType: "CREDIT" | "DEBIT" | "CARRY_FORWARD" | "ENCASHMENT" | "LAPSE";
      days: number;
      reason: string;
      performedBy: string;
    } = body;

    if (!adjustmentType || typeof days !== "number" || !reason?.trim() || !performedBy) {
      return NextResponse.json(
        { error: "adjustmentType, days, reason, and performedBy are required" },
        { status: 400 },
      );
    }

    // Fetch current balance
    const balance = await prisma.leaveBalance.findFirst({
      where: { id, employee: { companyId } },
      include: { leaveType: { select: { name: true, code: true } } },
    });

    if (!balance) {
      return NextResponse.json(
        { error: "Leave balance not found" },
        { status: 404 },
      );
    }

    // Calculate new values based on adjustment type
    const oldValues = {
      totalQuota: balance.totalQuota,
      used: balance.used,
      pending: balance.pending,
      available: balance.available,
      carriedForward: balance.carriedForward,
      encashed: balance.encashed,
      lapseAmount: balance.lapseAmount,
      lapsedAt: balance.lapsedAt,
    };

    const newValues = { ...oldValues };

    switch (adjustmentType) {
      case "CREDIT":
        newValues.totalQuota += days;
        newValues.available += days;
        break;
      case "DEBIT":
        if (balance.available < days) {
          return NextResponse.json(
            { error: `Insufficient available balance. Current: ${balance.available} days` },
            { status: 400 },
          );
        }
        newValues.available -= days;
        newValues.used += days;
        break;
      case "CARRY_FORWARD":
        newValues.carriedForward += days;
        newValues.available += days;
        break;
      case "ENCASHMENT":
        if (balance.available < days) {
          return NextResponse.json(
            { error: `Insufficient available balance for encashment. Current: ${balance.available} days` },
            { status: 400 },
          );
        }
        newValues.encashed += days;
        newValues.available -= days;
        break;
      case "LAPSE":
        if (balance.available < days) {
          return NextResponse.json(
            { error: `Insufficient available balance to lapse. Current: ${balance.available} days` },
            { status: 400 },
          );
        }
        newValues.lapseAmount = (balance.lapseAmount || 0) + days;
        newValues.lapsedAt = new Date();
        newValues.available -= days;
        break;
      default:
        return NextResponse.json(
          { error: "Invalid adjustment type" },
          { status: 400 },
        );
    }

    // Update the balance
    const updated = await prisma.leaveBalance.update({
      where: { id },
      data: {
        totalQuota: newValues.totalQuota,
        used: newValues.used,
        pending: newValues.pending,
        available: newValues.available,
        carriedForward: newValues.carriedForward,
        encashed: newValues.encashed,
        lapseAmount: newValues.lapseAmount,
        lapsedAt: newValues.lapsedAt,
      },
      include: {
        leaveType: {
          select: {
            id: true,
            name: true,
            code: true,
            color: true,
            paid: true,
            encashable: true,
            carryForward: true,
            requiresApproval: true,
            description: true,
          },
        },
      },
    });

    // Create audit log entry
    await prisma.auditLog.create({
      data: {
        companyId,
        action: "ADJUST",
        entityType: "LeaveBalance",
        entityId: id,
        performedBy,
        module: "Leave",
        description: `${adjustmentType} of ${days} days for ${balance.leaveType.name} (${balance.leaveType.code}) — ${reason}`,
        oldValues: JSON.stringify(oldValues),
        newValues: JSON.stringify(newValues),
      },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("Leave Balance Adjustment Error:", error);
    return NextResponse.json(
      { error: "Failed to process adjustment" },
      { status: 500 },
    );
  }
}
