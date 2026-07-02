import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { Prisma } from "@prisma/client";

const HR_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

const docInclude = {
  employee: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      employeeCode: true,
      email: true,
      department: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.DocumentInclude;

function formatDocument(
  d: Prisma.DocumentGetPayload<{ include: typeof docInclude }>,
) {
  return {
    ...d,
    tags: d.tags ? JSON.parse(d.tags) : [],
    accessibleBy: d.accessibleBy ? JSON.parse(d.accessibleBy) : [],
  };
}

// GET /api/hrms/documents/[id]
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;
    const { id } = await params;
    const doc = await prisma.document.findFirst({
      where: { id, employee: { companyId } },
      include: docInclude,
    });
    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }
    const isHR = HR_ROLES.includes(role);
    const isOwner = authUser.id === doc.employeeId;
    if (doc.confidential && !isHR && !isOwner) {
      return NextResponse.json(
        { error: "This document is confidential" },
        { status: 403 },
      );
    }
    return NextResponse.json({ data: formatDocument(doc) });
  } catch (error) {
    console.error("Document GET single API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch document" },
      { status: 500 },
    );
  }
}

// PATCH /api/hrms/documents/[id]
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, [...HR_ROLES, "MANAGER"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }
    const { companyId } = auth;
    const { id } = await params;
    const existing = await prisma.document.findFirst({ where: { id, employee: { companyId } } });
    if (!existing) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }
    const body = await request.json();
    const data: Prisma.DocumentUpdateInput = {};
    if (body.name !== undefined) data.name = body.name;
    if (body.fileUrl !== undefined) data.fileUrl = body.fileUrl;
    if (body.fileType !== undefined) data.fileType = body.fileType;
    if (body.fileSize !== undefined) data.fileSize = parseInt(body.fileSize, 10);
    if (body.category !== undefined) data.category = body.category;
    if (body.tags !== undefined) data.tags = JSON.stringify(body.tags ?? []);
    if (body.confidential !== undefined) data.confidential = body.confidential === true;
    if (body.accessibleBy !== undefined)
      data.accessibleBy = JSON.stringify(body.accessibleBy ?? []);
    if (body.expiresAt !== undefined)
      data.expiresAt =
        body.expiresAt === null ? null : new Date(body.expiresAt);
    if (body.version !== undefined) data.version = parseInt(body.version, 10);

    const updated = await prisma.document.update({
      where: { id },
      data,
      include: docInclude,
    });
    return NextResponse.json({
      message: "Document updated successfully",
      data: formatDocument(updated),
    });
  } catch (error) {
    console.error("Document PATCH API Error:", error);
    return NextResponse.json(
      { error: "Failed to update document" },
      { status: 500 },
    );
  }
}

// DELETE /api/hrms/documents/[id]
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
    const existing = await prisma.document.findFirst({ where: { id, employee: { companyId } } });
    if (!existing) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }
    await prisma.document.delete({ where: { id } });
    return NextResponse.json({ message: "Document deleted successfully" });
  } catch (error) {
    console.error("Document DELETE API Error:", error);
    return NextResponse.json(
      { error: "Failed to delete document" },
      { status: 500 },
    );
  }
}
