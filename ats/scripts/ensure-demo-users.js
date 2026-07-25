/**
 * Safe production helper: upsert devlumiq-demo org + @demo.devlumiq.com users
 * without deleting any existing customer data.
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const DEMO_PASSWORD = 'Demo@1234';
const USERS = [
  { name: 'Alex Admin', email: 'admin@demo.devlumiq.com', role: 'ADMIN' },
  { name: 'Rachel Recruiter', email: 'recruiter@demo.devlumiq.com', role: 'RECRUITER' },
  { name: 'Henry Hiring', email: 'hiring@demo.devlumiq.com', role: 'HIRING_MANAGER' },
  { name: 'Iris Interviewer', email: 'interviewer@demo.devlumiq.com', role: 'INTERVIEWER' },
  { name: 'Victor Viewer', email: 'viewer@demo.devlumiq.com', role: 'VIEWER' },
];

async function main() {
  const prisma = new PrismaClient();
  const hash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const company = await prisma.company.upsert({
    where: { slug: 'devlumiq-demo' },
    update: { isDemo: true },
    create: {
      name: 'DevLumiq',
      slug: 'devlumiq-demo',
      isDemo: true,
      isPublished: true,
    },
  });

  for (const u of USERS) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        role: u.role,
        password: hash,
        organizationId: company.id,
        isActive: true,
        isEmailVerified: true,
      },
      create: {
        name: u.name,
        email: u.email,
        role: u.role,
        password: hash,
        organizationId: company.id,
        isActive: true,
        isEmailVerified: true,
      },
    });
    console.log(`✅ ${u.email} (${u.role})`);
  }

  console.log(`\nDemo org: ${company.slug} (${company.id}) isDemo=${company.isDemo}`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
