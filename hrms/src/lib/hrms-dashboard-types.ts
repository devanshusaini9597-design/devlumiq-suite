import type { HrmsRole } from '@/lib/hrms-db';

export interface DashboardStats {
  totalEmployees: number;
  newHires: number;
  attendanceRate: number;
  pendingLeaves: number;
  openPositions: number;
}

export interface DashboardActivity {
  id: string;
  type: 'hire' | 'leave' | 'attendance' | 'review' | 'task';
  titleKey: string;
  descriptionKey: string;
  params?: Record<string, string | number>;
  time: string;
  status: 'success' | 'warning' | 'info' | 'pending';
}

export interface DashboardEvent {
  id: string;
  date: string;
  month: string;
  title: string;
  titleKey?: string;
  type: 'company' | 'deadline' | 'training' | 'payroll' | 'holiday';
  time: string;
}

export interface DepartmentDistribution {
  name: string;
  count: number;
}

export interface DashboardQuickTask {
  id: string;
  titleKey: string;
  ctaLabel: 'Review' | 'Start';
  params?: Record<string, string | number>;
  href: string;
}

export interface RecruitmentSummary {
  openPositions: number;
  activeApplicants: number;
  interviewsThisWeek: number;
}

export interface PayrollSummary {
  lastRunName: string;
  lastRunStatus: string;
  netPay: number;
  gross: number;
  deductions: number;
  employeeCount: number;
}

export interface TeamSummary {
  onLeaveToday: number;
  membersTotal: number;
  avgPerformanceRating: number;
  pendingGoals: number;
}

export interface LeaveBalanceItem {
  typeName: string;
  typeCode: string;
  available: number;
  total: number;
  used: number;
}

export interface LastPayslip {
  netPay: number;
  gross: number;
  month: number;
  year: number;
}

export interface DashboardResponse {
  role: HrmsRole;
  stats: DashboardStats;
  activities: DashboardActivity[];
  events: DashboardEvent[];
  departments: DepartmentDistribution[];
  quickTasks: DashboardQuickTask[];
  showSetupWizard?: boolean;
  profileIncomplete?: boolean;
  isDemo?: boolean;
  // Role-specific extras
  recruitmentSummary?: RecruitmentSummary;
  payrollSummary?: PayrollSummary;
  teamSummary?: TeamSummary;
  leaveBalanceSummary?: LeaveBalanceItem[];
  lastPayslip?: LastPayslip | null;
  onboardingTasksLeft?: number;
}
