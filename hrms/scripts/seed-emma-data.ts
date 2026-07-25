/**
 * seed-emma-data.ts
 * Guarantees that all demo employees (especially Emma Employee / employee@demo.devlumiq.com)
 * have documents, training enrollments, and at least one asset assignment in the DB.
 *
 * Safe to re-run — skips records that already exist.
 *
 * Usage:
 *   npx tsx scripts/seed-emma-data.ts
 */

import { resolve } from 'path';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const dotenv = require('dotenv');
dotenv.config({ path: resolve(process.cwd(), '.env.local') });

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEMO_EMAILS = [
  'superadmin@demo.devlumiq.com',
  'hradmin@demo.devlumiq.com',
  'hrmanager@demo.devlumiq.com',
  'payroll@demo.devlumiq.com',
  'manager@demo.devlumiq.com',
  'employee@demo.devlumiq.com',
  'recruiter@demo.devlumiq.com',
];

function rnd(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function subDays(d: Date, days: number): Date {
  const r = new Date(d); r.setDate(r.getDate() - days); return r;
}
function addDays(d: Date, days: number): Date {
  const r = new Date(d); r.setDate(r.getDate() + days); return r;
}

const DOC_POOL: { category: string; name: string; confidential: boolean; expiresInDays?: number }[] = [
  { category: 'CONTRACT',    name: 'Employment Contract.pdf',         confidential: true },
  { category: 'ID',          name: 'Aadhaar.pdf',                     confidential: true },
  { category: 'ID',          name: 'PAN.pdf',                         confidential: true },
  { category: 'CERTIFICATE', name: 'AWS SAA-C03.pdf',                 confidential: false, expiresInDays: 730 },
  { category: 'CERTIFICATE', name: 'POSH Training Certificate.pdf',   confidential: false, expiresInDays: 365 },
  { category: 'PAYSLIP',     name: 'Payslip Mar 2025.pdf',            confidential: true },
  { category: 'PAYSLIP',     name: 'Payslip Feb 2025.pdf',            confidential: true },
  { category: 'TAX',         name: 'Form 16 FY 2024-25.pdf',          confidential: true },
  { category: 'TAX',         name: 'Investment Proofs.pdf',           confidential: true },
  { category: 'HR_POLICY',   name: 'Employee Handbook 2025.pdf',      confidential: false },
  { category: 'HR_POLICY',   name: 'Leave Policy v3.2.pdf',           confidential: false },
  { category: 'OTHER',       name: 'Asset Acknowledgement.pdf',       confidential: false },
];

const TRAINING_STATUSES = ['COMPLETED', 'IN_PROGRESS', 'ENROLLED', 'COMPLETED', 'DROPPED'] as const;

async function main() {
  console.log('🌱  Seeding demo employee data…\n');

  const demoEmployees = await prisma.employee.findMany({
    where: { email: { in: DEMO_EMAILS } },
  });

  if (demoEmployees.length === 0) {
    console.error('❌  No demo employees found. Run the main seed first.');
    process.exit(1);
  }

  console.log(`✅  Found ${demoEmployees.length} demo employees`);

  const uploader = demoEmployees.find(e => e.email === 'hradmin@demo.devlumiq.com') ?? demoEmployees[0];
  const trainingPrograms = await prisma.trainingProgram.findMany({ take: 10 });

  if (trainingPrograms.length === 0) {
    console.warn('⚠️  No training programs found — skipping enrollments');
  }

  for (const emp of demoEmployees) {
    console.log(`\n👤  Processing: ${emp.firstName} ${emp.lastName} (${emp.email})`);

    // ── Documents ──────────────────────────────────────────────────────────
    const existingDocs = await prisma.document.count({ where: { employeeId: emp.id } });
    if (existingDocs < 3) {
      const docsToCreate = DOC_POOL.slice(0, 5);
      for (const doc of docsToCreate) {
        const uploaded = subDays(new Date(), rnd(10, 300));
        const existing = await prisma.document.findFirst({
          where: { employeeId: emp.id, name: doc.name },
        });
        if (!existing) {
          const demoCompany = await prisma.company.findFirst();
          await prisma.document.create({
            data: {
              employeeId: emp.id,
              name: doc.name,
              fileUrl: `/uploads/demo/${emp.id}/${doc.name.replace(/\s+/g, '-').toLowerCase()}`,
              fileType: 'application/pdf',
              fileSize: rnd(50_000, 3_000_000),
              category: doc.category as any,
              tags: JSON.stringify([doc.category.toLowerCase()]),
              confidential: doc.confidential,
              accessibleBy: JSON.stringify([]),
              uploadedBy: uploader.id,
              uploadedAt: uploaded,
              expiresAt: doc.expiresInDays ? addDays(uploaded, doc.expiresInDays) : null,
              version: 1,
              companyId: demoCompany?.id || emp.companyId,
            },
          });
          process.stdout.write(`   📄 Created document: ${doc.name}\n`);
        }
      }
    } else {
      console.log(`   📄 Documents already exist (${existingDocs}), skipping`);
    }

    // ── Training enrollments ────────────────────────────────────────────────
    if (trainingPrograms.length > 0) {
      const existingEnrollments = await prisma.trainingEnrollment.count({
        where: { employeeId: emp.id },
      });
      if (existingEnrollments < 2) {
        const programs = trainingPrograms.slice(0, 5);
        for (let i = 0; i < programs.length; i++) {
          const program = programs[i];
          const existing = await prisma.trainingEnrollment.findFirst({
            where: { employeeId: emp.id, trainingId: program.id },
          });
          if (!existing) {
            const status = TRAINING_STATUSES[i % TRAINING_STATUSES.length];
            const pct = status === 'COMPLETED' ? 100 : status === 'IN_PROGRESS' ? rnd(20, 80) : 0;
            const demoCompany = await prisma.company.findFirst();
            await prisma.trainingEnrollment.create({
              data: {
                training:  { connect: { id: program.id } },
                employee:  { connect: { id: emp.id } },
                enrolledAt: subDays(new Date(), rnd(10, 90)),
                mandatory: i < 2,
                status,
                progressPercentage: pct,
                passed: status === 'COMPLETED' ? true : null,
                completionDate: status === 'COMPLETED' ? subDays(new Date(), rnd(1, 30)) : null,
                companyId: demoCompany?.id || emp.companyId,
              },
            });
            process.stdout.write(`   🎓 Enrolled in: ${program.title} (${status})\n`);
          }
        }
      } else {
        console.log(`   🎓 Training enrollments already exist (${existingEnrollments}), skipping`);
      }
    }

    // ── Asset assignment ────────────────────────────────────────────────────
    const existingAssignment = await prisma.assetAssignment.findFirst({
      where: { employeeId: emp.id, status: 'ACTIVE' },
    });
    if (!existingAssignment) {
      const availableAsset = await prisma.asset.findFirst({
        where: { status: 'AVAILABLE' },
      });
      if (availableAsset) {
        await prisma.asset.update({
          where: { id: availableAsset.id },
          data: { status: 'ASSIGNED' },
        });
        const demoCompany = await prisma.company.findFirst();
        await prisma.assetAssignment.create({
          data: {
            asset:    { connect: { id: availableAsset.id } },
            employee: { connect: { id: emp.id } },
            assignmentDate: subDays(new Date(), rnd(30, 200)),
            conditionAtAssignment: 'GOOD',
            purpose: 'Daily work',
            status: 'ACTIVE',
            assignedBy: uploader.id,
            companyId: demoCompany?.id || emp.companyId,
          },
        });
        process.stdout.write(`   💻 Assigned asset: ${availableAsset.name} (${availableAsset.assetCode})\n`);
      } else {
        console.log(`   💻 No AVAILABLE assets left to assign`);
      }
    } else {
      console.log(`   💻 Asset assignment already exists, skipping`);
    }
  }

  console.log('\n✅  Done seeding demo employee data.');
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  prisma.$disconnect();
  process.exit(1);
});
