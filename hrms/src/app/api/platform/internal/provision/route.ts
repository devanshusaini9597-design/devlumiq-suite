/**
 * POST /api/platform/internal/provision — HRMS tenant provisioning (platform hub only)
 * DELETE — rollback failed bundle registration
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { isPlatformServiceRequest } from '@/lib/platform-internal';

function authorized(request: NextRequest): boolean {
  return isPlatformServiceRequest(request);
}

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { companyName, email, password, name, atsOrgId, plan } = await request.json();
    if (!companyName?.trim() || !email?.trim() || !password || !name?.trim()) {
      return NextResponse.json({ error: 'companyName, email, password, and name are required' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await prisma.authUser.findFirst({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json(
        {
          error:
            'This work email is already registered in HRMS. Sign in with that account, or use a different work email to create a new workspace. Organization names may be reused; emails must be unique.',
          code: 'EMAIL_EXISTS',
        },
        { status: 409 },
      );
    }

    const companySlug = `${slugify(companyName.trim())}-${Date.now()}`;
    const passwordHash = await bcrypt.hash(password, 10);

    const {
      defaultBillingModeForNewTenant,
      UNLIMITED_TENANT_LIMITS,
      normalizePlan,
      planSeats,
      planMaxHrAdmins,
      planMaxStorageMb,
    } = await import('@/lib/plans');

    const selectedPlan = normalizePlan(plan);
    const billingMode = defaultBillingModeForNewTenant();
    const unlimited = billingMode === 'SELF_HOSTED';

    // SELF_HOSTED → unlimited entitlements (single-buyer/grandfathered installs).
    // SAAS → apply the plan chosen at signup and enforce its limits.
    const company = await prisma.company.create({
      data: {
        name: companyName.trim(),
        slug: companySlug,
        atsOrgId: atsOrgId || null,
        billingMode,
        plan: unlimited ? UNLIMITED_TENANT_LIMITS.plan : selectedPlan,
        maxEmployees: unlimited ? UNLIMITED_TENANT_LIMITS.maxEmployees : planSeats(selectedPlan),
        maxHrAdmins: unlimited ? UNLIMITED_TENANT_LIMITS.maxHrAdmins : planMaxHrAdmins(selectedPlan),
        maxStorageMb: unlimited ? UNLIMITED_TENANT_LIMITS.maxStorageMb : planMaxStorageMb(selectedPlan),
        subscriptionStatus: 'ACTIVE',
      },
    });

    // Mirror the selected plan into a Stripe-less HRMSSubscription record so the
    // billing UI and plan gates report the correct tier from day one.
    if (!unlimited) {
      await prisma.hRMSSubscription.create({
        data: {
          companyId: company.id,
          plan: selectedPlan as any,
          status: 'ACTIVE',
          seats: planSeats(selectedPlan),
        },
      }).catch(() => {});
    }

    const companyId = company.id;

    const department = await prisma.department.create({
      data: {
        name: 'General',
        code: 'DEPT001',
        description: 'Default department',
        costCenter: 'CC-001',
        location: 'HQ',
        companyId,
      },
    });

    const designation = await prisma.designation.create({
      data: {
        title: 'Employee',
        code: 'DES001',
        level: 1,
        departmentId: department.id,
        companyId,
      },
    });

    const salaryStructure = await prisma.salaryStructure.create({
      data: {
        name: 'Standard',
        code: 'STD001',
        components: JSON.stringify([
          { id: '1', name: 'Basic', code: 'BASIC', type: 'EARNING', category: 'BASIC', calculationType: 'PERCENTAGE', calculationValue: 50, taxable: true, pfApplicable: true, esiApplicable: true, showOnPayslip: true, sequence: 1 },
          { id: '2', name: 'HRA', code: 'HRA', type: 'EARNING', category: 'HRA', calculationType: 'PERCENTAGE', calculationValue: 30, taxable: true, pfApplicable: false, esiApplicable: false, showOnPayslip: true, sequence: 2 },
        ]),
        effectiveFrom: new Date(),
        active: true,
        companyId,
      },
    });

    await prisma.leaveType.createMany({
      data: [
        { name: 'Casual Leave', code: 'CL', annualQuota: 12, carryForward: false, encashable: false, probationPeriod: 0, employmentTypes: JSON.stringify(['FULL_TIME']), requiresApproval: true, approverLevels: 1, paid: true, color: '#3b82f6', active: true, companyId },
        { name: 'Sick Leave', code: 'SL', annualQuota: 12, carryForward: true, maxCarryForward: 6, encashable: false, probationPeriod: 0, employmentTypes: JSON.stringify(['FULL_TIME']), requiresApproval: true, approverLevels: 1, paid: true, color: '#ef4444', active: true, companyId },
      ],
    });

    const shift = await prisma.shift.create({
      data: {
        name: 'Standard Shift',
        startTime: '09:00',
        endTime: '18:00',
        gracePeriod: 15,
        breakDuration: 60,
        isNightShift: false,
        workingDays: JSON.stringify([1, 2, 3, 4, 5]),
        companyId,
      },
    });

    await prisma.companySettings.create({
      data: {
        companyName: companyName.trim(),
        legalName: companyName.trim(),
        address: JSON.stringify({ street: '', city: '', state: '', country: 'North Macedonia', zipCode: '' }),
        phone: '',
        email: normalizedEmail,
        website: '',
        primaryColor: '#6366f1',
        workStartTime: '09:00',
        workEndTime: '18:00',
        workingDays: JSON.stringify([1, 2, 3, 4, 5]),
        weekStartDay: 1,
        probationPeriod: 3,
        noticePeriod: 30,
        payrollDay: 1,
        payrollCycle: 'MONTHLY',
        currency: 'MKD',
        leaveYearStart: '01-01',
        updatedBy: 'system',
        companyId,
      },
    });

    const user = await prisma.authUser.create({
      data: {
        companyId,
        email: normalizedEmail,
        passwordHash,
        name: name.trim(),
        role: 'OWNER',
      },
    });

    const employeeCode = `EMP${new Date().getFullYear()}0001`;
    const employee = await prisma.employee.create({
      data: {
        employeeCode,
        firstName: name.trim().split(' ')[0] || name.trim(),
        lastName: name.trim().split(' ').slice(1).join(' ') || 'User',
        email: normalizedEmail,
        phone: '',
        dateOfBirth: new Date(1990, 0, 1),
        gender: 'PREFER_NOT_TO_SAY',
        departmentId: department.id,
        designationId: designation.id,
        employmentType: 'FULL_TIME',
        employmentStatus: 'ACTIVE',
        dateOfJoining: new Date(),
        workLocation: 'HQ',
        shiftId: shift.id,
        salaryStructureId: salaryStructure.id,
        annualCTC: 0,
        address: JSON.stringify({ street: '', city: '', state: '', postalCode: '', country: 'North Macedonia' }),
        emergencyContact: JSON.stringify({ name: '', relationship: '', phone: '', email: '' }),
        bankDetails: JSON.stringify({ accountNumber: '', bankName: '', ifscCode: '', branch: '' }),
        documents: JSON.stringify([]),
        role: 'OWNER',
        userId: user.id,
        companyId,
      },
    });

    const leaveTypes = await prisma.leaveType.findMany({ where: { companyId } });
    const currentYear = new Date().getFullYear();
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

    return NextResponse.json({
      companyId: company.id,
      userId: user.id,
      employeeId: employee.id,
      slug: company.slug,
    });
  } catch (e) {
    console.error('[platform/provision HRMS]', e);
    const prismaCode = e && typeof e === 'object' && 'code' in e ? (e as { code?: string }).code : undefined;
    if (prismaCode === 'P2002') {
      return NextResponse.json(
        {
          error:
            'This work email is already in use in HRMS. Use a different work email to create the workspace.',
          code: 'EMAIL_EXISTS',
        },
        { status: 409 },
      );
    }
    const detail =
      e instanceof Error
        ? e.message
        : typeof e === 'object' && e && 'message' in e
          ? String((e as { message?: string }).message || '')
          : '';
    if (/does not exist in the current database/i.test(detail)) {
      return NextResponse.json(
        {
          error:
            'HRMS database schema is out of date on this install. Ask your platform operator to update the HRMS database (run prisma db push against the HRMS production DATABASE_URL), then try creating the workspace again.',
          code: 'HRMS_SCHEMA_DRIFT',
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      {
        error: detail
          ? `HRMS workspace setup failed: ${detail.slice(0, 240)}`
          : 'We could not create the HRMS workspace right now. Please try again in a moment. If this continues, contact your platform operator.',
        code: 'HRMS_PROVISION_FAILED',
        ...(prismaCode ? { debugCode: String(prismaCode) } : {}),
      },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { companyId } = await request.json();
    if (!companyId) return NextResponse.json({ error: 'companyId required' }, { status: 400 });

    await prisma.authUser.deleteMany({ where: { companyId } });
    await prisma.employee.deleteMany({ where: { companyId } });
    await prisma.company.delete({ where: { id: companyId } }).catch(() => {});

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[platform/provision HRMS DELETE]', e);
    return NextResponse.json({ error: 'Rollback failed' }, { status: 500 });
  }
}
