/**
 * HRMS Permissions System
 * Comprehensive permission definitions for all HRMS modules
 */

import { HrmsRole } from './hrms-db';

// ============================================================
// PERMISSION DEFINITIONS
// ============================================================

export const HRMS_PERMISSIONS = {
  // Dashboard
  VIEW_DASHBOARD: 'VIEW_DASHBOARD',
  VIEW_HR_ANALYTICS: 'VIEW_HR_ANALYTICS',
  VIEW_TEAM_DASHBOARD: 'VIEW_TEAM_DASHBOARD',
  
  // Employee Management
  VIEW_EMPLOYEES: 'VIEW_EMPLOYEES',
  VIEW_EMPLOYEE_DETAILS: 'VIEW_EMPLOYEE_DETAILS',
  CREATE_EMPLOYEE: 'CREATE_EMPLOYEE',
  EDIT_EMPLOYEE: 'EDIT_EMPLOYEE',
  DELETE_EMPLOYEE: 'DELETE_EMPLOYEE',
  MANAGE_EMPLOYEE_DOCUMENTS: 'MANAGE_EMPLOYEE_DOCUMENTS',
  VIEW_OWN_PROFILE: 'VIEW_OWN_PROFILE',
  EDIT_OWN_PROFILE: 'EDIT_OWN_PROFILE',
  
  // Department Management
  VIEW_DEPARTMENTS: 'VIEW_DEPARTMENTS',
  CREATE_DEPARTMENT: 'CREATE_DEPARTMENT',
  EDIT_DEPARTMENT: 'EDIT_DEPARTMENT',
  DELETE_DEPARTMENT: 'DELETE_DEPARTMENT',
  
  // Designation Management
  VIEW_DESIGNATIONS: 'VIEW_DESIGNATIONS',
  CREATE_DESIGNATION: 'CREATE_DESIGNATION',
  EDIT_DESIGNATION: 'EDIT_DESIGNATION',
  DELETE_DESIGNATION: 'DELETE_DESIGNATION',
  
  // Attendance
  VIEW_ATTENDANCE: 'VIEW_ATTENDANCE',
  VIEW_OWN_ATTENDANCE: 'VIEW_OWN_ATTENDANCE',
  MARK_ATTENDANCE: 'MARK_ATTENDANCE',
  EDIT_ATTENDANCE: 'EDIT_ATTENDANCE',
  APPROVE_ATTENDANCE_CORRECTION: 'APPROVE_ATTENDANCE_CORRECTION',
  VIEW_ATTENDANCE_REPORTS: 'VIEW_ATTENDANCE_REPORTS',
  
  // Timesheets
  VIEW_TIMESHEETS: 'VIEW_TIMESHEETS',
  SUBMIT_TIMESHEET: 'SUBMIT_TIMESHEET',
  APPROVE_TIMESHEET: 'APPROVE_TIMESHEET',
  VIEW_OWN_TIMESHEET: 'VIEW_OWN_TIMESHEET',
  
  // Leave Management
  VIEW_LEAVE_REQUESTS: 'VIEW_LEAVE_REQUESTS',
  VIEW_OWN_LEAVES: 'VIEW_OWN_LEAVES',
  APPLY_LEAVE: 'APPLY_LEAVE',
  APPROVE_LEAVE: 'APPROVE_LEAVE',
  MANAGE_LEAVE_BALANCES: 'MANAGE_LEAVE_BALANCES',
  CONFIGURE_LEAVE_TYPES: 'CONFIGURE_LEAVE_TYPES',
  
  // Payroll
  VIEW_PAYROLL: 'VIEW_PAYROLL',
  VIEW_OWN_PAYSLIPS: 'VIEW_OWN_PAYSLIPS',
  PROCESS_PAYROLL: 'PROCESS_PAYROLL',
  CONFIGURE_SALARY_STRUCTURES: 'CONFIGURE_SALARY_STRUCTURES',
  MANAGE_PAY_SLIPS: 'MANAGE_PAY_SLIPS',
  VIEW_PAYROLL_REPORTS: 'VIEW_PAYROLL_REPORTS',
  MANAGE_TAX_DECLARATIONS: 'MANAGE_TAX_DECLARATIONS',
  
  // Performance Management
  VIEW_PERFORMANCE_REVIEWS: 'VIEW_PERFORMANCE_REVIEWS',
  CONDUCT_SELF_REVIEW: 'CONDUCT_SELF_REVIEW',
  CONDUCT_MANAGER_REVIEW: 'CONDUCT_MANAGER_REVIEW',
  CONFIGURE_REVIEW_CYCLES: 'CONFIGURE_REVIEW_CYCLES',
  MANAGE_COMPETENCIES: 'MANAGE_COMPETENCIES',
  VIEW_PERFORMANCE_REPORTS: 'VIEW_PERFORMANCE_REPORTS',
  
  // Goals
  VIEW_GOALS: 'VIEW_GOALS',
  CREATE_GOALS: 'CREATE_GOALS',
  EDIT_GOALS: 'EDIT_GOALS',
  UPDATE_GOAL_PROGRESS: 'UPDATE_GOAL_PROGRESS',
  APPROVE_GOALS: 'APPROVE_GOALS',
  
  // 360 Feedback
  VIEW_360_FEEDBACK: 'VIEW_360_FEEDBACK',
  PROVIDE_FEEDBACK: 'PROVIDE_FEEDBACK',
  MANAGE_FEEDBACK_CYCLES: 'MANAGE_FEEDBACK_CYCLES',
  
  // Onboarding
  VIEW_ONBOARDING: 'VIEW_ONBOARDING',
  MANAGE_ONBOARDING: 'MANAGE_ONBOARDING',
  COMPLETE_ONBOARDING_TASKS: 'COMPLETE_ONBOARDING_TASKS',
  
  // Assets
  VIEW_ASSETS: 'VIEW_ASSETS',
  MANAGE_ASSETS: 'MANAGE_ASSETS',
  ASSIGN_ASSETS: 'ASSIGN_ASSETS',
  VIEW_OWN_ASSETS: 'VIEW_OWN_ASSETS',
  
  // Documents
  VIEW_DOCUMENTS: 'VIEW_DOCUMENTS',
  UPLOAD_DOCUMENTS: 'UPLOAD_DOCUMENTS',
  MANAGE_DOCUMENT_ACCESS: 'MANAGE_DOCUMENT_ACCESS',
  VIEW_OWN_DOCUMENTS: 'VIEW_OWN_DOCUMENTS',
  
  // Training
  VIEW_TRAINING_PROGRAMS: 'VIEW_TRAINING_PROGRAMS',
  MANAGE_TRAINING_PROGRAMS: 'MANAGE_TRAINING_PROGRAMS',
  ENROLL_IN_TRAINING: 'ENROLL_IN_TRAINING',
  VIEW_OWN_TRAINING: 'VIEW_OWN_TRAINING',
  MANAGE_TRAINING_BUDGET: 'MANAGE_TRAINING_BUDGET',
  
  // Reports & Analytics
  VIEW_HR_REPORTS: 'VIEW_HR_REPORTS',
  EXPORT_REPORTS: 'EXPORT_REPORTS',
  VIEW_ANALYTICS: 'VIEW_ANALYTICS',
  
  // Settings
  MANAGE_COMPANY_SETTINGS: 'MANAGE_COMPANY_SETTINGS',
  MANAGE_WORKFLOWS: 'MANAGE_WORKFLOWS',
  MANAGE_NOTIFICATIONS: 'MANAGE_NOTIFICATIONS',
  MANAGE_INTEGRATIONS: 'MANAGE_INTEGRATIONS',
  VIEW_AUDIT_LOGS: 'VIEW_AUDIT_LOGS',
  
  // User Management
  MANAGE_USERS: 'MANAGE_USERS',
  ASSIGN_ROLES: 'ASSIGN_ROLES',
  MANAGE_PERMISSIONS: 'MANAGE_PERMISSIONS',

  // Recruitment
  VIEW_RECRUITMENT: 'VIEW_RECRUITMENT',
  MANAGE_REQUISITIONS: 'MANAGE_REQUISITIONS',
  MANAGE_CANDIDATES: 'MANAGE_CANDIDATES',
  MANAGE_INTERVIEWS: 'MANAGE_INTERVIEWS',

  // Expenses & Reimbursements
  VIEW_EXPENSES: 'VIEW_EXPENSES',
  VIEW_OWN_EXPENSES: 'VIEW_OWN_EXPENSES',
  SUBMIT_EXPENSE: 'SUBMIT_EXPENSE',
  APPROVE_EXPENSE: 'APPROVE_EXPENSE',
  MANAGE_EXPENSES: 'MANAGE_EXPENSES',

  // Benefits & Insurance
  VIEW_BENEFITS: 'VIEW_BENEFITS',
  MANAGE_BENEFITS: 'MANAGE_BENEFITS',
  ENROLL_BENEFITS: 'ENROLL_BENEFITS',

  // Offboarding
  VIEW_OFFBOARDING: 'VIEW_OFFBOARDING',
  MANAGE_OFFBOARDING: 'MANAGE_OFFBOARDING',
  COMPLETE_OFFBOARDING_TASKS: 'COMPLETE_OFFBOARDING_TASKS',

  // Shifts
  VIEW_SHIFTS: 'VIEW_SHIFTS',
  MANAGE_SHIFTS: 'MANAGE_SHIFTS',

  // Holidays
  VIEW_HOLIDAYS: 'VIEW_HOLIDAYS',
  MANAGE_HOLIDAYS: 'MANAGE_HOLIDAYS',

  // Company Calendar
  VIEW_CALENDAR: 'VIEW_CALENDAR',
  MANAGE_CALENDAR_EVENTS: 'MANAGE_CALENDAR_EVENTS',

  // Help Desk
  VIEW_TICKETS: 'VIEW_TICKETS',
  VIEW_OWN_TICKETS: 'VIEW_OWN_TICKETS',
  CREATE_TICKET: 'CREATE_TICKET',
  MANAGE_TICKETS: 'MANAGE_TICKETS',

  // Internal Job Postings
  VIEW_INTERNAL_JOBS: 'VIEW_INTERNAL_JOBS',
  APPLY_INTERNAL_JOB: 'APPLY_INTERNAL_JOB',
  MANAGE_INTERNAL_JOBS: 'MANAGE_INTERNAL_JOBS',

  // Pulse Surveys / eNPS
  VIEW_SURVEYS: 'VIEW_SURVEYS',
  PARTICIPATE_SURVEY: 'PARTICIPATE_SURVEY',
  MANAGE_SURVEYS: 'MANAGE_SURVEYS',

  // Compensation & Bonus
  VIEW_COMPENSATION: 'VIEW_COMPENSATION',
  VIEW_OWN_COMPENSATION: 'VIEW_OWN_COMPENSATION',
  MANAGE_COMPENSATION: 'MANAGE_COMPENSATION',

  // Announcements
  VIEW_ANNOUNCEMENTS: 'VIEW_ANNOUNCEMENTS',
  MANAGE_ANNOUNCEMENTS: 'MANAGE_ANNOUNCEMENTS',

  // Document Templates / e-Signatures
  VIEW_DOCUMENT_TEMPLATES: 'VIEW_DOCUMENT_TEMPLATES',
  MANAGE_DOCUMENT_TEMPLATES: 'MANAGE_DOCUMENT_TEMPLATES',
  SIGN_DOCUMENTS: 'SIGN_DOCUMENTS',
} as const;

