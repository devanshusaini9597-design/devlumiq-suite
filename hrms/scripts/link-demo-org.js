const { PrismaClient } = require('@prisma/client');
const atsOrgId = process.argv[2];
if (!atsOrgId) {
  console.error('Usage: node link-demo-org.js <atsOrgId>');
  process.exit(1);
}
const p = new PrismaClient();
p.company
  .update({
    where: { slug: 'workflow-demo' },
    data: { atsOrgId },
    select: { id: true, name: true, atsOrgId: true },
  })
  .then((c) => console.log(JSON.stringify(c)))
  .catch((e) => {
    console.error(e.message);
    process.exit(4);
  })
  .finally(() => p.$disconnect());
