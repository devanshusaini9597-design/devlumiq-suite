import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";

const WRITE_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"] as const;

// GET /api/hrms/designations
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

    const { companyId, role } = auth;
    const { searchParams } = new URL(request.url);

    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(
      200,
      Math.max(1, parseInt(searchParams.get("limit") || "100")),
    );
    const skip = (page - 1) * limit;

    const search = searchParams.get("search") || "";
    const departmentId = searchParams.get("departmentId") || "";
    const level = searchParams.get("level");

    const where: Prisma.DesignationWhereInput = {
      companyId, // ✅ MANDATORY: Verified by server-auth
    };
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { code: { contains: search } },
        { description: { contains: search } },
      ];
    }
    if (departmentId) where.departmentId = departmentId;
    if (level) where.level = parseInt(level);

    const [total, designations] = await Promise.all([
      prisma.designation.count({ where }),
      prisma.designation.findMany({
        where,
        include: {
          department: {
            select: { id: true, name: true, code: true, location: true },
          },
          _count: { select: { employees: true } },
        },
        orderBy: [{ department: { name: "asc" } }, { level: "asc" }],
        skip,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      data: designations,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      role,
    });
  } catch (error) {
    console.error("Designations API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch designations" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/designations
export async function POST(request: Request) {
  try {
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;

    if (!WRITE_ROLES.includes(role as (typeof WRITE_ROLES)[number])) {
      return NextResponse.json(
        { error: "Insufficient permissions to create designation" },
        { status: 403 },
      );
    }

    const body = await request.json();

    if (!body.title || !body.code || !body.departmentId) {
      return NextResponse.json(
        { error: "title, code and departmentId are required" },
        { status: 400 },
      );
    }

    const level = Number.isFinite(Number(body.level)) ? Number(body.level) : 1;

    const codeExists = await prisma.designation.findFirst({
      where: {
        code: body.code,
        companyId, // ✅ MANDATORY tenant filter
      },
    });
    if (codeExists) {
      return NextResponse.json(
        { error: "Designation code already exists" },
        { status: 409 },
      );
    }

    const dept = await prisma.department.findFirst({
      where: {
        id: body.departmentId,
        companyId, // ✅ MANDATORY tenant filter
      },
    });
    if (!dept) {
      return NextResponse.json(
        { error: "Department not found" },
        { status: 404 },
      );
    }

    const created = await prisma.designation.create({
      data: {
        title: String(body.title).trim(),
        code: String(body.code).trim().toUpperCase(),
        level,
        description: body.description || null,
        company: { connect: { id: companyId } }, // ✅ MANDATORY tenant filter
        department: { connect: { id: body.departmentId } },
      },
      include: {
        department: { select: { id: true, name: true, code: true } },
        _count: { select: { employees: true } },
      },
    });

    return NextResponse.json(
      { message: "Designation created", data: created },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create Designation API Error:", error);
    return NextResponse.json(
      { error: "Failed to create designation" },
      { status: 500 },
    );
  }
}
