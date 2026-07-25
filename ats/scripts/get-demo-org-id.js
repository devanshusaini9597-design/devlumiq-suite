const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.company
  .findUnique({ where: { slug: 'devlumiq-demo' }, select: { id: true } })
  .then((c) => {
    if (!c) process.exit(2);
    console.log(c.id);
  })
  .catch(() => process.exit(3))
  .finally(() => p.$disconnect());
