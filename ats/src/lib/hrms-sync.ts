/**
 * hrms-sync.ts
 * ATS → HRMS bridge: when a candidate is marked HIRED in ATS, this module
 * creates the corresponding employee record in the HRMS instance via its
 * internal REST API.
 *
 * Environment variables required in ATS (.env.local):
 *   HRMS_INTERNAL_URL    - Base URL of the HRMS app, e.g. https://hrms.yourdomain.com
 *   HRMS_SYNC_SECRET     - Shared secret set identically in HRMS (.env.local)
 *                          as HRMS_SYNC_SECRET. Used to authenticate sync calls.
 */

export interface HiredPayload {
  /** Candidate's full name */
  name: string;
  /** Candidate's email address */
  email: string;
  /** Phone number (optional) */
  phone?: string | null;
  /** ATS job title the candidate was hired for */
  jobTitle: string;
  /** ATS organizationId — mapped to HRMS companyId */
  organizationId: string;
  /** ISO date (YYYY-MM-DD) — prefer accepted offer startDate, else today */
  joiningDate: string;
  /** Skill tags from resume JSON + taxonomy (optional) */
  skillsTags?: string[];
}

export interface SyncResult {
  ok: boolean;
  employeeId?: string;
  employeeCode?: string;
  onboardingId?: string;
  error?: string;
}

/**
 * Pushes a newly-hired candidate to HRMS as a draft employee (+ onboarding).
 * Returns { ok: true, employeeId } on success, { ok: false, error } on failure.
 * Failures are non-fatal — the ATS update has already succeeded.
 */
export async function syncHiredCandidateToHRMS(
  payload: HiredPayload,
): Promise<SyncResult> {
  const hrmsUrl = process.env.HRMS_INTERNAL_URL;
  const syncSecret = process.env.HRMS_SYNC_SECRET;

  if (!hrmsUrl || !syncSecret) {
    // HRMS sync not configured — silently skip (feature is optional)
    return { ok: false, error: 'HRMS sync not configured (HRMS_INTERNAL_URL / HRMS_SYNC_SECRET missing)' };
  }

  const [firstName, ...rest] = payload.name.trim().split(' ');
  const lastName = rest.join(' ') || '-';
  const skillsTags = (payload.skillsTags ?? [])
    .map((s) => String(s).trim())
    .filter(Boolean)
    .slice(0, 40);

  try {
    const res = await fetch(`${hrmsUrl}/api/hrms/sync/employee`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-sync-secret': syncSecret,
      },
      body: JSON.stringify({
        firstName,
        lastName,
        email: payload.email,
        phone: payload.phone ?? undefined,
        jobTitle: payload.jobTitle,
        atsOrganizationId: payload.organizationId,
        joiningDate: payload.joiningDate,
        skillsTags,
      }),
      // Timeout after 8 s — don't block ATS response for HRMS issues
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      const body = await res.text();
      return { ok: false, error: `HRMS responded ${res.status}: ${body}` };
    }

    const data = await res.json();
    return {
      ok: true,
      employeeId: data.employeeId,
      employeeCode: data.employeeCode,
      onboardingId: data.onboardingId,
    };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}
