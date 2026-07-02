/**
 * POST /api/hrms/sync/employee
 *
 * Internal endpoint called by the ATS when a candidate is moved to HIRED.
 * Creates a draft employee record in HRMS using the first available
 * department, designation, and salary structure for the matched company.
 *
 * Authentication: shared secret via `x-sync-secret` header.
 * Set the same value as HRMS_SYNC_SECRET in both ATS and HRMS .env.local.
 *
 * Mapping: atsOrganizationId → HRMS companyId via Company.atsOrgId field.
 * Run the migration below to add this field:
 *
 *   ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "atsOrgId" TEXT;
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export async function POST(request: NextRequest) {
  // ── 1. Authenticate via shared secret ───────────────────────────────────
  const syncSecret = process.env.HRMS_SYNC_SECRET;
  if (!syncSecret) {
    return NextResponse.json(
      { error: 'HRMS sync not enabled on this instance (HRMS_SYNC_SECRET not set)' },
      { status: 503 },
    );
  }
  const incomingSecret = request.headers.get('x-sync-secret');
  if (!incomingSecret || incomingSecret !== syncSecret) {
    return unauthorized();
  }

  // ── 2. Parse payload ─────────────────────────────────────────────────────
  let body: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    jobTitle?: string;
    atsOrganizationId: string;
    joiningDate: string; // YYYY-MM-DD
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { firstName, lastName, email, phone, jobTitle, atsOrganizationId, joiningDate } = body;

  if (!firstName || !lastName || !email || !atsOrganizationId || !joiningDate) {
    return NextResponse.json(
      { error: 'Missing required fields: firstName, lastName, email, atsOrganizationId, joiningDate' },
      { status: 400 },
    );
  }

  // ── 3. Resolve HRMS company from ATS organizationId ─────────────────────
  // The Company record in HRMS must have atsOrgId set to the ATS organizationId.
  // This is set once during initial setup / installation.
  const company = await (prisma.company as any).findFirst({
    where: { atsOrgId: atsOrganizationId },
    select: { id: true },
  });

  if (!company) {
    return NextResponse.json(
      {
        error: `No HRMS company mapped to ATS organizationId "${atsOrganizationId}". ` +
          'Set Company.atsOrgId in HRMS to match.',
      },
      { status: 404 },
    );
  }

  const companyId: string = company.id;

  // ── 4. Check for duplicate (same email in this company) ──────────────────
  const existing = await prisma.employee.findFirst({
    where: { email, companyId },
    select: { id: true },
  });

  if (existing) {
    // Idempotent — return success with the existing employee ID
    return NextResponse.json({ employeeId: existing.id, created: false });
  }

  // ── 5. Resolve defaults for required FK fields ────────────────────────────
  const [dept, desg, salaryStructure] = await Promise.all([
    prisma.department.findFirst({ where: { companyId }, select: { id: true } }),
    prisma.designation.findFirst({ where: { companyId }, select: { id: true } }),
    prisma.salaryStructure.findFirst({ where: { companyId }, select: { id: true } }),
  ]);

  if (!dept || !desg || !salaryStructure) {
    return NextResponse.json(
      {
        error:
          'HRMS company has no default department, designation, or salary structure. ' +
          'Complete HRMS onboarding setup before enabling ATS sync.',
      },
      { status: 422 },
    );
  }

  // ── 6. Generate employee code ─────────────────────────────────────────────
  const count = await prisma.employee.count({ where: { companyId } });
  const employeeCode = `EMP${String(count + 1).padStart(4, '0')}`;

  // ── 7. Create draft employee ──────────────────────────────────────────────
  const employee = await prisma.employee.create({
    data: {
      employeeCode,
      firstName,
      lastName,
      email,
      phone: phone ?? '',
      dateOfBirth: new Date('1990-01-01'), // placeholder — HR to update
      gender: 'PREFER_NOT_TO_SAY',
      departmentId: dept.id,
      designationId: desg.id,
      employmentType: 'FULL_TIME',
      employmentStatus: 'PROBATION',
      dateOfJoining: new Date(joiningDate),
      workLocation: 'Office',
      salaryStructureId: salaryStructure.id,
      annualCTC: 0, // placeholder — HR to update
      companyId,
      role: 'EMPLOYEE',
      // JSON fields — placeholders for HR to fill
      address: JSON.stringify({
        street: '',
        city: '',
        state: '',
        country: '',
        zipCode: '',
      }),
      emergencyContact: JSON.stringify({
        name: '',
        relationship: '',
        phone: '',
      }),
      bankDetails: JSON.stringify({
        bankName: '',
        accountNumber: '',
        ifscCode: '',
      }),
      documents: JSON.stringify([]),
    },
    select: { id: true, employeeCode: true },
  });

  console.log(
    `[hrms-sync] Created employee ${employee.employeeCode} (${email}) ` +
    `for ATS org ${atsOrganizationId} → HRMS company ${companyId}` +
    (jobTitle ? ` | Job: ${jobTitle}` : ''),
  );

  return NextResponse.json(
    { employeeId: employee.id, employeeCode: employee.employeeCode, created: true },
    { status: 201 },
  );
}
