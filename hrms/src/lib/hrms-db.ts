/**
 * HRMS Database Schema - Separate from legacy
 * Uses IndexedDB for client-side storage (can be easily migrated to MongoDB/PostgreSQL)
 */

// Database Configuration
export const HRMS_DB_NAME = 'workflow_hrms_db';
export const HRMS_DB_VERSION = 1;

// Collection/Store Names
export const HRMS_STORES = {
  // Core HR
  EMPLOYEES: 'employees',
  DEPARTMENTS: 'departments',
  DESIGNATIONS: 'designations',
  
  // Attendance & Time
  ATTENDANCE: 'attendance',
  TIMESHEETS: 'timesheets',
  SHIFTS: 'shifts',
  HOLIDAYS: 'holidays',
  
  // Leave Management
  LEAVE_TYPES: 'leave_types',
  LEAVE_REQUESTS: 'leave_requests',
  LEAVE_BALANCES: 'leave_balances',
  
  // Payroll
  PAYROLL_RUNS: 'payroll_runs',
  SALARY_STRUCTURES: 'salary_structures',
  PAY_SLIPS: 'pay_slips',
  TAX_RECORDS: 'tax_records',
  
  // Performance
  PERFORMANCE_REVIEWS: 'performance_reviews',
  PERFORMANCE_GOALS: 'performance_goals',
  FEEDBACK_360: 'feedback_360',
  
  // Onboarding
  ONBOARDING: 'onboarding',
  
  // Documents & Assets
  DOCUMENTS: 'documents',
  ASSETS: 'assets',
  ASSET_ASSIGNMENTS: 'asset_assignments',
  
  // Training & Development
  TRAINING_PROGRAMS: 'training_programs',
  TRAINING_ENROLLMENTS: 'training_enrollments',
  
  // Settings & Config
  COMPANY_SETTINGS: 'company_settings',
  AUDIT_LOGS: 'audit_logs',
} as const;

// ============================================================
// TYPES - Core HR
// ============================================================

export interface Employee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';
  
  // Employment Details
  departmentId: string;
  designationId: string;
  managerId?: string;
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'PROBATION';
  employmentStatus: 'ACTIVE' | 'INACTIVE' | 'TERMINATED' | 'SUSPENDED' | 'ON_NOTICE' | 'PROBATION';
  dateOfJoining: string;
  probationEndDate?: string;
  confirmationDate?: string;
  terminationDate?: string;
  
  // Work Details
  workLocation: string;
  shiftId?: string;
  
  // Compensation
  salaryStructureId: string;
  annualCTC: number;
  
  // Personal
  address: Address;
  emergencyContact: EmergencyContact;
  bankDetails: BankDetails;
  documents: EmployeeDocument[];
  
  // System
  userId?: string; // Link to auth system
  role: HrmsRole;
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
}

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
  email?: string;
}

export interface BankDetails {
  accountHolderName: string;
  accountNumber: string;
  bankName: string;
  branchName: string;
  ifscCode: string; // For India
  swiftCode?: string;
}

