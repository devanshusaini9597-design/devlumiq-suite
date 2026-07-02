import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(process.cwd(), '.env.local') });

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Find Emma
  const emma = await prisma.employee.findFirst({
    where: { firstName: 'Emma' },
    include: { manager: true, department: true },
  });

  if (!emma) {
    console.error('Emma not found');
    process.exit(1);
  }
  console.log('Found Emma:', emma.id, emma.firstName, emma.lastName, emma.employeeCode);

  // Find an HR partner (HR_ADMIN or HR_MANAGER)
  const hrPartner = await prisma.employee.findFirst({
    where: { role: { in: ['HR_ADMIN', 'HR_MANAGER'] } },
  });
  console.log('HR Partner:', hrPartner?.id, hrPartner?.firstName, hrPartner?.lastName);

  // Check if Emma already has an onboarding record
  const existing = await prisma.onboarding.findUnique({ where: { employeeId: emma.id } });
  if (existing) {
    console.log('Emma already has an onboarding record:', existing.id);
  } else {
  const checklist = [
    { id: 'task-1', category: 'DOCUMENTS', title: 'Submit signed offer letter', description: 'Upload your signed offer letter to the documents portal.', status: 'COMPLETED', assignedTo: 'Joiner', attachmentRequired: true },
    { id: 'task-2', category: 'DOCUMENTS', title: 'Complete tax declaration form', description: 'Fill in your tax declaration (Form 12BB) and submit to HR.', status: 'IN_PROGRESS', assignedTo: 'Joiner', attachmentRequired: true },
    { id: 'task-3', category: 'HR_FORMALITIES', title: 'Bank account details submission', description: 'Provide your bank account details for payroll setup.', status: 'PENDING', assignedTo: 'Joiner', attachmentRequired: false },
    { id: 'task-4', category: 'IT_SETUP', title: 'Set up workstation & email', description: 'IT will set up your laptop, email account and system access.', status: 'COMPLETED', assignedTo: 'IT Team', attachmentRequired: false },
    { id: 'task-5', category: 'IT_SETUP', title: 'Configure VPN & security tools', description: 'Install VPN client and enable two-factor authentication.', status: 'IN_PROGRESS', assignedTo: 'IT Team', attachmentRequired: false },
    { id: 'task-6', category: 'INTRODUCTION', title: 'Meet your manager & team', description: 'Attend the team introduction meeting scheduled by your manager.', status: 'COMPLETED', assignedTo: 'Joiner', attachmentRequired: false },
    { id: 'task-7', category: 'INTRODUCTION', title: 'Office tour & buddy introduction', description: 'Your buddy will walk you through the office and key facilities.', status: 'PENDING', assignedTo: 'Joiner', attachmentRequired: false },
    { id: 'task-8', category: 'TRAINING', title: 'Complete compliance & policy training', description: 'Finish the mandatory compliance modules on the LMS.', status: 'PENDING', assignedTo: 'Joiner', attachmentRequired: false },
    { id: 'task-9', category: 'HR_FORMALITIES', title: 'ID & access card collection', description: 'Collect your employee ID card and building access card from reception.', status: 'IN_PROGRESS', assignedTo: 'HR', attachmentRequired: false },
    { id: 'task-10', category: 'DOCUMENTS', title: 'Verify background check documents', description: 'HR will verify the submitted background check documents.', status: 'PENDING', assignedTo: 'HR', attachmentRequired: false },
  ];

  const completed = checklist.filter(t => t.status === 'COMPLETED').length;
  const total = checklist.length;
  const progress = Math.round((completed / total) * 100);

  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - 14); // started 2 weeks ago
  const target = new Date(today);
  target.setDate(today.getDate() + 16); // 16 days remaining

  const record = await prisma.onboarding.create({
    data: {
      employeeId: emma.id,
      status: 'IN_PROGRESS',
      checklist: JSON.stringify(checklist),
      startDate,
      targetCompletionDate: target,
      hrPartnerId: hrPartner?.id ?? emma.id,
      buddyId: null,
      orientationScheduled: true,
      orientationDate: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
      orientationCompleted: false,
      completedTasks: completed,
      totalTasks: total,
      progressPercentage: progress,
      notes: 'Welcome to Workflow.mk, Emma! Your onboarding coordinator is here to help. Please complete all Joiner tasks within the target date.',
    },
  });

  console.log('✅ Created onboarding record for Emma:', record.id);
  console.log(`   Status: ${record.status} | Progress: ${record.progressPercentage}% | ${record.completedTasks}/${record.totalTasks} tasks`);
  } // end else (Emma)

  // ── Second record: Ravi Gupta ─────────────────────────────────────────────
  const ravi = await prisma.employee.findFirst({
    where: { firstName: 'Ravi', lastName: 'Gupta' },
  });

  if (!ravi) {
    console.warn('Ravi Gupta not found, skipping second record');
    return;
  }
  console.log('Found Ravi:', ravi.id, ravi.firstName, ravi.lastName, ravi.employeeCode);

  const raviExisting = await prisma.onboarding.findUnique({ where: { employeeId: ravi.id } });
  if (raviExisting) {
    console.log('Ravi already has an onboarding record:', raviExisting.id);
    return;
  }

  const raviChecklist = [
    { id: 'r-task-1', category: 'DOCUMENTS', title: 'Submit signed appointment letter', description: 'Upload your signed appointment letter and ID proof.', status: 'PENDING', assignedTo: 'Joiner', attachmentRequired: true },
    { id: 'r-task-2', category: 'DOCUMENTS', title: 'Provide educational & experience certificates', description: 'Submit all academic and previous employment certificates.', status: 'PENDING', assignedTo: 'Joiner', attachmentRequired: true },
    { id: 'r-task-3', category: 'HR_FORMALITIES', title: 'PF & ESI nomination form', description: 'Fill in PF and ESI nomination details for payroll enrollment.', status: 'PENDING', assignedTo: 'Joiner', attachmentRequired: false },
    { id: 'r-task-4', category: 'IT_SETUP', title: 'Laptop & equipment allocation', description: 'IT will allocate and configure your laptop and peripherals.', status: 'PENDING', assignedTo: 'IT Team', attachmentRequired: false },
    { id: 'r-task-5', category: 'IT_SETUP', title: 'Email & systems access provisioning', description: 'Set up corporate email, Slack, Jira and other tools.', status: 'PENDING', assignedTo: 'IT Team', attachmentRequired: false },
    { id: 'r-task-6', category: 'INTRODUCTION', title: 'Department introduction meeting', description: 'Join the scheduled team welcome call with your manager.', status: 'PENDING', assignedTo: 'Joiner', attachmentRequired: false },
    { id: 'r-task-7', category: 'TRAINING', title: 'Watch company culture & values video', description: 'Complete the 30-min company orientation video on the LMS.', status: 'PENDING', assignedTo: 'Joiner', attachmentRequired: false },
    { id: 'r-task-8', category: 'HR_FORMALITIES', title: 'Background verification initiation', description: 'HR will initiate the background check process.', status: 'PENDING', assignedTo: 'HR', attachmentRequired: false },
  ];

  const raviCompleted = raviChecklist.filter(t => t.status === 'COMPLETED').length;
  const raviTotal = raviChecklist.length;
  const raviProgress = Math.round((raviCompleted / raviTotal) * 100);

  const raviStart = new Date();
  raviStart.setDate(raviStart.getDate() - 2); // started 2 days ago
  const raviTarget = new Date();
  raviTarget.setDate(raviTarget.getDate() + 28); // 4 weeks remaining

  const raviRecord = await prisma.onboarding.create({
    data: {
      employeeId: ravi.id,
      status: 'DOCUMENTS_PENDING',
      checklist: JSON.stringify(raviChecklist),
      startDate: raviStart,
      targetCompletionDate: raviTarget,
      hrPartnerId: hrPartner?.id ?? ravi.id,
      buddyId: null,
      orientationScheduled: false,
      orientationDate: null,
      orientationCompleted: false,
      completedTasks: raviCompleted,
      totalTasks: raviTotal,
      progressPercentage: raviProgress,
      notes: 'Welcome to Workflow.mk, Ravi! Please complete your document submissions first so HR can initiate the background check and IT setup.',
    },
  });

  console.log('✅ Created onboarding record for Ravi:', raviRecord.id);
  console.log(`   Status: ${raviRecord.status} | Progress: ${raviRecord.progressPercentage}% | ${raviRecord.completedTasks}/${raviRecord.totalTasks} tasks`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
