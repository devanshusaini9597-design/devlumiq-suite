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

export function isHrmsSyncConfigured(): boolean {
  return Boolean(process.env.HRMS_INTERNAL_URL && process.env.HRMS_SYNC_SECRET);
}

/**
 * Shape of an application row (with the includes below) used to build the
 * HRMS sync payload. Kept loose to avoid coupling to generated Prisma types.
 */
interface ApplicationForSync {
  jobId: string;
  candidate: {
    name: string;
    email: string;
    phone?: string | null;
    skills?: unknown;
    candidateSkills?: Array<{ skill?: { name?: string | null } | null }> | null;
    offerLetters?: Array<{ startDate?: Date | null; status?: string | null; jobId?: string | null }> | null;
  };
  job: { title: string };
}

/**
 * Derives the HiredPayload from a loaded application. Shared by the live
 * stage-change path and the manual backfill/retry endpoint so both produce
 * identical payloads (skills merge + best-offer joining-date resolution).
 */
export function buildHiredPayload(
  application: ApplicationForSync,
  organizationId: string,
): HiredPayload {
  const rawSkills = application.candidate.skills as unknown;
  const resumeSkills = Array.isArray(rawSkills)
    ? rawSkills.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : [];
  const taxonomySkills = (application.candidate.candidateSkills ?? [])
    .map((cs) => cs.skill?.name)
    .filter((n): n is string => Boolean(n));
  const skillsTags = [...new Set([...resumeSkills, ...taxonomySkills])];

  const offers = application.candidate.offerLetters ?? [];
  const jobOffers = offers.filter((o) => o.jobId === application.jobId);
  const preferred =
    jobOffers.find((o) => o.status === 'accepted') ||
    jobOffers.find((o) => o.status === 'sent' || o.status === 'viewed') ||
    jobOffers[0] ||
    offers.find((o) => o.status === 'accepted') ||
    offers[0];

  const startISO = (() => {
    const d = preferred?.startDate;
    if (!d) return null;
    try {
      return d.toISOString().split('T')[0] ?? null;
    } catch {
      return null;
    }
  })();
  const joiningDate = startISO || new Date().toISOString().split('T')[0]!;

  return {
    name: application.candidate.name,
    email: application.candidate.email,
    phone: application.candidate.phone ?? null,
    jobTitle: application.job.title,
    organizationId,
    joiningDate,
    skillsTags,
  };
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
