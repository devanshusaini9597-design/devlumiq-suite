import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

// GET /api/hrms/leave/types
export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId } = auth;

    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get("includeInactive") === "true";

    const types = await prisma.leaveType.findMany({
      where: includeInactive ? { companyId } : { active: true, companyId },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      data: types.map((t) => ({
        ...t,
        employmentTypes: t.employmentTypes ? JSON.parse(t.employmentTypes) : [],
        gender: t.gender ? JSON.parse(t.gender) : null,
      })),
    });
  } catch (error) {
    console.error("Leave Types API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch leave types" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/leave/types
export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request, ["SUPER_ADMIN", "HR_ADMIN"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 },
      );
    }
    const { companyId } = auth;

    const body = await request.json();
    if (!body.name || !body.code) {
      return NextResponse.json(
        { error: "name and code are required" },
        { status: 400 },
      );
    }

    const exists = await prisma.leaveType.findFirst({
      where: { code: body.code, companyId },
    });
    if (exists) {
      return NextResponse.json(
        { error: "Leave type code already exists" },
        { status: 409 },
      );
    }

    const created = await prisma.leaveType.create({
      data: {
        companyId,
        name: body.name,
        code: String(body.code).toUpperCase(),
        description: body.description || null,
        annualQuota: Number(body.annualQuota) || 0,
        carryForward: !!body.carryForward,
        maxCarryForward: body.maxCarryForward != null ? Number(body.maxCarryForward) : null,
        encashable: !!body.encashable,
        probationPeriod: Number(body.probationPeriod) || 0,
        gender: body.gender ? JSON.stringify(body.gender) : null,
        employmentTypes: JSON.stringify(body.employmentTypes || ["FULL_TIME"]),
        requiresApproval: body.requiresApproval !== false,
        approverLevels: Number(body.approverLevels) || 1,
        paid: body.paid !== false,
        color: body.color || "#3b82f6",
        active: body.active !== false,
      },
    });

    return NextResponse.json(
      { message: "Leave type created", data: created },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create Leave Type Error:", error);
    return NextResponse.json(
      { error: "Failed to create leave type" },
      { status: 500 },
    );
  }
}
