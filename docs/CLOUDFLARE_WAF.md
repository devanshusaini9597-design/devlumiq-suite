# Cloudflare WAF / edge rate limits

App-level rate limits (`ats|hrms/src/lib/rate-limit.ts`) are **defense in depth**. For production SaaS, put Cloudflare (or equivalent) in front of ATS, HRMS, and the landing app.

## Recommended zones

Point DNS for:

- ATS careers + app (`ats.example.com`)
- HRMS (`hrms.example.com`)
- Landing / status (`www.example.com`)

Enable **Proxy** (orange cloud) so WAF and Bot Fight Mode apply.

## Client IP

Both apps prefer `CF-Connecting-IP` when reading the client address for rate limiting. Keep Cloudflare as the only trusted reverse proxy, or spoofing is possible.

## Suggested rate-limiting rules

| Path pattern | Suggestion |
|--------------|------------|
| `/api/auth/login`, `/api/auth/mfa/*` | 10 req / min / IP |
| `/api/careers/apply` | 20 req / 15 min / IP (also limited in-app) |
| `/api/careers/jobs` | 120 req / 15 min / IP |
| `/api/webhooks/*` | Allow listed provider IPs where possible; otherwise high limit + signature verification |
| `/api/platform/internal/*` | Block at edge entirely (VPN / private network / allowlist only) |

## Bot Fight / managed rules

- Enable Bot Fight Mode (or Super Bot Fight on Pro+).
- Managed OWASP ruleset: challenge or block SQLi / XSS classes on public forms.
- Challenge anonymous traffic to `/api/careers/*` that fails JS detection if abuse spikes.

## Webhook endpoints

Do **not** put CAPTCHA in front of:

- `/api/webhooks/email/ses`
- `/api/webhooks/email/sendgrid`
- `/api/webhooks/twilio`, `/api/webhooks/whatsapp`, `/api/billing/webhook`

Prefer IP allowlists (AWS SNS, Twilio, Stripe published ranges) + shared secrets already enforced in code.

## Checklist

1. Proxy all public hostnames through Cloudflare.
2. Confirm `CF-Connecting-IP` appears on origin requests.
3. Add path rate rules above.
4. Restrict `/api/platform/internal/*` to landing server IPs.
5. Keep in-app limits enabled (careers apply/jobs already call `rateLimitAsync`).
