/** Shared portal display helpers — enterprise labels, no raw enums or sentinel limits. */

const UNLIMITED_SEAT_SENTINEL = 99_999;

export function prettyPlan(value: string | null | undefined): string {
  if (!value) return '—';
  return String(value)
    .split(/\s*\/\s*/)
    .map((part) =>
      part
        .trim()
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase()),
    )
    .join(' / ');
}

export function isUnlimitedSeats(limit: number | null | undefined): boolean {
  if (limit == null) return true;
  if (limit < 0) return true;
  return limit >= UNLIMITED_SEAT_SENTINEL;
}

/** Normalize API seat caps: 999999 / -1 → null (not capped). */
export function normalizeSeatLimit(limit: number | null | undefined): number | null {
  if (limit == null) return null;
  if (isUnlimitedSeats(limit)) return null;
  return limit;
}

/** Active seats display — never shows “Unlimited”. */
export function formatSeatUsage(used: number, limit: number | null | undefined): string {
  const cap = normalizeSeatLimit(limit);
  if (cap == null) return used.toLocaleString();
  return `${used.toLocaleString()} / ${cap.toLocaleString()}`;
}

export function formatSeatLimit(limit: number | null | undefined): string {
  const cap = normalizeSeatLimit(limit);
  return cap == null ? 'Not capped' : cap.toLocaleString();
}

export function seatEntitlementLabel(limit: number | null | undefined): string {
  return normalizeSeatLimit(limit) == null ? 'Not capped' : 'Allocated';
}

export function prettyStatus(value: string | null | undefined): string {
  if (!value) return '—';
  return String(value)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
