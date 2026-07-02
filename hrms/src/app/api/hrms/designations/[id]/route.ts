import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

const WRITE_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];
const DELETE_ROLES = ["SUPER_ADMIN", "HR_ADMIN"];

// GET /api/hrms/designations/[id]
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { companyId } = auth;
    const { id } = await context.params;
    if (!id)
      return NextResponse.json(
        { error: "Designation id required" },
        { status: 400 },
      );

    const designation = await prisma.designation.findFirst({
      where: {
        id,
        companyId,
      },
      include: {
        department: { select: { id: true, name: true, code: true } },
        _count: { select: { employees: true } },
      },
    });

    if (!designation)
      return NextResponse.json(
        { error: "Designation not found" },
        { status: 404 },
      );

    return NextResponse.json({ data: designation });
  } catch (error) {
    console.error("Get Designation Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch designation" },
      { status: 500 },
    );
  }
}

// PUT /api/hrms/designations/[id]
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
    if (!id)
      return NextResponse.json(
        { error: "Designation id required" },
        { status: 400 },
      );

    const body = await request.json();

    const existing = await prisma.designation.findFirst({
      where: {
        id,
        companyId,
      },
    });
    if (!existing)
      return NextResponse.json(
        { error: "Designation not found" },
        { status: 404 },
      );

    if (body.code && body.code !== existing.code) {
      const conflict = await prisma.designation.findFirst({
        where: {
          code: body.code,
          id: { not: id },
          companyId,
        },
      });
      if (conflict)
        return NextResponse.json(
          { error: "Designation code already exists" },
          { status: 409 },
        );
    }

    if (body.departmentId && body.departmentId !== existing.departmentId) {
      const dept = await prisma.department.findFirst({
        where: {
          id: body.departmentId,
          companyId,
        },
      });
      if (!dept)
        return NextResponse.json(
          { error: "Department not found" },
          { status: 404 },
        );
    }

    const updated = await prisma.designation.update({
      where: { id },
      data: {
        title: body.title ?? undefined,
        code: body.code ? String(body.code).toUpperCase() : undefined,
        level: body.level !== undefined ? Number(body.level) : undefined,
        description: body.description ?? undefined,
        departmentId: body.departmentId ?? undefined,
      },
      include: {
        department: { select: { id: true, name: true, code: true } },
        _count: { select: { employees: true } },
      },
    });

    return NextResponse.json({ message: "Designation updated", data: updated });
  } catch (error) {
    console.error("Update Designation Error:", error);
    return NextResponse.json(
      { error: "Failed to update designation" },
      { status: 500 },
    );
  }
}

// DELETE /api/hrms/designations/[id]
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, DELETE_ROLES);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }

    const { companyId } = auth;
    const { id } = await context.params;
    if (!id)
      return NextResponse.json(
        { error: "Designation id required" },
        { status: 400 },
      );

    const existing = await prisma.designation.findFirst({
      where: {
        id,
        companyId,
      },
      include: { _count: { select: { employees: true } } },
    });
    if (!existing)
      return NextResponse.json(
        { error: "Designation not found" },
        { status: 404 },
      );

    if (existing._count.employees > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete designation with ${existing._count.employees} active employees. Please reassign first.`,
        },
        { status: 400 },
      );
    }

    await prisma.designation.delete({ where: { id } });
    return NextResponse.json({ message: "Designation deleted" });
  } catch (error) {
    console.error("Delete Designation Error:", error);
    return NextResponse.json(
      { error: "Failed to delete designation" },
      { status: 500 },
    );
  }
}
