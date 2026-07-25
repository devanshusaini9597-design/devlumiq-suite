/** Canonical demo tenant — seeded by prisma/seed.ts (slug: devlumiq-demo). */
export const DEMO_COMPANY_SLUG = 'devlumiq-demo';
export const DEMO_PASSWORD = 'Demo@1234';

export const DEMO_USERS_BY_ROLE = {
  SUPER_ADMIN:   { email: 'superadmin@demo.devlumiq.com', name: 'Alex Admin' },
  HR_ADMIN:      { email: 'hradmin@demo.devlumiq.com',    name: 'Harper HR' },
  HR_MANAGER:    { email: 'hrmanager@demo.devlumiq.com',  name: 'Morgan Manager' },
  PAYROLL_ADMIN: { email: 'payroll@demo.devlumiq.com',    name: 'Priya Payroll' },
  MANAGER:       { email: 'manager@demo.devlumiq.com',    name: 'Jordan Lead' },
  EMPLOYEE:      { email: 'employee@demo.devlumiq.com',   name: 'Emma Employee' },
  RECRUITER:     { email: 'recruiter@demo.devlumiq.com',  name: 'Riley Recruiter' },
} as const;

export type HrmsDemoRole = keyof typeof DEMO_USERS_BY_ROLE;

export const DEMO_EMAILS = new Set(
  Object.values(DEMO_USERS_BY_ROLE).map((u) => u.email.toLowerCase()),
);
