import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { computeEmployeePayslip } from "../src/lib/payroll-engine";
import { getProfile } from "../src/lib/payroll-compliance";

const prisma = new PrismaClient();

// Helper functions
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function randomElement<T>(array: T[]): T {
  return array[randomInt(0, array.length - 1)];
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function subDays(date: Date, days: number): Date {
  return addDays(date, -days);
}

function subMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() - months);
  return result;
}

// Sample data
const firstNames = [
  "Aarav",
  "Vivaan",
  "Aditya",
  "Vihaan",
  "Arjun",
  "Sai",
  "Arnav",
  "Ayaan",
  "Krishna",
  "Ishaan",
  "Aadhya",
  "Ananya",
  "Pari",
  "Anika",
  "Navya",
  "Diya",
  "Myra",
  "Sara",
  "Aarohi",
  "Prisha",
  "Rohan",
  "Kabir",
  "Lakshya",
  "Dhruv",
  "Yash",
  "Kartik",
  "Aryan",
  "Rudra",
  "Veer",
  "Krish",
  "Raj",
  "Amit",
  "Priya",
  "Neha",
  "Suresh",
  "Kavita",
  "Rahul",
  "Pooja",
  "Vikram",
  "Anjali",
  "Kiran",
  "Deepak",
  "Meera",
  "Sanjay",
  "Divya",
  "Manoj",
  "Swati",
  "Nikhil",
  "Shreya",
  "Ashok",
  "Nisha",
  "Ravi",
  "Sneha",
  "Arun",
  "Preeti",
  "Ramesh",
  "Rekha",
  "Kunal",
  "Ritika",
  "Sandeep",
  "Maya",
  "Akash",
  "Simran",
  "Vishal",
  "Tanvi",
  "Mohit",
  "Ishita",
  "Gaurav",
  "Pallavi",
  "Varun",
  "Kriti",
  "Sakshi",
  "Dev",
  "Aditi",
  "Neil",
  "Kanika",
  "Harsh",
  "Radhika",
  "Sameer",
  "Megha",
];

const lastNames = [
  "Sharma",
  "Verma",
  "Patel",
  "Kumar",
  "Singh",
  "Reddy",
  "Gupta",
  "Joshi",
  "Agarwal",
  "Nair",
  "Mehta",
  "Rao",
  "Iyer",
  "Desai",
  "Kulkarni",
  "Pandey",
  "Jain",
  "Shah",
  "Bansal",
  "Kapoor",
  "Malhotra",
  "Khanna",
  "Chopra",
  "Sethi",
  "Bhatia",
  "Arora",
  "Sinha",
  "Saxena",
  "Mishra",
  "Tiwari",
];

const cities = [
  "Mumbai",
  "Delhi",
  "Bangalore",
  "Hyderabad",
  "Chennai",
  "Pune",
  "Ahmedabad",
  "Kolkata",
];
const streets = [
  "MG Road",
  "Brigade Road",
  "Koramangala",
  "Indiranagar",
  "Whitefield",
  "HSR Layout",
];

