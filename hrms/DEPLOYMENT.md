# DevLumiq Suite HRMS — Deployment Guide

This guide covers deploying DevLumiq Suite HRMS to production. Three paths are documented:
Vercel (recommended), any Node.js server, and Docker.

---

## Prerequisites

- Node.js 20 or later
- PostgreSQL 14 or later (Neon, Supabase, Railway, or self-hosted)
- SMTP credentials for transactional email (invitation and password-reset emails)
- A `SESSION_SECRET` value — generate a strong random string:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

---

## 1. Database Setup

The project uses **Prisma ORM** with a PostgreSQL database.

### Option A — Push schema directly (fastest for new installations)

```bash
# Set DATABASE_URL in your environment first, then:
npx prisma db push
```

This creates all tables without a migration history. Recommended for new deployments.

### Option B — Apply the included migration

```bash
npx prisma migrate deploy
```

This applies `prisma/migrations/0001_init/migration.sql` via Prisma Migrate, which tracks
migration history in a `_prisma_migrations` table. Recommended if you plan to customise
the schema and manage future schema changes as numbered migrations.

### Seed the demo company

```bash
npm run db:seed
```

This creates the **Demo Company** workspace and its demo user accounts. Skip this step
if you do not want demo data in production.

---

## 2. Environment Variables

Copy `.env.example` to `.env.local` (development) or set these as environment variables
in your hosting dashboard (production).

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string (pooling URL for serverless) |
| `DIRECT_URL` | ✅ on Neon/Supabase | Direct (non-pooled) connection string for Prisma Migrate |
| `SESSION_SECRET` | ✅ | Random 32-byte hex string — signs HMAC session cookies |
| `NEXT_PUBLIC_APP_URL` | ✅ | Full URL of the deployed app, used in invitation & reset email links |
| `SMTP_HOST` | Recommended | SMTP server hostname |
| `SMTP_PORT` | Recommended | SMTP port (usually 587) |
| `SMTP_SECURE` | Recommended | `true` for TLS/465, `false` for STARTTLS/587 |
| `SMTP_USER` | Recommended | SMTP authentication username |
| `SMTP_PASS` | Recommended | SMTP authentication password |
| `SMTP_FROM_NAME` | Optional | Display name for outbound emails (default: `DevLumiq Suite HRMS`) |
| `SMTP_FROM_EMAIL` | Optional | From address for outbound emails |
| `BLOB_READ_WRITE_TOKEN` | Optional | Vercel Blob token — enables direct file uploads in `/api/hrms/upload` |

> **If SMTP variables are not set**, transactional emails are printed to the server console
> instead of being sent. The application continues to function normally.

---

## 3. Deploy to Vercel

1. Push the repository to GitHub / GitLab.
2. Import the project in the [Vercel dashboard](https://vercel.com/new).
3. Add the **Neon Postgres** (or another Postgres) integration under **Storage**.
4. Set all required environment variables in **Project Settings → Environment Variables**.
5. Deploy. Vercel runs `npm install` and `npm run build` automatically.

After the first deploy, run the schema push from the Vercel CLI or a one-off build step:

```bash
npx vercel env pull .env.local   # pull remote vars locally
npx prisma db push               # push schema to the remote DB
npm run db:seed                  # seed demo data (optional)
```

---

## 4. Deploy to a Node.js Server

```bash
# Install dependencies
npm ci --omit=dev

# Set environment variables (or create .env.local)

# Push database schema
npx prisma db push

# Seed demo data (optional)
npm run db:seed

# Build
npm run build

# Start
npm start
```

Use a process manager such as [PM2](https://pm2.keymetrics.io/) to keep the process running:

```bash
pm2 start npm --name "devlumiq-hrms" -- start
pm2 save
```

---

## 5. Rate Limiting

### Current implementation — in-memory

`src/lib/rate-limit.ts` provides a lightweight in-memory rate limiter used on the
`/api/auth/login`, `/api/auth/signup`, and `/api/auth/forgot-password` endpoints.

**Defaults:**

| Parameter | Value |
|---|---|
| Max attempts before block | 5 |
| Sliding window | 15 minutes |
| Block duration | 30 minutes |

**Limitations of the in-memory store:**
- State is not shared between Node.js workers / serverless function instances.
- State is lost on server restart.
- Suitable for single-instance deployments and development.

### Upgrading to Upstash Redis (production-recommended)

For multi-instance or serverless deployments, replace the in-memory store with
[Upstash Redis](https://upstash.com/) via the `@upstash/ratelimit` package.

**Step 1 — Install the package**

```bash
npm install @upstash/ratelimit @upstash/redis
```

**Step 2 — Add environment variables**

```
UPSTASH_REDIS_REST_URL="https://your-redis-id.upstash.io"
UPSTASH_REDIS_REST_TOKEN="your-upstash-token"
```

**Step 3 — Replace `src/lib/rate-limit.ts`**

```typescript
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

const limiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, '15m'),
});

export async function checkRateLimit(key: string) {
  const { success, remaining, reset } = await limiter.limit(key);
  return {
    allowed: success,
    remaining,
    retryAfter: success ? undefined : Math.ceil((reset - Date.now()) / 1000),
  };
}

export function getRateLimitKey(request: Request, prefix: string): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim() ?? '127.0.0.1';
  return `${prefix}:${ip}`;
}
```

The call signature of `checkRateLimit` and `getRateLimitKey` is preserved, so no
other source files need to change.

---

## 6. Email

DevLumiq Suite HRMS sends transactional emails for:

- Employee invitation (new account welcome + set-password link)
- Password reset
- Leave request approved / rejected
- Expense claim approved / rejected
- Timesheet approved / rejected

All emails are sent via Nodemailer using the `SMTP_*` environment variables.
For production, any standards-compliant SMTP provider works:
[Resend](https://resend.com), [SendGrid](https://sendgrid.com),
[Postmark](https://postmarkapp.com), [AWS SES](https://aws.amazon.com/ses/), etc.

Example — Resend SMTP bridge:

```
SMTP_HOST="smtp.resend.com"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER="resend"
SMTP_PASS="re_xxxxxxxxxxxxxxxxxxxx"
SMTP_FROM_EMAIL="no-reply@yourdomain.com"
```

---

## 7. File Uploads

`POST /api/hrms/upload` currently accepts a `{ url }` JSON body to register an
externally hosted URL (e.g. an image uploaded directly to an S3 bucket or CDN from
the client).

To enable direct server-side uploads via **Vercel Blob**:

1. Add the Vercel Blob storage integration in the Vercel dashboard.
2. Set `BLOB_READ_WRITE_TOKEN` in your environment variables.
3. Uncomment the Vercel Blob section in `src/app/api/hrms/upload/route.ts`.

---

## 8. Security Checklist

Before going live with real employee data, verify:

- [ ] `SESSION_SECRET` is a unique, cryptographically random string (≥ 32 bytes).
- [ ] `DATABASE_URL` uses a scoped database user — not a superuser.
- [ ] The application is served over HTTPS only.
- [ ] `NODE_ENV=production` is set (enables secure cookie flag).
- [ ] SMTP credentials are for a dedicated sending identity, not a personal mailbox.
- [ ] The demo company (**Demo Company**) is not seeded into a production instance
      that will hold real employee data, or it is removed after testing.
