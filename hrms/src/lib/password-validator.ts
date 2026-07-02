export const PASSWORD_RULES = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'Contains a number',     test: (p: string) => /\d/.test(p) },
  { label: 'Contains uppercase',    test: (p: string) => /[A-Z]/.test(p) },
];

/** Returns an error string if invalid, or null if the password passes all rules. */
export function validatePassword(password: string): string | null {
  if (!password?.trim()) return 'Password is required';
  for (const rule of PASSWORD_RULES) {
    if (!rule.test(password)) return `Password does not meet requirements (${rule.label.toLowerCase()})`;
  }
  return null;
}