export async function main() {
  console.log("🌱 Starting seed...");

  // Safety guard: refuse to wipe databases that contain real buyer data
  const DEMO_EMAILS_LIST = [
    "superadmin@demo.devlumiq.com",
    "hradmin@demo.devlumiq.com",
    "hrmanager@demo.devlumiq.com",
    "payroll@demo.devlumiq.com",
    "manager@demo.devlumiq.com",
    "employee@demo.devlumiq.com",
    "recruiter@demo.devlumiq.com",
    "hr@demo.devlumiq.com",
  ];
  const demoEmailSet = new Set(DEMO_EMAILS_LIST.map((e) => e.toLowerCase()));
  const existingUsers = await prisma.authUser.findMany({ select: { email: true } }).catch(() => []);
  const nonDemoUsers = existingUsers.filter((u) => !demoEmailSet.has(u.email.toLowerCase()));
  const nonDemoCompanies = await prisma.company.findMany({
    where: { NOT: { OR: [{ slug: "devlumiq-demo" }, { isDemo: true }] } },
    select: { slug: true },
  }).catch(() => []);

  if (nonDemoUsers.length > 0 || nonDemoCompanies.length > 0) {
    const lines = ['REFUSING TO SEED — Real data detected in database:'];
    if (nonDemoUsers.length > 0) lines.push(`• ${nonDemoUsers.length} non-demo user(s)`);
    if (nonDemoCompanies.length > 0) lines.push(`• ${nonDemoCompanies.length} non-demo company(ies): ${nonDemoCompanies.map((c) => c.slug).join(', ')}`);
    lines.push('No customer data was changed.');
    throw new Error(lines.join('\n'));
  }

  // Clear existing data
  console.log("🗑️  Clearing existing data...");

  await prisma.auditLog.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.authUser.deleteMany();
  await prisma.trainingEnrollment.deleteMany();
  await prisma.trainingProgram.deleteMany();
  await prisma.assetAssignment.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.document.deleteMany();
  await prisma.onboarding.deleteMany();
  await prisma.feedback360.deleteMany();
  await prisma.performanceGoal.deleteMany();
  await prisma.performanceReview.deleteMany();
  await prisma.taxRecord.deleteMany();
  await prisma.paySlip.deleteMany();
  await prisma.payrollRun.deleteMany();
  await prisma.leaveBalance.deleteMany();
  await prisma.leaveRequest.deleteMany();
  await prisma.leaveType.deleteMany();
  await prisma.holiday.deleteMany();
  await prisma.timesheet.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.shift.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.designation.deleteMany();
  await prisma.department.deleteMany();
  await prisma.salaryStructure.deleteMany();
  await prisma.companySettings.deleteMany();
  await prisma.company.deleteMany();

  // Create Default Demo Company
  console.log("🏢 Creating demo company...");
  const demoCompany = await prisma.company.create({
    data: {
      name: "Demo Company",
      slug: "devlumiq-demo",
      isDemo: true,
    },
  });
  const companyId = demoCompany.id;

  // Create Company Settings
  console.log("🏢 Creating company settings...");
  await prisma.companySettings.create({
    data: {
      companyName: "Demo Company",
      legalName: "Demo Company Private Limited",
      registrationNumber: "U72900KA2020PTC123456",
      taxId: "AABCD1234E",
      address: JSON.stringify({
        street: "123 Tech Park",
        city: "Skopje",
        state: "",
        country: "North Macedonia",
        zipCode: "1000",
      }),
      phone: "+389-2-1234567",
      email: "hr@demo.devlumiq.com",
      website: "https://devlumiq.com",
      primaryColor: "#6366f1",
      workStartTime: "09:00",
      workEndTime: "18:00",
      workingDays: JSON.stringify([1, 2, 3, 4, 5]),
      weekStartDay: 1,
      probationPeriod: 3,
      noticePeriod: 60,
      payrollDay: 1,
      payrollCycle: "MONTHLY",
      currency: "MKD",
      leaveYearStart: "01-01",
      pfRegistration: "KARBG12345000001234",
      esiRegistration: "12-34-567890-000-0001",
      updatedBy: "system",
      companyId,
    },
  });

  // Create Shifts
  console.log("⏰ Creating shifts...");
  const generalShift = await prisma.shift.create({
    data: {
      name: "General Shift",
      startTime: "09:00",
      endTime: "18:00",
      gracePeriod: 15,
      breakDuration: 60,
      isNightShift: false,
      workingDays: JSON.stringify([1, 2, 3, 4, 5]),
      companyId,
    },
  });

  const flexibleShift = await prisma.shift.create({
    data: {
      name: "Flexible Shift",
      startTime: "10:00",
      endTime: "19:00",
      gracePeriod: 30,
      breakDuration: 60,
      isNightShift: false,
      workingDays: JSON.stringify([1, 2, 3, 4, 5]),
      companyId,
    },
  });

  // Create Departments
  console.log("🏬 Creating departments...");
  const departments = await Promise.all([
    prisma.department.create({
      data: {
        name: "Engineering",
        code: "ENG",
        description: "Software development and engineering",
        costCenter: "CC-ENG-001",
        location: "Bangalore",
        companyId,
      },
    }),
    prisma.department.create({
      data: {
        name: "Product",
        code: "PRD",
        description: "Product management and strategy",
        costCenter: "CC-PRD-001",
        location: "Bangalore",
        companyId,
      },
    }),
    prisma.department.create({
      data: {
        name: "Design",
        code: "DES",
        description: "UX/UI design and research",
        costCenter: "CC-DES-001",
        location: "Bangalore",
        companyId,
      },
    }),
    prisma.department.create({
      data: {
        name: "Sales",
        code: "SAL",
        description: "Sales and business development",
        costCenter: "CC-SAL-001",
        location: "Mumbai",
        companyId,
      },
    }),
    prisma.department.create({
      data: {
        name: "Marketing",
        code: "MKT",
        description: "Marketing and brand management",
        costCenter: "CC-MKT-001",
        location: "Mumbai",
        companyId,
      },
    }),
    prisma.department.create({
      data: {
        name: "Human Resources",
        code: "HR",
        description: "HR and people operations",
        costCenter: "CC-HR-001",
        location: "Bangalore",
        companyId,
      },
    }),
    prisma.department.create({
      data: {
        name: "Finance",
        code: "FIN",
        description: "Finance and accounting",
        costCenter: "CC-FIN-001",
        location: "Bangalore",
        companyId,
      },
    }),
    prisma.department.create({
      data: {
        name: "Operations",
        code: "OPS",
        description: "Operations and administration",
        costCenter: "CC-OPS-001",
        location: "Bangalore",
        companyId,
      },
    }),
  ]);

  const [
    engineering,
    product,
    design,
    sales,
    marketing,
    hr,
    finance,
    operations,
  ] = departments;

  // Create Designations
  console.log("👔 Creating designations...");
  const designationData = [
    {
      title: "Software Engineer I",
      code: "ENG-SE1",
      level: 1,
      departmentId: engineering.id,
    },
    {
      title: "Software Engineer II",
      code: "ENG-SE2",
      level: 2,
      departmentId: engineering.id,
    },
    {
      title: "Senior Software Engineer",
      code: "ENG-SSE",
      level: 3,
      departmentId: engineering.id,
    },
    {
      title: "Staff Engineer",
      code: "ENG-STAFF",
      level: 4,
      departmentId: engineering.id,
    },
    {
      title: "Engineering Manager",
      code: "ENG-MGR",
      level: 5,
      departmentId: engineering.id,
    },
    {
      title: "Product Manager",
      code: "PRD-PM",
      level: 3,
      departmentId: product.id,
    },
    {
      title: "Senior Product Manager",
      code: "PRD-SPM",
      level: 4,
      departmentId: product.id,
    },
    {
      title: "UI/UX Designer",
      code: "DES-UIUX",
      level: 2,
      departmentId: design.id,
    },
    {
      title: "Senior Designer",
      code: "DES-SR",
      level: 3,
      departmentId: design.id,
    },
    {
      title: "Sales Representative",
      code: "SAL-REP",
      level: 1,
      departmentId: sales.id,
    },
    {
      title: "Account Executive",
      code: "SAL-AE",
      level: 2,
      departmentId: sales.id,
    },
    {
      title: "Sales Manager",
      code: "SAL-MGR",
      level: 4,
      departmentId: sales.id,
    },
    {
      title: "Marketing Associate",
      code: "MKT-ASSOC",
      level: 1,
      departmentId: marketing.id,
    },
    {
      title: "Marketing Manager",
      code: "MKT-MGR",
      level: 3,
      departmentId: marketing.id,
    },
    {
      title: "HR Coordinator",
      code: "HR-COORD",
      level: 1,
      departmentId: hr.id,
    },
    { title: "HR Manager", code: "HR-MGR", level: 3, departmentId: hr.id },
    {
      title: "Accountant",
      code: "FIN-ACC",
      level: 2,
      departmentId: finance.id,
    },
    {
      title: "Finance Manager",
      code: "FIN-MGR",
      level: 4,
      departmentId: finance.id,
    },
    {
      title: "Operations Coordinator",
      code: "OPS-COORD",
      level: 1,
      departmentId: operations.id,
    },
    {
      title: "Operations Manager",
      code: "OPS-MGR",
      level: 3,
      departmentId: operations.id,
    },
  ];

  const designations = await Promise.all(
    designationData.map((d) => prisma.designation.create({ data: { ...d, companyId } })),
  );

  // Create Salary Structures
  console.log("💰 Creating salary structures...");
  const salaryStructures = await Promise.all([
    prisma.salaryStructure.create({
      data: {
        name: "Level 1-2 - Entry",
        code: "SAL-L1",
        components: JSON.stringify([
          {
            id: "1",
            name: "Basic",
            code: "BASIC",
            type: "EARNING",
            category: "BASIC",
            calculationType: "PERCENTAGE",
            calculationValue: 50,
            taxable: true,
            pfApplicable: true,
            esiApplicable: true,
            showOnPayslip: true,
            sequence: 1,
          },
          {
            id: "2",
            name: "HRA",
            code: "HRA",
            type: "EARNING",
            category: "HRA",
            calculationType: "PERCENTAGE",
            calculationValue: 30,
            taxable: true,
            pfApplicable: false,
            esiApplicable: false,
            showOnPayslip: true,
            sequence: 2,
          },
          {
            id: "3",
            name: "Allowance",
            code: "ALLOW",
            type: "EARNING",
            category: "ALLOWANCE",
            calculationType: "PERCENTAGE",
            calculationValue: 20,
            taxable: true,
            pfApplicable: false,
            esiApplicable: false,
            showOnPayslip: true,
            sequence: 3,
          },
        ]),
        effectiveFrom: subMonths(new Date(), 12),
        active: true,
        companyId,
      },
    }),
    prisma.salaryStructure.create({
      data: {
        name: "Level 3-4 - Mid",
        code: "SAL-L2",
        components: JSON.stringify([
          {
            id: "1",
            name: "Basic",
            code: "BASIC",
            type: "EARNING",
            category: "BASIC",
            calculationType: "PERCENTAGE",
            calculationValue: 45,
            taxable: true,
            pfApplicable: true,
            esiApplicable: false,
            showOnPayslip: true,
            sequence: 1,
          },
          {
            id: "2",
            name: "HRA",
            code: "HRA",
            type: "EARNING",
            category: "HRA",
            calculationType: "PERCENTAGE",
            calculationValue: 35,
            taxable: true,
            pfApplicable: false,
            esiApplicable: false,
            showOnPayslip: true,
            sequence: 2,
          },
          {
            id: "3",
            name: "Allowance",
            code: "ALLOW",
            type: "EARNING",
            category: "ALLOWANCE",
            calculationType: "PERCENTAGE",
            calculationValue: 20,
            taxable: true,
            pfApplicable: false,
            esiApplicable: false,
            showOnPayslip: true,
            sequence: 3,
          },
        ]),
        effectiveFrom: subMonths(new Date(), 12),
        active: true,
        companyId,
      },
    }),
    prisma.salaryStructure.create({
      data: {
        name: "Level 5+ - Senior",
        code: "SAL-L3",
        components: JSON.stringify([
          {
            id: "1",
            name: "Basic",
            code: "BASIC",
            type: "EARNING",
            category: "BASIC",
            calculationType: "PERCENTAGE",
            calculationValue: 40,
            taxable: true,
            pfApplicable: true,
            esiApplicable: false,
            showOnPayslip: true,
            sequence: 1,
          },
          {
            id: "2",
            name: "HRA",
            code: "HRA",
            type: "EARNING",
            category: "HRA",
            calculationType: "PERCENTAGE",
            calculationValue: 40,
            taxable: true,
            pfApplicable: false,
            esiApplicable: false,
            showOnPayslip: true,
            sequence: 2,
          },
          {
            id: "3",
            name: "Bonus",
            code: "BONUS",
            type: "EARNING",
            category: "BONUS",
            calculationType: "PERCENTAGE",
            calculationValue: 20,
            taxable: true,
            pfApplicable: false,
            esiApplicable: false,
            showOnPayslip: true,
            sequence: 3,
          },
        ]),
        effectiveFrom: subMonths(new Date(), 12),
        active: true,
        companyId,
      },
    }),
  ]);

  // Create Employees
  console.log("👥 Creating 160 employees...");
  const employees: any[] = [];
  let employeeCount = 1;

  const deptCounts: Record<string, number> = {
    [engineering.id]: 65,
    [product.id]: 16,
    [design.id]: 13,
    [sales.id]: 32,
    [marketing.id]: 16,
    [hr.id]: 8,
    [finance.id]: 6,
    [operations.id]: 4,
  };

  for (const dept of departments) {
    const deptDesignations = designations.filter(
      (d) => d.departmentId === dept.id,
    );
    const count = deptCounts[dept.id];

    for (let i = 0; i < count; i++) {
      const designation = randomElement(deptDesignations);
      const firstName = randomElement(firstNames);
      const lastName = randomElement(lastNames);
      const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${employeeCount}@demo.devlumiq.com`;
      const joiningDate = subDays(new Date(), randomInt(30, 1095));

      const salaryStructure =
        designation.level <= 2
          ? salaryStructures[0]
          : designation.level <= 4
            ? salaryStructures[1]
            : salaryStructures[2];
      const annualCTC =
        designation.level <= 2
          ? randomFloat(400000, 800000)
          : designation.level <= 4
            ? randomFloat(800000, 1800000)
            : randomFloat(1800000, 4000000);

      const employee = await prisma.employee.create({
        data: {
          employeeCode: `EMP${String(employeeCount).padStart(4, "0")}`,
          firstName,
          lastName,
          email,
          phone: `+91${randomInt(7000000000, 9999999999)}`,
          dateOfBirth: new Date(
            randomInt(1985, 2002),
            randomInt(0, 11),
            randomInt(1, 28),
          ),
          gender: randomElement(["MALE", "FEMALE", "OTHER"]),
          departmentId: dept.id,
          designationId: designation.id,
          employmentType: "FULL_TIME",
          employmentStatus: randomElement([
            "ACTIVE",
            "ACTIVE",
            "ACTIVE",
            "PROBATION",
          ]),
          dateOfJoining: joiningDate,
          probationEndDate: addDays(joiningDate, 90),
          workLocation: randomElement(cities),
          shiftId: randomElement([generalShift.id, flexibleShift.id]),
          salaryStructureId: salaryStructure.id,
          annualCTC: Math.round(annualCTC),
          address: JSON.stringify({
            street: randomElement(streets),
            city: randomElement(cities),
            state: "Karnataka",
            country: "India",
            zipCode: `${randomInt(560000, 560999)}`,
          }),
          emergencyContact: JSON.stringify({
            name: `${randomElement(firstNames)} ${randomElement(lastNames)}`,
            relationship: randomElement(["Spouse", "Parent", "Sibling"]),
            phone: `+91${randomInt(7000000000, 9999999999)}`,
          }),
          bankDetails: JSON.stringify({
            accountHolderName: `${firstName} ${lastName}`,
            accountNumber: `${randomInt(10000000000, 99999999999)}`,
            bankName: randomElement(["HDFC Bank", "ICICI Bank", "SBI"]),
            branchName: randomElement(cities),
            ifscCode: `HDFC0${randomInt(100000, 999999)}`,
          }),
          documents: JSON.stringify([]),
          role: designation.level >= 4 ? "MANAGER" : "EMPLOYEE",
          companyId,
        },
      });

      employees.push(employee);
      employeeCount++;
    }
  }

  console.log(`✅ Created ${employees.length} employees`);

  // ── Create 6 canonical demo employees (matching login page emails) ──
  console.log("👤 Creating demo users...");
  const demoUsers = [
    {
      email: "superadmin@demo.devlumiq.com",
      firstName: "Alex",
      lastName: "Admin",
      role: "SUPER_ADMIN",
      dept: engineering,
      designation: designations.find((d) => d.code === "ENG-STAFF")!,
    },
    {
      email: "hradmin@demo.devlumiq.com",
      firstName: "Harper",
      lastName: "HR",
      role: "HR_ADMIN",
      dept: hr,
      designation: designations.find((d) => d.code === "HR-MGR")!,
    },
    {
      email: "hrmanager@demo.devlumiq.com",
      firstName: "Morgan",
      lastName: "Manager",
      role: "HR_MANAGER",
      dept: hr,
      designation: designations.find((d) => d.code === "HR-MGR")!,
    },
    {
      email: "payroll@demo.devlumiq.com",
      firstName: "Priya",
      lastName: "Payroll",
      role: "PAYROLL_ADMIN",
      dept: finance,
      designation: designations.find((d) => d.code === "FIN-MGR")!,
    },
    {
      email: "manager@demo.devlumiq.com",
      firstName: "Jordan",
      lastName: "Lead",
      role: "MANAGER",
      dept: engineering,
      designation: designations.find((d) => d.code === "ENG-MGR")!,
    },
    {
      email: "employee@demo.devlumiq.com",
      firstName: "Emma",
      lastName: "Employee",
      role: "EMPLOYEE",
      dept: engineering,
      designation: designations.find((d) => d.code === "ENG-SE1")!,
    },
    {
      email: "recruiter@demo.devlumiq.com",
      firstName: "Riley",
      lastName: "Recruiter",
      role: "RECRUITER",
      dept: hr,
      designation: designations.find((d) => d.code === "HR-COORD")!,
    },
  ];

  // Hash the shared demo password once
  const demoPasswordHash = await bcrypt.hash("Demo@1234", 10);

  for (const demo of demoUsers) {
    const salaryStructure =
      demo.designation.level <= 2
        ? salaryStructures[0]
        : demo.designation.level <= 4
          ? salaryStructures[1]
          : salaryStructures[2];
    const annualCTC =
      demo.designation.level <= 2
        ? 600000
        : demo.designation.level <= 4
          ? 1500000
          : 2500000;
    const joiningDate = subDays(new Date(), 365);

    const emp = await prisma.employee.create({
      data: {
        employeeCode: `EMP${String(employeeCount).padStart(4, "0")}`,
        firstName: demo.firstName,
        lastName: demo.lastName,
        email: demo.email,
        phone: `+91${randomInt(7000000000, 9999999999)}`,
        dateOfBirth: new Date(1990, 5, 15),
        gender: randomElement(["MALE", "FEMALE", "OTHER"]),
        departmentId: demo.dept.id,
        designationId: demo.designation.id,
        employmentType: "FULL_TIME",
        employmentStatus: "ACTIVE",
        dateOfJoining: joiningDate,
        probationEndDate: addDays(joiningDate, 90),
        workLocation: "Bangalore",
        shiftId: generalShift.id,
        salaryStructureId: salaryStructure.id,
        annualCTC: Math.round(annualCTC),
        address: JSON.stringify({
          street: "123 Tech Park, Outer Ring Road",
          city: "Bangalore",
          state: "Karnataka",
          country: "India",
          zipCode: "560103",
        }),
        emergencyContact: JSON.stringify({
          name: "Emergency Contact",
          relationship: "Spouse",
          phone: `+91${randomInt(7000000000, 9999999999)}`,
        }),
        bankDetails: JSON.stringify({
          accountHolderName: `${demo.firstName} ${demo.lastName}`,
          accountNumber: `${randomInt(10000000000, 99999999999)}`,
          bankName: "HDFC Bank",
          branchName: "Bangalore",
          ifscCode: `HDFC0${randomInt(100000, 999999)}`,
        }),
        documents: JSON.stringify([]),
        role: demo.role,
        companyId,
      },
    });
    // Create AuthUser for this demo employee and link via userId
    const authUser = await prisma.authUser.create({
      data: {
        email: demo.email,
        passwordHash: demoPasswordHash,
        name: `${demo.firstName} ${demo.lastName}`,
        role: demo.role,
        companyId,
        isActive: true,
      },
    });
    await prisma.employee.update({
      where: { id: emp.id },
      data: { userId: authUser.id },
    });

    employees.push(emp);
    employeeCount++;
  }

  // Assign 5 subordinates to the demo manager
  const demoManager = employees.find((e) => e.email === "manager@demo.devlumiq.com")!;
  const subordinateCandidates = employees.filter(
    (e) => e.email !== "manager@demo.devlumiq.com" && e.departmentId === engineering.id,
  );
  const subordinates = subordinateCandidates.slice(0, 5);
  for (const sub of subordinates) {
    await prisma.employee.update({
      where: { id: sub.id },
      data: { managerId: demoManager.id },
    });
  }
  console.log(`🔗 Assigned ${subordinates.length} subordinates to demo manager`);

  // Create Holidays
  console.log("🎉 Creating holidays...");
  const holidays = [
    { name: "New Year", date: new Date(2024, 0, 1), type: "NATIONAL" },
    { name: "Republic Day", date: new Date(2024, 0, 26), type: "NATIONAL" },
    { name: "Holi", date: new Date(2024, 2, 25), type: "RELIGIOUS" },
    { name: "Independence Day", date: new Date(2024, 7, 15), type: "NATIONAL" },
    { name: "Gandhi Jayanti", date: new Date(2024, 9, 2), type: "NATIONAL" },
    { name: "Diwali", date: new Date(2024, 10, 1), type: "RELIGIOUS" },
    { name: "Christmas", date: new Date(2024, 11, 25), type: "RELIGIOUS" },
  ];

  for (const holiday of holidays) {
    await prisma.holiday.create({
      data: { ...holiday, type: holiday.type as any, recurring: true, companyId },
    });
  }

  // Create Leave Types
  console.log("🌴 Creating leave types...");
  const leaveTypes = await Promise.all([
    prisma.leaveType.create({
      data: {
        name: "Casual Leave",
        code: "CL",
        annualQuota: 12,
        carryForward: false,
        encashable: false,
        probationPeriod: 0,
        employmentTypes: JSON.stringify(["FULL_TIME"]),
        requiresApproval: true,
        approverLevels: 1,
        paid: true,
        color: "#3b82f6",
        active: true,
        companyId,
      },
    }),
    prisma.leaveType.create({
      data: {
        name: "Sick Leave",
        code: "SL",
        annualQuota: 12,
        carryForward: true,
        maxCarryForward: 6,
        encashable: false,
        probationPeriod: 0,
        employmentTypes: JSON.stringify(["FULL_TIME"]),
        requiresApproval: true,
        approverLevels: 1,
        paid: true,
        color: "#ef4444",
        active: true,
        companyId,
      },
    }),
    prisma.leaveType.create({
      data: {
        name: "Earned Leave",
        code: "EL",
        annualQuota: 18,
        carryForward: true,
        maxCarryForward: 36,
        encashable: true,
        probationPeriod: 3,
        employmentTypes: JSON.stringify(["FULL_TIME"]),
        requiresApproval: true,
        approverLevels: 1,
        paid: true,
        color: "#10b981",
        active: true,
        companyId,
      },
    }),
  ]);

  // Create Leave Balances
  console.log("📊 Creating leave balances...");
  for (const emp of employees) {
    for (const lt of leaveTypes) {
      const used = randomFloat(0, lt.annualQuota / 2);
      const pending = randomFloat(0, 2);
      await prisma.leaveBalance.create({
        data: {
          employeeId: emp.id,
          leaveTypeId: lt.id,
          year: 2024,
          totalQuota: lt.annualQuota,
          used: Math.round(used * 10) / 10,
          pending: Math.round(pending * 10) / 10,
          available: Math.round((lt.annualQuota - used - pending) * 10) / 10,
          carriedForward: 0,
          encashed: 0,
          companyId: emp.companyId,
        },
      });
    }
  }

  // Create Leave Requests
  console.log("📝 Creating leave requests...");
  for (let i = 0; i < 80; i++) {
    const emp = randomElement(employees);
    const lt = randomElement(leaveTypes);
    const startDate = addDays(new Date(), randomInt(-60, 60));
    const days = randomInt(1, 5);

    await prisma.leaveRequest.create({
      data: {
        employeeId: emp.id,
        leaveTypeId: lt.id,
        startDate,
        endDate: addDays(startDate, days - 1),
        durationType: "FULL_DAY",
        days,
        reason: randomElement([
          "Personal work",
          "Family function",
          "Medical",
          "Vacation",
        ]),
        status: randomElement(["APPROVED", "PENDING", "REJECTED"]),
        balanceDeducted: true,
        companyId: emp.companyId,
      },
    });
  }

  // Create Attendance Records
  console.log("📅 Creating attendance records...");
  const sampleEmps = employees.slice(0, 50);
  for (let day = 0; day < 30; day++) {
    const date = subDays(new Date(), day);
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    for (const emp of sampleEmps) {
      const status = randomElement([
        "PRESENT",
        "PRESENT",
        "PRESENT",
        "WORK_FROM_HOME",
        "ABSENT",
      ]);
      const checkIn =
        status !== "ABSENT"
          ? new Date(
              date.getFullYear(),
              date.getMonth(),
              date.getDate(),
              9,
              randomInt(0, 30),
            )
          : null;
      const checkOut = checkIn
        ? new Date(
            date.getFullYear(),
            date.getMonth(),
            date.getDate(),
            18,
            randomInt(0, 45),
          )
        : null;
      const workHours =
        checkIn && checkOut
          ? (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60) - 1
          : null;

      await prisma.attendance.create({
        data: {
          employeeId: emp.id,
          date,
          status: status as any,
          checkIn,
          checkOut,
          workingHours: workHours,
          approvedBy: emp.id,
          companyId: emp.companyId,
        },
      });
    }
  }

  // Create Payroll Run
  console.log("💵 Creating payroll run...");
  const payrollRun = await prisma.payrollRun.create({
    data: {
      name: "December 2024 Payroll",
      month: 12,
      year: 2024,
      startDate: new Date(2024, 11, 1),
      endDate: new Date(2024, 11, 31),
      payDate: new Date(2025, 0, 1),
      status: "COMPLETED",
      totalEmployees: employees.length,
      totalGrossPay: 50000000,
      totalDeductions: 5000000,
      totalNetPay: 45000000,
      totalEmployerContributions: 3000000,
      processedBy: employees[0].id,
      processedAt: new Date(),
      companyId,
    },
  });

  // Create Pay Slips — using the real payroll engine (same one the Run
  // Payroll wizard now uses) so demo data matches actual production output,
  // not a hardcoded approximation.
  console.log("💰 Creating pay slips...");
  const seedProfile = getProfile("India");
  for (let i = 0; i < 50; i++) {
    const emp = employees[i];
    const structure = salaryStructures.find((s) => s.id === emp.salaryStructureId);
    const slip = computeEmployeePayslip(
      { id: emp.id, annualCTC: emp.annualCTC },
      structure?.components,
      seedProfile,
    );

    await prisma.paySlip.create({
      data: {
        payrollRunId: payrollRun.id,
        employeeId: emp.id,
        basicPay: slip.basicPay,
        earnings: JSON.stringify(slip.earnings),
        totalEarnings: slip.totalEarnings,
        deductions: JSON.stringify(slip.deductions),
        totalDeductions: slip.totalDeductions,
        grossPay: slip.grossPay,
        netPay: slip.netPay,
        employerContributions: JSON.stringify(slip.employerContributions),
        ytdEarnings: slip.grossPay * 12,
        ytdDeductions: slip.totalDeductions * 12,
        ytdTax: (slip.deductions.find((d) => ["PIT", "TDS"].includes(d.code))?.amount ?? 0) * 12,
        generatedAt: new Date(),
        companyId,
      },
    });
  }

  // Additional historical payroll runs (2025 full year + 2026 Jan–Apr)
  console.log("💵 Creating additional payroll runs...");
  const payrollRunDefs = [
    { name: "January 2025 Payroll",   month: 1,  year: 2025, start: new Date(2025,0,1),  end: new Date(2025,0,31),  pay: new Date(2025,1,1),  status: "DISBURSED",  emp: 148, gross: 13750000, ded: 1650000, net: 12100000, ctb: 825000  },
    { name: "February 2025 Payroll",  month: 2,  year: 2025, start: new Date(2025,1,1),  end: new Date(2025,1,28),  pay: new Date(2025,2,1),  status: "DISBURSED",  emp: 149, gross: 13820000, ded: 1658400, net: 12161600, ctb: 829200  },
    { name: "March 2025 Payroll",     month: 3,  year: 2025, start: new Date(2025,2,1),  end: new Date(2025,2,31),  pay: new Date(2025,3,1),  status: "DISBURSED",  emp: 150, gross: 13900000, ded: 1668000, net: 12232000, ctb: 834000  },
    { name: "April 2025 Payroll",     month: 4,  year: 2025, start: new Date(2025,3,1),  end: new Date(2025,3,30),  pay: new Date(2025,4,1),  status: "DISBURSED",  emp: 151, gross: 14100000, ded: 1692000, net: 12408000, ctb: 846000  },
    { name: "May 2025 Payroll",       month: 5,  year: 2025, start: new Date(2025,4,1),  end: new Date(2025,4,31),  pay: new Date(2025,5,1),  status: "DISBURSED",  emp: 151, gross: 14150000, ded: 1698000, net: 12452000, ctb: 849000  },
    { name: "June 2025 Payroll",      month: 6,  year: 2025, start: new Date(2025,5,1),  end: new Date(2025,5,30),  pay: new Date(2025,6,1),  status: "DISBURSED",  emp: 152, gross: 14250000, ded: 1710000, net: 12540000, ctb: 855000  },
    { name: "July 2025 Payroll",      month: 7,  year: 2025, start: new Date(2025,6,1),  end: new Date(2025,6,31),  pay: new Date(2025,7,1),  status: "DISBURSED",  emp: 152, gross: 14280000, ded: 1713600, net: 12566400, ctb: 856800  },
    { name: "August 2025 Payroll",    month: 8,  year: 2025, start: new Date(2025,7,1),  end: new Date(2025,7,31),  pay: new Date(2025,8,1),  status: "DISBURSED",  emp: 153, gross: 14350000, ded: 1722000, net: 12628000, ctb: 861000  },
    { name: "September 2025 Payroll", month: 9,  year: 2025, start: new Date(2025,8,1),  end: new Date(2025,8,30),  pay: new Date(2025,9,1),  status: "DISBURSED",  emp: 153, gross: 14400000, ded: 1728000, net: 12672000, ctb: 864000  },
    { name: "October 2025 Payroll",   month: 10, year: 2025, start: new Date(2025,9,1),  end: new Date(2025,9,31),  pay: new Date(2025,10,1), status: "DISBURSED",  emp: 154, gross: 14500000, ded: 1740000, net: 12760000, ctb: 870000  },
    { name: "November 2025 Payroll",  month: 11, year: 2025, start: new Date(2025,10,1), end: new Date(2025,10,30), pay: new Date(2025,11,1), status: "DISBURSED",  emp: 155, gross: 14550000, ded: 1746000, net: 12804000, ctb: 873000  },
    { name: "December 2025 Payroll",  month: 12, year: 2025, start: new Date(2025,11,1), end: new Date(2025,11,31), pay: new Date(2026,0,1),  status: "DISBURSED",  emp: 155, gross: 14620000, ded: 1754400, net: 12865600, ctb: 877200  },
    { name: "January 2026 Payroll",   month: 1,  year: 2026, start: new Date(2026,0,1),  end: new Date(2026,0,31),  pay: new Date(2026,1,1),  status: "DISBURSED",  emp: 156, gross: 14700000, ded: 1764000, net: 12936000, ctb: 882000  },
    { name: "February 2026 Payroll",  month: 2,  year: 2026, start: new Date(2026,1,1),  end: new Date(2026,1,28),  pay: new Date(2026,2,1),  status: "DISBURSED",  emp: 156, gross: 14750000, ded: 1770000, net: 12980000, ctb: 885000  },
    { name: "March 2026 Payroll",     month: 3,  year: 2026, start: new Date(2026,2,1),  end: new Date(2026,2,31),  pay: new Date(2026,3,1),  status: "DISBURSED",  emp: 156, gross: 14800000, ded: 1776000, net: 13024000, ctb: 888000  },
    { name: "April 2026 Payroll",     month: 4,  year: 2026, start: new Date(2026,3,1),  end: new Date(2026,3,30),  pay: new Date(2026,4,1),  status: "PROCESSING", emp: 156, gross: 14830000, ded: 1779600, net: 13050400, ctb: 889800  },
  ];
  for (const r of payrollRunDefs) {
    await prisma.payrollRun.create({
      data: {
        name: r.name, month: r.month, year: r.year,
        startDate: r.start, endDate: r.end, payDate: r.pay,
        status: r.status,
        totalEmployees: r.emp,
        totalGrossPay: r.gross,
        totalDeductions: r.ded,
        totalNetPay: r.net,
        totalEmployerContributions: r.ctb,
        processedBy: employees[0].id,
        processedAt: r.status === "DISBURSED" ? r.pay : null,
        disbursedBy: r.status === "DISBURSED" ? employees[0].id : null,
        disbursedAt: r.status === "DISBURSED" ? r.pay : null,
        companyId,
      },
    });
  }

  // Create Training Programs
  console.log("📚 Creating training programs...");
  const trainingPrograms = await Promise.all([
    prisma.trainingProgram.create({
      data: {
        title: "New Employee Onboarding",
        description: "Comprehensive onboarding for new hires",
        category: "ONBOARDING",
        deliveryMode: "BLENDED",
        duration: 16,
        provider: "INTERNAL",
        startDate: new Date(2024, 0, 15),
        endDate: new Date(2024, 11, 31),
        isRecurring: true,
        objectives: JSON.stringify(["Company culture", "Policies", "Tools"]),
        status: "ACTIVE",
        companyId,
      },
    }),
    prisma.trainingProgram.create({
      data: {
        title: "Leadership Development Program",
        category: "LEADERSHIP",
        deliveryMode: "IN_PERSON",
        duration: 40,
        provider: "EXTERNAL",
        providerName: "Leadership Institute",
        isRecurring: false,
        maxParticipants: 20,
        costPerEmployee: 50000,
        objectives: JSON.stringify([
          "Team management",
          "Strategic thinking",
          "Communication",
        ]),
        status: "SCHEDULED",
        companyId,
      },
    }),
    prisma.trainingProgram.create({
      data: {
        title: "Technical Skills Enhancement",
        category: "TECHNICAL",
        deliveryMode: "ONLINE",
        duration: 20,
        provider: "INTERNAL",
        isRecurring: true,
        objectives: JSON.stringify([
          "Latest tech",
          "Best practices",
          "Code quality",
        ]),
        status: "ACTIVE",
        companyId,
      },
    }),
  ]);

  // Create Training Enrollments
  console.log("🎓 Creating training enrollments...");
  const enrollmentPairs = new Set<string>();
  let enrollmentCount = 0;
  while (
    enrollmentCount < 30 &&
    enrollmentPairs.size < employees.length * trainingPrograms.length
  ) {
    const emp = randomElement(employees);
    const training = randomElement(trainingPrograms);
    const pairKey = `${training.id}-${emp.id}`;

    if (!enrollmentPairs.has(pairKey)) {
      enrollmentPairs.add(pairKey);
      await prisma.trainingEnrollment.create({
        data: {
          trainingId: training.id,
          employeeId: emp.id,
          enrolledAt: subDays(new Date(), randomInt(0, 90)),
          mandatory: randomElement([true, false]),
          status: randomElement(["ENROLLED", "IN_PROGRESS", "COMPLETED"]),
          progressPercentage: randomInt(0, 100),
          passed: randomElement([true, false]),
          companyId,
        },
      });
      enrollmentCount++;
    }
  }

  // Create Performance Goals
  console.log("🎯 Creating performance goals...");
  for (let i = 0; i < 40; i++) {
    const emp = randomElement(employees);
    const startDate = subMonths(new Date(), randomInt(1, 6));

    await prisma.performanceGoal.create({
      data: {
        employeeId: emp.id,
        assignedBy: emp.id,
        title: randomElement([
          "Revenue Target",
          "Project Completion",
          "Customer Satisfaction",
          "Code Quality",
        ]),
        category: randomElement([
          "INDIVIDUAL",
          "DEPARTMENTAL",
          "ORGANIZATIONAL",
        ]),
        targetValue: randomInt(80, 100),
        unit: randomElement(["percentage", "count", "score"]),
        currentValue: randomInt(0, 90),
        startDate,
        endDate: addDays(startDate, 180),
        status: randomElement(["ACTIVE", "COMPLETED", "ON_HOLD"]),
        progressPercentage: randomInt(0, 100),
        companyId,
        milestones: JSON.stringify([
          {
            id: "m1",
            title: "Kickoff & alignment",
            dueDate: addDays(startDate, 30).toISOString(),
            completed: true,
          },
          {
            id: "m2",
            title: "Mid-cycle checkpoint",
            dueDate: addDays(startDate, 90).toISOString(),
            completed: randomElement([true, false]),
          },
          {
            id: "m3",
            title: "Final review",
            dueDate: addDays(startDate, 180).toISOString(),
            completed: false,
          },
        ]),
      },
    });
  }

  // Create Performance Reviews
  console.log("⭐ Creating performance reviews...");
  const competencyPool = [
    "Technical skills",
    "Communication",
    "Collaboration",
    "Ownership",
    "Customer focus",
    "Problem solving",
  ];
  const strengthsPool = [
    "Consistently delivers high-quality work",
    "Strong cross-functional collaborator",
    "Excellent technical depth",
    "Mentors junior team members effectively",
    "Sets a high bar for ownership",
    "Customer-obsessed mindset",
  ];
  const improvementsPool = [
    "Could share progress proactively across teams",
    "Stretch into more strategic projects next quarter",
    "Improve documentation for owned systems",
    "Develop public-speaking confidence",
    "Delegate operational tasks to free strategic time",
  ];
  const reviewCycles = ["Q4 2024", "Q1 2025"] as const;
  const reviewTypes = ["MANAGER", "SELF", "360"] as const;
  const reviewStatuses = [
    "SCHEDULED",
    "SELF_REVIEW",
    "MANAGER_REVIEW",
    "CALIBRATION",
    "COMPLETED",
  ] as const;
  const reviewPairs = new Set<string>();
  for (const cycle of reviewCycles) {
    const cycleStart = cycle === "Q4 2024" ? new Date(2024, 9, 1) : new Date(2025, 0, 1);
    const cycleEnd = cycle === "Q4 2024" ? new Date(2024, 11, 31) : new Date(2025, 2, 31);
    const dueDate = cycle === "Q4 2024" ? new Date(2025, 0, 15) : new Date(2025, 4, 5);

    for (let i = 0; i < 30 && i < employees.length; i++) {
      const emp = employees[i];
      const reviewer = emp.managerId
        ? employees.find((e) => e.id === emp.managerId) ?? employees[0]
        : employees[0];
      const reviewType = randomElement([...reviewTypes]);
      const pairKey = `${emp.id}-${cycle}-${reviewType}`;
      if (reviewPairs.has(pairKey)) continue;
      reviewPairs.add(pairKey);

      const status = randomElement([...reviewStatuses]);
      const completed = status === "COMPLETED";
      const overall = completed ? Number((3 + Math.random() * 2).toFixed(1)) : null;

      await prisma.performanceReview.create({
        data: {
          employeeId: emp.id,
          reviewerId: reviewer.id,
          reviewCycle: cycle,
          reviewType,
          reviewPeriodStart: cycleStart,
          reviewPeriodEnd: cycleEnd,
          dueDate,
          completedDate: completed ? subDays(dueDate, randomInt(1, 10)) : null,
          status,
          overallRating: overall,
          ratingScale: 5,
          competencies: JSON.stringify(
            competencyPool.slice(0, 4).map((name) => ({
              name,
              rating: completed ? Number((3 + Math.random() * 2).toFixed(1)) : null,
              comments: completed ? "Solid demonstration this cycle." : "",
            })),
          ),
          goalAchievements: JSON.stringify([]),
          strengths: JSON.stringify(
            completed
              ? [randomElement(strengthsPool), randomElement(strengthsPool)]
              : [],
          ),
          developmentAreas: JSON.stringify(
            completed ? [randomElement(improvementsPool)] : [],
          ),
          selfComments:
            status === "SELF_REVIEW" || status === "MANAGER_REVIEW" || completed
              ? "Felt this cycle was a step up — focus shifted to higher-leverage work."
              : null,
          managerComments:
            status === "MANAGER_REVIEW" || status === "CALIBRATION" || completed
              ? "Clear progression. Ready to take on larger scope next quarter."
              : null,
          calibratedRating:
            status === "CALIBRATION" || completed
              ? overall ?? Number((3.2 + Math.random() * 1.5).toFixed(1))
              : null,
          calibratedAt: completed ? subDays(dueDate, randomInt(0, 5)) : null,
          calibratedBy: completed ? employees[0].id : null,
          promotionRecommended: completed ? Math.random() > 0.7 : null,
          salaryIncrement: completed ? randomInt(5, 15) : null,
          bonus: completed ? randomInt(50000, 250000) : null,
          companyId,
        },
      });
    }
  }

  // Create 360 Feedback
  console.log("💬 Creating 360 feedback...");
  const feedbackPool = [
    "Outstanding work driving the cross-team rollout — clear ownership and great communication.",
    "Consistently lifts the bar on quality. Would benefit from delegating more to grow the team.",
    "Excellent peer-mentor; new joiners ramp up faster after pairing with you.",
    "Customer empathy is best-in-class. Could share these insights more broadly.",
    "Reliable execution every cycle. Push for more ambitious quarterly goals next time.",
    "Sharp judgement under pressure — kept the launch on schedule despite scope changes.",
  ];
  const strengthsCorpus = [
    "Strategic thinking",
    "Crisp communication",
    "Technical depth",
    "Bias for action",
    "Stakeholder management",
  ];
  const improveCorpus = [
    "Document decisions earlier",
    "Push back on scope creep",
    "Invest in async updates",
    "Develop public-speaking presence",
  ];
  const relationships = ["MANAGER", "PEER", "DIRECT_REPORT", "CROSS_FUNCTIONAL"] as const;
  const fbStatuses = ["PENDING", "SUBMITTED", "VIEWED"] as const;
  const fbPairs = new Set<string>();
  let fbCount = 0;
  while (fbCount < 50) {
    const subject = randomElement(employees);
    const reviewer = randomElement(employees);
    if (subject.id === reviewer.id) continue;
    const pairKey = `${subject.id}-${reviewer.id}-${fbCount}`;
    if (fbPairs.has(pairKey)) continue;
    fbPairs.add(pairKey);
    const status = randomElement([...fbStatuses]);
    const submitted = status !== "PENDING";
    await prisma.feedback360.create({
      data: {
        subjectEmployeeId: subject.id,
        reviewerEmployeeId: reviewer.id,
        isAnonymous: Math.random() < 0.25,
        relationship: randomElement([...relationships]),
        strengths: randomElement(strengthsCorpus),
        areasForImprovement: randomElement(improveCorpus),
        feedback: randomElement(feedbackPool),
        ratings: JSON.stringify({
          communication: randomInt(3, 5),
          collaboration: randomInt(3, 5),
          technical: randomInt(3, 5),
          leadership: randomInt(2, 5),
          overall: randomInt(3, 5),
        }),
        status,
        submittedAt: submitted ? subDays(new Date(), randomInt(0, 60)) : null,
        companyId,
      },
    });
    fbCount++;
  }

  // Create Documents (per-employee mix)
  console.log("📄 Creating documents...");
  const docCategories = [
    "HR_POLICY", "CONTRACT", "CERTIFICATE", "ID", "PAYSLIP", "TAX", "OTHER",
  ] as const;
  const docNamePool: Record<typeof docCategories[number], string[]> = {
    HR_POLICY:   ["Employee Handbook 2025.pdf", "Leave Policy v3.2.pdf", "Code of Conduct.pdf", "Equipment Policy.pdf"],
    CONTRACT:    ["Employment Contract.pdf", "NDA.pdf", "Non-Compete Addendum.pdf"],
    CERTIFICATE: ["AWS SAA-C03.pdf", "PMP Certificate.pdf", "POSH Training Certificate.pdf"],
    ID:          ["Aadhaar.pdf", "PAN.pdf", "Passport copy.pdf"],
    PAYSLIP:     ["Payslip Mar 2025.pdf", "Payslip Feb 2025.pdf"],
    TAX:         ["Form 16 FY 2024-25.pdf", "Investment Proofs.pdf"],
    OTHER:       ["Welcome Kit Form.pdf", "Asset Acknowledgement.pdf"],
  };
  for (const emp of employees.slice(0, 30)) {
    const count = randomInt(2, 5);
    for (let i = 0; i < count; i++) {
      const cat = randomElement([...docCategories]);
      const name = randomElement(docNamePool[cat]);
      const uploaded = subDays(new Date(), randomInt(0, 365));
      await prisma.document.create({
        data: {
          employeeId: emp.id,
          name,
          fileUrl: `https://files.devlumiq.com/${emp.id}/${name.replace(/\s+/g, "-").toLowerCase()}`,
          fileType: name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "application/octet-stream",
          fileSize: randomInt(50_000, 5_000_000),
          category: cat,
          tags: JSON.stringify([cat.toLowerCase()]),
          confidential: cat === "ID" || cat === "CONTRACT" || cat === "PAYSLIP" || cat === "TAX",
          accessibleBy: JSON.stringify([]),
          uploadedBy: employees[0].id,
          uploadedAt: uploaded,
          expiresAt: cat === "CERTIFICATE" ? addDays(uploaded, randomInt(365, 1095)) : null,
          version: 1,
          companyId,
        },
      });
    }
  }

  // Create Assets
  console.log("💻 Creating assets...");
  const assetCategories = ["LAPTOP", "MOBILE", "FURNITURE", "ACCESS_CARD"];
  for (let i = 0; i < 80; i++) {
    const category = randomElement(assetCategories);
    const asset = await prisma.asset.create({
      data: {
        assetCode: `AST${String(i + 1).padStart(4, "0")}`,
        name:
          category === "LAPTOP"
            ? "Dell Latitude 5420"
            : category === "MOBILE"
              ? "iPhone 13"
              : category === "FURNITURE"
                ? "Office Desk"
                : "Access Card",
        category: category as any,
        brand:
          category === "LAPTOP"
            ? "Dell"
            : category === "MOBILE"
              ? "Apple"
              : null,
        model:
          category === "LAPTOP"
            ? "Latitude 5420"
            : category === "MOBILE"
              ? "iPhone 13"
              : null,
        serialNumber: `SN${randomInt(100000, 999999)}`,
        purchaseDate: subDays(new Date(), randomInt(30, 730)),
        purchaseValue:
          category === "LAPTOP"
            ? 75000
            : category === "MOBILE"
              ? 60000
              : category === "FURNITURE"
                ? 15000
                : 500,
        status: randomElement([
          "AVAILABLE",
          "ASSIGNED",
          "ASSIGNED",
          "ASSIGNED",
        ]),
        condition: randomElement(["NEW", "GOOD", "GOOD", "FAIR"]),
        location: randomElement(cities),
        companyId,
      },
    });

    // Assign some assets
    if (asset.status === "ASSIGNED" && i < 60) {
      await prisma.assetAssignment.create({
        data: {
          assetId: asset.id,
          employeeId: employees[i].id,
          assignmentDate: subDays(new Date(), randomInt(10, 365)),
          conditionAtAssignment: "GOOD",
          purpose: "Work from home",
          status: "ACTIVE",
          assignedBy: employees[0].id,
          companyId,
        },
      });
    }
  }

  // Create Onboarding Records
  console.log("📋 Creating onboarding records...");
  const recentEmployees = employees.filter((e) => {
    const joinDate = new Date(e.dateOfJoining);
    const daysSinceJoining =
      (new Date().getTime() - joinDate.getTime()) / (1000 * 60 * 60 * 24);
    return daysSinceJoining < 90;
  });

  for (const emp of recentEmployees.slice(0, 15)) {
    await prisma.onboarding.create({
      data: {
        employeeId: emp.id,
        status: randomElement([
          "IN_PROGRESS",
          "COMPLETED",
          "DOCUMENTS_PENDING",
        ]),
        companyId,
        checklist: JSON.stringify([
          {
            id: "1",
            category: "DOCUMENTS",
            title: "Submit ID Proof",
            status: "COMPLETED",
            assignedTo: emp.id,
            attachmentRequired: true,
          },
          {
            id: "2",
            category: "IT_SETUP",
            title: "Laptop Setup",
            status: "COMPLETED",
            assignedTo: "IT Team",
            attachmentRequired: false,
          },
          {
            id: "3",
            category: "HR_FORMALITIES",
            title: "Complete HR Forms",
            status: "IN_PROGRESS",
            assignedTo: "HR",
            attachmentRequired: true,
          },
          {
            id: "4",
            category: "TRAINING",
            title: "Attend Orientation",
            status: "PENDING",
            assignedTo: "HR",
            attachmentRequired: false,
          },
        ]),
        startDate: new Date(emp.dateOfJoining),
        targetCompletionDate: addDays(new Date(emp.dateOfJoining), 30),
        hrPartnerId: employees[0].id,
        buddyId: randomElement(employees).id,
        orientationScheduled: true,
        orientationDate: addDays(new Date(emp.dateOfJoining), 2),
        orientationCompleted: randomElement([true, false]),
        completedTasks: randomInt(0, 4),
        totalTasks: 4,
        progressPercentage: randomInt(0, 100),
      },
    });
  }

  // Audit logs — last 30 days of activity
  console.log("🛡️  Creating audit logs...");
  const auditActions = [
    "CREATE",
    "UPDATE",
    "DELETE",
    "VIEW",
    "LOGIN",
    "LOGOUT",
    "EXPORT",
    "APPROVE",
    "REJECT",
  ] as const;
  const auditModules = [
    "Auth",
    "People",
    "Payroll",
    "Leave",
    "Settings",
    "Documents",
    "Performance",
    "Onboarding",
    "Assets",
    "Training",
  ] as const;
  const auditEntities: Record<string, string> = {
    Auth: "Session",
    People: "Employee",
    Payroll: "PayrollRun",
    Leave: "LeaveRequest",
    Settings: "CompanySettings",
    Documents: "Document",
    Performance: "PerformanceReview",
    Onboarding: "Onboarding",
    Assets: "Asset",
    Training: "TrainingProgram",
  };
  const auditDescriptions: Record<string, string[]> = {
    CREATE: ["Created new record", "Onboarded employee", "Added asset"],
    UPDATE: ["Updated salary structure", "Edited profile", "Changed shift"],
    DELETE: ["Removed draft record", "Revoked access", "Deleted document"],
    VIEW: ["Viewed sensitive record", "Opened payroll register"],
    LOGIN: ["Signed in"],
    LOGOUT: ["Signed out"],
    EXPORT: ["Exported register", "Downloaded payslip"],
    APPROVE: ["Approved leave request", "Approved expense"],
    REJECT: ["Rejected request", "Rejected document"],
  };
  const adminEmployees = employees.slice(0, 8);
  const auditEntries: Prisma.AuditLogCreateManyInput[] = [];
  for (let i = 0; i < 200; i++) {
    const actor = randomElement(adminEmployees);
    const action = randomElement([...auditActions]);
    const module = randomElement([...auditModules]);
    const description = randomElement(auditDescriptions[action] || ["Action"]);
    const minutesAgo = randomInt(0, 60 * 24 * 30);
    const performedAt = new Date(Date.now() - minutesAgo * 60 * 1000);
    auditEntries.push({
      action,
      entityType: auditEntities[module] || "Record",
      entityId: randomElement(employees).id,
      performedBy: actor.id,
      performedAt,
      module,
      description: `${description} — ${actor.firstName} ${actor.lastName}`,
      ipAddress: `10.0.${randomInt(0, 99)}.${randomInt(1, 254)}`,
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
      companyId,
    });
  }
  await prisma.auditLog.createMany({ data: auditEntries });

  console.log("✅ Seed completed successfully!");
  console.log(`📊 Summary:`);
  console.log(`   - ${employees.length} employees created`);
  console.log(`   - ${departments.length} departments created`);
  console.log(`   - ${designations.length} designations created`);
  console.log(`   - ${leaveTypes.length} leave types created`);
  console.log(`   - ${holidays.length} holidays created`);
  console.log(
    `   - Attendance, payroll, training, and onboarding data created`,
  );
}

const seedEntry = process.argv[1]?.replace(/\\/g, '/') ?? '';
if (seedEntry.endsWith('prisma/seed.ts')) {
  main()
    .then(async () => {
      await prisma.$disconnect();
    })
    .catch(async (e) => {
      console.error(e);
      await prisma.$disconnect();
      process.exit(1);
    });
}
