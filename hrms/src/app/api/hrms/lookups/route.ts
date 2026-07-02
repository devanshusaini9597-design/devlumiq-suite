import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

// GET /api/hrms/lookups
// Lightweight reference data for selectors (departments, designations,
// salary structures, shifts, managers).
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

    const { companyId } = auth;

    const [departments, designations, salaryStructures, shifts, managers, employees] =
      await Promise.all([
        prisma.department.findMany({
          where: { companyId }, // ✅ MANDATORY: Filter by company
          select: {
            id: true,
            name: true,
            code: true,
            location: true,
          },
          orderBy: { name: "asc" },
        }),
        prisma.designation.findMany({
          where: { companyId }, // ✅ MANDATORY: Filter by company
          select: {
            id: true,
            title: true,
            code: true,
            level: true,
            departmentId: true,
          },
          orderBy: [{ departmentId: "asc" }, { level: "asc" }],
        }),
        prisma.salaryStructure.findMany({
          where: { active: true, companyId }, // ✅ MANDATORY: Filter by company
          select: { id: true, name: true, code: true },
          orderBy: { name: "asc" },
        }),
        prisma.shift.findMany({
          where: { companyId }, // ✅ MANDATORY: Filter by company
          select: {
            id: true,
            name: true,
            startTime: true,
            endTime: true,
          },
          orderBy: { name: "asc" },
        }),
        prisma.employee.findMany({
          where: {
            employmentStatus: "ACTIVE",
            companyId, // ✅ MANDATORY: Filter by company
            role: { in: ["MANAGER", "HR_MANAGER", "HR_ADMIN", "SUPER_ADMIN"] },
          },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            designation: { select: { title: true } },
          },
          orderBy: { firstName: "asc" },
          take: 200,
        }),
        prisma.employee.findMany({
          where: { 
            employmentStatus: { in: ["ACTIVE", "PROBATION", "ON_NOTICE"] }, 
            companyId, // ✅ MANDATORY: Filter by company
          },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            email: true,
            departmentId: true,
            designation: { select: { title: true } },
            department: { select: { name: true } },
          },
          orderBy: { firstName: "asc" },
          take: 1000,
        }),
      ]);

    return NextResponse.json({
      data: {
        departments,
        designations,
        salaryStructures,
        shifts,
        managers,
        employees,
      },
    });
  } catch (error) {
    console.error("Lookups API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch lookups" },
      { status: 500 },
    );
  }
}
