import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/server-auth";

const ALLOWED_ROLES: string[] = [
  "SUPER_ADMIN",
  "HR_ADMIN",
  "HR_MANAGER",
  "PAYROLL_ADMIN",
  "MANAGER",
  "EMPLOYEE",
];
const WRITE_ROLES: string[] = ["SUPER_ADMIN", "HR_ADMIN"];

function safeParse<T>(s: string | null | undefined, fallback: T): T {
  if (!s) return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}

function format(s: any) {
  if (!s) return null;
  return {
    ...s,
    address: safeParse(s.address, {}),
    workingDays: safeParse(s.workingDays, [1, 2, 3, 4, 5]),
  };
}

export async function GET(request: Request) {
  try {
    // PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;

    const settings = await prisma.companySettings.findFirst({
      where: { companyId }, // MANDATORY tenant filter
      orderBy: { updatedAt: "desc" },
    });

    if (!settings) {
      return NextResponse.json({ data: null, role });
    }

    return NextResponse.json({ data: format(settings), role });
  } catch (error) {
    console.error("Company Settings GET Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch company settings" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    // PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request, WRITE_ROLES);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, role } = auth;

    const body = await request.json();

    const settings = await prisma.companySettings.findFirst({
      where: { companyId }, // MANDATORY tenant filter
      orderBy: { updatedAt: "desc" },
    });

    const data: Record<string, unknown> = {};
    const fields = [
      "companyName",
      "legalName",
      "registrationNumber",
      "taxId",
      "phone",
      "email",
      "website",
      "logoUrl",
      "faviconUrl",
      "primaryColor",
      "workStartTime",
      "workEndTime",
      "weekStartDay",
      "probationPeriod",
      "noticePeriod",
      "payrollDay",
      "payrollCycle",
      "currency",
      "leaveYearStart",
      "pfRegistration",
      "esiRegistration",
      "ptRegistration",
      "lwfRegistration",
      "setupCompleted",
    ];
    for (const f of fields) {
      if (body[f] !== undefined) data[f] = body[f];
    }
    if (body.address !== undefined) {
      data.address =
        typeof body.address === "string"
          ? body.address
          : JSON.stringify(body.address);
    }
    if (body.workingDays !== undefined) {
      data.workingDays =
        typeof body.workingDays === "string"
          ? body.workingDays
          : JSON.stringify(body.workingDays);
    }
    data.updatedBy = body.updatedBy || "system";

    let updated;
    if (settings) {
      updated = await prisma.companySettings.update({
        where: { id: settings.id },
        data: { ...data },
      });
    } else {
      // Create a fresh row with sensible defaults if none exists
      updated = await prisma.companySettings.create({
        data: {
          companyId, // ✅ MANDATORY tenant filter
          companyName: body.companyName || "Company",
          legalName: body.legalName || body.companyName || "Company",
          address: data.address as string ||
            JSON.stringify({
              street: "",
              city: "",
              state: "",
              country: "",
              zipCode: "",
            }),
          phone: body.phone || "",
          email: body.email || "",
          primaryColor: body.primaryColor || "#0d9488",
          workStartTime: body.workStartTime || "09:00",
          workEndTime: body.workEndTime || "18:00",
          workingDays: data.workingDays as string || JSON.stringify([1, 2, 3, 4, 5]),
          weekStartDay: body.weekStartDay ?? 1,
          probationPeriod: body.probationPeriod ?? 3,
          noticePeriod: body.noticePeriod ?? 60,
          payrollDay: body.payrollDay ?? 1,
          payrollCycle: body.payrollCycle || "MONTHLY",
          currency: body.currency || "MKD",
          leaveYearStart: body.leaveYearStart || "01-01",
          updatedBy: body.updatedBy || "system",
        },
      });
    }

    return NextResponse.json({
      message: "Company settings updated",
      data: format(updated),
      role,
    });
  } catch (error) {
    console.error("Company Settings PATCH Error:", error);
    return NextResponse.json(
      { error: "Failed to update company settings" },
      { status: 500 },
    );
  }
}
