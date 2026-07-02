import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

const EDIT_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER"];

// GET /api/hrms/attendance/[id]
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId } = auth;
    const { id } = await context.params;

    const record = await prisma.attendance.findFirst({
      where: { id, employee: { companyId } },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            email: true,
          },
        },
      },
    });
    if (!record) {
      return NextResponse.json(
        { error: "Attendance record not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({
      data: {
        ...record,
        location: record.location ? JSON.parse(record.location) : null,
      },
    });
  } catch (error) {
    console.error("Get Attendance Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch attendance" },
      { status: 500 },
    );
  }
}

// PUT /api/hrms/attendance/[id] - Edit / approve / check-out
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, EDIT_ROLES);
    if (!auth) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }
    const { companyId, role } = auth;
    const { id } = await context.params;
    const body = await request.json();

    const existing = await prisma.attendance.findFirst({ where: { id, employee: { companyId } } });
    if (!existing) {
      return NextResponse.json(
        { error: "Attendance record not found" },
        { status: 404 },
      );
    }

    // MANAGER can only approve their team
    if (role === "MANAGER" && body.approvedBy) {
      const subordinate = await prisma.employee.findFirst({
        where: { id: existing.employeeId, managerId: body.approvedBy, companyId },
      });
      if (!subordinate) {
        return NextResponse.json(
          { error: "Cannot approve attendance outside your team" },
          { status: 403 },
        );
      }
    }

    const updateData: Record<string, unknown> = {};
    if (body.status !== undefined) updateData.status = body.status;
    if (body.checkIn !== undefined)
      updateData.checkIn = body.checkIn ? new Date(body.checkIn) : null;
    if (body.checkOut !== undefined)
      updateData.checkOut = body.checkOut ? new Date(body.checkOut) : null;
    if (body.breakDuration !== undefined)
      updateData.breakDuration = body.breakDuration;
    if (body.workingHours !== undefined)
      updateData.workingHours = body.workingHours;
    if (body.overtimeHours !== undefined)
      updateData.overtimeHours = body.overtimeHours;
    if (body.notes !== undefined) updateData.notes = body.notes;
    if (body.location !== undefined)
      updateData.location = body.location ? JSON.stringify(body.location) : null;

    // Auto-recompute working hours if checkIn + checkOut provided
    const ci = body.checkIn !== undefined ? body.checkIn : existing.checkIn;
    const co = body.checkOut !== undefined ? body.checkOut : existing.checkOut;
    if (ci && co && body.workingHours === undefined) {
      const inDate = new Date(ci);
      const outDate = new Date(co);
      const breakDur = body.breakDuration ?? existing.breakDuration ?? 0;
      const minutes = (outDate.getTime() - inDate.getTime()) / 60000;
      const hours = Math.max(0, (minutes - breakDur) / 60);
      updateData.workingHours = Math.round(hours * 100) / 100;
      updateData.overtimeHours =
        hours > 8 ? Math.round((hours - 8) * 100) / 100 : 0;
    }

    if (EDIT_ROLES.includes(role) && body.approvedBy) {
      updateData.approvedBy = body.approvedBy;
      updateData.approvedAt = new Date();
    }

    const updated = await prisma.attendance.update({
      where: { id },
      data: updateData,
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
          },
        },
      },
    });

    return NextResponse.json({
      message: "Attendance updated",
      data: {
        ...updated,
        location: updated.location ? JSON.parse(updated.location) : null,
      },
    });
  } catch (error) {
    console.error("Update Attendance Error:", error);
    return NextResponse.json(
      { error: "Failed to update attendance" },
      { status: 500 },
    );
  }
}

// DELETE /api/hrms/attendance/[id]
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, ["SUPER_ADMIN", "HR_ADMIN"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }
    const { companyId } = auth;
    const { id } = await context.params;

    const existing = await prisma.attendance.findFirst({ where: { id, employee: { companyId } } });
    if (!existing) {
      return NextResponse.json(
        { error: "Attendance record not found" },
        { status: 404 },
      );
    }
    await prisma.attendance.delete({ where: { id } });
    return NextResponse.json({ message: "Attendance deleted" });
  } catch (error) {
    console.error("Delete Attendance Error:", error);
    return NextResponse.json(
      { error: "Failed to delete attendance" },
      { status: 500 },
    );
  }
}
