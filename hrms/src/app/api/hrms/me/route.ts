import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

// PATCH /api/hrms/me — Employee self-service profile update (emergency contact, bank details, etc.)
export async function PATCH(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, authUser } = auth;
    const body = await request.json();

    // Resolve the authenticated user's own employee record
    const me = await prisma.employee.findFirst({
      where: { userId: authUser.id, companyId },
      select: { id: true },
    });

    if (!me) {
      return NextResponse.json(
        { error: "No employee record linked to this account" },
        { status: 404 },
      );
    }

    const updateData: Record<string, unknown> = {};

    // Allow self-updates for personal/contact fields only
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.address !== undefined)
      updateData.address = typeof body.address === "string"
        ? body.address
        : JSON.stringify(body.address);
    if (body.emergencyContact !== undefined)
      updateData.emergencyContact = typeof body.emergencyContact === "string"
        ? body.emergencyContact
        : JSON.stringify(body.emergencyContact);
    if (body.bankDetails !== undefined)
      updateData.bankDetails = typeof body.bankDetails === "string"
        ? body.bankDetails
        : JSON.stringify(body.bankDetails);
    if (body.photoUrl !== undefined) {
      const url = typeof body.photoUrl === "string" ? body.photoUrl.trim() : null;
      if (url && !url.startsWith('http')) {
        return NextResponse.json({ error: "photoUrl must be a valid http(s) URL" }, { status: 400 });
      }
      updateData.photoUrl = url || null;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "No updatable fields provided" }, { status: 400 });
    }

    const updated = await prisma.employee.update({
      where: { id: me.id },
      data: updateData,
      select: {
        id: true,
        emergencyContact: true,
        bankDetails: true,
        phone: true,
        address: true,
        photoUrl: true,
      },
    });

    return NextResponse.json({ message: "Profile updated", data: updated });
  } catch (error) {
    console.error("Me PATCH Error:", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}

// GET /api/hrms/me
// Resolves the current employee record from the authenticated session.
// NEVER trusts client-provided id/email — always looks up by authUser.id.
export async function GET(request: Request) {
  try {
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { companyId, authUser } = auth;

    // ✅ SECURE: Always resolve by the authenticated user's ID.
    // Ignore any client-supplied ?id= or ?email= to prevent identity confusion
    // when users switch accounts (e.g. super admin → employee on same browser).
    const me = await prisma.employee.findFirst({
      where: {
        userId: authUser.id,
        companyId, // ✅ MANDATORY: Only query this company's employees
      },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        workLocation: true,
        employmentStatus: true,
        employmentType: true,
        dateOfJoining: true,
        managerId: true,
        role: true,
        photoUrl: true,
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
        shift: {
          select: { id: true, name: true, startTime: true, endTime: true },
        },
      },
    });

    if (!me) {
      return NextResponse.json(
        { error: "No employee record linked to this account" },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: me });
  } catch (error) {
    console.error("Me API Error:", error);
    return NextResponse.json(
      { error: "Failed to resolve current employee" },
      { status: 500 },
    );
  }
}
