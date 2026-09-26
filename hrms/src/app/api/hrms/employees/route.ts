import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { requireAuth } from "@/lib/server-auth";
import bcrypt from "bcryptjs";
import { generateEmployeeInvitationEmail } from "@/lib/email";
import { enqueueEmail } from "@/lib/enqueue-email";
import { PRODUCT_NAME } from "@/lib/product";
import crypto from "crypto";
import { assertApiQuotaAvailable, meterApiCall } from "@/lib/usage-meter";

// GET /api/hrms/employees - Get all employees with filtering
export async function GET(request: Request) {
  try {
    // ✅ PHASE A1: Use server-auth to resolve identity, not query params
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { companyId, role } = auth;
    const quota = await assertApiQuotaAvailable(companyId);
    if (!quota.ok) {
      return NextResponse.json(
        { error: quota.error, limit: quota.limit, used: quota.used },
        { status: quota.status },
      );
    }
    void meterApiCall(companyId);
    const { searchParams } = new URL(request.url);

    // Pagination
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    // Filters
    const search = searchParams.get("search") || "";
    const departmentId = searchParams.get("departmentId") || "";
    const designationId = searchParams.get("designationId") || "";
    const status = searchParams.get("status") || "";
    const employmentType = searchParams.get("employmentType") || "";
    const managerId = searchParams.get("managerId") || "";

    // Build where clause - MANDATORY companyId filter
    const where: Prisma.EmployeeWhereInput = {
      companyId, // ✅ MANDATORY tenant filter
    };

    // Role-based filtering (additional filters, not replacement)
    let managerEmployeeId: string | null = null;

    if (role === "EMPLOYEE") {
      // Employees can only see limited info of active employees
      where.employmentStatus = "ACTIVE";
    } else if (role === "MANAGER") {
      // Phase B4: Resolve authUser.id → employee.id for manager filter
      // Do NOT trust currentUserId query param — look up the actual employee record
      const selfEmployee = await prisma.employee.findFirst({
        where: { userId: auth.authUser.id, companyId },
        select: { id: true },
      });
      if (selfEmployee) {
        managerEmployeeId = selfEmployee.id;
      }
      // Managers can see their own direct reports AND other active employees
      if (managerEmployeeId) {
        where.OR = [
          { managerId: managerEmployeeId },
          { employmentStatus: "ACTIVE" },
        ];
      }
    }
    // HR roles can see all employees in their company

    // Search filter
    // NOTE: contains-only matching here is intentional for cross-DB
    // portability — see ciFilter() in lib/db-helpers.ts for the pattern
    // used elsewhere when case-insensitivity must be explicit on Postgres.
    if (search) {
      // Merge search OR with existing role-based OR (if any)
      const searchOr = [
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { email: { contains: search } },
        { employeeCode: { contains: search } },
        { phone: { contains: search } },
      ];
      if (Array.isArray(where.OR)) {
        where.AND = [
          { OR: where.OR },
          { OR: searchOr },
        ];
        delete where.OR;
      } else {
        where.OR = searchOr;
      }
    }

    // Department filter
    if (departmentId) {
      where.departmentId = departmentId;
    }

    // Designation filter
    if (designationId) {
      where.designationId = designationId;
    }

    // Status filter
    if (status) {
      where.employmentStatus = status;
    }

    // Employment type filter
    if (employmentType) {
      where.employmentType = employmentType;
    }

    // Manager filter
    if (managerId) {
      where.managerId = managerId;
    }

    // Date-of-joining filter (used for "new joiners" KPI)
    const joinedAfter = searchParams.get("joinedAfter");
    if (joinedAfter) {
      const since = new Date(joinedAfter);
      if (!Number.isNaN(since.getTime())) {
        where.dateOfJoining = { gte: since };
      }
    }

    // Get total count
    const total = await prisma.employee.count({ where });

    // Select fields based on role
    const selectFields: Prisma.EmployeeSelect = {
      id: true,
      employeeCode: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      dateOfBirth: role !== "EMPLOYEE",
      gender: true,
      departmentId: true,
      designationId: true,
      managerId: true,
      employmentType: true,
      employmentStatus: true,
      dateOfJoining: true,
      probationEndDate: role !== "EMPLOYEE",
      confirmationDate: role !== "EMPLOYEE",
      terminationDate: role !== "EMPLOYEE",
      workLocation: true,
      shiftId: true,
      salaryStructureId: ["SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN"].includes(
        role,
      ),
      annualCTC: ["SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN"].includes(role),
      address: ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role),
      emergencyContact: ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(
        role,
      ),
      bankDetails: ["SUPER_ADMIN", "HR_ADMIN", "PAYROLL_ADMIN"].includes(role),
      documents: ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"].includes(role),
      role: ["SUPER_ADMIN", "HR_ADMIN"].includes(role),
      userId: true,
      createdAt: true,
      updatedAt: true,
      department: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
      designation: {
        select: {
          id: true,
          title: true,
          code: true,
          level: true,
        },
      },
      manager: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          employeeCode: true,
        },
      },
      shift: {
        select: {
          id: true,
          name: true,
          startTime: true,
          endTime: true,
        },
      },
    };

    // Get employees
    const employees = await prisma.employee.findMany({
      where,
      select: selectFields,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    });

    const smtpConfigured = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

    return NextResponse.json({
      data: employees,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      role,
      smtpConfigured,
    });
  } catch (error) {
    console.error("Employees API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch employees" },
      { status: 500 },
    );
  }
}

