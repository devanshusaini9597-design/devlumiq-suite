import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: ['query', 'error', 'warn'],
});

async function verifyDatabase() {
  console.log('🔍 Verifying database connection...\n');

  try {
    // Test 1: Basic connection
    console.log('Test 1: Testing database connection...');
    await prisma.$connect();
    console.log('✅ Database connected successfully\n');

    // Test 2: Check if tables exist
    // Portable across Postgres and MySQL (see MYSQL_MIGRATION_GUIDE.md):
    // pg_tables is Postgres-only, so we branch on the connection string and
    // use the SQL-standard information_schema view for MySQL instead.
    console.log('Test 2: Checking database tables...');
    const dbUrl = process.env.DATABASE_URL || '';
    const isMysql = dbUrl.startsWith('mysql');
    const tables = isMysql
      ? await prisma.$queryRaw<Array<{ tablename: string }>>`
          SELECT TABLE_NAME AS tablename FROM information_schema.tables WHERE table_schema = DATABASE()
        `
      : await prisma.$queryRaw<Array<{ tablename: string }>>`
          SELECT tablename FROM pg_tables WHERE schemaname = 'public'
        `;

    if (tables.length === 0) {
      console.log('⚠️  No tables found. You may need to run: npx prisma db push\n');
    } else {
      console.log(`✅ Found ${tables.length} tables:`);
      tables.forEach(t => console.log(`   - ${t.tablename}`));
      console.log('');
    }

    // Test 3: Count employees
    console.log('Test 3: Querying Employee table...');
    try {
      const employeeCount = await prisma.employee.count();
      console.log(`✅ Employee count: ${employeeCount}`);

      if (employeeCount === 0) {
        console.log('⚠️  No employees found. You may need to seed the database.\n');
      } else {
        console.log('');
      }
    } catch (error: any) {
      console.log(`⚠️  Employee table not accessible: ${error.message}`);
      console.log('   You may need to run: npx prisma db push\n');
    }

    // Test 4: Count departments
    console.log('Test 4: Querying Department table...');
    try {
      const deptCount = await prisma.department.count();
      console.log(`✅ Department count: ${deptCount}\n`);
    } catch (error: any) {
      console.log(`⚠️  Department table not accessible: ${error.message}\n`);
    }

    // Test 5: Database info
    console.log('Test 5: Getting database information...');
    const dbInfo = await prisma.$queryRaw<Array<{ version: string }>>`
      SELECT version()
    `;
    console.log(`✅ Database version: ${dbInfo[0].version.split(',')[0]}\n`);

    console.log('🎉 Database verification completed successfully!');
    console.log('\nNext steps:');
    console.log('  1. If tables are missing, run: npx prisma db push');
    console.log('  2. If data is missing, run: npm run prisma:seed');
    console.log('  3. Deploy to Vercel with the DATABASE_URL env variable set\n');

  } catch (error: any) {
    console.error('❌ Database verification failed!\n');
    console.error('Error details:', error.message);
    console.error('\nTroubleshooting:');
    console.error('  1. Check DATABASE_URL in your .env file');
    console.error('  2. Verify your database server (PostgreSQL or MySQL) is running');
    console.error('  3. Ensure the prisma schema provider matches your database (see MYSQL_MIGRATION_GUIDE.md)');
    console.error('  4. Run: npx prisma generate\n');
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

verifyDatabase();
