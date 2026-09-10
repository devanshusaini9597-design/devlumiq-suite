import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";
import { enforceModuleForRequest } from "@/lib/module-guard";

const ALLOWED_ROLES: string[] = [
  "SUPER_ADMIN",
  "HR_ADMIN",
  "HR_MANAGER",
  "PAYROLL_ADMIN",
  "MANAGER",
  "EMPLOYEE",
];

const HR_ROLES: string[] = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

const CATEGORIES = [
  "LAPTOP",
  "MOBILE",
  "FURNITURE",
  "VEHICLE",
  "EQUIPMENT",
  "ACCESS_CARD",
  "OTHER",
] as const;
const STATUSES = [
  "AVAILABLE",
  "ASSIGNED",
  "UNDER_REPAIR",
  "DISPOSED",
  "LOST",
] as const;
const CONDITIONS = ["NEW", "GOOD", "FAIR", "POOR"] as const;

const assetInclude = {
  assignments: {
    where: { status: "ACTIVE" },
    take: 1,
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

// GET /api/hrms/assets
export async function GET(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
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

    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const status = searchParams.get("status") || "";
    const category = searchParams.get("category") || "";
    const search = searchParams.get("search") || "";
    const includeStats = searchParams.get("includeStats") === "true";

    // Resolve employee id from authUser.id for role-based filtering
    let employeeId: string | null = null;
    if (role === "EMPLOYEE" || role === "MANAGER") {
      const emp = await prisma.employee.findFirst({
        where: { userId: auth.authUser.id, companyId },
        select: { id: true },
      });
      if (emp) employeeId = emp.id;
    }

    const where: Prisma.AssetWhereInput = {
      companyId, // ✅ MANDATORY tenant filter
    };

    // Employees only see their own assigned assets.
    if (role === "EMPLOYEE" && employeeId) {
      where.assignments = {
        some: { employeeId, status: "ACTIVE" },
      };
    }

    if (status) where.status = status;
    if (category) where.category = category;
    if (search) {
      where.OR = [
        { assetCode: { contains: search } },
        { name: { contains: search } },
        { brand: { contains: search } },
        { model: { contains: search } },
        { serialNumber: { contains: search } },
      ];
    }

    const total = await prisma.asset.count({ where });
    const items = await prisma.asset.findMany({
      where,
      include: assetInclude,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    });

    let stats: Record<string, any> | null = null;
    if (includeStats) {
      const statusBreakdown = await prisma.asset.groupBy({
        by: ["status"],
        where,
        _count: { status: true },
      });
      const categoryBreakdown = await prisma.asset.groupBy({
        by: ["category"],
        where,
        _count: { category: true },
      });
      const totalValue = await prisma.asset.aggregate({
        where,
        _sum: { purchaseValue: true },
      });
      const assigned = await prisma.asset.count({
        where: { ...where, status: "ASSIGNED" },
      });
      const available = await prisma.asset.count({
        where: { ...where, status: "AVAILABLE" },
      });
      const repair = await prisma.asset.count({
        where: { ...where, status: "UNDER_REPAIR" },
      });
      stats = {
        total,
        assigned,
        available,
        underRepair: repair,
        totalValue: totalValue._sum.purchaseValue || 0,
        statusBreakdown: statusBreakdown.map((s) => ({
          status: s.status,
          count: s._count.status,
        })),
        categoryBreakdown: categoryBreakdown.map((c) => ({
          category: c.category,
          count: c._count.category,
        })),
      };
    }

    const response: Record<string, any> = {
      data: items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: { categories: CATEGORIES, statuses: STATUSES, conditions: CONDITIONS },
      role,
    };
    if (stats) response.stats = stats;
    return NextResponse.json(response);
  } catch (error) {
    console.error("Assets GET API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch assets" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/assets
export async function POST(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { companyId, role } = auth;

    if (!HR_ROLES.includes(role) && role !== "PAYROLL_ADMIN") {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const required = ["assetCode", "name", "category", "purchaseValue", "status", "condition", "location"];
    for (const f of required) {
      if (body[f] === undefined || body[f] === null || body[f] === "") {
        return NextResponse.json(
          { error: `Missing required field: ${f}` },
          { status: 400 },
        );
      }
    }

    const dup = await prisma.asset.findFirst({
      where: {
        assetCode: body.assetCode,
        companyId, // ✅ MANDATORY tenant filter
      },
    });
    if (dup) {
      return NextResponse.json(
        { error: "An asset with this code already exists" },
        { status: 409 },
      );
    }

    const created = await prisma.asset.create({
      data: {
        assetCode: body.assetCode,
        name: body.name,
        description: body.description || null,
        category: body.category,
        brand: body.brand || null,
        model: body.model || null,
        serialNumber: body.serialNumber || null,
        purchaseDate: body.purchaseDate ? new Date(body.purchaseDate) : null,
        purchaseValue: parseFloat(body.purchaseValue),
        warrantyExpiry: body.warrantyExpiry ? new Date(body.warrantyExpiry) : null,
        status: body.status,
        condition: body.condition,
        location: body.location,
        notes: body.notes || null,
        companyId, // ✅ MANDATORY tenant filter
      },
      include: assetInclude,
    });

    return NextResponse.json(
      { message: "Asset created successfully", data: created },
      { status: 201 },
    );
  } catch (error) {
    console.error("Assets POST API Error:", error);
    return NextResponse.json(
      { error: "Failed to create asset" },
      { status: 500 },
    );
  }
}
