import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

// GET /api/hrms/org-chart
// Returns full org tree, rooted at employees with no manager. Optional ?departmentId=
export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId } = auth;

    const { searchParams } = new URL(request.url);
    const departmentId = searchParams.get("departmentId") || "";

    const employees = await prisma.employee.findMany({
      where: {
        employmentStatus: { in: ["ACTIVE", "PROBATION", "ON_NOTICE"] },
        companyId,
        ...(departmentId ? { departmentId } : {}),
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
        managerId: true,
        department: { select: { id: true, name: true, code: true } },
        designation: { select: { id: true, title: true, level: true } },
      },
      orderBy: [{ designation: { level: "desc" } }, { firstName: "asc" }],
    });

    type Node = (typeof employees)[number] & { reports: Node[] };
    const byId = new Map<string, Node>();
    employees.forEach((e) => byId.set(e.id, { ...e, reports: [] }));

    const roots: Node[] = [];
    byId.forEach((node) => {
      if (node.managerId && byId.has(node.managerId)) {
        byId.get(node.managerId)!.reports.push(node);
      } else {
        roots.push(node);
      }
    });

    const totalManagers = employees.filter((e) =>
      employees.some((x) => x.managerId === e.id),
    ).length;

    function depthOf(node: Node, d = 1): number {
      if (!node.reports.length) return d;
      return Math.max(...node.reports.map((r) => depthOf(r, d + 1)));
    }
    const maxDepth = roots.length
      ? Math.max(...roots.map((r) => depthOf(r)))
      : 0;

    const departments = await prisma.department.findMany({
      where: { companyId },
      select: { id: true, name: true, code: true, location: true },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      data: {
        roots,
        flat: employees,
        stats: {
          people: employees.length,
          managers: totalManagers,
          departments: departments.length,
          maxDepth,
        },
        departments,
      },
    });
  } catch (error) {
    console.error("Org-chart API Error:", error);
    return NextResponse.json(
      { error: "Failed to build org chart" },
      { status: 500 },
    );
  }
}
