# Database Setup Guide — Workflow.mk Suite

The ATS and HRMS schemas work with **PostgreSQL, MySQL, and SQLite** out of the box.
No schema swapping, no separate files — just set `DATABASE_URL` and run.

---

## Choosing your database

| Database | Best for |
|---|---|
| **MySQL 8.x** | cPanel shared hosting, existing MySQL server |
| **PostgreSQL** | Neon, Supabase, Railway, self-hosted VPS |
| **SQLite** | Local development, single-server low-traffic installs |

---

## MySQL setup (cPanel / shared hosting)

### 1. Create databases in cPanel

Go to **cPanel → MySQL Databases** and create:

```
Database 1:  cpanelusername_ats
Database 2:  cpanelusername_hrms
User:        cpanelusername_workflow  (with full privileges on both)
```

### 2. Set DATABASE_URL in both apps

**ATS `.env.local`:**
```env
DATABASE_URL="mysql://cpanelusername_workflow:password@localhost:3306/cpanelusername_ats"
```

**HRMS `.env.local`:**
```env
DATABASE_URL="mysql://cpanelusername_workflow:password@localhost:3306/cpanelusername_hrms"
```

> Do **not** set `DIRECT_URL` for MySQL — it is PostgreSQL-only.

### 3. Push schema and seed

```bash
# ATS
cd ats
npx prisma generate
npx prisma db push
node prisma/seed.js

# HRMS
cd ../hrms
npx prisma generate
npx prisma db push
```

> Use `db push` for fresh deployments. Do **not** run `prisma migrate deploy` on MySQL —
> the migration history files contain PostgreSQL-specific SQL that MySQL cannot parse.

---

## PostgreSQL setup (Neon / Supabase / Railway)

### 1. Set DATABASE_URL

**ATS `.env.local`:**
```env
DATABASE_URL="postgresql://user:password@host:5432/workflow_ats?sslmode=require"
```

**HRMS `.env.local`:**
```env
DATABASE_URL="postgresql://user:password@host:5432/workflow_hrms?sslmode=require"
# Only add DIRECT_URL if you are using a connection pooler like Supabase's pgBouncer:
# DIRECT_URL="postgresql://user:password@host:5432/workflow_hrms?sslmode=require"
```

### 2. Run migrations

```bash
cd ats && npx prisma generate && npx prisma migrate deploy && node prisma/seed.js
cd ../hrms && npx prisma generate && npx prisma migrate deploy
```

---

## SQLite setup (local dev / single-server)

### 1. Set DATABASE_URL

```env
# ATS .env.local
DATABASE_URL="file:./prisma/dev.db"

# HRMS .env.local
DATABASE_URL="file:./prisma/dev.db"
```

### 2. Push and seed

```bash
cd ats && npx prisma generate && npx prisma db push && node prisma/seed.js
cd ../hrms && npx prisma generate && npx prisma db push
```

---

## Troubleshooting

### MySQL: `ER_TOO_LONG_KEY`
Upgrade to MySQL 8.0.28+. If stuck on 5.7, run:
```sql
SET GLOBAL innodb_large_prefix = ON;
SET GLOBAL innodb_file_format = Barracuda;
```

### MySQL: `Column 'xxx' cannot be null`
MySQL is stricter about NOT NULL defaults. Run `npx prisma db push --force-reset` to rebuild clean.

### PostgreSQL: `DIRECT_URL not set`
Only needed when using a connection pooler (Supabase PgBouncer). For direct connections, leave `DIRECT_URL` unset.

### Schema validation error
Run `npx prisma validate` to see specific issues.

---

## Landing site

The landing app (`/prisma/schema.prisma`) defaults to **SQLite** — ideal for a CMS blog with
low write volume. To move it to PostgreSQL or MySQL, just update its `DATABASE_URL`:

```env
# Upgrade landing to PostgreSQL
DATABASE_URL="postgresql://user:password@host:5432/workflow_landing"
```

No other changes needed — the schema is already multi-provider.

---

*Workflow.mk Suite — database-agnostic since v8.*
