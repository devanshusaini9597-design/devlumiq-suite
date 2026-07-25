# Background jobs (ATS)

ATS ships a serverless-friendly job queue so email, outbound webhooks, resume parsing, and calendar sync do not block the HTTP request cycle on Vercel.

## Modes

| Priority | Backend | Env | Notes |
|----------|---------|-----|--------|
| 1 | **Upstash QStash** (recommended on Vercel) | `QSTASH_TOKEN` + `NEXT_PUBLIC_APP_URL` + `JOB_WORKER_SECRET` | QStash POSTs each job to `/api/internal/jobs/run` |
| 2 | **Upstash Redis REST** | `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` + `JOB_WORKER_SECRET` | Jobs are `RPUSH`ed to list `job-queue`; drain with cron |
| 3 | **Inline** | (none) | `setImmediate` — fine for local/dev only |

`REDIS_URL` alone is not enough for the REST path; use Upstash Redis REST credentials (or QStash).

## Worker auth

Every call to `/api/internal/jobs/run` must send:

```http
X-Job-Secret: <JOB_WORKER_SECRET>
```

In production the endpoint returns **503** if `JOB_WORKER_SECRET` is unset.

## Redis drain cron

If you use Redis mode (not QStash), schedule a minute cron:

```bash
curl -X POST "https://<ats-host>/api/internal/jobs/run?drain=1&limit=20" \
  -H "X-Job-Secret: $JOB_WORKER_SECRET"
```

## Job types

| Name | Purpose |
|------|---------|
| `email.send` | Outbound SMTP |
| `webhook.deliver` | Customer outbound webhooks (`dispatchOrgWebhooks`) |
| `resume.parse` | Async resume parse (auto when queue configured) |
| `notification.slack` / `notification.teams` | Chat notifications |
| `calendar.sync` | Google/Outlook event sync |
| `audit.export` | SIEM audit export callback |

## Resume parsing

`POST /api/candidates/:id/resume/parse`:

- Queues automatically when QStash or Redis is configured
- Force sync: `async=false` or `?async=0`
- Force async: `async=true` or `?async=1`
