const { PrismaClient } = require('@prisma/client');

const p = new PrismaClient();

(async () => {
  try {
    await p.company.findFirst({
      select: { id: true, mfaRequired: true, billingMode: true, disabledModulesJson: true, atsOrgId: true },
    });
    console.log('company_select_ok');
  } catch (e) {
    console.error('company_select_fail', String(e.message).slice(0, 600));
  }

  try {
    await p.authUser.findFirst({
      select: { id: true, mfaEnabled: true, tokenVersion: true },
    });
    console.log('authUser_select_ok');
  } catch (e) {
    console.error('authUser_select_fail', String(e.message).slice(0, 600));
  }

  try {
    const slug = 'diag-' + Date.now();
    const c = await p.company.create({
      data: {
        name: 'Diag',
        slug,
        billingMode: 'SAAS',
        plan: 'FREE',
        subscriptionStatus: 'ACTIVE',
      },
    });
    console.log('company_create_ok', c.id);
    await p.company.delete({ where: { id: c.id } });
  } catch (e) {
    console.error('company_create_fail', String(e.message).slice(0, 800));
  }

  await p.$disconnect();
})().catch(async (e) => {
  console.error('fatal', e.message);
  await p.$disconnect();
  process.exit(1);
});