export interface EmployeeDocument {
  id: string;
  type: 'RESUME' | 'ID_PROOF' | 'ADDRESS_PROOF' | 'EDUCATION' | 'EXPERIENCE' | 'PASSPORT' | 'VISA' | 'OTHER';
  name: string;
  fileUrl: string;
  uploadedAt: string;
  verified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description?: string;
  headId?: string; // Employee ID of department head
  parentDepartmentId?: string;
  costCenter?: string;
  location?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Designation {
  id: string;
  title: string;
  code: string;
  level: number; // 1-10 hierarchy level
  departmentId: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// TYPES - Attendance
// ============================================================

export interface Attendance {
  id: string;
  employeeId: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'WOFF' | 'HOLIDAY' | 'ON_LEAVE' | 'WORK_FROM_HOME';
  checkIn?: string;
  checkOut?: string;
  breakDuration?: number; // in minutes
  workingHours?: number; // in hours
  overtimeHours?: number;
  notes?: string;
  location?: GeoLocation;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GeoLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  address?: string;
}

export interface Shift {
  id: string;
  name: string;
  startTime: string; // HH:mm format
  endTime: string;
  gracePeriod: number; // minutes
  breakDuration: number; // minutes
  isNightShift: boolean;
  workingDays: number[]; // 0-6, Sunday-Saturday
  createdAt: string;
  updatedAt: string;
}

export interface Timesheet {
  id: string;
  employeeId: string;
  weekStartDate: string;
  entries: TimesheetEntry[];
  totalHours: number;
  billableHours: number;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  submittedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TimesheetEntry {
  date: string;
  projectId?: string;
  task: string;
  hours: number;
  billable: boolean;
  description?: string;
}

export interface Holiday {
  id: string;
  name: string;
  date: string;
  type: 'COMPANY' | 'NATIONAL' | 'OPTIONAL' | 'RELIGIOUS';
  description?: string;
  locationIds?: string[]; // If location-specific
  recurring: boolean;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// TYPES - Leave Management
// ============================================================

export interface LeaveType {
  id: string;
  name: string;
  code: string;
  description?: string;
  
  // Allocation Rules
  annualQuota: number; // days per year
  carryForward: boolean;
  maxCarryForward?: number;
  encashable: boolean;
  
  // Eligibility
  probationPeriod: number; // months before eligible
  gender?: ('MALE' | 'FEMALE' | 'OTHER')[];
  employmentTypes: string[];
  
  // Approval
  requiresApproval: boolean;
  approverLevels: number; // 1 or 2
  
  // Other
  paid: boolean;
  color: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  
  // Duration
  startDate: string;
  endDate: string;
  durationType: 'FULL_DAY' | 'HALF_DAY_MORNING' | 'HALF_DAY_AFTERNOON' | 'HOURS';
  hours?: number;
  days: number;
  
  // Details
  reason: string;
  contactNumber?: string;
  attachmentUrl?: string;
  
  // Workflow
  status: 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'WITHDRAWN';
  approverComments?: string;
  
  // Approval Chain
  level1ApproverId?: string;
  level1ApprovedAt?: string;
  level1Status?: 'PENDING' | 'APPROVED' | 'REJECTED';
  
  level2ApproverId?: string;
  level2ApprovedAt?: string;
  level2Status?: 'PENDING' | 'APPROVED' | 'REJECTED';
  
  // Leave Balance Impact
  balanceDeducted: boolean;
  deductedAt?: string;
  
  createdAt: string;
  updatedAt: string;
}

export interface LeaveBalance {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  year: number;
  
  // Balances
  totalQuota: number;
  used: number;
  pending: number;
  available: number;
  carriedForward: number;
  encashed: number;
  
  // Lapse tracking
  lapsedAt?: string;
  lapseAmount?: number;
  
  updatedAt: string;
}

// ============================================================
// TYPES - Payroll
// ============================================================

export interface SalaryStructure {
  id: string;
  name: string;
  code: string;
  description?: string;
  
  // Components
  components: SalaryComponent[];
  
  // Effective
  effectiveFrom: string;
  effectiveTill?: string;
  active: boolean;
  
  createdAt: string;
  updatedAt: string;
}

export interface SalaryComponent {
  id: string;
  name: string;
  code: string;
  type: 'EARNING' | 'DEDUCTION' | 'BENEFIT';
  category: 'BASIC' | 'HRA' | 'DA' | 'ALLOWANCE' | 'BONUS' | 'PF' | 'ESI' | 'TAX' | 'LOAN' | 'OTHER';
  
  // Calculation
  calculationType: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FORMULA';
  calculationValue: number | string; // percentage or formula
  
  // Tax & Compliance
  taxable: boolean;
  pfApplicable: boolean;
  esiApplicable: boolean;
  
  // Display
  showOnPayslip: boolean;
  sequence: number;
}

export interface PayrollRun {
  id: string;
  name: string;
  month: number; // 1-12
  year: number;
  
  // Period
  startDate: string;
  endDate: string;
  payDate: string;
  
  // Status
  status: 'DRAFT' | 'PROCESSING' | 'COMPLETED' | 'DISBURSED';
  
  // Summary
  totalEmployees: number;
  totalGrossPay: number;
  totalDeductions: number;
  totalNetPay: number;
  totalEmployerContributions: number;
  
  // Processing
  processedBy?: string;
  processedAt?: string;
  disbursedBy?: string;
  disbursedAt?: string;
  
  createdAt: string;
  updatedAt: string;
}

export interface PaySlip {
  id: string;
  payrollRunId: string;
  employeeId: string;
  
  // Earnings
  basicPay: number;
  earnings: PaySlipItem[];
  totalEarnings: number;
  
  // Deductions
  deductions: PaySlipItem[];
  totalDeductions: number;
  
  // Net
  grossPay: number;
  netPay: number;
  
  // Employer Contributions
  employerContributions: PaySlipItem[];
  
  // YTD
  ytdEarnings: number;
  ytdDeductions: number;
  ytdTax: number;
  
  // Status
  generatedAt: string;
  downloadedAt?: string;
  emailedAt?: string;
}

export interface PaySlipItem {
  name: string;
  code: string;
  amount: number;
  ytd?: number;
}

export interface TaxRecord {
  id: string;
  employeeId: string;
  financialYear: string; // e.g., "2024-25"
  
  // Income
  grossSalary: number;
  otherIncome: number;
  totalIncome: number;
  
  // Deductions
  section80C: number;
  section80D: number;
  hraExemption: number;
  ltaExemption: number;
  otherExemptions: number;
  totalDeductions: number;
  
  // Tax Calculation
  taxableIncome: number;
  taxAsPerSlab: number;
  surcharge: number;
  cess: number;
  totalTaxLiability: number;
  tdsDeducted: number;
  taxPayableOrRefund: number;
  
  // Status
  declarationSubmitted: boolean;
  declarationSubmittedAt?: string;
  proofSubmitted: boolean;
  proofSubmittedAt?: string;
  
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// TYPES - Performance Management
// ============================================================

export interface PerformanceReview {
  id: string;
  employeeId: string;
  reviewerId: string;
  
  // Cycle
  reviewCycle: string; // e.g., "Q1-2025" or "Annual-2025"
  reviewType: 'SELF' | 'MANAGER' | '360' | 'PEER' | 'GOAL_BASED';
  
  // Period
  reviewPeriodStart: string;
  reviewPeriodEnd: string;
  dueDate: string;
  completedDate?: string;
  
  // Status
  status: 'SCHEDULED' | 'SELF_REVIEW' | 'MANAGER_REVIEW' | 'CALIBRATION' | 'COMPLETED' | 'CLOSED';
  
  // Ratings
  overallRating?: number;
  ratingScale: number; // e.g., 5
  
  // Sections
  competencies: CompetencyRating[];
  goalAchievements: GoalAchievement[];
  strengths: string[];
  developmentAreas: string[];
  
  // Comments
  selfComments?: string;
  managerComments?: string;
  employeeComments?: string; // After review sharing
  
  // Calibration
  calibratedRating?: number;
  calibratedBy?: string;
  calibratedAt?: string;
  calibrationNotes?: string;
  
  // Outcomes
  promotionRecommended?: boolean;
  salaryIncrement?: number;
  bonus?: number;
  
  createdAt: string;
  updatedAt: string;
}

export interface CompetencyRating {
  competencyId: string;
  name: string;
  selfRating?: number;
  managerRating: number;
  weightedScore: number;
  comments?: string;
}

export interface GoalAchievement {
  goalId: string;
  goalTitle: string;
  targetValue: number;
  achievedValue: number;
  achievementPercentage: number;
  weight: number;
  weightedScore: number;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'ACHIEVED' | 'EXCEEDED' | 'MISSED';
  comments?: string;
}

export interface PerformanceGoal {
  id: string;
  employeeId: string;
  assignedBy: string;
  
  // Goal Details
  title: string;
  description?: string;
  category: 'ORGANIZATIONAL' | 'DEPARTMENTAL' | 'INDIVIDUAL' | 'DEVELOPMENT';
  
  // Target
  targetValue: number;
  unit: string; // e.g., "sales", "projects", "hours"
  currentValue: number;
  
  // Timeline
  startDate: string;
  endDate: string;
  
  // Status
  status: 'DRAFT' | 'APPROVED' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'CANCELLED';
  progressPercentage: number;
  
  // Tracking
  milestones: GoalMilestone[];
  lastUpdatedAt?: string;
  
  createdAt: string;
  updatedAt: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  targetDate: string;
  completed: boolean;
  completedAt?: string;
}

export interface Feedback360 {
  id: string;
  subjectEmployeeId: string; // Employee being reviewed
  reviewerEmployeeId: string; // Employee giving feedback
  
  // Anonymity
  isAnonymous: boolean;
  relationship: 'MANAGER' | 'PEER' | 'DIRECT_REPORT' | 'CROSS_FUNCTIONAL' | 'SELF';
  
  // Feedback
  strengths: string;
  areasForImprovement: string;
  feedback: string;
  
  // Ratings
  ratings?: {
    communication: number;
    collaboration: number;
    technical: number;
    leadership: number;
    overall: number;
  };
  
  // Status
  status: 'PENDING' | 'SUBMITTED' | 'VIEWED';
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// TYPES - Onboarding
// ============================================================

export interface Onboarding {
  id: string;
  employeeId: string;
  
  // Status
  status: 'NOT_STARTED' | 'DOCUMENTS_PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE';
  
  // Checklist
  checklist: OnboardingTask[];
  
  // Timeline
  startDate: string;
  targetCompletionDate: string;
  actualCompletionDate?: string;
  
  // Assigned
  hrPartnerId: string;
  buddyId?: string;
  
  // Orientation
  orientationScheduled: boolean;
  orientationDate?: string;
  orientationCompleted: boolean;
  
  // Progress
  completedTasks: number;
  totalTasks: number;
  progressPercentage: number;
  
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OnboardingTask {
  id: string;
  category: 'DOCUMENTS' | 'IT_SETUP' | 'HR_FORMALITIES' | 'TRAINING' | 'INTRODUCTIONS' | 'ACCESS';
  title: string;
  description?: string;
  
  assignedTo?: string;
  dueDate?: string;
  
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'NOT_APPLICABLE';
  completedAt?: string;
  completedBy?: string;
  
  attachmentRequired: boolean;
  attachmentUrl?: string;
  notes?: string;
}

// ============================================================
// TYPES - Documents & Assets
// ============================================================

export interface Document {
  id: string;
  employeeId: string;
  
  name: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  
  category: 'HR_POLICY' | 'CONTRACT' | 'CERTIFICATE' | 'ID' | 'PAYSLIP' | 'TAX' | 'OTHER';
  tags: string[];
  
  // Access Control
  confidential: boolean;
  accessibleBy: string[]; // Role codes
  
  // Metadata
  uploadedBy: string;
  uploadedAt: string;
  expiresAt?: string;
  
  // Versioning
  version: number;
  previousVersionId?: string;
}

export interface Asset {
  id: string;
  assetCode: string;
  name: string;
  description?: string;
  category: 'LAPTOP' | 'MOBILE' | 'FURNITURE' | 'VEHICLE' | 'EQUIPMENT' | 'ACCESS_CARD' | 'OTHER';
  
  // Details
  brand?: string;
  model?: string;
  serialNumber?: string;
  purchaseDate?: string;
  purchaseValue: number;
  warrantyExpiry?: string;
  
  // Status
  status: 'AVAILABLE' | 'ASSIGNED' | 'UNDER_REPAIR' | 'DISPOSED' | 'LOST';
  condition: 'NEW' | 'GOOD' | 'FAIR' | 'POOR';
  
  location: string;
  notes?: string;
  
  createdAt: string;
  updatedAt: string;
}

export interface AssetAssignment {
  id: string;
  assetId: string;
  employeeId: string;
  
  assignmentDate: string;
  expectedReturnDate?: string;
  actualReturnDate?: string;
  
  conditionAtAssignment: string;
  conditionAtReturn?: string;
  
  purpose: string;
  
  status: 'ACTIVE' | 'RETURNED' | 'LOST' | 'DAMAGED';
  
  assignedBy: string;
  returnedTo?: string;
  
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// TYPES - Training
// ============================================================

export interface TrainingProgram {
  id: string;
  title: string;
  description?: string;
  category: 'TECHNICAL' | 'SOFT_SKILLS' | 'COMPLIANCE' | 'LEADERSHIP' | 'ONBOARDING' | 'OTHER';
  
  // Delivery
  deliveryMode: 'ONLINE' | 'IN_PERSON' | 'BLENDED' | 'SELF_PACED';
  duration: number; // hours
  
  // Provider
  provider: 'INTERNAL' | 'EXTERNAL';
  providerName?: string;
  trainerId?: string; // If internal
  
  // Schedule
  startDate?: string;
  endDate?: string;
  isRecurring: boolean;
  recurringPattern?: string;
  
  // Capacity
  maxParticipants?: number;
  costPerEmployee?: number;
  
  // Content
  objectives: string[];
  prerequisites?: string[];
  materials?: string[];
  
  status: 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  
  createdAt: string;
  updatedAt: string;
}

export interface TrainingEnrollment {
  id: string;
  trainingId: string;
  employeeId: string;
  
  // Enrollment
  enrolledBy?: string;
  enrolledAt: string;
  mandatory: boolean;
  
  // Progress
  status: 'ENROLLED' | 'IN_PROGRESS' | 'COMPLETED' | 'DROPPED' | 'NO_SHOW';
  progressPercentage: number;
  completionDate?: string;
  
  // Assessment
  assessmentScore?: number;
  passed: boolean;
  certificateUrl?: string;
  certificateIssuedAt?: string;
  
  // Feedback
  rating?: number;
  feedback?: string;
  
  updatedAt: string;
}

// ============================================================
// TYPES - Settings
// ============================================================

export interface CompanySettings {
  id: string;
  
  // Company Info
  companyName: string;
  legalName: string;
  registrationNumber?: string;
  taxId?: string;
  
  // Contact
  address: Address;
  phone: string;
  email: string;
  website?: string;
  
  // Branding
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor: string;
  
  // Work
  workStartTime: string;
  workEndTime: string;
  workingDays: number[];
  weekStartDay: number; // 0 = Sunday
  
  // Policies
  probationPeriod: number; // months
  noticePeriod: number; // days
  
  // Payroll
  payrollDay: number; // day of month
  payrollCycle: 'MONTHLY' | 'BIWEEKLY';
  currency: string;
  
  // Leave
  leaveYearStart: string; // MM-DD
  
  // Compliance
  pfRegistration?: string;
  esiRegistration?: string;
  ptRegistration?: string;
  lwfRegistration?: string;
  
  updatedAt: string;
  updatedBy: string;
}

export interface AuditLog {
  id: string;
  
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'VIEW' | 'LOGIN' | 'LOGOUT' | 'EXPORT' | 'APPROVE' | 'REJECT';
  entityType: string;
  entityId?: string;
  
  performedBy: string;
  performedAt: string;
  
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  
  ipAddress?: string;
  userAgent?: string;
  
  module: string;
  description: string;
}

// ============================================================
// HRMS ROLES
// ============================================================

export type HrmsRole = 
  | 'SUPER_ADMIN'
  | 'OWNER'
  | 'HR_ADMIN' 
  | 'HR_MANAGER'
  | 'PAYROLL_ADMIN'
  | 'MANAGER'
  | 'RECRUITER'
  | 'EMPLOYEE';

export const HRMS_ROLES: Record<HrmsRole, { name: string; description: string; level: number }> = {
  SUPER_ADMIN: {
    name: 'Super Admin',
    description: 'Full system access. Can manage all modules, users, and settings.',
    level: 1
  },
  OWNER: {
    name: 'Owner',
    description: 'Company founder. Full access, billing authority, and ownership transfer. Cannot be removed.',
    level: 1
  },
  HR_ADMIN: {
    name: 'HR Administrator',
    description: 'Can manage all HR modules including employees, attendance, leave, payroll, and settings.',
    level: 2
  },
  HR_MANAGER: {
    name: 'HR Manager',
    description: 'Can manage performance, and employee relations. Limited payroll access.',
    level: 3
  },
  PAYROLL_ADMIN: {
    name: 'Payroll Administrator',
    description: 'Full access to payroll, tax, and compensation management.',
    level: 3
  },
  MANAGER: {
    name: 'Manager',
    description: 'Can view and manage their team. Can approve leaves, timesheets, and conduct performance reviews.',
    level: 4
  },
  RECRUITER: {
    name: 'Recruiter',
    description: 'Manages the full recruitment lifecycle — requisitions, candidates, and interviews.',
    level: 4
  },
  EMPLOYEE: {
    name: 'Employee',
    description: 'Self-service access. Can view own profile, apply for leaves, view payslips, and update personal info.',
    level: 5
  }
};

// ============================================================
// DATABASE OPERATIONS
// ============================================================

class HRMSDatabase {
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(HRMS_DB_NAME, HRMS_DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // Create all stores
        Object.values(HRMS_STORES).forEach(storeName => {
          if (!db.objectStoreNames.contains(storeName)) {
            const store = db.createObjectStore(storeName, { keyPath: 'id' });
            store.createIndex('createdAt', 'createdAt', { unique: false });
          }
        });

        // Add specific indexes
        if (db.objectStoreNames.contains(HRMS_STORES.EMPLOYEES)) {
          const employeeStore = request.transaction!.objectStore(HRMS_STORES.EMPLOYEES);
          employeeStore.createIndex('email', 'email', { unique: true });
          employeeStore.createIndex('employeeCode', 'employeeCode', { unique: true });
          employeeStore.createIndex('departmentId', 'departmentId', { unique: false });
          employeeStore.createIndex('managerId', 'managerId', { unique: false });
          employeeStore.createIndex('employmentStatus', 'employmentStatus', { unique: false });
        }

        if (db.objectStoreNames.contains(HRMS_STORES.ATTENDANCE)) {
          const attendanceStore = request.transaction!.objectStore(HRMS_STORES.ATTENDANCE);
          attendanceStore.createIndex('employeeId_date', ['employeeId', 'date'], { unique: true });
        }

        if (db.objectStoreNames.contains(HRMS_STORES.LEAVE_REQUESTS)) {
          const leaveStore = request.transaction!.objectStore(HRMS_STORES.LEAVE_REQUESTS);
          leaveStore.createIndex('employeeId', 'employeeId', { unique: false });
          leaveStore.createIndex('status', 'status', { unique: false });
        }

        if (db.objectStoreNames.contains(HRMS_STORES.PAY_SLIPS)) {
          const payslipStore = request.transaction!.objectStore(HRMS_STORES.PAY_SLIPS);
          payslipStore.createIndex('employeeId', 'employeeId', { unique: false });
          payslipStore.createIndex('payrollRunId', 'payrollRunId', { unique: false });
        }
      };
    });
  }

  async getAll<T>(storeName: string): Promise<T[]> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result as T[]);
      request.onerror = () => reject(request.error);
    });
  }

  async getById<T>(storeName: string, id: string): Promise<T | null> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result as T || null);
      request.onerror = () => reject(request.error);
    });
  }

  async create<T extends { id: string }>(storeName: string, data: T): Promise<T> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.add(data);
      request.onsuccess = () => resolve(data);
      request.onerror = () => reject(request.error);
    });
  }

  async update<T extends { id: string }>(storeName: string, data: T): Promise<T> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put({ ...data, updatedAt: new Date().toISOString() });
      request.onsuccess = () => resolve(data);
      request.onerror = () => reject(request.error);
    });
  }

  async delete(storeName: string, id: string): Promise<void> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async query<T>(storeName: string, indexName: string, value: unknown): Promise<T[]> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const index = store.index(indexName);
      const request = index.getAll(value as IDBValidKey);
      request.onsuccess = () => resolve(request.result as T[]);
      request.onerror = () => reject(request.error);
    });
  }

  async clearStore(storeName: string): Promise<void> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
}

// Export singleton instance
export const hrmsDB = new HRMSDatabase();

// Helper function to generate IDs
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Helper function to generate employee code
export function generateEmployeeCode(prefix: string = 'EMP', sequence: number): string {
  return `${prefix}-${String(sequence).padStart(4, '0')}`;
}
