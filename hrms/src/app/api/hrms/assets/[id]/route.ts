import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";
import { Prisma } from "@prisma/client";

const HR_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

const assetInclude = {
  assignments: {
    orderBy: { assignmentDate: "desc" } as const,
    include: {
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
    },
  },
} satisfies Prisma.AssetInclude;

// GET /api/hrms/assets/[id]
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId } = auth;
    const { id } = await params;

    const asset = await prisma.asset.findFirst({
      where: { id, companyId },
      include: assetInclude,
    });
    if (!asset) {
      return NextResponse.json({ error: "Asset not found" }, { status: 404 });
    }
    return NextResponse.json({ data: asset });
  } catch (error) {
    console.error("Asset GET API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch asset" },
      { status: 500 },
    );
  }
}

// PATCH /api/hrms/assets/[id]
// Supports:
//   { ...assetFields }
//   { action: "assign", employeeId, purpose, expectedReturnDate?, conditionAtAssignment?, assignedBy }
//   { action: "return", conditionAtReturn?, notes?, returnedTo }
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request, [...HR_ROLES, "PAYROLL_ADMIN"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }
    const { companyId } = auth;
    const { id } = await params;

    const existing = await prisma.asset.findFirst({ where: { id, companyId } });
    if (!existing) {
      return NextResponse.json({ error: "Asset not found" }, { status: 404 });
    }

    const body = await request.json();

    if (body.action === "assign") {
      if (!body.employeeId) {
        return NextResponse.json(
          { error: "employeeId is required to assign" },
          { status: 400 },
        );
      }
      if (existing.status !== "AVAILABLE" && existing.status !== "UNDER_REPAIR") {
        return NextResponse.json(
          { error: `Asset is currently ${existing.status} — cannot assign` },
          { status: 400 },
        );
      }
      const employee = await prisma.employee.findFirst({
        where: { id: body.employeeId, companyId },
      });
      if (!employee) {
        return NextResponse.json(
          { error: "Employee not found" },
          { status: 404 },
        );
      }
      // assignedBy is non-null in the schema. Fall back to a sensible default
      // when the client could not resolve the current employee (e.g. fresh
      // session without the id cached) — use the assignee themselves so the
      // record stays valid instead of crashing the request.
      const assignedBy: string = body.assignedBy || body.employeeId;
      const updated = await prisma.$transaction(async (tx) => {
        await tx.assetAssignment.updateMany({
          where: { assetId: id, status: "ACTIVE" },
          data: { status: "RETURNED", actualReturnDate: new Date() },
        });
        await tx.assetAssignment.create({
          data: {
            assetId: id,
            companyId,
            employeeId: body.employeeId,
            assignmentDate: body.assignmentDate
              ? new Date(body.assignmentDate)
              : new Date(),
            expectedReturnDate: body.expectedReturnDate
              ? new Date(body.expectedReturnDate)
              : null,
            conditionAtAssignment: body.conditionAtAssignment || existing.condition,
            purpose: body.purpose || "General use",
            status: "ACTIVE",
            assignedBy,
            notes: body.notes || null,
          },
        });
        return tx.asset.update({
          where: { id },
          data: { status: "ASSIGNED" },
          include: assetInclude,
        });
      });
      return NextResponse.json({
        message: "Asset assigned successfully",
        data: updated,
      });
    }

    if (body.action === "return") {
      const updated = await prisma.$transaction(async (tx) => {
        await tx.assetAssignment.updateMany({
          where: { assetId: id, status: "ACTIVE" },
          data: {
            status: "RETURNED",
            actualReturnDate: new Date(),
            conditionAtReturn: body.conditionAtReturn || null,
            returnedTo: body.returnedTo || null,
            notes: body.notes || null,
          },
        });
        return tx.asset.update({
          where: { id },
          data: {
            status: body.nextStatus || "AVAILABLE",
            condition: body.conditionAtReturn || existing.condition,
          },
          include: assetInclude,
        });
      });
      return NextResponse.json({
        message: "Asset returned successfully",
        data: updated,
      });
    }

    // Generic field update
    const data: Prisma.AssetUpdateInput = {};
    if (body.assetCode !== undefined) data.assetCode = body.assetCode;
    if (body.name !== undefined) data.name = body.name;
    if (body.description !== undefined) data.description = body.description;
    if (body.category !== undefined) data.category = body.category;
    if (body.brand !== undefined) data.brand = body.brand;
    if (body.model !== undefined) data.model = body.model;
    if (body.serialNumber !== undefined) data.serialNumber = body.serialNumber;
    if (body.purchaseDate !== undefined)
      data.purchaseDate =
        body.purchaseDate === null ? null : new Date(body.purchaseDate);
    if (body.purchaseValue !== undefined)
      data.purchaseValue = parseFloat(body.purchaseValue);
    if (body.warrantyExpiry !== undefined)
      data.warrantyExpiry =
        body.warrantyExpiry === null ? null : new Date(body.warrantyExpiry);
    if (body.status !== undefined) data.status = body.status;
    if (body.condition !== undefined) data.condition = body.condition;
    if (body.location !== undefined) data.location = body.location;
    if (body.notes !== undefined) data.notes = body.notes;

    const updated = await prisma.asset.update({
      where: { id },
      data,
      include: assetInclude,
    });
    return NextResponse.json({
      message: "Asset updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("Asset PATCH API Error:", error);
    return NextResponse.json(
      { error: "Failed to update asset" },
      { status: 500 },
    );
  }
}

// DELETE /api/hrms/assets/[id]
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
    const existing = await prisma.asset.findFirst({ where: { id, companyId } });
    if (!existing) {
      return NextResponse.json({ error: "Asset not found" }, { status: 404 });
    }
    if (existing.status === "ASSIGNED") {
      return NextResponse.json(
        { error: "Cannot delete an asset that is currently assigned" },
        { status: 409 },
      );
    }
    await prisma.asset.delete({ where: { id } });
    return NextResponse.json({ message: "Asset deleted successfully" });
  } catch (error) {
    console.error("Asset DELETE API Error:", error);
    return NextResponse.json(
      { error: "Failed to delete asset" },
      { status: 500 },
    );
  }
}
