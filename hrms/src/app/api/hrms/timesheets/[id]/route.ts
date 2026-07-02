import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { sendEmail, generateTimesheetStatusEmail } from "@/lib/email";
import { createNotification } from "@/lib/hrms-notify";

const APPROVE_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER"];

// GET /api/hrms/timesheets/[id]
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
    const ts = await prisma.timesheet.findFirst({
      where: { id, employee: { companyId } },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            email: true,
            department: { select: { id: true, name: true } },
            designation: { select: { id: true, title: true } },
          },
        },
      },
    });
    if (!ts) {
      return NextResponse.json(
        { error: "Timesheet not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({
      data: { ...ts, entries: ts.entries ? JSON.parse(ts.entries) : [] },
    });
  } catch (error) {
    console.error("Get Timesheet Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch timesheet" },
      { status: 500 },
    );
  }
}

// PUT /api/hrms/timesheets/[id]
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;
    const { id } = await context.params;
    const body = await request.json();

    const currentEmployee = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });
    const currentEmployeeId = currentEmployee?.id ?? null;

    const existing = await prisma.timesheet.findFirst({ where: { id, employee: { companyId } } });
    if (!existing) {
      return NextResponse.json(
        { error: "Timesheet not found" },
        { status: 404 },
      );
    }

    // EMPLOYEE can only edit their own draft / submitted
    if (role === "EMPLOYEE") {
      if (currentEmployeeId && currentEmployeeId !== existing.employeeId) {
        return NextResponse.json(
          { error: "You can only edit your own timesheet" },
          { status: 403 },
        );
      }
      if (existing.status === "APPROVED") {
        return NextResponse.json(
          { error: "Approved timesheets cannot be edited" },
          { status: 403 },
        );
      }
    }

    const updateData: Record<string, unknown> = {};

    if (body.entries !== undefined) {
      if (!Array.isArray(body.entries)) {
        return NextResponse.json(
          { error: "entries must be an array" },
          { status: 400 },
        );
      }
      updateData.entries = JSON.stringify(body.entries);

      // Recompute totals from entries unless explicitly overridden
      let total = 0;
      let billable = 0;
      body.entries.forEach((e: { hours?: number; billable?: boolean }) => {
        const h = parseFloat(String(e.hours || 0));
        total += h;
        if (e.billable) billable += h;
      });
      if (body.totalHours === undefined) updateData.totalHours = total;
      if (body.billableHours === undefined) updateData.billableHours = billable;
    }

    if (body.totalHours !== undefined)
      updateData.totalHours = parseFloat(body.totalHours);
    if (body.billableHours !== undefined)
      updateData.billableHours = parseFloat(body.billableHours);
    if (body.notes !== undefined) updateData.notes = body.notes;

    if (body.status !== undefined) {
      const s = String(body.status).toUpperCase();
      if (!["DRAFT", "SUBMITTED", "APPROVED", "REJECTED"].includes(s)) {
        return NextResponse.json(
          { error: "Invalid status" },
          { status: 400 },
        );
      }
      // Approve / Reject only by managers / HR
      if ((s === "APPROVED" || s === "REJECTED") && !APPROVE_ROLES.includes(role)) {
        return NextResponse.json(
          { error: "Insufficient permissions to approve / reject" },
          { status: 403 },
        );
      }
      updateData.status = s;
      if (s === "SUBMITTED" && !existing.submittedAt) {
        updateData.submittedAt = new Date();
      }
      if (s === "APPROVED") {
        updateData.approvedAt = new Date();
        if (body.approvedBy) updateData.approvedBy = body.approvedBy;
      }
    }

    const updated = await prisma.timesheet.update({
      where: { id },
      data: updateData,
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

    if ((updateData.status === 'APPROVED' || updateData.status === 'REJECTED') && updated.employee?.email) {
      const weekLabel = updated.weekStartDate
        ? new Date(updated.weekStartDate).toLocaleDateString()
        : 'this week';
      const emailPayload = generateTimesheetStatusEmail(
        `${updated.employee.firstName} ${updated.employee.lastName}`,
        weekLabel,
        updated.totalHours ?? 0,
        updateData.status as 'APPROVED' | 'REJECTED',
        updated.notes ?? null,
      );
      sendEmail({ to: updated.employee.email, subject: emailPayload.subject, html: emailPayload.html, text: emailPayload.text }).catch(() => {});
      createNotification({
        companyId,
        recipientId: updated.employee.id,
        type: updateData.status === 'APPROVED' ? 'success' : 'warning',
        title: updateData.status === 'APPROVED' ? 'Timesheet approved' : 'Timesheet rejected',
        message: `Your timesheet for ${weekLabel} (${updated.totalHours ?? 0}h) was ${updateData.status === 'APPROVED' ? 'approved' : 'rejected'}.`,
        href: '/hrms/timesheets/my',
      }).catch(() => {});
    }

    return NextResponse.json({
      message: "Timesheet updated",
      data: {
        ...updated,
        entries: updated.entries ? JSON.parse(updated.entries) : [],
      },
    });
  } catch (error) {
    console.error("Update Timesheet Error:", error);
    return NextResponse.json(
      { error: "Failed to update timesheet" },
      { status: 500 },
    );
  }
}

// DELETE /api/hrms/timesheets/[id]
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role } = auth;
    const { id } = await context.params;

    const existing = await prisma.timesheet.findFirst({ where: { id, employee: { companyId } } });
    if (!existing) {
      return NextResponse.json(
        { error: "Timesheet not found" },
        { status: 404 },
      );
    }

    if (role === "EMPLOYEE" && existing.status !== "DRAFT") {
      return NextResponse.json(
        { error: "Only DRAFT timesheets can be deleted by employees" },
        { status: 403 },
      );
    }
    if (
      !["SUPER_ADMIN", "HR_ADMIN", "EMPLOYEE"].includes(role) &&
      existing.status === "APPROVED"
    ) {
      return NextResponse.json(
        { error: "Approved timesheets cannot be deleted" },
        { status: 403 },
      );
    }

    await prisma.timesheet.delete({ where: { id } });
    return NextResponse.json({ message: "Timesheet deleted" });
  } catch (error) {
    console.error("Delete Timesheet Error:", error);
    return NextResponse.json(
      { error: "Failed to delete timesheet" },
      { status: 500 },
    );
  }
}
