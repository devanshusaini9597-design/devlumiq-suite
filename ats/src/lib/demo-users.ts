/** Canonical demo tenant — seeded by prisma/seed.js (slug: devlumiq-demo). */
export const DEMO_COMPANY_SLUG = 'devlumiq-demo';
export const DEMO_PASSWORD = 'Demo@1234';

export const DEMO_USERS_BY_ROLE = {
  ADMIN:          { email: 'admin@demo.devlumiq.com',       name: 'Alex Admin' },
  RECRUITER:      { email: 'recruiter@demo.devlumiq.com',   name: 'Rachel Recruiter' },
  HIRING_MANAGER: { email: 'hiring@demo.devlumiq.com',      name: 'Henry Hiring' },
  INTERVIEWER:    { email: 'interviewer@demo.devlumiq.com', name: 'Iris Interviewer' },
  VIEWER:         { email: 'viewer@demo.devlumiq.com',      name: 'Victor Viewer' },
} as const;

export type DemoRole = keyof typeof DEMO_USERS_BY_ROLE;

export const DEMO_EMAILS = new Set(
  Object.values(DEMO_USERS_BY_ROLE).map((u) => u.email.toLowerCase()),
);
