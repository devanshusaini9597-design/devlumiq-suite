type ApplicationStage = string;

/** Map known stage codes to UI display strings */
export const STAGE_TO_DISPLAY: Record<string, string> = {
  APPLIED: 'Applied',
  SCREENING: 'Screening',
  INTERVIEW: 'Interview',
  OFFER: 'Offer',
  HIRED: 'Hired',
  JOINED: 'Joined',
  REJECTED: 'Rejected',
  DROPPED: 'Dropped',
};

const DISPLAY_TO_STAGE: Record<string, string> = {
  Applied: 'APPLIED',
  Screening: 'SCREENING',
  Interview: 'INTERVIEW',
  Offer: 'OFFER',
  Hired: 'HIRED',
  Joined: 'JOINED',
  Rejected: 'REJECTED',
  Dropped: 'DROPPED',
};

/** Convert TECHNICAL_ROUND → Technical Round */
function codeToTitle(code: string): string {
  return code
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

/** Convert any display label → storage code (supports custom stages) */
export function labelToStageCode(label: string): string {
  const trimmed = String(label ?? '').trim();
  if (!trimmed) return '';
  const known =
    DISPLAY_TO_STAGE[trimmed] ??
    Object.entries(DISPLAY_TO_STAGE).find(([k]) => k.toLowerCase() === trimmed.toLowerCase())?.[1];
  if (known) return known;
  return trimmed
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');
}

export function stageToDisplay(stage: string): string {
  if (!stage) return 'Applied';
  if (STAGE_TO_DISPLAY[stage]) return STAGE_TO_DISPLAY[stage];
  // Already display-form (Title Case / mixed)
  if (stage !== stage.toUpperCase() || !/[A-Z]/.test(stage)) return stage;
  return codeToTitle(stage);
}

export function displayToStage(display: string): string | null {
  const trimmed = String(display ?? '').trim();
  if (!trimmed) return null;
  const known =
    DISPLAY_TO_STAGE[trimmed] ??
    Object.entries(DISPLAY_TO_STAGE).find(([k]) => k.toLowerCase() === trimmed.toLowerCase())?.[1];
  if (known) return known;
  // Already a known code
  if (STAGE_TO_DISPLAY[trimmed.toUpperCase()]) return trimmed.toUpperCase();
  const custom = labelToStageCode(trimmed);
  return custom || null;
}

export type { ApplicationStage };