export type HrmsPermission = keyof typeof HRMS_PERMISSIONS;

// ============================================================
// ROLE-PERMISSION MAPPING
// ============================================================

export const HRMS_ROLE_PERMISSIONS: Record<HrmsRole, HrmsPermission[]> = {
  SUPER_ADMIN: Object.keys(HRMS_PERMISSIONS) as HrmsPermission[],
  OWNER: Object.keys(HRMS_PERMISSIONS) as HrmsPermission[],
  
  HR_ADMIN: [
    // Dashboard
    'VIEW_DASHBOARD', 'VIEW_HR_ANALYTICS',
    
    // Employees
    'VIEW_EMPLOYEES', 'VIEW_EMPLOYEE_DETAILS', 'CREATE_EMPLOYEE', 'EDIT_EMPLOYEE', 
    'DELETE_EMPLOYEE', 'MANAGE_EMPLOYEE_DOCUMENTS',
    
    // Departments & Designations
    'VIEW_DEPARTMENTS', 'CREATE_DEPARTMENT', 'EDIT_DEPARTMENT', 'DELETE_DEPARTMENT',
    'VIEW_DESIGNATIONS', 'CREATE_DESIGNATION', 'EDIT_DESIGNATION', 'DELETE_DESIGNATION',
    
    // Attendance
    'VIEW_ATTENDANCE', 'MARK_ATTENDANCE', 'EDIT_ATTENDANCE', 
    'APPROVE_ATTENDANCE_CORRECTION', 'VIEW_ATTENDANCE_REPORTS',

    // Shifts & Holidays
    'VIEW_SHIFTS', 'MANAGE_SHIFTS',
    'VIEW_HOLIDAYS', 'MANAGE_HOLIDAYS',
    
    // Timesheets
    'VIEW_TIMESHEETS', 'APPROVE_TIMESHEET',
    
    // Leave
    'VIEW_LEAVE_REQUESTS', 'APPROVE_LEAVE', 'MANAGE_LEAVE_BALANCES', 'CONFIGURE_LEAVE_TYPES',
    
    // Payroll (view only, not process)
    'VIEW_PAYROLL', 'VIEW_PAYROLL_REPORTS', 'MANAGE_TAX_DECLARATIONS',
    
    // Performance
    'VIEW_PERFORMANCE_REVIEWS', 'CONFIGURE_REVIEW_CYCLES', 'MANAGE_COMPETENCIES',
    'VIEW_PERFORMANCE_REPORTS', 'VIEW_GOALS', 'CREATE_GOALS', 'EDIT_GOALS', 'APPROVE_GOALS',
    'VIEW_360_FEEDBACK', 'MANAGE_FEEDBACK_CYCLES',
    
    // Onboarding
    'VIEW_ONBOARDING', 'MANAGE_ONBOARDING', 'COMPLETE_ONBOARDING_TASKS',
    
    // Assets & Documents
    'VIEW_ASSETS', 'MANAGE_ASSETS', 'ASSIGN_ASSETS',
    'VIEW_DOCUMENTS', 'UPLOAD_DOCUMENTS', 'MANAGE_DOCUMENT_ACCESS',
    
    // Training
    'VIEW_TRAINING_PROGRAMS', 'MANAGE_TRAINING_PROGRAMS', 'MANAGE_TRAINING_BUDGET',
    
    // Reports
    'VIEW_HR_REPORTS', 'EXPORT_REPORTS', 'VIEW_ANALYTICS',
    
    // Recruitment
    'VIEW_RECRUITMENT', 'MANAGE_REQUISITIONS', 'MANAGE_CANDIDATES', 'MANAGE_INTERVIEWS',

    // Settings
    'MANAGE_COMPANY_SETTINGS', 'MANAGE_WORKFLOWS', 'MANAGE_NOTIFICATIONS',
    'VIEW_AUDIT_LOGS',
    
    // User Management
    'MANAGE_USERS', 'ASSIGN_ROLES',

    // Enterprise modules (HR_ADMIN must manage all of these)
    'VIEW_EXPENSES', 'APPROVE_EXPENSE', 'MANAGE_EXPENSES',
    'VIEW_BENEFITS', 'MANAGE_BENEFITS',
    'VIEW_OFFBOARDING', 'MANAGE_OFFBOARDING',
    'VIEW_CALENDAR', 'MANAGE_CALENDAR_EVENTS',
    'VIEW_TICKETS', 'MANAGE_TICKETS',
    'VIEW_INTERNAL_JOBS', 'MANAGE_INTERNAL_JOBS',
    'VIEW_SURVEYS', 'MANAGE_SURVEYS',
    'VIEW_COMPENSATION', 'MANAGE_COMPENSATION',
    'VIEW_ANNOUNCEMENTS', 'MANAGE_ANNOUNCEMENTS',
    'VIEW_DOCUMENT_TEMPLATES', 'MANAGE_DOCUMENT_TEMPLATES',

    // Self-service (HR Admins are employees too)
    'VIEW_OWN_PROFILE', 'EDIT_OWN_PROFILE',
    'VIEW_OWN_ATTENDANCE',
    'VIEW_OWN_TIMESHEET', 'SUBMIT_TIMESHEET',
    'VIEW_OWN_LEAVES', 'APPLY_LEAVE',
    'VIEW_OWN_PAYSLIPS',
    'VIEW_OWN_EXPENSES', 'SUBMIT_EXPENSE',
    'VIEW_OWN_ASSETS', 'VIEW_OWN_DOCUMENTS',
    'VIEW_OWN_COMPENSATION',
    'CONDUCT_SELF_REVIEW', 'PROVIDE_FEEDBACK',
    'ENROLL_IN_TRAINING', 'VIEW_OWN_TRAINING',
    'ENROLL_BENEFITS',
    'VIEW_OWN_TICKETS', 'CREATE_TICKET',
    'APPLY_INTERNAL_JOB',
    'PARTICIPATE_SURVEY',
    'SIGN_DOCUMENTS',
    'COMPLETE_OFFBOARDING_TASKS',
  ],
  
  HR_MANAGER: [
    // Dashboard
    'VIEW_DASHBOARD', 'VIEW_HR_ANALYTICS',
    
    // Employees
    'VIEW_EMPLOYEES', 'VIEW_EMPLOYEE_DETAILS', 'CREATE_EMPLOYEE', 'EDIT_EMPLOYEE',
    'MANAGE_EMPLOYEE_DOCUMENTS',
    
    // Departments
    'VIEW_DEPARTMENTS', 'VIEW_DESIGNATIONS',
    
    // Attendance
    'VIEW_ATTENDANCE', 'VIEW_ATTENDANCE_REPORTS',
    
    // Timesheets
    'VIEW_TIMESHEETS', 'APPROVE_TIMESHEET',
    
    // Leave
    'VIEW_LEAVE_REQUESTS', 'APPROVE_LEAVE', 'CONFIGURE_LEAVE_TYPES', 'MANAGE_LEAVE_BALANCES',
    
    // Payroll (read-only for budget/compliance visibility)
    'VIEW_PAYROLL', 'VIEW_PAYROLL_REPORTS',
    
    // Performance
    'VIEW_PERFORMANCE_REVIEWS', 'CONDUCT_MANAGER_REVIEW', 'CONFIGURE_REVIEW_CYCLES',
    'VIEW_GOALS', 'CREATE_GOALS', 'EDIT_GOALS', 'APPROVE_GOALS',
    'VIEW_360_FEEDBACK', 'MANAGE_FEEDBACK_CYCLES', 'PROVIDE_FEEDBACK',
    
    // Onboarding
    'VIEW_ONBOARDING', 'MANAGE_ONBOARDING', 'COMPLETE_ONBOARDING_TASKS',
    
    // Assets
    'VIEW_ASSETS', 'MANAGE_ASSETS', 'ASSIGN_ASSETS',
    
    // Documents
    'VIEW_DOCUMENTS', 'UPLOAD_DOCUMENTS', 'MANAGE_DOCUMENT_ACCESS',
    
    // Training
    'VIEW_TRAINING_PROGRAMS', 'MANAGE_TRAINING_PROGRAMS',
    
    // Recruitment
    'VIEW_RECRUITMENT', 'MANAGE_REQUISITIONS', 'MANAGE_CANDIDATES', 'MANAGE_INTERVIEWS',

    // Reports
    'VIEW_HR_REPORTS', 'EXPORT_REPORTS', 'VIEW_ANALYTICS',
    
    // Settings (can configure org settings and approval workflows)
    'MANAGE_COMPANY_SETTINGS', 'MANAGE_WORKFLOWS',

    // New modules
    'VIEW_EXPENSES', 'APPROVE_EXPENSE', 'MANAGE_EXPENSES',
    'VIEW_BENEFITS', 'MANAGE_BENEFITS', 'ENROLL_BENEFITS',
    'VIEW_OFFBOARDING', 'MANAGE_OFFBOARDING',
    'VIEW_CALENDAR', 'MANAGE_CALENDAR_EVENTS',
    'VIEW_TICKETS', 'MANAGE_TICKETS',
    'VIEW_INTERNAL_JOBS', 'MANAGE_INTERNAL_JOBS',
    'VIEW_SURVEYS', 'MANAGE_SURVEYS',
    'VIEW_COMPENSATION', 'MANAGE_COMPENSATION',
    'VIEW_ANNOUNCEMENTS', 'MANAGE_ANNOUNCEMENTS',
    'VIEW_DOCUMENT_TEMPLATES', 'MANAGE_DOCUMENT_TEMPLATES',

    // Audit
    'VIEW_AUDIT_LOGS',
  ],
  
  PAYROLL_ADMIN: [
    // Dashboard
    'VIEW_DASHBOARD', 'VIEW_HR_ANALYTICS',
    
    // Employees (limited)
    'VIEW_EMPLOYEES', 'VIEW_EMPLOYEE_DETAILS', 'EDIT_EMPLOYEE',
    
    // Attendance (for payroll processing)
    'VIEW_ATTENDANCE', 'VIEW_ATTENDANCE_REPORTS',
    
    // Leave (for payroll impact)
    'VIEW_LEAVE_REQUESTS',
    
    // Payroll (full access)
    'VIEW_PAYROLL', 'PROCESS_PAYROLL', 'CONFIGURE_SALARY_STRUCTURES',
    'MANAGE_PAY_SLIPS', 'VIEW_PAYROLL_REPORTS', 'MANAGE_TAX_DECLARATIONS',
    
    // Training (for budget/cost reporting)
    'VIEW_TRAINING_PROGRAMS',

    // Recruitment (for headcount/budget reporting)
    'VIEW_RECRUITMENT',

    // Reports
    'VIEW_HR_REPORTS', 'EXPORT_REPORTS',
    
    // Settings
    'MANAGE_COMPANY_SETTINGS',

    // New modules (limited scope)
    'VIEW_EXPENSES', 'MANAGE_EXPENSES',
    'VIEW_BENEFITS',
    'VIEW_CALENDAR', 'VIEW_HOLIDAYS',
    'VIEW_SHIFTS',
    'VIEW_COMPENSATION', 'MANAGE_COMPENSATION',
    'VIEW_ANNOUNCEMENTS',

    // Self-service (Payroll Admins are employees too)
    'VIEW_OWN_PROFILE', 'EDIT_OWN_PROFILE',
    'VIEW_OWN_ATTENDANCE',
    'VIEW_OWN_TIMESHEET', 'SUBMIT_TIMESHEET',
    'VIEW_OWN_LEAVES', 'APPLY_LEAVE',
    'VIEW_OWN_PAYSLIPS',
    'VIEW_OWN_EXPENSES', 'SUBMIT_EXPENSE',
    'VIEW_OWN_ASSETS', 'VIEW_OWN_DOCUMENTS',
    'VIEW_OWN_COMPENSATION',
    'CONDUCT_SELF_REVIEW', 'PROVIDE_FEEDBACK',
    'ENROLL_IN_TRAINING', 'VIEW_OWN_TRAINING',
    'ENROLL_BENEFITS',
    'VIEW_OWN_TICKETS', 'CREATE_TICKET',
    'APPLY_INTERNAL_JOB',
    'VIEW_SURVEYS', 'PARTICIPATE_SURVEY',
    'SIGN_DOCUMENTS',
    'COMPLETE_ONBOARDING_TASKS',
    'COMPLETE_OFFBOARDING_TASKS',
  ],
  
  MANAGER: [
    // Dashboard
    'VIEW_DASHBOARD', 'VIEW_TEAM_DASHBOARD',
    
    // Employees (team + own profile)
    'VIEW_EMPLOYEES', 'VIEW_EMPLOYEE_DETAILS',
    'VIEW_OWN_PROFILE', 'EDIT_OWN_PROFILE',
    
    // Attendance (team + self)
    'VIEW_ATTENDANCE', 'APPROVE_ATTENDANCE_CORRECTION', 'VIEW_ATTENDANCE_REPORTS',
    'VIEW_OWN_ATTENDANCE',
    
    // Timesheets (team + self)
    'VIEW_TIMESHEETS', 'APPROVE_TIMESHEET',
    'VIEW_OWN_TIMESHEET', 'SUBMIT_TIMESHEET',
    
    // Leave (team + self)
    'VIEW_LEAVE_REQUESTS', 'APPROVE_LEAVE',
    'VIEW_OWN_LEAVES', 'APPLY_LEAVE',
    
    // Payroll (self only — manager is also an employee)
    'VIEW_OWN_PAYSLIPS', 'MANAGE_TAX_DECLARATIONS',
    
    // Performance (team + self)
    'VIEW_PERFORMANCE_REVIEWS', 'CONDUCT_MANAGER_REVIEW',
    'VIEW_GOALS', 'CREATE_GOALS', 'EDIT_GOALS', 'APPROVE_GOALS',
    'VIEW_360_FEEDBACK', 'PROVIDE_FEEDBACK',
    
    // Onboarding (team — can manage onboarding plans for new hires)
    'VIEW_ONBOARDING', 'MANAGE_ONBOARDING', 'COMPLETE_ONBOARDING_TASKS',

    // New modules (team + self)
    'VIEW_EXPENSES', 'VIEW_OWN_EXPENSES', 'SUBMIT_EXPENSE', 'APPROVE_EXPENSE',
    'VIEW_BENEFITS', 'ENROLL_BENEFITS',
    'VIEW_OFFBOARDING', 'MANAGE_OFFBOARDING',
    'VIEW_CALENDAR', 'MANAGE_CALENDAR_EVENTS',
    'VIEW_TICKETS', 'VIEW_OWN_TICKETS', 'CREATE_TICKET', 'MANAGE_TICKETS',
    'VIEW_INTERNAL_JOBS', 'APPLY_INTERNAL_JOB',
    'VIEW_SURVEYS', 'PARTICIPATE_SURVEY', 'MANAGE_SURVEYS',
    'VIEW_OWN_COMPENSATION',
    'VIEW_ANNOUNCEMENTS',
    'VIEW_DOCUMENT_TEMPLATES', 'SIGN_DOCUMENTS',
    
    // Assets (team)
    'VIEW_ASSETS', 'ASSIGN_ASSETS',
    
    // Documents (team-scoped by API + own docs)
    'VIEW_DOCUMENTS', 'VIEW_OWN_DOCUMENTS',
    
    // Training (team + self)
    'VIEW_TRAINING_PROGRAMS', 'ENROLL_IN_TRAINING', 'VIEW_OWN_TRAINING',
    
    // Recruitment (read + interviews only)
    'VIEW_RECRUITMENT', 'MANAGE_INTERVIEWS',

    // Shifts & Holidays (read)
    'VIEW_SHIFTS', 'VIEW_HOLIDAYS', 'MANAGE_HOLIDAYS',

    // Reports (team)
    'VIEW_HR_REPORTS',
  ],
  
  RECRUITER: [
    // Dashboard
    'VIEW_DASHBOARD',

    // Recruitment (full access — their core function)
    'VIEW_RECRUITMENT', 'MANAGE_REQUISITIONS', 'MANAGE_CANDIDATES', 'MANAGE_INTERVIEWS',

    // Employees (read — to evaluate candidates vs headcount)
    'VIEW_EMPLOYEES', 'VIEW_EMPLOYEE_DETAILS',

    // Calendar & Holidays (for interview scheduling)
    'VIEW_CALENDAR', 'MANAGE_CALENDAR_EVENTS',
    'VIEW_HOLIDAYS',

    // Announcements & Surveys
    'VIEW_ANNOUNCEMENTS',
    'VIEW_SURVEYS', 'PARTICIPATE_SURVEY',

    // Internal Jobs
    'VIEW_INTERNAL_JOBS', 'MANAGE_INTERNAL_JOBS',

    // Help Desk
    'VIEW_OWN_TICKETS', 'CREATE_TICKET',

    // Self-service (Recruiters are employees too)
    'VIEW_OWN_PROFILE', 'EDIT_OWN_PROFILE',
    'VIEW_OWN_ATTENDANCE',
    'VIEW_OWN_TIMESHEET', 'SUBMIT_TIMESHEET',
    'VIEW_OWN_LEAVES', 'APPLY_LEAVE',
    'VIEW_OWN_PAYSLIPS', 'MANAGE_TAX_DECLARATIONS',
    'VIEW_OWN_EXPENSES', 'SUBMIT_EXPENSE',
    'VIEW_OWN_ASSETS', 'VIEW_OWN_DOCUMENTS',
    'VIEW_OWN_COMPENSATION',
    'VIEW_BENEFITS', 'ENROLL_BENEFITS',
    'VIEW_TRAINING_PROGRAMS', 'ENROLL_IN_TRAINING', 'VIEW_OWN_TRAINING',
    'VIEW_PERFORMANCE_REVIEWS', 'CONDUCT_SELF_REVIEW',
    'VIEW_GOALS', 'UPDATE_GOAL_PROGRESS',
    'VIEW_360_FEEDBACK', 'PROVIDE_FEEDBACK',
    'COMPLETE_ONBOARDING_TASKS',
    'SIGN_DOCUMENTS',
  ],

  EMPLOYEE: [
    // Dashboard
    'VIEW_DASHBOARD',
    
    // Self Service — profile (VIEW_EMPLOYEE_DETAILS allows /hrms/employees/[id] route;
    // the API already returns only public-facing fields for non-admin roles)
    'VIEW_OWN_PROFILE', 'EDIT_OWN_PROFILE', 'VIEW_EMPLOYEE_DETAILS',
    'VIEW_HOLIDAYS',
    
    // Self Service — time
    'VIEW_OWN_ATTENDANCE',
    'VIEW_OWN_TIMESHEET', 'SUBMIT_TIMESHEET',
    
    // Self Service — leave
    'VIEW_OWN_LEAVES', 'APPLY_LEAVE',
    
    // Self Service — payroll & tax
    'VIEW_OWN_PAYSLIPS', 'MANAGE_TAX_DECLARATIONS',
    
    // Performance (self)
    'VIEW_PERFORMANCE_REVIEWS', 'CONDUCT_SELF_REVIEW',
    'VIEW_GOALS', 'UPDATE_GOAL_PROGRESS',
    'VIEW_360_FEEDBACK', 'PROVIDE_FEEDBACK',
    
    // Onboarding (self)
    'COMPLETE_ONBOARDING_TASKS',
    
    // Training
    'VIEW_TRAINING_PROGRAMS', 'ENROLL_IN_TRAINING', 'VIEW_OWN_TRAINING',
    
    // Assets
    'VIEW_OWN_ASSETS',
    
    // Documents
    'VIEW_OWN_DOCUMENTS',

    // New modules (self-service)
    'VIEW_OWN_EXPENSES', 'SUBMIT_EXPENSE',
    'VIEW_BENEFITS', 'ENROLL_BENEFITS',
    'COMPLETE_OFFBOARDING_TASKS',
    'VIEW_CALENDAR',
    'VIEW_OWN_TICKETS', 'CREATE_TICKET',
    'VIEW_INTERNAL_JOBS', 'APPLY_INTERNAL_JOB',
    'VIEW_SURVEYS', 'PARTICIPATE_SURVEY',
    'VIEW_OWN_COMPENSATION',
    'VIEW_ANNOUNCEMENTS',
    'SIGN_DOCUMENTS',
  ]
};

