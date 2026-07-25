/**
 * Safe production helper: mark demo company + upsert @demo.devlumiq.com auth users
 * without deleting existing customer data.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const DEMO_PASSWORD = "Demo@1234";

const DEMO_USERS = [
  { email: "superadmin@demo.devlumiq.com", name: "Alex Admin", role: "SUPER_ADMIN" },
  { email: "hradmin@demo.devlumiq.com", name: "Harper HR", role: "HR_ADMIN" },
  { email: "hrmanager@demo.devlumiq.com", name: "Morgan Manager", role: "HR_MANAGER" },
  { email: "payroll@demo.devlumiq.com", name: "Priya Payroll", role: "PAYROLL_ADMIN" },
  { email: "manager@demo.devlumiq.com", name: "Jordan Lead", role: "MANAGER" },
  { email: "employee@demo.devlumiq.com", name: "Emma Employee", role: "EMPLOYEE" },
  { email: "recruiter@demo.devlumiq.com", name: "Riley Recruiter", role: "RECRUITER" },
];

async function main() {
  const prisma = new PrismaClient();
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  let company = await prisma.company.findFirst({
    where: { OR: [{ slug: "devlumiq-demo" }, { isDemo: true }] },
  });

  if (!company) {
    company = await prisma.company.create({
      data: { name: "Demo Company", slug: "devlumiq-demo", isDemo: true },
    });
  } else {
    company = await prisma.company.update({
      where: { id: company.id },
      data: { isDemo: true },
    });
  }

  for (const u of DEMO_USERS) {
    await prisma.authUser.upsert({
      where: { email_companyId: { email: u.email, companyId: company.id } },
      update: {
        name: u.name,
        role: u.role,
        passwordHash: hash,
        isActive: true,
      },
      create: {
        email: u.email,
        name: u.name,
        role: u.role,
        passwordHash: hash,
        companyId: company.id,
        isActive: true,
      },
    });
    console.log(`✅ ${u.email} (${u.role})`);
  }

  console.log(`\nDemo company: ${company.slug} (${company.id}) isDemo=${company.isDemo}`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
