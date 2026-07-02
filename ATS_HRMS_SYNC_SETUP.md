# ATS ↔ HRMS Sync — Setup Guide for Stambol / PROCESS IN

> **Who this is for:** The person deploying Workflow.mk for the first time, or onboarding a new client company.  
> **Time required:** ~10 minutes per company.

---

## How the sync works

When a candidate is **moved to Hired** in the ATS, a webhook fires to the HRMS and automatically creates:
- An Employee record (pre-filled from the candidate profile)
- A User account with an invite email
- An Onboarding task list

This sync is **per-company / per-tenant**. Each company in the ATS must be linked to the corresponding company in the HRMS before hiring.

---

## Step-by-step setup (per company)

### 1. Create the company in both apps first

Before linking, the company must exist in **both** systems:

- **ATS:** Create the company via Super Admin → Tenants → New, or via the `/setup` onboarding flow.
- **HRMS:** Create the company the same way.

Make sure the company names match (they don't need to be identical, but it helps for debugging).

### 2. Link the ATS org to the HRMS company

Use the **HRMS Super Admin UI** to set the link — no database access required:

1. Log into HRMS as a `SUPER_ADMIN` account and navigate to **Super Admin → Tenants**.
2. Find the company row and click the **Link icon** (chain link) in the Actions column.
   - A linked company shows a solid teal chain icon; an unlinked one shows a broken grey icon.
3. In the panel that opens, paste the **ATS Organisation ID** and click **Link Organisation**.
   - Find the ATS org ID in **ATS Super Admin → Tenants** — copy the ID from that table.

The link takes effect immediately. The icon updates and the sync will work on the next hire.

> **Alternative (direct DB):** If you prefer a SQL approach, the same result can be achieved with:
> ```sql
> UPDATE "Company" SET "atsOrgId" = '<ats-org-id>' WHERE "id" = '<hrms-company-id>';
> ```

### 3. Pre-create required HRMS data before the first hire

The sync will **fail with a 422 error** if these don't exist in the HRMS for that company:

| Required data | Why | Where to create it |
|---|---|---|
| At least one **Department** | Employee needs a department | HRMS → Settings → Departments |
| At least one **Designation** | Employee needs a job title | HRMS → Settings → Designations |
| At least one **Salary Structure** | Employee record needs a CTC template | HRMS → Payroll → Salary Structures |

> **Rule of thumb:** Before moving the first candidate to Hired in the ATS, log into the HRMS for that company and confirm the above exist.

### 4. Verify the shared secret matches

In both `.env` files, these two variables **must be identical**:

```env
# In ATS .env
HRMS_SYNC_SECRET=your-shared-secret-here

# In HRMS .env  
HRMS_SYNC_SECRET=your-shared-secret-here
```

If they don't match, sync requests return `401 Unauthorized` and silently drop.

### 5. Test the sync

1. In the ATS, open any candidate and move them to **Hired**.
2. In the HRMS, go to **Employees** — the new employee should appear within 2–3 seconds.
3. Check the HRMS server logs for any sync errors if the employee doesn't appear.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Employee not created after hiring | `atsOrgId` not set on HRMS company | Use HRMS Super Admin → Tenants → Link icon (Step 2) |
| Sync returns 422 | Missing Department, Designation, or Salary Structure | Create them in HRMS (Step 3) |
| Sync returns 401 | `HRMS_SYNC_SECRET` mismatch | Check both `.env` files (Step 4) |
| Sync returns 404 | HRMS app not reachable from ATS server | Check `HRMS_INTERNAL_URL` in ATS `.env` — use internal/private URL, not the public one |
| Duplicate employee created | Candidate hired twice or sync retried | Delete the duplicate via HRMS Super Admin → Employees |

---

## Environment variables quick-reference

```env
# ATS .env
HRMS_INTERNAL_URL=https://hr.workflow.mk          # or http://hrms:3000 if on same Docker network
HRMS_SYNC_SECRET=<must match HRMS>

# HRMS .env
ATS_URL=https://ats.workflow.mk
HRMS_SYNC_SECRET=<must match ATS>
SSO_SHARED_SECRET=<must match ATS>
```

---

## What syncs automatically

| ATS field | HRMS field |
|---|---|
| Candidate first name | `Employee.firstName` |
| Candidate last name | `Employee.lastName` |
| Candidate email | `Employee.workEmail` + `User.email` |
| Job title (from the job posting) | `Employee.designation` (matched by name) |
| Department (from the job posting) | `Employee.department` (matched by name) |
| Hire date (today) | `Employee.hireDate` |

**What does NOT sync automatically:**
- Salary / CTC (must be set manually in HRMS after onboarding)
- Phone number
- Address
- Documents

---

*Last updated: June 2026 — Workflow.mk v7*
