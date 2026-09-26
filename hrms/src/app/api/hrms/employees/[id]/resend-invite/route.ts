import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import bcrypt from "bcryptjs";
import { generateEmployeeInvitationEmail } from "@/lib/email";
import { enqueueEmail } from "@/lib/enqueue-email";
import { PRODUCT_NAME } from "@/lib/product";
import crypto from "crypto";

// POST /api/hrms/employees/[id]/resend-invite - Resend invitation to an employee
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth(request, ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }

    const { companyId } = auth;
    const { id } = await params;

    // Find employee
    const employee = await prisma.employee.findFirst({
      where: { id, companyId },
    });

    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    if (!employee.userId) {
      return NextResponse.json(
        { error: "Employee has no login account. Create one first." },
        { status: 400 },
      );
    }

    // Find auth user
    const authUser = await prisma.authUser.findFirst({
      where: { id: employee.userId, companyId },
    });

    if (!authUser) {
      return NextResponse.json(
        { error: "Login account not found for this employee." },
        { status: 400 },
      );
    }

    // Generate new temp password
    const tempPassword = crypto.randomBytes(4).toString("hex");
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    // Update auth user password
    await prisma.authUser.update({
      where: { id: authUser.id },
      data: { passwordHash },
    });

    // Invalidate old tokens for this email
    await prisma.passwordResetToken.deleteMany({
      where: { email: authUser.email, companyId },
    });

    // Create new token
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: {
        email: authUser.email,
        token,
        expiresAt,
        companyId,
      },
    });

    // Send invitation email
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const setPasswordUrl = `${appUrl}/set-password?token=${token}`;
    const company = await prisma.company.findUnique({
      where: { id: companyId },
      select: { name: true },
    });

    const emailPayload = generateEmployeeInvitationEmail(
      `${employee.firstName} ${employee.lastName}`,
      company?.name || PRODUCT_NAME,
      setPasswordUrl,
      tempPassword,
    );

    const smtpConfigured = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
    let emailSent = false;
    if (smtpConfigured) {
      emailSent = await enqueueEmail({
        to: authUser.email,
        subject: emailPayload.subject,
        html: emailPayload.html,
        text: emailPayload.text,
        companyId: auth.companyId,
      });
    }

    return NextResponse.json({
      message: "Invitation resent",
      invitation: {
        email: authUser.email,
        tempPassword,
        setPasswordUrl,
        emailSent,
        expiresIn: "7 days",
      },
    });
  } catch (error) {
    console.error("Resend Invite API Error:", error);
    return NextResponse.json(
      { error: "Failed to resend invitation" },
      { status: 500 },
    );
  }
}
