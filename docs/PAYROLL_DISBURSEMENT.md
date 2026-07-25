# Country-aware payroll disbursement

Disbursement follows the company country from **Company Settings → address.country** (same profile as tax/statutory rules).

## Rail matrix

| Country | Live (BYOK) | Bank file (always) |
|---------|-------------|--------------------|
| India (IN) | RazorpayX → Cashfree | NEFT CSV |
| United States (US) | — | NACHA ACH |
| Germany (DE) | — | SEPA pain.001 XML |
| United Kingdom (GB) | — | BACS CSV |
| UAE (AE) | — | WPS SIF |
| Singapore (SG) | — | GIRO CSV |
| Australia (AU) | — | ABA CSV |
| Canada (CA) | — | EFT CSV |
| Philippines (PH) | — | PESONet CSV |
| Nigeria (NG) | — | NIP CSV |
| South Africa (ZA) | — | EFT CSV |
| North Macedonia (MK) | — | Bank transfer CSV |

India live APIs are **never** used for US/EU companies (and vice versa).

## Flow

1. Run Payroll → step **Bank disbursement**
2. Engine picks rails for `profile.countryCode`
3. If live keys configured (India) → API payouts
4. Else → country bank file stored on the run + **Download** in the UI
5. Upload that file to your bank / payroll processor

Configure live keys: **HRMS → Settings → Integrations**.
