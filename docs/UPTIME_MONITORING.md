# Uptime Monitoring Checklist

Configure an external monitor (Better Uptime, UptimeRobot, Pingdom, etc.) against each production app.

## Health endpoints

| App | URL | Expected |
|-----|-----|----------|
| ATS | `https://<ats-host>/api/health` | HTTP 200, JSON `status: "ok"` |
| HRMS | `https://<hrms-host>/api/health` | HTTP 200 (or 207 degraded), JSON `status: "ok"` |
| Landing (if deployed) | `https://<landing-host>/api/health` or `/` | HTTP 200 |
| Public status page | `https://<landing-host>/status` | Live probes via `/api/status` (ATS + HRMS health) |

ATS response shape (simplified):

```json
{
  "status": "ok",
  "timestamp": "...",
  "uptime": 12345,
  "db": { "status": "connected", "latencyMs": 12 }
}
```

Treat HTTP **503** (ATS) or `status: "error"` (HRMS) as down. Treat HRMS **207** / `degraded` as warn (page on-call, do not full-page).

---

## Better Uptime

1. Create a **HTTP(s)** monitor per app health URL.
2. Interval: **30s–1m** for production.
3. Assertions:
   - Status code is 200 (ATS) / 200 or 207 (HRMS).
   - Body contains `"status":"ok"` (keyword or JSON path).
4. Regions: enable at least two geographic checks.
5. Alert channels: Slack / PagerDuty / email; escalate after 2 failed checks.
6. Maintenance windows: pause monitors during planned deploys.

---

## UptimeRobot

1. Add **HTTP(s)** monitors for each `/api/health` URL.
2. Monitoring interval: **5 minutes** (free) or **1 minute** (paid).
3. Keyword monitoring: `ok` or `"status":"ok"`.
4. Alert contacts: on-call email + Slack webhook.
5. Public status page (optional): link from status.devlumiq.com or docs.

---

## Suggested additional checks

| Check | Why |
|-------|-----|
| `GET /login` | Catches CDN / Next.js routing failures |
| TLS certificate expiry | Alert 14 days before expiry |
| DNS | Apex + www resolve correctly |
| Synthetic login (paid tools) | Catches auth/DB issues health may miss |

## On-call playbook (short)

1. Open health URL in browser; note `db.status` and latency.
2. Check host provider status (Vercel / Railway / VPS).
3. Check recent deploys and error logs (Sentry if `SENTRY_DSN` set).
4. If DB disconnected: verify `DATABASE_URL`, connection limits, and provider outage.
5. Post incident note; clear monitor after recovery.
