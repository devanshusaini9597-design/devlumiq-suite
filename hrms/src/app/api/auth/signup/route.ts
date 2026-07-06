import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getRateLimitKey } from '@/lib/rate-limit';
import { validatePassword } from '@/lib/password-validator';

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export async function POST(request: Request) {
  try {
    // Phase B5: Rate limit signup attempts per IP
    const rateLimit = await checkRateLimit(getRateLimitKey(request, 'signup'));
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many signup attempts. Please try again later.', retryAfter: rateLimit.retryAfter },
        { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfter) } }
      );
    }

    const { companyName, name, email, password } = await request.json();

    if (!companyName?.trim() || !name?.trim() || !email?.trim() || !password?.trim()) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }
    const pwErr = validatePassword(password);
    if (pwErr) {
      return NextResponse.json({ error: pwErr }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const timestamp = Date.now();
    const companySlug = `${slugify(companyName.trim())}-${timestamp}`;

    // Check for duplicate email in the SAME company context (for signup, we allow same email across companies)
    // But warn if there's an exact match with same company (shouldn't happen for new company)

    const passwordHash = await bcrypt.hash(password, 10);

    // Phase D1/D3: Create company with default data
    const company = await prisma.company.create({
      data: {
        name: companyName.trim(),
        slug: companySlug,
      },
    });

    const companyId = company.id;

    // Phase D3: Seed sensible defaults

    // 1. Create default Department
    const department = await prisma.department.create({
      data: {
        name: 'General',
        code: 'DEPT001',
        description: 'Default department for new employees',
        costCenter: 'CC-001',
        location: 'HQ',
        companyId,
      },
    });

    // 2. Create default Designation
    const designation = await prisma.designation.create({
      data: {
        title: 'Employee',
        code: 'DES001',
        level: 1,
        departmentId: department.id,
        companyId,
      },
    });

    // 3. Create default Salary Structure
    const salaryStructure = await prisma.salaryStructure.create({
      data: {
        name: 'Standard',
        code: 'STD001',
        components: JSON.stringify([
          {
            id: '1', name: 'Basic', code: 'BASIC', type: 'EARNING', category: 'BASIC',
            calculationType: 'PERCENTAGE', calculationValue: 50, taxable: true,
            pfApplicable: true, esiApplicable: true, showOnPayslip: true, sequence: 1,
          },
          {
            id: '2', name: 'HRA', code: 'HRA', type: 'EARNING', category: 'HRA',
            calculationType: 'PERCENTAGE', calculationValue: 30, taxable: true,
            pfApplicable: false, esiApplicable: false, showOnPayslip: true, sequence: 2,
          },
          {
            id: '3', name: 'Allowance', code: 'ALLOW', type: 'EARNING', category: 'ALLOWANCE',
            calculationType: 'PERCENTAGE', calculationValue: 20, taxable: true,
            pfApplicable: false, esiApplicable: false, showOnPayslip: true, sequence: 3,
          },
        ]),
        effectiveFrom: new Date(),
        active: true,
        companyId,
      },
    });

    // 4. Create default Leave Types
    await prisma.leaveType.createMany({
      data: [
        {
          name: 'Casual Leave', code: 'CL', annualQuota: 12, carryForward: false,
          encashable: false, probationPeriod: 0, employmentTypes: JSON.stringify(['FULL_TIME']),
          requiresApproval: true, approverLevels: 1, paid: true, color: '#3b82f6', active: true, companyId,
        },
        {
          name: 'Sick Leave', code: 'SL', annualQuota: 12, carryForward: true, maxCarryForward: 6,
          encashable: false, probationPeriod: 0, employmentTypes: JSON.stringify(['FULL_TIME']),
          requiresApproval: true, approverLevels: 1, paid: true, color: '#ef4444', active: true, companyId,
        },
        {
          name: 'Earned Leave', code: 'EL', annualQuota: 18, carryForward: true, maxCarryForward: 36,
          encashable: true, probationPeriod: 3, employmentTypes: JSON.stringify(['FULL_TIME']),
          requiresApproval: true, approverLevels: 1, paid: true, color: '#10b981', active: true, companyId,
        },
      ],
    });

    // 5. Create default Shift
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

    // 6. Create Company Settings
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

    // Create AuthUser (company founder gets HR_ADMIN role, not SUPER_ADMIN)
    // SUPER_ADMIN is reserved for platform operators who manage ALL tenants
    const user = await prisma.authUser.create({
      data: {
        companyId,
        email: normalizedEmail,
        passwordHash,
        name: name.trim(),
        role: 'HR_ADMIN',
      },
    });

    // Phase E2: Create Employee record for founder and link to AuthUser
    const employeeCount = await prisma.employee.count({ where: { companyId } });
    const employeeCode = `EMP${new Date().getFullYear()}${String(employeeCount + 1).padStart(4, '0')}`;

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
        address: JSON.stringify({ street: '', city: '', state: '', postalCode: '', country: '' }),
        emergencyContact: JSON.stringify({ name: '', relationship: '', phone: '', email: '' }),
        bankDetails: JSON.stringify({ accountNumber: '', bankName: '', ifscCode: '', branch: '' }),
        documents: JSON.stringify([]),
        role: 'HR_ADMIN',
        userId: user.id, // Link to AuthUser
        companyId,
      },
    });

    // Create leave balances for founder
    const leaveTypes = await prisma.leaveType.findMany({ where: { companyId } });
    const currentYear = new Date().getFullYear();
    await prisma.leaveBalance.createMany({
      data: leaveTypes.map((lt: { id: string; annualQuota: number }) => ({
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

    // Phase B1: Sign session cookie with SESSION_SECRET
    const sessionSecret = process.env.SESSION_SECRET || 'dev-secret-change-in-production';
    const crypto = await import('crypto');
    const sessionData = `${user.id}|${user.role}`;
    const signature = crypto.createHmac('sha256', sessionSecret).update(sessionData).digest('hex').slice(0, 16);
    const sessionValue = encodeURIComponent(`${sessionData}|${signature}`);

    const response = NextResponse.json({
      id: user.id, email: user.email, name: user.name, role: user.role,
      companyId: company.id, companyName: company.name, companySlug: company.slug,
      employeeId: employee.id,
    });
    response.cookies.set('hrms_session', sessionValue, {
      httpOnly: true,
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });
    return response;
  } catch (err) {
    console.error('[auth/signup]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
