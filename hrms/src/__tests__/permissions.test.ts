import { describe, it, expect } from 'vitest';
import { hasHrmsPermission, HRMS_ROLE_PERMISSIONS, HRMS_PERMISSIONS } from '../lib/hrms-permissions';
import { HRMS_ROLES, type HrmsRole } from '../lib/hrms-db';

// ─────────────────────────────────────────────────────────────────────────────
// Permission system unit tests
// ─────────────────────────────────────────────────────────────────────────────

describe('hasHrmsPermission', () => {
  it('returns false for null role', () => {
    expect(hasHrmsPermission(null, 'VIEW_DASHBOARD')).toBe(false);
  });

  it('SUPER_ADMIN has every permission', () => {
    const allPerms = Object.keys(HRMS_PERMISSIONS) as Array<keyof typeof HRMS_PERMISSIONS>;
    allPerms.forEach(p => {
      expect(hasHrmsPermission('SUPER_ADMIN', p)).toBe(true);
    });
  });

  it('EMPLOYEE cannot process payroll', () => {
    expect(hasHrmsPermission('EMPLOYEE', 'PROCESS_PAYROLL')).toBe(false);
  });

  it('EMPLOYEE cannot view all employees', () => {
    expect(hasHrmsPermission('EMPLOYEE', 'VIEW_EMPLOYEES')).toBe(false);
  });

  it('EMPLOYEE can view own leaves', () => {
    expect(hasHrmsPermission('EMPLOYEE', 'VIEW_OWN_LEAVES')).toBe(true);
  });

  it('EMPLOYEE can view holidays', () => {
    expect(hasHrmsPermission('EMPLOYEE', 'VIEW_HOLIDAYS')).toBe(true);
  });

  it('HR_ADMIN can manage shifts', () => {
    expect(hasHrmsPermission('HR_ADMIN', 'MANAGE_SHIFTS')).toBe(true);
  });

  it('HR_ADMIN can manage holidays', () => {
    expect(hasHrmsPermission('HR_ADMIN', 'MANAGE_HOLIDAYS')).toBe(true);
  });

  it('MANAGER cannot manage shifts', () => {
    expect(hasHrmsPermission('MANAGER', 'MANAGE_SHIFTS')).toBe(false);
  });

  it('MANAGER can approve leaves', () => {
    expect(hasHrmsPermission('MANAGER', 'APPROVE_LEAVE')).toBe(true);
  });

  it('MANAGER can view holidays', () => {
    expect(hasHrmsPermission('MANAGER', 'VIEW_HOLIDAYS')).toBe(true);
  });

  it('PAYROLL_ADMIN can process payroll', () => {
    expect(hasHrmsPermission('PAYROLL_ADMIN', 'PROCESS_PAYROLL')).toBe(true);
  });

  it('PAYROLL_ADMIN cannot approve leave', () => {
    expect(hasHrmsPermission('PAYROLL_ADMIN', 'APPROVE_LEAVE')).toBe(false);
  });

  it('RECRUITER can manage candidates', () => {
    expect(hasHrmsPermission('RECRUITER', 'MANAGE_CANDIDATES')).toBe(true);
  });

  it('RECRUITER cannot manage payroll', () => {
    expect(hasHrmsPermission('RECRUITER', 'PROCESS_PAYROLL')).toBe(false);
  });

  it('RECRUITER can view holidays', () => {
    expect(hasHrmsPermission('RECRUITER', 'VIEW_HOLIDAYS')).toBe(true);
  });

  it('HR_MANAGER cannot delete employees', () => {
    expect(hasHrmsPermission('HR_MANAGER', 'DELETE_EMPLOYEE')).toBe(false);
  });

  it('HR_ADMIN can delete employees', () => {
    expect(hasHrmsPermission('HR_ADMIN', 'DELETE_EMPLOYEE')).toBe(true);
  });
});

describe('HRMS_ROLES metadata', () => {
  const roles: HrmsRole[] = ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER', 'PAYROLL_ADMIN', 'MANAGER', 'RECRUITER', 'EMPLOYEE'];

  it('every role has metadata', () => {
    roles.forEach(role => {
      expect(HRMS_ROLES[role]).toBeDefined();
      expect(HRMS_ROLES[role].name).toBeTruthy();
      expect(HRMS_ROLES[role].level).toBeGreaterThanOrEqual(0);
    });
  });

  it('SUPER_ADMIN has highest authority (lowest level number)', () => {
    const levels = roles.map(r => HRMS_ROLES[r].level);
    expect(HRMS_ROLES['SUPER_ADMIN'].level).toBe(Math.min(...levels));
  });
});

describe('HRMS_ROLE_PERMISSIONS completeness', () => {
  const allRoles: HrmsRole[] = ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER', 'PAYROLL_ADMIN', 'MANAGER', 'RECRUITER', 'EMPLOYEE'];

  it('every role has at least one permission', () => {
    allRoles.forEach(role => {
      expect(HRMS_ROLE_PERMISSIONS[role].length).toBeGreaterThan(0);
    });
  });

  it('every role has VIEW_DASHBOARD', () => {
    allRoles.forEach(role => {
      expect(hasHrmsPermission(role, 'VIEW_DASHBOARD')).toBe(true);
    });
  });

  it('no role has duplicate permissions', () => {
    allRoles.forEach(role => {
      const perms = HRMS_ROLE_PERMISSIONS[role];
      const unique = new Set(perms);
      expect(perms.length).toBe(unique.size);
    });
  });
});