// ============================================================
// ROUTE PERMISSIONS
// ============================================================

export const HRMS_ROUTE_PERMISSIONS: Record<string, HrmsPermission[]> = {
  // Dashboard
  '/hrms/dashboard': ['VIEW_DASHBOARD'],
  '/hrms/analytics': ['VIEW_HR_ANALYTICS'],
  '/hrms/team-dashboard': ['VIEW_TEAM_DASHBOARD'],
  
  // Employees
  '/hrms/employees': ['VIEW_EMPLOYEES'],
  '/hrms/employees/new': ['CREATE_EMPLOYEE'],
  '/hrms/employees/[id]': ['VIEW_EMPLOYEE_DETAILS'],
  '/hrms/employees/[id]/edit': ['EDIT_EMPLOYEE'],
  '/hrms/directory': ['VIEW_EMPLOYEES'],
  '/hrms/org-chart': ['VIEW_EMPLOYEES'],
  
  // Departments
  '/hrms/departments': ['VIEW_DEPARTMENTS'],
  '/hrms/designations': ['VIEW_DESIGNATIONS'],
  
  // Attendance
  '/hrms/attendance': ['VIEW_ATTENDANCE'],
  '/hrms/attendance/my': ['VIEW_OWN_ATTENDANCE'],
  '/hrms/attendance/reports': ['VIEW_ATTENDANCE_REPORTS'],
  '/hrms/timesheets': ['VIEW_TIMESHEETS'],
  '/hrms/timesheets/my': ['VIEW_OWN_TIMESHEET', 'SUBMIT_TIMESHEET'],
  
  // Leave
  '/hrms/leave': ['VIEW_LEAVE_REQUESTS'],
  '/hrms/leave/my': ['VIEW_OWN_LEAVES', 'APPLY_LEAVE'],
  '/hrms/leave/types': ['CONFIGURE_LEAVE_TYPES'],
  '/hrms/leave/balances': ['MANAGE_LEAVE_BALANCES', 'VIEW_OWN_LEAVES'],
  
  // Payroll
  '/hrms/payroll': ['VIEW_PAYROLL'],
  '/hrms/payroll/process': ['PROCESS_PAYROLL'],
  '/hrms/payroll/structures': ['CONFIGURE_SALARY_STRUCTURES'],
  '/hrms/payslips': ['VIEW_OWN_PAYSLIPS'],
  '/hrms/payroll/reports': ['VIEW_PAYROLL_REPORTS'],
  '/hrms/tax': ['MANAGE_TAX_DECLARATIONS'],
  
  // Performance
  '/hrms/performance': ['VIEW_PERFORMANCE_REVIEWS', 'CONDUCT_SELF_REVIEW'],
  '/hrms/performance/reviews': ['VIEW_PERFORMANCE_REVIEWS', 'CONDUCT_SELF_REVIEW'],
  '/hrms/performance/goals': ['VIEW_GOALS'],
  '/hrms/performance/feedback': ['VIEW_360_FEEDBACK', 'PROVIDE_FEEDBACK'],
  '/hrms/performance/cycles': ['CONFIGURE_REVIEW_CYCLES'],
  
  // Recruitment
  '/hrms/recruitment': ['VIEW_RECRUITMENT'],
  '/hrms/recruitment/requisitions': ['VIEW_RECRUITMENT'],
  '/hrms/recruitment/candidates': ['VIEW_RECRUITMENT'],
  '/hrms/recruitment/interviews': ['VIEW_RECRUITMENT'],

  // Onboarding
  '/hrms/onboarding': ['VIEW_ONBOARDING'],
  '/hrms/onboarding/tasks': ['COMPLETE_ONBOARDING_TASKS'],
  
  // Assets
  '/hrms/assets': ['VIEW_ASSETS', 'VIEW_OWN_ASSETS'],
  '/hrms/assets/my': ['VIEW_OWN_ASSETS'],
  
  // Documents
  '/hrms/documents': ['VIEW_DOCUMENTS', 'VIEW_OWN_DOCUMENTS'],
  '/hrms/documents/my': ['VIEW_OWN_DOCUMENTS'],
  
  // Training
  '/hrms/training': ['VIEW_TRAINING_PROGRAMS'],
  '/hrms/training/my': ['VIEW_OWN_TRAINING', 'ENROLL_IN_TRAINING'],
  
  // Reports
  '/hrms/reports': ['VIEW_HR_REPORTS'],

  // Expenses
  '/hrms/expenses': ['VIEW_EXPENSES', 'VIEW_OWN_EXPENSES'],
  '/hrms/expenses/my': ['VIEW_OWN_EXPENSES', 'SUBMIT_EXPENSE'],

  // Benefits
  '/hrms/benefits': ['VIEW_BENEFITS'],

  // Offboarding
  '/hrms/offboarding': ['VIEW_OFFBOARDING'],
  '/hrms/offboarding/my': ['COMPLETE_OFFBOARDING_TASKS'],

  // Calendar
  '/hrms/calendar': ['VIEW_CALENDAR'],

  // Help Desk
  '/hrms/helpdesk': ['VIEW_TICKETS', 'VIEW_OWN_TICKETS'],

  // Internal Jobs
  '/hrms/jobs': ['VIEW_INTERNAL_JOBS'],

  // Surveys
  '/hrms/surveys': ['VIEW_SURVEYS', 'PARTICIPATE_SURVEY'],

  // Compensation
  '/hrms/compensation': ['VIEW_COMPENSATION', 'VIEW_OWN_COMPENSATION'],

  // Announcements
  '/hrms/announcements': ['VIEW_ANNOUNCEMENTS'],

  // Document Templates
  '/hrms/doc-templates': ['VIEW_DOCUMENT_TEMPLATES', 'SIGN_DOCUMENTS'],

  // Settings
  '/hrms/settings': ['MANAGE_COMPANY_SETTINGS'],
  '/hrms/settings/company': ['MANAGE_COMPANY_SETTINGS'],
  '/hrms/settings/workflows': ['MANAGE_WORKFLOWS'],
  '/hrms/settings/users': ['MANAGE_USERS'],
  '/hrms/settings/account': ['VIEW_DASHBOARD'],
  '/hrms/audit-logs': ['VIEW_AUDIT_LOGS'],

  // Self-service profile
  '/hrms/profile': ['VIEW_OWN_PROFILE'],

  // Shifts management
  '/hrms/shifts': ['VIEW_SHIFTS'],

  // Holidays management
  '/hrms/holidays': ['VIEW_HOLIDAYS'],
};

