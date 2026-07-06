# Database Setup Guide — DevLumiq Suite

ATS, HRMS, and the landing site work with **PostgreSQL, MySQL, and SQLite**.
Set `DATABASE_URL` — the build picks the correct Prisma schema automatically.

---

## How it works

Each app runs `scripts/detect-db-provider.js` before `prisma generate` (build / postinstall / setup):

| `DATABASE_URL` prefix | Schema used |
|---|---|
| `postgresql://` or `postgres://` | `prisma/schema.prisma` (default) |
| `mysql://` or `mysql2://` | `prisma/schema.mysql.prisma` |
| `file:` or `sqlite:` | `prisma/schema.sqlite.prisma` |

No manual schema swapping — just set the URL and run setup or deploy.

---

## Choosing your database

| Database | Best for |
|---|---|
| **PostgreSQL** | Production (Neon, Supabase, Railway, VPS) — **recommended for Vercel** |
| **MySQL 8.x** | cPanel shared hosting, existing MySQL server |
| **SQLite** | Local development, single-server low-traffic installs |

> **Vercel note:** SQLite (`file:./dev.db`) does **not** persist on serverless. Use PostgreSQL or MySQL in production.

---

## Quick setup (any database)

```bash
# ATS
cd ats
cp .env.example .env        # edit DATABASE_URL
node setup.js

# HRMS
cd ../hrms
cp .env.example .env
node setup.js

# Landing (blog CMS)
cd ..
cp .env.example .env.local
node setup.js
```

---

## MySQL setup (cPanel / shared hosting)

### 1. Create databases in cPanel

```
Database 1:  cpanelusername_ats
Database 2:  cpanelusername_hrms
User:        cpanelusername_devlumiq  (full privileges on both)
```

### 2. Set DATABASE_URL

**ATS `.env`:**
```env
DATABASE_URL="mysql://cpanelusername_devlumiq:password@localhost:3306/cpanelusername_ats"
```

**HRMS `.env`:**
```env
DATABASE_URL="mysql://cpanelusername_devlumiq:password@localhost:3306/cpanelusername_hrms"
```

### 3. Push schema and seed

```bash
cd ats && node setup.js
cd ../hrms && node setup.js
```

> Use `db push` for MySQL — do **not** run `prisma migrate deploy` (migrations contain PostgreSQL-specific SQL).

---

## PostgreSQL setup (Neon / Supabase / Railway)

### 1. Set DATABASE_URL

**ATS `.env`:**
```env
DATABASE_URL="postgresql://user:password@host:5432/devlumiq_ats?sslmode=require"
```

**HRMS `.env`:**
```env
DATABASE_URL="postgresql://user:password@host:5432/devlumiq_hrms?sslmode=require"
```

### 2. Run setup (includes migrations on PostgreSQL)

```bash
cd ats && node setup.js
cd ../hrms && node setup.js
```

---

## SQLite setup (local dev)

```env
# ATS .env
DATABASE_URL="file:./prisma/dev.db"

# HRMS .env
DATABASE_URL="file:./prisma/dev.db"

# Landing .env.local
DATABASE_URL="file:./prisma/blog.db"
```

```bash
cd ats && node setup.js
cd ../hrms && node setup.js
cd .. && node setup.js
```

---

## Vercel deployment

Set `DATABASE_URL` in each Vercel project (ATS, HRMS, landing):

```env
# Example — Neon PostgreSQL
DATABASE_URL="postgresql://user:pass@ep-xxx.region.aws.neon.tech/devlumiq_ats?sslmode=require"
```

The build script auto-detects the provider and generates the correct Prisma client.

After first deploy, run schema sync once (from your machine with the same `DATABASE_URL`):

```bash
cd ats && npx prisma db push && node prisma/seed.js
cd ../hrms && npx prisma db push
```

Or visit `/setup` on ATS/HRMS to bootstrap the Super Admin.

---

## Troubleshooting

### MySQL: `ER_TOO_LONG_KEY`
Upgrade to MySQL 8.0.28+.

### MySQL: `Column 'xxx' cannot be null`
Run `npx prisma db push --force-reset` to rebuild clean (destroys data).

### Schema validation error
```bash
node scripts/detect-db-provider.js   # in ats/ or hrms/
npx prisma validate
```

### Regenerate provider-specific schemas (after editing schema.prisma)
```bash
node scripts/generate-db-schemas.js
```

---

*DevLumiq Suite — PostgreSQL · MySQL · SQLite*
