import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

// GET /api/hrms/leave/balances?employeeId=...&year=...
// Returns leave balances joined with leave type metadata.
export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { companyId, role, authUser } = auth;

    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get("employeeId");
    const year = parseInt(searchParams.get("year") || `${new Date().getFullYear()}`);

    if (!employeeId) {
      return NextResponse.json(
        { error: "employeeId is required" },
        { status: 400 },
      );
    }

    // Resolve viewer employee for self-service check
    let viewerEmployeeId: string | null = null;
    if (role === "EMPLOYEE") {
      const emp = await prisma.employee.findFirst({
        where: { userId: authUser.id, companyId },
        select: { id: true },
      });
      if (emp) viewerEmployeeId = emp.id;
    }

    // Verify employee belongs to company
    const emp = await prisma.employee.findFirst({
      where: { id: employeeId, companyId },
      select: { id: true },
    });
    if (!emp) {
      return NextResponse.json(
        { error: "Employee not found in company" },
        { status: 404 },
      );
    }

    // Self-service: employees can only view their own balances
    if (role === "EMPLOYEE" && employeeId !== viewerEmployeeId) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }

    const balances = await prisma.leaveBalance.findMany({
      where: { employeeId, year, employee: { companyId } },
      include: {
        leaveType: {
          select: {
            id: true,
            name: true,
            code: true,
            color: true,
            paid: true,
            encashable: true,
            carryForward: true,
            requiresApproval: true,
            description: true,
          },
        },
      },
      orderBy: { leaveType: { name: "asc" } },
    });

    // Auto-create balances for any leave types missing for this employee
    if (balances.length === 0) {
      const types = await prisma.leaveType.findMany({ where: { active: true, companyId } });
      if (types.length > 0) {
        // NOTE: add `skipDuplicates: true` after regenerating the Postgres Prisma client.
        await prisma.leaveBalance.createMany({
          data: types.map((t) => ({
            employeeId,
            leaveTypeId: t.id,
            companyId,
            year,
            totalQuota: t.annualQuota,
            used: 0,
            pending: 0,
            available: t.annualQuota,
            carriedForward: 0,
            encashed: 0,
          })),
        });
        const created = await prisma.leaveBalance.findMany({
          where: { employeeId, year, employee: { companyId } },
          include: {
            leaveType: {
              select: {
                id: true,
                name: true,
                code: true,
                color: true,
                paid: true,
                encashable: true,
                carryForward: true,
                requiresApproval: true,
                description: true,
              },
            },
          },
          orderBy: { leaveType: { name: "asc" } },
        });
        return NextResponse.json({ data: created });
      }
    }

    return NextResponse.json({ data: balances });
  } catch (error) {
    console.error("Leave Balances API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch leave balances" },
      { status: 500 },
    );
  }
}
