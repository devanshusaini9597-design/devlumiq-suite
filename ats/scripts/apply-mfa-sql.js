const { Client } = require('pg');

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL missing');
  process.exit(1);
}

const sql = `
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "mfaEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "mfaSecret" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "mfaBackupCodes" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "mfaVerifiedAt" TIMESTAMP(3);
`;

(async () => {
  const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
  await client.connect();
  await client.query(sql);
  const res = await client.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = 'User' AND column_name LIKE 'mfa%'
    ORDER BY column_name
  `);
  console.log('mfa_columns=', res.rows.map((r) => r.column_name).join(','));
  await client.end();
})().catch((e) => {
  console.error('FAIL', e.message);
  process.exit(1);
});
