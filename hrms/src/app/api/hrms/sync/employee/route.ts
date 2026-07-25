/**
 * POST /api/hrms/sync/employee
 *
 * Internal endpoint called by the ATS when a candidate is moved to HIRED.
 * Creates a draft employee (with company defaults for dept/designation/salary),
 * then auto-creates a standard onboarding checklist.
 *
 * Authentication: shared secret via `x-sync-secret` header.
 * Mapping: atsOrganizationId → HRMS companyId via Company.atsOrgId.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

const DEFAULT_ONBOARDING_CHECKLIST = [
  { id: '1', category: 'DOCUMENTS', title: 'Submit ID proof & address proof', status: 'PENDING', assignedTo: 'Joiner', attachmentRequired: true },
  { id: '2', category: 'DOCUMENTS', title: 'Sign offer letter & NDA', status: 'PENDING', assignedTo: 'Joiner', attachmentRequired: true },
  { id: '3', category: 'IT_SETUP', title: 'Laptop & accessories provisioning', status: 'PENDING', assignedTo: 'IT Team' },
  { id: '4', category: 'IT_SETUP', title: 'Email, Slack & SSO setup', status: 'PENDING', assignedTo: 'IT Team' },
  { id: '5', category: 'HR_FORMALITIES', title: 'Bank & PF nomination forms', status: 'PENDING', assignedTo: 'HR', attachmentRequired: true },
  { id: '6', category: 'HR_FORMALITIES', title: 'Insurance enrollment', status: 'PENDING', assignedTo: 'HR' },
  { id: '7', category: 'TRAINING', title: 'Attend HR orientation', status: 'PENDING', assignedTo: 'Joiner' },
  { id: '8', category: 'TRAINING', title: 'Complete mandatory compliance modules', status: 'PENDING', assignedTo: 'Joiner' },
  { id: '9', category: 'INTRODUCTION', title: 'Meet buddy & manager 1:1', status: 'PENDING', assignedTo: 'Manager' },
  { id: '10', category: 'INTRODUCTION', title: 'Team intro & first project briefing', status: 'PENDING', assignedTo: 'Manager' },
];

async function ensureCompanyDefaults(companyId: string) {
  let dept = await prisma.department.findFirst({
    where: { companyId },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });
  if (!dept) {
    dept = await prisma.department.create({
      data: {
        name: 'General',
        code: 'DEPT001',
        description: 'Auto-created for ATS hire sync',
        costCenter: 'CC-001',
        location: 'HQ',
        companyId,
      },
      select: { id: true },
    });
  }

  let desg = await prisma.designation.findFirst({
    where: { companyId },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });
  if (!desg) {
    desg = await prisma.designation.create({
      data: {
        title: 'Employee',
        code: 'DES001',
        level: 1,
        departmentId: dept.id,
        description: 'Auto-created for ATS hire sync',
        companyId,
      },
      select: { id: true },
    });
  }

  let salaryStructure = await prisma.salaryStructure.findFirst({
    where: { companyId },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });
  if (!salaryStructure) {
    salaryStructure = await prisma.salaryStructure.create({
      data: {
        name: 'Standard',
        code: 'STD001',
        description: 'Auto-created for ATS hire sync',
        components: JSON.stringify([
          { id: '1', name: 'Basic', code: 'BASIC', type: 'EARNING', category: 'BASIC', calculationType: 'PERCENTAGE', calculationValue: 50, taxable: true, pfApplicable: true, esiApplicable: true, showOnPayslip: true, sequence: 1 },
          { id: '2', name: 'HRA', code: 'HRA', type: 'EARNING', category: 'HRA', calculationType: 'PERCENTAGE', calculationValue: 30, taxable: true, pfApplicable: false, esiApplicable: false, showOnPayslip: true, sequence: 2 },
        ]),
        effectiveFrom: new Date(),
        active: true,
        companyId,
      },
      select: { id: true },
    });
  }

  return { dept, desg, salaryStructure };
}

async function resolveDesignationId(
  companyId: string,
  departmentId: string,
  fallbackId: string,
  jobTitle?: string,
): Promise<string> {
  if (!jobTitle?.trim()) return fallbackId;
  const title = jobTitle.trim();
  const titleLower = title.toLowerCase();

  // Portable match (no Prisma `mode: insensitive` — MySQL/SQLite differ)
  const designations = await prisma.designation.findMany({
    where: { companyId },
    select: { id: true, title: true },
    take: 200,
  });
  const exact = designations.find((d) => d.title.toLowerCase() === titleLower);
  if (exact) return exact.id;
  const partial = designations.find(
    (d) =>
      d.title.toLowerCase().includes(titleLower) ||
      titleLower.includes(d.title.toLowerCase()),
  );
  if (partial) return partial.id;

  // Soft-create a designation from the hired job title (unique code per company)
  const baseCode = `ATS_${title.replace(/[^a-zA-Z0-9]+/g, '_').toUpperCase().slice(0, 24) || 'ROLE'}`;
  let code = baseCode;
  for (let i = 0; i < 5; i++) {
    try {
      const created = await prisma.designation.create({
        data: {
          title: title.slice(0, 80),
          code,
          level: 1,
          departmentId,
          description: 'Created from ATS hire job title',
          companyId,
        },
        select: { id: true },
      });
      return created.id;
    } catch {
      code = `${baseCode}_${i + 1}`;
    }
  }
  return fallbackId;
}

async function ensureOnboarding(opts: {
  employeeId: string;
  companyId: string;
  joiningDate: Date;
  jobTitle?: string;
  skillsTags?: string[];
}): Promise<string | null> {
  const existing = await prisma.onboarding.findFirst({
    where: { employeeId: opts.employeeId, companyId: opts.companyId },
    select: { id: true },
  });
  if (existing) return existing.id;

  const hrPartner =
    (await prisma.employee.findFirst({
      where: {
        companyId: opts.companyId,
        role: { in: ['HR_ADMIN', 'HR_MANAGER', 'SUPER_ADMIN'] },
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    })) ||
    (await prisma.employee.findFirst({
      where: { companyId: opts.companyId },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    }));

  // hrPartnerId is required — fall back to the new employee themselves if no HR user yet
  const hrPartnerId = hrPartner?.id ?? opts.employeeId;

  const target = new Date(opts.joiningDate);
  target.setDate(target.getDate() + 30);

  const noteParts = [
    'Auto-created from ATS hire sync.',
    opts.jobTitle ? `Hired for: ${opts.jobTitle}.` : null,
    opts.skillsTags?.length ? `Skills: ${opts.skillsTags.join(', ')}.` : null,
  ].filter(Boolean);

  const created = await prisma.onboarding.create({
    data: {
      employeeId: opts.employeeId,
      status: 'IN_PROGRESS',
      checklist: JSON.stringify(DEFAULT_ONBOARDING_CHECKLIST),
      startDate: opts.joiningDate,
      targetCompletionDate: target,
      hrPartnerId,
      buddyId: null,
      orientationScheduled: false,
      orientationCompleted: false,
      completedTasks: 0,
      totalTasks: DEFAULT_ONBOARDING_CHECKLIST.length,
      progressPercentage: 0,
      notes: noteParts.join(' '),
      companyId: opts.companyId,
    },
    select: { id: true },
  });

  return created.id;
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
    skillsTags?: string[];
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { firstName, lastName, email, phone, jobTitle, atsOrganizationId, joiningDate } = body;
  const skillsTags = Array.isArray(body.skillsTags)
    ? body.skillsTags.map((s) => String(s).trim()).filter(Boolean).slice(0, 40)
    : [];

  if (!firstName || !lastName || !email || !atsOrganizationId || !joiningDate) {
    return NextResponse.json(
      { error: 'Missing required fields: firstName, lastName, email, atsOrganizationId, joiningDate' },
      { status: 400 },
    );
  }

  // ── 3. Resolve HRMS company from ATS organizationId ─────────────────────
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
  const joinDate = new Date(joiningDate);

  // ── 4. Check for duplicate (same email in this company) ──────────────────
  const existing = await prisma.employee.findFirst({
    where: { email, companyId },
    select: { id: true, employeeCode: true },
  });

  if (existing) {
    // Idempotent — ensure onboarding exists, return existing employee
    const onboardingId = await ensureOnboarding({
      employeeId: existing.id,
      companyId,
      joiningDate: joinDate,
      jobTitle,
      skillsTags,
    });
    return NextResponse.json({
      employeeId: existing.id,
      employeeCode: existing.employeeCode,
      onboardingId,
      created: false,
    });
  }

  // ── 5. Resolve or auto-create company defaults (never 422) ───────────────
  const { dept, desg, salaryStructure } = await ensureCompanyDefaults(companyId);
  const designationId = await resolveDesignationId(companyId, dept.id, desg.id, jobTitle);

  // ── 6. Generate employee code ─────────────────────────────────────────────
  const count = await prisma.employee.count({ where: { companyId } });
  const employeeCode = `EMP${String(count + 1).padStart(4, '0')}`;

  // ── 7. Create draft employee ──────────────────────────────────────────────
  const skillDoc =
    skillsTags.length > 0
      ? [{ id: 'ats-skills', name: 'ATS skills', type: 'NOTE', url: '', tags: skillsTags, uploadedAt: new Date().toISOString() }]
      : [];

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
      designationId,
      employmentType: 'FULL_TIME',
      employmentStatus: 'PROBATION',
      dateOfJoining: joinDate,
      workLocation: 'Office',
      salaryStructureId: salaryStructure.id,
      annualCTC: 0, // placeholder — HR to update
      companyId,
      role: 'EMPLOYEE',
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
      documents: JSON.stringify(skillDoc),
    },
    select: { id: true, employeeCode: true },
  });

  // ── 8. Auto-create onboarding checklist ───────────────────────────────────
  const onboardingId = await ensureOnboarding({
    employeeId: employee.id,
    companyId,
    joiningDate: joinDate,
    jobTitle,
    skillsTags,
  });

  return NextResponse.json(
    {
      employeeId: employee.id,
      employeeCode: employee.employeeCode,
      onboardingId,
      created: true,
    },
    { status: 201 },
  );
}
