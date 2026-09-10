/**
 * Client-side customizable candidate field options
 * (sources, status labels, experience bands, positions, skills).
 * Persisted in localStorage under ats-candidate-field-options-v1.
 */

export const CANDIDATE_FIELD_OPTIONS_KEY = 'ats-candidate-field-options-v1';

export type CandidateFieldOptions = {
  sources: string[];
  statuses: string[];
  experienceBands: string[];
  positions: string[];
  skills: string[];
};

export type FieldOptionKind = keyof CandidateFieldOptions;

export const STARTER_SETS: CandidateFieldOptions = {
  sources: [
    'LinkedIn',
    'Indeed',
    'Referral',
    'Company Website',
    'Glassdoor',
    'Agency',
    'Career Fair',
    'Other',
  ],
  statuses: [
    'Applied',
    'Screening',
    'Interview',
    'Offer',
    'Hired',
    'Joined',
    'Rejected',
    'Dropped',
  ],
  experienceBands: ['0-2', '3-5', '6-10', '10+'],
  positions: [
    'Software Engineer',
    'Senior Software Engineer',
    'Product Manager',
    'Designer',
    'Data Analyst',
    'Sales Representative',
    'Customer Success Manager',
    'Marketing Manager',
    'HR Business Partner',
    'Operations Manager',
  ],
  skills: [
    'Communication',
    'Leadership',
    'Project Management',
    'React',
    'TypeScript',
    'Python',
    'SQL',
    'Salesforce',
    'Excel',
    'Customer Service',
  ],
};

export const DEFAULT_FIELD_OPTIONS: CandidateFieldOptions = {
  sources: [...STARTER_SETS.sources],
  statuses: [...STARTER_SETS.statuses],
  experienceBands: [...STARTER_SETS.experienceBands],
  positions: [...STARTER_SETS.positions],
  skills: [...STARTER_SETS.skills],
};

function uniquePreserveOrder(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const v = String(raw ?? '').trim();
    if (!v) continue;
    const key = v.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(v);
  }
  return out;
}

export function normalizeFieldOptions(
  partial?: Partial<CandidateFieldOptions> | null,
): CandidateFieldOptions {
  return {
    sources: uniquePreserveOrder(partial?.sources ?? DEFAULT_FIELD_OPTIONS.sources),
    statuses: uniquePreserveOrder(partial?.statuses ?? DEFAULT_FIELD_OPTIONS.statuses),
    experienceBands: uniquePreserveOrder(
      partial?.experienceBands ?? DEFAULT_FIELD_OPTIONS.experienceBands,
    ),
    positions: uniquePreserveOrder(partial?.positions ?? DEFAULT_FIELD_OPTIONS.positions),
    skills: uniquePreserveOrder(partial?.skills ?? DEFAULT_FIELD_OPTIONS.skills),
  };
}

/** Merge starter values into current lists without removing custom entries. */
export function mergeFieldOptions(
  current: CandidateFieldOptions,
  starters: CandidateFieldOptions = STARTER_SETS,
): CandidateFieldOptions {
  return {
    sources: uniquePreserveOrder([...current.sources, ...starters.sources]),
    statuses: uniquePreserveOrder([...current.statuses, ...starters.statuses]),
    experienceBands: uniquePreserveOrder([
      ...current.experienceBands,
      ...starters.experienceBands,
    ]),
    positions: uniquePreserveOrder([...current.positions, ...starters.positions]),
    skills: uniquePreserveOrder([...current.skills, ...starters.skills]),
  };
}

/** Replace current options with starters (after user confirm). */
export function replaceWithStarters(
  starters: CandidateFieldOptions = STARTER_SETS,
): CandidateFieldOptions {
  return normalizeFieldOptions(starters);
}

export function loadFieldOptions(): CandidateFieldOptions {
  if (typeof window === 'undefined') return normalizeFieldOptions(DEFAULT_FIELD_OPTIONS);
  try {
    const raw = localStorage.getItem(CANDIDATE_FIELD_OPTIONS_KEY);
    if (!raw) return normalizeFieldOptions(DEFAULT_FIELD_OPTIONS);
    const parsed = JSON.parse(raw) as Partial<CandidateFieldOptions>;
    return normalizeFieldOptions(parsed);
  } catch {
    return normalizeFieldOptions(DEFAULT_FIELD_OPTIONS);
  }
}

export const FIELD_OPTIONS_CHANGED_EVENT = 'ats-candidate-field-options-changed';

export function saveFieldOptions(options: CandidateFieldOptions): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized = normalizeFieldOptions(options);
    localStorage.setItem(CANDIDATE_FIELD_OPTIONS_KEY, JSON.stringify(normalized));
    window.dispatchEvent(
      new CustomEvent(FIELD_OPTIONS_CHANGED_EVENT, { detail: normalized }),
    );
  } catch {
    // ignore quota / private mode
  }
}

/** Subscribe to status/field option updates (same-tab + cross-tab). */
export function subscribeFieldOptions(
  listener: (opts: CandidateFieldOptions) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const onCustom = (e: Event) => {
    const detail = (e as CustomEvent<CandidateFieldOptions>).detail;
    listener(detail ? normalizeFieldOptions(detail) : loadFieldOptions());
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === CANDIDATE_FIELD_OPTIONS_KEY) listener(loadFieldOptions());
  };
  window.addEventListener(FIELD_OPTIONS_CHANGED_EVENT, onCustom);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(FIELD_OPTIONS_CHANGED_EVENT, onCustom);
    window.removeEventListener('storage', onStorage);
  };
}

/** Map display status label → pipeline stage code for search API. */
export const STATUS_LABEL_TO_STAGE: Record<string, string> = {
  Applied: 'APPLIED',
  Screening: 'SCREENING',
  Interview: 'INTERVIEW',
  Offer: 'OFFER',
  Hired: 'HIRED',
  Joined: 'JOINED',
  Rejected: 'REJECTED',
  Dropped: 'DROPPED',
};

export function statusLabelToStage(label: string): string | undefined {
  if (!label) return undefined;
  const trimmed = label.trim();
  if (!trimmed) return undefined;

  const direct = STATUS_LABEL_TO_STAGE[trimmed];
  if (direct) return direct;

  const lower = trimmed.toLowerCase();
  for (const [k, v] of Object.entries(STATUS_LABEL_TO_STAGE)) {
    if (k.toLowerCase() === lower) return v;
  }

  // Custom labels → UPPER_SNAKE storage code
  const custom = trimmed
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');
  return custom || undefined;
}

export function formatExperienceBandLabel(band: string): string {
  const b = band.trim();
  if (!b) return b;
  if (b.endsWith('+')) return `${b} years`;
  if (b.includes('-')) return `${b} years`;
  return b;
}