// ============================================================
// HELPER FUNCTIONS
// ============================================================

export function hasHrmsPermission(role: HrmsRole | null, permission: HrmsPermission): boolean {
  if (!role) return false;
  return HRMS_ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function hasAnyHrmsPermission(role: HrmsRole | null, permissions: HrmsPermission[]): boolean {
  return permissions.some(p => hasHrmsPermission(role, p));
}

export function hasAllHrmsPermissions(role: HrmsRole | null, permissions: HrmsPermission[]): boolean {
  return permissions.every(p => hasHrmsPermission(role, p));
}

export function canAccessHrmsRoute(role: HrmsRole | null, pathname: string): boolean {
  if (!role) return false;
  
  // Find matching route pattern
  const keys = Object.keys(HRMS_ROUTE_PERMISSIONS)
    .filter(k => {
      // Exact match
      if (pathname === k) return true;
      // Pattern match for dynamic routes
      const pattern = k.replace(/\[.*?\]/g, '[^/]+');
      const regex = new RegExp(`^${pattern}$`);
      return regex.test(pathname);
    })
    .sort((a, b) => b.length - a.length);
  
  if (keys.length === 0) return true; // Public route
  
  const required = HRMS_ROUTE_PERMISSIONS[keys[0]];
  return hasAnyHrmsPermission(role, required);
}

export function getRoleDefaultRoute(role: HrmsRole): string {
  if (role === 'SUPER_ADMIN') return '/super-admin';
  return '/hrms/dashboard';
}

// Get permissions list for a role
export function getRolePermissions(role: HrmsRole): HrmsPermission[] {
  return HRMS_ROLE_PERMISSIONS[role] || [];
}

// Check if role can manage other users
export function canManageUsers(role: HrmsRole): boolean {
  return hasHrmsPermission(role, 'MANAGE_USERS');
}

// Check if role can access payroll data
export function canAccessPayroll(role: HrmsRole): boolean {
  return hasAnyHrmsPermission(role, [
    'VIEW_PAYROLL', 
    'PROCESS_PAYROLL', 
    'VIEW_OWN_PAYSLIPS'
  ]);
}

// Check if role is self-service only
export function isSelfServiceOnly(role: HrmsRole): boolean {
  return role === 'EMPLOYEE';
}
