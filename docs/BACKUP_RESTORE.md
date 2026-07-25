# Backup & Restore Runbook (ATS / HRMS / Landing)

Operational guide for PostgreSQL and MySQL databases used by DevLumiq Suite apps.

> Store dumps encrypted at rest. Never commit dump files to git.

## Inventory

| App | Typical DB name | Env var |
|-----|-----------------|---------|
| ATS | `devlumiq_ats` | `ats/.env` → `DATABASE_URL` |
| HRMS | `devlumiq_hrms` | `hrms/.env` → `DATABASE_URL` |
| Landing / platform | `devlumiq_landing` (if used) | root or `landing/.env` → `DATABASE_URL` |

Parse host, user, password, and database name from `DATABASE_URL`.

---

## PostgreSQL

### Backup (`pg_dump`)

```bash
# Custom format (recommended — supports parallel restore)
pg_dump "$DATABASE_URL" -Fc -f "backup-$(date +%Y%m%d-%H%M%S).dump"

# Plain SQL (human-readable)
pg_dump "$DATABASE_URL" --no-owner --no-acl -f backup.sql
```

Example with discrete flags:

```bash
pg_dump -h HOST -U USER -d DBNAME -Fc -f ats-prod.dump
```

### Restore

```bash
# Custom format
pg_restore --clean --if-exists -d "$DATABASE_URL" ats-prod.dump

# Plain SQL
psql "$DATABASE_URL" -f backup.sql
```

After restore, run app migrations if schema drifted:

```bash
cd ats && npx prisma migrate deploy
cd ../hrms && npx prisma migrate deploy
```

---

## MySQL / MariaDB

### Backup (`mysqldump`)

```bash
mysqldump -h HOST -u USER -p DBNAME \
  --single-transaction --routines --triggers \
  --default-character-set=utf8mb4 \
  > "backup-$(date +%Y%m%d-%H%M%S).sql"
```

Or from URL components:

```bash
# DATABASE_URL=mysql://user:pass@host:3306/dbname
mysqldump -h host -u user -ppass dbname --single-transaction > backup.sql
```

### Restore

```bash
mysql -h HOST -u USER -p DBNAME < backup.sql
```

Then:

```bash
cd ats && npx prisma migrate deploy
cd ../hrms && npx prisma migrate deploy
```

---

## SQLite (local / demo only)

```bash
# Backup
cp prisma/dev.db "backups/dev-$(date +%Y%m%d).db"

# Restore
cp backups/dev-YYYYMMDD.db prisma/dev.db
```

Do **not** use SQLite for production multi-tenant deployments.

---

## Recommended schedule

| Cadence | Action |
|---------|--------|
| Daily | Automated dump to object storage (S3/R2) with 30-day retention |
| Weekly | Restore drill into a staging database |
| Before upgrades | Manual dump + `prisma migrate status` |

## Verification checklist

1. Dump file size is non-zero and roughly matches previous dumps.
2. Restore into an isolated staging DB succeeds.
3. `GET /api/health` returns `ok` for ATS and HRMS.
4. Demo / admin login works; row counts for `User` / `AuthUser` look sane.
