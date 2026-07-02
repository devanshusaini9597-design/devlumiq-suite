# Cross-App SSO Setup — ATS ↔ HRMS

Enables one-click login between ATS and HRMS.
Users click "Open HRMS" in the ATS sidebar → land in HRMS dashboard, already logged in.
Same in reverse: HRMS → ATS.

---

## How it works

```
ATS user clicks "Open HRMS"
  → POST /api/sso/generate  (ATS)
  → ATS creates signed 10-minute single-use token in its DB
  → Returns redirect URL: https://hr.yourdomain.com/sso/login?token=...&email=...
  → Browser opens HRMS /sso/login page
  → HRMS page POSTs to /api/sso/consume
  → HRMS calls ATS /api/sso/validate (internal, secret-protected)
  → ATS marks token used, confirms email match
  → HRMS looks up AuthUser by email, sets hrms_session cookie
  → HRMS redirects to /hrms/dashboard ✓
```

---

## Required .env additions

### ATS `.env`
```env
HRMS_URL=https://hr.yourdomain.com       # Base URL of the HRMS app
HRMS_SYNC_SECRET=your-shared-secret-here # Already exists for HRMS sync
SSO_SHARED_SECRET=your-sso-secret-here   # New — generate with: openssl rand -hex 32
```

### HRMS `.env`
```env
ATS_URL=https://ats.yourdomain.com       # Base URL of the ATS app
HRMS_SYNC_SECRET=your-shared-secret-here # Same value as ATS
SSO_SHARED_SECRET=your-sso-secret-here   # Same value as ATS
SESSION_SECRET=your-session-secret-here  # Already exists in HRMS
```

> `SSO_SHARED_SECRET` must be identical in both `.env` files.
> Generate once: `openssl rand -hex 32`

---

## Database migrations

Run these AFTER adding the files:

```bash
# ATS
cd ats
npx prisma migrate dev --name add_sso_tokens
# Or for production: npx prisma migrate deploy

# HRMS
cd hrms
npx prisma migrate dev --name add_sso_tokens
```

Or if using `db push`:
```bash
cd ats && npx prisma db push
cd ../hrms && npx prisma db push
```

---

## Files to add

### ATS
| File | Action |
|------|--------|
| `ats/prisma/migrations/0003_sso/migration.sql` | New migration |
| `ats/prisma/sso_schema_addition.prisma` | Add `SsoToken` model to schema.prisma |
| `ats/src/app/api/sso/generate/route.ts` | New API route |
| `ats/src/app/api/sso/validate/route.ts` | New API route (internal) |
| `ats/src/app/api/sso/ats-consume/route.ts` | New API route (HRMS→ATS direction) |
| `ats/src/app/sso/login/page.tsx` | New page |
| `ats/src/components/SsoLaunchButton.tsx` | New component |

### HRMS
| File | Action |
|------|--------|
| `hrms/prisma/migrations/0004_sso/migration.sql` | New migration |
| `hrms/prisma/sso_schema_addition.prisma` | Add `SsoToken` model to schema.prisma |
| `hrms/src/app/api/sso/generate/route.ts` | New API route |
| `hrms/src/app/api/sso/consume/route.ts` | New API route |
| `hrms/src/app/api/sso/hrms-validate/route.ts` | New API route (internal) |
| `hrms/src/app/sso/login/page.tsx` | New page |
| `hrms/src/components/hrms/SsoLaunchButton.tsx` | New component |

---

## Add the button to dashboards

### ATS — add to `DashboardLayout.tsx` (or wherever the sidebar is)
```tsx
import SsoLaunchButton from '@/components/SsoLaunchButton';

// Inside sidebar JSX:
<SsoLaunchButton />
```

### HRMS — add to HRMS dashboard layout
```tsx
import SsoLaunchButton from '@/components/hrms/SsoLaunchButton';

<SsoLaunchButton />
```

---

## Schema additions

Add this to `ats/prisma/schema.prisma` (and `hrms/prisma/schema.prisma`)
at the bottom, and add `ssoTokens SsoToken[]` to the `User` (or `AuthUser`) model:

**ATS schema.prisma:**
```prisma
// On the User model, add:
ssoTokens  SsoToken[]

// New model:
model SsoToken {
  id        String    @id @default(cuid())
  token     String    @unique
  userId    String
  email     String
  targetApp String
  expiresAt DateTime
  usedAt    DateTime?
  createdAt DateTime  @default(now())
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([token])
  @@index([userId])
}
```

**HRMS schema.prisma:** same but `user AuthUser @relation(...)`.

---

## Security notes

- Tokens are single-use — replaying a used token returns 401
- Tokens expire after 10 minutes
- Signature uses HMAC-SHA256 with `SSO_SHARED_SECRET`
- Token validation crosses app boundary via `HRMS_SYNC_SECRET` (existing secret)
- The `/api/sso/validate` and `/api/sso/hrms-validate` endpoints are internal-only,
  protected by the sync secret header `x-sync-secret`
- If `HRMS_URL`/`ATS_URL`/`SSO_SHARED_SECRET` are not set, SSO gracefully returns 503
  and the button shows an error — no crash, no data exposure

---

## What happens if a user has no account in the target app?

- ATS→HRMS: if no `AuthUser` exists in HRMS with that email, HRMS returns:
  "No HRMS account found. An HR Admin must invite you first."
- HRMS→ATS: same — ATS checks for an active `User` record.

This is correct behaviour — SSO bridges sessions, it doesn't auto-provision accounts
across apps. The admin must invite/create the user in both apps first.

