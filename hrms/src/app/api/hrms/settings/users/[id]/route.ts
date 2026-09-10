import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { assertHrAdminSeatAvailable } from "@/lib/plan-gate";
import { writeServerAudit } from "@/lib/server-audit";

const WRITE_ROLES = ["SUPER_ADMIN", "OWNER", "HR_ADMIN"];

const INACTIVE_STATUSES = new Set(["SUSPENDED", "TERMINATED", "INACTIVE"]);
const ROLE_VALUES = [
  "SUPER_ADMIN",
  "OWNER",
  "HR_ADMIN",
  "HR_MANAGER",
  "PAYROLL_ADMIN",
  "MANAGER",
  "RECRUITER",
  "EMPLOYEE",
];
const STATUS_VALUES = [
  "ACTIVE",
  "INACTIVE",
  "TERMINATED",
  "PROBATION",
  "ON_LEAVE",
  "SUSPENDED",
];

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, WRITE_ROLES);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }
    const { companyId, role, authUser } = auth;

    const { id } = await params;

    const existing = await prisma.employee.findFirst({
      where: { id, companyId },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 },
      );
    }

    const body = await request.json();
    const data: Record<string, unknown> = {};

    if (body.role !== undefined) {
      if (!ROLE_VALUES.includes(body.role)) {
        return NextResponse.json(
          { error: `Invalid role: ${body.role}` },
          { status: 400 },
        );
      }
      // Only SUPER_ADMIN can grant SUPER_ADMIN
      if (body.role === "SUPER_ADMIN" && role !== "SUPER_ADMIN") {
        return NextResponse.json(
          { error: "Only SUPER_ADMIN can grant SUPER_ADMIN" },
          { status: 403 },
        );
      }
      if (body.role === "OWNER") {
        return NextResponse.json(
          { error: "Ownership can only be transferred from Suite portal → Team." },
          { status: 403 },
        );
      }
      if (existing.role === "OWNER") {
        return NextResponse.json(
          { error: "Cannot change the Owner role here. Transfer ownership from Suite portal → Team." },
          { status: 403 },
        );
      }
      if (body.role === "HR_ADMIN" && existing.role !== "HR_ADMIN" && existing.role !== "OWNER") {
        if (role !== "OWNER" && role !== "SUPER_ADMIN") {
          return NextResponse.json(
            { error: "Only the Owner can promote users to HR Administrator." },
            { status: 403 },
          );
        }
        const seatBlocked = await assertHrAdminSeatAvailable(companyId);
        if (seatBlocked) return seatBlocked;
      }
      data.role = body.role;
    }

    if (body.employmentStatus !== undefined) {
      if (!STATUS_VALUES.includes(body.employmentStatus)) {
        return NextResponse.json(
          { error: `Invalid status: ${body.employmentStatus}` },
          { status: 400 },
        );
      }
      if (existing.role === "OWNER" && INACTIVE_STATUSES.has(body.employmentStatus)) {
        return NextResponse.json(
          { error: "The Owner account cannot be deactivated. Transfer ownership first." },
          { status: 403 },
        );
      }
      data.employmentStatus = body.employmentStatus;
    }

    // ── action: reset-password — generate a token and return the link
    if (body.action === 'reset-password') {
      const authUser = existing.userId
        ? await prisma.authUser.findFirst({ where: { id: existing.userId, companyId } })
        : await prisma.authUser.findFirst({ where: { email: existing.email, companyId } });

      if (!authUser) {
        return NextResponse.json({ error: "No login account found for this employee" }, { status: 404 });
      }

      const token = randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      await prisma.passwordResetToken.updateMany({
        where: { email: authUser.email, companyId, used: false },
        data: { used: true },
      });
      await prisma.passwordResetToken.create({
        data: { email: authUser.email, token, expiresAt, companyId },
      });

      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const resetUrl = `${baseUrl}/reset-password?token=${token}`;
      return NextResponse.json({ message: 'Reset link generated', resetUrl, role });
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "Nothing to update — provide role and/or employmentStatus" },
        { status: 400 },
      );
    }

    const updated = await prisma.employee.update({
      where: { id, companyId },
      data,
      include: {
        department: { select: { id: true, name: true, code: true } },
        designation: { select: { id: true, title: true, level: true } },
      },
    });

    if (body.role !== undefined && body.role !== existing.role) {
      void writeServerAudit({
        companyId,
        authUserId: authUser.id,
        action: "UPDATE",
        module: "settings",
        entityType: "Employee",
        entityId: updated.id,
        description: `Changed role for ${updated.firstName} ${updated.lastName} from ${existing.role} to ${body.role}`,
        oldValues: { role: existing.role },
        newValues: { role: body.role },
      });

      if (existing.userId) {
        await prisma.authUser.update({
          where: { id: existing.userId },
          data: { role: body.role },
        });
      }
    }

    // ── Sync AuthUser.isActive whenever employmentStatus changes
    if (body.employmentStatus !== undefined) {
      const isActive = !INACTIVE_STATUSES.has(body.employmentStatus);
      const authUserId = existing.userId
        ? existing.userId
        : (await prisma.authUser.findFirst({ where: { email: existing.email, companyId }, select: { id: true } }))?.id;
      if (authUserId) {
        await prisma.authUser.update({ where: { id: authUserId }, data: { isActive } });
      }
    }

    return NextResponse.json({
      message: "User updated",
      data: {
        id: updated.id,
        name: `${updated.firstName} ${updated.lastName}`,
        role: updated.role,
        employmentStatus: updated.employmentStatus,
        email: updated.email,
        department: updated.department,
        designation: updated.designation,
      },
      role,
    });
  } catch (error) {
    console.error("Settings Users PATCH Error:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, ["SUPER_ADMIN", "OWNER"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Only Owner or SUPER_ADMIN can deactivate users" },
        { status: 403 },
      );
    }
    const { companyId, role } = auth;

    const { id } = await params;

    const existing = await prisma.employee.findFirst({
      where: { id, companyId },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 },
      );
    }
    if (existing.role === "OWNER") {
      return NextResponse.json(
        { error: "The Owner account cannot be removed. Transfer ownership first." },
        { status: 403 },
      );
    }

    // Soft delete: flip employment status to TERMINATED
    const updated = await prisma.employee.update({
      where: { id, companyId },
      data: { employmentStatus: "TERMINATED", terminationDate: new Date() },
    });

    // Sync AuthUser.isActive = false so login is blocked
    const authUserId = existing.userId
      ? existing.userId
      : (await prisma.authUser.findFirst({ where: { email: existing.email, companyId }, select: { id: true } }))?.id;
    if (authUserId) {
      await prisma.authUser.update({ where: { id: authUserId }, data: { isActive: false } });
    }

    return NextResponse.json({
      message: "User deactivated",
      data: { id: updated.id, employmentStatus: updated.employmentStatus },
      role,
    });
  } catch (error) {
    console.error("Settings Users DELETE Error:", error);
    return NextResponse.json(
      { error: "Failed to deactivate user" },
      { status: 500 },
    );
  }
}