// POST /api/hrms/employees - Create new employee
export async function POST(request: Request) {
  try {
    // ✅ PHASE A1: Use server-auth to resolve identity
    const auth = await requireAuth(request, ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"]);
    if (!auth) {
      return NextResponse.json(
        { error: "Insufficient permissions to create employee" },
        { status: 403 },
      );
    }

    const { companyId, role } = auth;
    const quota = await assertApiQuotaAvailable(companyId);
    if (!quota.ok) {
      return NextResponse.json(
        { error: quota.error, limit: quota.limit, used: quota.used },
        { status: quota.status },
      );
    }
    void meterApiCall(companyId);
    const body = await request.json();

    // Validate required fields
    const requiredFields = [
      "firstName",
      "lastName",
      "email",
      "phone",
      "dateOfBirth",
      "gender",
      "departmentId",
      "designationId",
      "employmentType",
      "employmentStatus",
      "dateOfJoining",
      "workLocation",
      "salaryStructureId",
      "annualCTC",
    ];

    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 },
        );
      }
    }

    // ── CROSS-TENANT VALIDATION: Verify all references belong to this company ────
    const [dept, desg, salStruct] = await Promise.all([
      prisma.department.findFirst({
        where: { id: body.departmentId, companyId },
        select: { id: true },
      }),
      prisma.designation.findFirst({
        where: { id: body.designationId, companyId },
        select: { id: true },
      }),
      prisma.salaryStructure.findFirst({
        where: { id: body.salaryStructureId, companyId },
        select: { id: true },
      }),
    ]);

    if (!dept) {
      return NextResponse.json(
        { error: "Invalid department for this company" },
        { status: 400 },
      );
    }
    if (!desg) {
      return NextResponse.json(
        { error: "Invalid designation for this company" },
        { status: 400 },
      );
    }
    if (!salStruct) {
      return NextResponse.json(
        { error: "Invalid salary structure for this company" },
        { status: 400 },
      );
    }

    // Validate manager belongs to same company if provided
    if (body.managerId) {
      const manager = await prisma.employee.findFirst({
        where: { id: body.managerId, companyId },
        select: { id: true },
      });
      if (!manager) {
        return NextResponse.json(
          { error: "Invalid manager for this company" },
          { status: 400 },
        );
      }
    }

    // Validate shift belongs to same company if provided
    if (body.shiftId) {
      const shift = await prisma.shift.findFirst({
        where: { id: body.shiftId, companyId },
        select: { id: true },
      });
      if (!shift) {
        return NextResponse.json(
          { error: "Invalid shift for this company" },
          { status: 400 },
        );
      }
    }

    // Generate employee code if not provided
    let employeeCode = body.employeeCode;
    if (!employeeCode) {
      const currentYear = new Date().getFullYear();
      // ✅ Count only this company's employees for code generation
      const count = await prisma.employee.count({ where: { companyId } });
      employeeCode = `EMP${currentYear}${String(count + 1).padStart(4, "0")}`;
    }

    // ✅ PHASE F5: Enforce maxEmployees limit (SAAS only — SELF_HOSTED never blocked)
    const company = await prisma.company.findUnique({
      where: { id: companyId },
      select: { maxEmployees: true, subscriptionStatus: true, billingMode: true },
    });
    const isSaas = (company?.billingMode ?? 'SELF_HOSTED').toUpperCase() === 'SAAS';
    if (isSaas && company && company.maxEmployees > 0) {
      const currentCount = await prisma.employee.count({
        where: { companyId, employmentStatus: { not: "TERMINATED" } },
      });
      if (currentCount >= company.maxEmployees) {
        return NextResponse.json(
          {
            error: `Employee limit reached (${company.maxEmployees}). Please upgrade your plan to add more employees.`,
            code: "EMPLOYEE_LIMIT_REACHED",
            maxEmployees: company.maxEmployees,
            currentCount,
          },
          { status: 403 },
        );
      }
    }

    // ✅ PHASE C: Check email/code with company scope (compound uniqueness)
    const existingEmployee = await prisma.employee.findFirst({
      where: {
        companyId, // ✅ MANDATORY: Only check within this company
        OR: [{ email: body.email }, { employeeCode }],
      },
    });

    if (existingEmployee) {
      return NextResponse.json(
        {
          error:
            existingEmployee.email === body.email
              ? "Email already exists in your company"
              : "Employee code already exists in your company",
        },
        { status: 409 },
      );
    }

    // Prepare employee data
    const employeeData: Prisma.EmployeeCreateInput = {
      employeeCode,
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email,
      phone: body.phone,
      dateOfBirth: new Date(body.dateOfBirth),
      gender: body.gender,
      department: {
        connect: { id: body.departmentId },
      },
      designation: {
        connect: { id: body.designationId },
      },
      employmentType: body.employmentType,
      employmentStatus: body.employmentStatus || "PROBATION",
      dateOfJoining: new Date(body.dateOfJoining),
      workLocation: body.workLocation,
      salaryStructure: {
        connect: { id: body.salaryStructureId },
      },
      annualCTC: parseFloat(body.annualCTC),
      role: body.role || "EMPLOYEE",
      company: {
        connect: { id: companyId }, // ✅ MANDATORY tenant connection
      },
      address: body.address
        ? JSON.stringify(body.address)
        : JSON.stringify({
            street: "",
            city: "",
            state: "",
            postalCode: "",
            country: "",
          }),
      emergencyContact: body.emergencyContact
        ? JSON.stringify(body.emergencyContact)
        : JSON.stringify({
            name: "",
            relationship: "",
            phone: "",
            email: "",
          }),
      bankDetails: body.bankDetails
        ? JSON.stringify(body.bankDetails)
        : JSON.stringify({
            accountNumber: "",
            bankName: "",
            ifscCode: "",
            branch: "",
          }),
      documents: body.documents
        ? JSON.stringify(body.documents)
        : JSON.stringify([]),
    };

    // Optional fields
    if (body.managerId) {
      employeeData.manager = {
        connect: { id: body.managerId },
      };
    }
    if (body.shiftId) {
      employeeData.shift = {
        connect: { id: body.shiftId },
      };
    }
    if (body.probationEndDate)
      employeeData.probationEndDate = new Date(body.probationEndDate);
    if (body.confirmationDate)
      employeeData.confirmationDate = new Date(body.confirmationDate);

    // Create employee
    const employee = await prisma.employee.create({
      data: employeeData,
      include: {
        department: true,
        designation: true,
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
          },
        },
        shift: true,
      },
    });

    // ── Invitation flow: create AuthUser + send set-password email ─────────
    let invitationResult: { email: string; tempPassword: string; setPasswordUrl: string; emailSent: boolean; expiresIn: string } | null = null;
    if (companyId) {
      // Generate temporary password
      const tempPassword = crypto.randomBytes(4).toString("hex"); // 8-char hex
      const passwordHash = await bcrypt.hash(tempPassword, 10);

      // Create AuthUser for login
      const authUser = await prisma.authUser.create({
        data: {
          email: body.email.toLowerCase().trim(),
          passwordHash,
          name: `${body.firstName.trim()} ${body.lastName.trim()}`,
          role: body.role || "EMPLOYEE",
          companyId,
        },
      });

      // ✅ E2: Link employee to their AuthUser account
      await prisma.employee.update({
        where: { id: employee.id },
        data: { userId: authUser.id },
      });

      // Create invitation token (reuses PasswordResetToken model)
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

      await prisma.passwordResetToken.create({
        data: {
          email: body.email.toLowerCase().trim(),
          token,
          expiresAt,
          companyId, // ✅ MANDATORY tenant field
        },
      });

      // Send invitation email
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const setPasswordUrl = `${appUrl}/set-password?token=${token}`;
      const company = await prisma.company.findUnique({
        where: { id: companyId },
        select: { name: true },
      });

      const emailPayload = generateEmployeeInvitationEmail(
        `${body.firstName.trim()} ${body.lastName.trim()}`,
        company?.name || PRODUCT_NAME,
        setPasswordUrl,
        tempPassword,
      );

      const smtpConfigured = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
      let emailSent = false;
      if (smtpConfigured) {
        emailSent = await enqueueEmail({
          to: body.email.toLowerCase().trim(),
          subject: emailPayload.subject,
          html: emailPayload.html,
          text: emailPayload.text,
          companyId,
        });
      }

      // Store invitation details on the response object for the frontend
      invitationResult = {
        email: body.email.toLowerCase().trim(),
        tempPassword,
        setPasswordUrl,
        emailSent,
        expiresIn: "7 days",
      };
    }

    // Create initial leave balances
    const leaveTypes = await prisma.leaveType.findMany({
      where: { active: true, companyId }, // ✅ Filter to this company's leave types
    });

    const currentYear = new Date().getFullYear();
    const leaveBalances = leaveTypes.map((leaveType) => ({
      employeeId: employee.id,
      leaveTypeId: leaveType.id,
      year: currentYear,
      totalQuota: leaveType.annualQuota,
      used: 0,
      pending: 0,
      available: leaveType.annualQuota,
      carriedForward: 0,
      encashed: 0,
      companyId, // ✅ MANDATORY tenant field
    }));

    await prisma.leaveBalance.createMany({
      data: leaveBalances,
    });

    return NextResponse.json(
      {
        message: "Employee created successfully",
        data: employee,
        invitation: invitationResult,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create Employee API Error:", error);
    return NextResponse.json(
      { error: "Failed to create employee" },
      { status: 500 },
    );
  }
}
