import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { sendEmail, generateEmployeeInvitationEmail } from "@/lib/email";
import { PRODUCT_NAME } from "@/lib/product";

// Minimal CSV parser supporting quoted fields and commas inside quotes.
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let cur: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        cur.push(field);
        field = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        cur.push(field);
        field = "";
        if (cur.length > 1 || cur[0] !== "") rows.push(cur);
        cur = [];
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || cur.length > 0) {
    cur.push(field);
    if (cur.length > 1 || cur[0] !== "") rows.push(cur);
  }
  return rows;
}

type RowResult = {
  row: number;
  email?: string;
  status: "created" | "failed";
  error?: string;
  employeeId?: string;
  employeeCode?: string;
};

const REQUIRED_HEADERS = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "dateOfBirth",
  "gender",
  "departmentCode",
  "designationCode",
  "employmentType",
  "dateOfJoining",
  "workLocation",
  "salaryStructureCode",
  "annualCTC",
] as const;

// POST /api/hrms/employees/import - Bulk import employees from CSV
export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request, ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions to import employees" },
        { status: 403 },
      );
    }
    const { companyId } = auth;

    const body = await request.json().catch(() => ({}));
    const csv: string = typeof body?.csv === "string" ? body.csv : "";
    const sendInvites: boolean = body?.sendInvites !== false;

    if (!csv.trim()) {
      return NextResponse.json({ error: "csv content is required" }, { status: 400 });
    }

    const rows = parseCsv(csv);
    if (rows.length < 2) {
      return NextResponse.json(
        { error: "CSV must contain a header row and at least one data row" },
        { status: 400 },
      );
    }

    const headers = rows[0].map((h) => h.trim());
    const missing = REQUIRED_HEADERS.filter((h) => !headers.includes(h));
    if (missing.length > 0) {
      return NextResponse.json(
        { error: `Missing required columns: ${missing.join(", ")}` },
        { status: 400 },
      );
    }

    // Preload lookups (departments, designations, salary structures) for this company
    const [departments, designations, salaryStructures, shifts, company, companySettings] =
      await Promise.all([
        prisma.department.findMany({
          where: { companyId },
          select: { id: true, code: true },
        }),
        prisma.designation.findMany({
          where: { companyId },
          select: { id: true, code: true },
        }),
        prisma.salaryStructure.findMany({
          where: { companyId },
          select: { id: true, code: true },
        }),
        prisma.shift.findMany({
          where: { companyId },
          select: { id: true, name: true },
        }),
        prisma.company.findUnique({
          where: { id: companyId },
          select: { name: true, maxEmployees: true, billingMode: true },
        }),
        prisma.companySettings.findUnique({
          where: { companyId },
          select: { currency: true },
        }),
      ]);

    const deptMap = new Map(departments.map((d) => [d.code, d.id]));
    const desgMap = new Map(designations.map((d) => [d.code, d.id]));
    const salMap = new Map(salaryStructures.map((s) => [s.code, s.id]));
    const shiftMap = new Map(shifts.map((s) => [s.name, s.id]));

    // Current employee count for code generation and maxEmployees gating
    let activeCount = await prisma.employee.count({
      where: { companyId, employmentStatus: { not: "TERMINATED" } },
    });
    let totalCount = await prisma.employee.count({ where: { companyId } });

    const results: RowResult[] = [];
    const currentYear = new Date().getFullYear();

    for (let i = 1; i < rows.length; i++) {
      const raw = rows[i];
      if (raw.every((c) => c.trim() === "")) continue;
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => {
        row[h] = (raw[idx] ?? "").trim();
      });

      const rowNum = i + 1;
      const emailVal = row.email?.toLowerCase();

      try {
        // Required field presence
        for (const h of REQUIRED_HEADERS) {
          if (!row[h]) {
            throw new Error(`Missing required field '${h}'`);
          }
        }

        const isSaas = (company?.billingMode ?? 'SELF_HOSTED').toUpperCase() === 'SAAS';
        if (isSaas && company && company.maxEmployees > 0 && activeCount >= company.maxEmployees) {
          throw new Error(
            `Employee limit reached (${company.maxEmployees}). Upgrade plan to add more.`,
          );
        }

        const departmentId = deptMap.get(row.departmentCode);
        if (!departmentId) throw new Error(`Unknown departmentCode '${row.departmentCode}'`);
        const designationId = desgMap.get(row.designationCode);
        if (!designationId) throw new Error(`Unknown designationCode '${row.designationCode}'`);
        const salaryStructureId = salMap.get(row.salaryStructureCode);
        if (!salaryStructureId)
          throw new Error(`Unknown salaryStructureCode '${row.salaryStructureCode}'`);

        let shiftId: string | undefined;
        if (row.shiftName) {
          shiftId = shiftMap.get(row.shiftName);
          if (!shiftId) throw new Error(`Unknown shiftName '${row.shiftName}'`);
        }

        let managerId: string | undefined;
        if (row.managerCode) {
          const mgr = await prisma.employee.findFirst({
            where: { companyId, employeeCode: row.managerCode },
            select: { id: true },
          });
          if (!mgr) throw new Error(`Unknown managerCode '${row.managerCode}'`);
          managerId = mgr.id;
        }

        // Uniqueness within company
        const existing = await prisma.employee.findFirst({
          where: {
            companyId,
            OR: [
              { email: emailVal },
              row.employeeCode ? { employeeCode: row.employeeCode } : { id: "__never__" },
            ],
          },
          select: { id: true, email: true },
        });
        if (existing) {
          throw new Error(
            existing.email === emailVal
              ? "Email already exists in this company"
              : "employeeCode already exists",
          );
        }

        // AuthUser email uniqueness within company
        const existingAuth = await prisma.authUser.findFirst({
          where: { companyId, email: emailVal },
          select: { id: true },
        });
        if (existingAuth) {
          throw new Error("An auth user with this email already exists in this company");
        }

        const employeeCode =
          row.employeeCode ||
          `EMP${currentYear}${String(totalCount + 1).padStart(4, "0")}`;

        const dob = new Date(row.dateOfBirth);
        const doj = new Date(row.dateOfJoining);
        if (Number.isNaN(dob.getTime())) throw new Error("Invalid dateOfBirth");
        if (Number.isNaN(doj.getTime())) throw new Error("Invalid dateOfJoining");

        const annualCTC = parseFloat(row.annualCTC);
        if (Number.isNaN(annualCTC)) throw new Error("Invalid annualCTC");

        const employee = await prisma.employee.create({
          data: {
            employeeCode,
            firstName: row.firstName,
            lastName: row.lastName,
            email: emailVal!,
            phone: row.phone,
            dateOfBirth: dob,
            gender: row.gender,
            department: { connect: { id: departmentId } },
            designation: { connect: { id: designationId } },
            employmentType: row.employmentType,
            employmentStatus: row.employmentStatus || "PROBATION",
            dateOfJoining: doj,
            workLocation: row.workLocation,
            salaryStructure: { connect: { id: salaryStructureId } },
            annualCTC,
            role: row.role || "EMPLOYEE",
            company: { connect: { id: companyId } },
            ...(managerId ? { manager: { connect: { id: managerId } } } : {}),
            ...(shiftId ? { shift: { connect: { id: shiftId } } } : {}),
            address: JSON.stringify({
              street: "",
              city: "",
              state: "",
              postalCode: "",
              country: "",
            }),
            emergencyContact: JSON.stringify({
              name: "",
              relationship: "",
              phone: "",
              email: "",
            }),
            bankDetails: JSON.stringify({
              accountNumber: "",
              bankName: "",
              ifscCode: "",
              branch: "",
            }),
            documents: JSON.stringify([]),
          },
          select: { id: true, employeeCode: true },
        });

        totalCount += 1;
        activeCount += 1;

        // Create AuthUser + invitation
        const tempPassword = crypto.randomBytes(4).toString("hex");
        const passwordHash = await bcrypt.hash(tempPassword, 10);
        const authUser = await prisma.authUser.create({
          data: {
            email: emailVal!,
            passwordHash,
            name: `${row.firstName} ${row.lastName}`.trim(),
            role: row.role || "EMPLOYEE",
            companyId,
          },
        });
        await prisma.employee.update({
          where: { id: employee.id },
          data: { userId: authUser.id },
        });

        if (sendInvites) {
          const token = crypto.randomBytes(32).toString("hex");
          const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
          await prisma.passwordResetToken.create({
            data: { email: emailVal!, token, expiresAt, companyId },
          });
          const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
          const setPasswordUrl = `${appUrl}/set-password?token=${token}`;
          const emailPayload = generateEmployeeInvitationEmail(
            `${row.firstName} ${row.lastName}`.trim(),
            company?.name || PRODUCT_NAME,
            setPasswordUrl,
            tempPassword,
          );
          sendEmail({
            to: emailVal!,
            subject: emailPayload.subject,
            html: emailPayload.html,
            text: emailPayload.text,
          }).catch(() => {});
        }

        // Initial leave balances
        const leaveTypes = await prisma.leaveType.findMany({
          where: { active: true, companyId },
        });
        if (leaveTypes.length > 0) {
          await prisma.leaveBalance.createMany({
            data: leaveTypes.map((lt) => ({
              employeeId: employee.id,
              leaveTypeId: lt.id,
              year: currentYear,
              totalQuota: lt.annualQuota,
              used: 0,
              pending: 0,
              available: lt.annualQuota,
              carriedForward: 0,
              encashed: 0,
              companyId,
            })),
          });
        }

        results.push({
          row: rowNum,
          email: emailVal,
          status: "created",
          employeeId: employee.id,
          employeeCode: employee.employeeCode,
        });
      } catch (err) {
        results.push({
          row: rowNum,
          email: emailVal,
          status: "failed",
          error: err instanceof Error ? err.message : "Failed",
        });
      }
    }

    const createdCount = results.filter((r) => r.status === "created").length;
    const failedCount = results.filter((r) => r.status === "failed").length;

    // Unused var guard
    void companySettings;

    return NextResponse.json({
      message: `Imported ${createdCount} employees, ${failedCount} failed`,
      created: createdCount,
      failed: failedCount,
      results,
    });
  } catch (error) {
    console.error("Employee Import Error:", error);
    return NextResponse.json(
      { error: "Failed to import employees" },
      { status: 500 },
    );
  }
}
