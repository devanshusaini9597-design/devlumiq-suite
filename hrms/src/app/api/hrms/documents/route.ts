import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";

const HR_ROLES: string[] = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"];

const CATEGORIES = [
  "HR_POLICY",
  "CONTRACT",
  "CERTIFICATE",
  "ID",
  "PAYSLIP",
  "TAX",
  "OTHER",
] as const;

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

// GET /api/hrms/documents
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

    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const employeeId = searchParams.get("employeeId") || "";
    const category = searchParams.get("category") || "";
    const search = searchParams.get("search") || "";
    const includeStats = searchParams.get("includeStats") === "true";

    // Resolve employee id from authUser.id for role-based filtering
    let viewerEmployeeId: string | null = null;
    if (role === "EMPLOYEE" || role === "MANAGER") {
      const emp = await prisma.employee.findFirst({
        where: { userId: auth.authUser.id, companyId },
        select: { id: true },
      });
      if (emp) viewerEmployeeId = emp.id;
    }

    const where: Prisma.DocumentWhereInput = {};

    if (role === "EMPLOYEE" && viewerEmployeeId) {
      where.employee = { id: viewerEmployeeId, companyId };
    } else if (role === "MANAGER" && viewerEmployeeId) {
      const manager = await prisma.employee.findUnique({
        where: { id: viewerEmployeeId, companyId },
        include: { subordinates: { select: { id: true } } },
      });
      if (manager) {
        const teamIds = manager.subordinates.map((s) => s.id);
        teamIds.push(viewerEmployeeId);
        where.employee = { id: { in: teamIds }, companyId };
        where.OR = [{ confidential: false }, { uploadedBy: viewerEmployeeId }];
      }
    }

    if (employeeId && HR_ROLES.includes(role)) where.employee = { id: employeeId, companyId };
    if (category) where.category = category;
    if (search) {
      where.AND = [
        ...(where.AND
          ? Array.isArray(where.AND)
            ? where.AND
            : [where.AND]
          : []),
        {
          OR: [
            { name: { contains: search } },
            { fileType: { contains: search } },
          ],
        },
      ];
    }

    const total = await prisma.document.count({ where });
    const items = await prisma.document.findMany({
      where,
      include: docInclude,
      skip,
      take: limit,
      orderBy: { uploadedAt: "desc" },
    });
    const formatted = items.map(formatDocument);

    let stats: Record<string, any> | null = null;
    if (includeStats) {
      const categoryBreakdown = await prisma.document.groupBy({
        by: ["category"],
        where,
        _count: { category: true },
      });
      const totalSize = await prisma.document.aggregate({
        where,
        _sum: { fileSize: true },
      });
      const today = new Date();
      const expiringSoon = await prisma.document.count({
        where: {
          ...where,
          expiresAt: {
            gte: today,
            lte: new Date(today.getTime() + 1000 * 60 * 60 * 24 * 60),
          },
        },
      });
      const expired = await prisma.document.count({
        where: { ...where, expiresAt: { lt: today } },
      });
      const confidentialCount = await prisma.document.count({
        where: { ...where, confidential: true },
      });
      stats = {
        total,
        totalSizeBytes: totalSize._sum.fileSize || 0,
        confidential: confidentialCount,
        expiringSoon,
        expired,
        categoryBreakdown: categoryBreakdown.map((c) => ({
          category: c.category,
          count: c._count.category,
        })),
      };
    }

    const response: Record<string, any> = {
      data: formatted,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: { categories: CATEGORIES },
      role,
    };
    if (stats) response.stats = stats;
    return NextResponse.json(response);
  } catch (error) {
    console.error("Documents GET API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch documents" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/documents
export async function POST(request: Request) {
  try {
    // PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { companyId, role } = auth;

    if (!HR_ROLES.includes(role) && role !== "MANAGER") {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const required = [
      "employeeId",
      "name",
      "fileUrl",
      "fileType",
      "fileSize",
      "category",
      "uploadedBy",
    ];
    for (const f of required) {
      if (body[f] === undefined || body[f] === null || body[f] === "") {
        return NextResponse.json(
          { error: `Missing required field: ${f}` },
          { status: 400 },
        );
      }
    }

    const fileSizeBytes = parseInt(body.fileSize, 10) || 0;
    const additionalMb = Math.max(1, Math.ceil(fileSizeBytes / (1024 * 1024)));
    const { assertStorageAvailable, incrementStorageUsed } = await import("@/lib/plan-gate");
    const storageBlocked = await assertStorageAvailable(companyId, additionalMb);
    if (storageBlocked) return storageBlocked;

    const employee = await prisma.employee.findFirst({
      where: { id: body.employeeId, companyId }, // ✅ MANDATORY tenant filter
    });
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const created = await prisma.document.create({
      data: {
        employeeId: body.employeeId,
        name: body.name,
        fileUrl: body.fileUrl,
        fileType: body.fileType,
        fileSize: fileSizeBytes,
        category: body.category,
        tags: JSON.stringify(body.tags ?? []),
        confidential: body.confidential === true,
        accessibleBy: JSON.stringify(body.accessibleBy ?? []),
        uploadedBy: body.uploadedBy,
        uploadedAt: body.uploadedAt ? new Date(body.uploadedAt) : new Date(),
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        version: body.version ?? 1,
        previousVersionId: body.previousVersionId || null,
        companyId, // ✅ MANDATORY tenant filter
      },
      include: docInclude,
    });

    await incrementStorageUsed(companyId, additionalMb);

    return NextResponse.json(
      { message: "Document uploaded successfully", data: formatDocument(created) },
      { status: 201 },
    );
  } catch (error) {
    console.error("Documents POST API Error:", error);
    return NextResponse.json(
      { error: "Failed to create document" },
      { status: 500 },
    );
  }
}
