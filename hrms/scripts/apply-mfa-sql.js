const { Client } = require('pg');

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL missing');
  process.exit(1);
}

// Additive-only columns required by current HRMS schema for provision/signup.
const sql = `
ALTER TABLE "AuthUser" ADD COLUMN IF NOT EXISTS "mfaEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "AuthUser" ADD COLUMN IF NOT EXISTS "mfaSecret" TEXT;
ALTER TABLE "AuthUser" ADD COLUMN IF NOT EXISTS "mfaBackupCodes" TEXT;
ALTER TABLE "AuthUser" ADD COLUMN IF NOT EXISTS "mfaVerifiedAt" TIMESTAMP(3);
ALTER TABLE "AuthUser" ADD COLUMN IF NOT EXISTS "tokenVersion" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "mfaRequired" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "disabledModulesJson" TEXT;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "atsOrgId" TEXT;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "billingMode" TEXT NOT NULL DEFAULT 'SELF_HOSTED';
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "subscriptionStatus" TEXT NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "maxEmployees" INTEGER NOT NULL DEFAULT 50;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "maxHrAdmins" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "storageUsedMb" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "maxStorageMb" INTEGER NOT NULL DEFAULT 100;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "gracePeriodEndsAt" TIMESTAMP(3);
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "plan" TEXT NOT NULL DEFAULT 'FREE';
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "isSuspended" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "suspendedAt" TIMESTAMP(3);
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "isDemo" BOOLEAN NOT NULL DEFAULT false;

DO $$ BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS "Company_atsOrgId_key" ON "Company"("atsOrgId");
EXCEPTION WHEN OTHERS THEN NULL;
END $$;
`;

(async () => {
  const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
  await client.connect();
  await client.query(sql);
  const res = await client.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = 'Company'
      AND column_name IN (
        'disabledModulesJson','mfaRequired','billingMode','atsOrgId',
        'maxEmployees','maxHrAdmins','maxStorageMb','subscriptionStatus'
      )
    ORDER BY column_name
  `);
  console.log('company_cols=', res.rows.map((r) => r.column_name).join(','));
  await client.end();
})().catch((e) => {
  console.error('FAIL', e.message);
  process.exit(1);
});
