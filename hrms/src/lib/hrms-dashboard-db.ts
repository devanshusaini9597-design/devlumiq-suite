import type { HrmsRole } from '@/lib/hrms-db';
import type { DashboardResponse } from '@/lib/hrms-dashboard-types';

/**
 * Returns a genuinely EMPTY dashboard state.
 * Used as a safe fallback when the API is unreachable — NEVER fake/mock data.
 * A new company should see zeros and empty sections, not invented employees.
 */
export function getEmptyDashboardData(role: HrmsRole): DashboardResponse {
  return {
    role,
    stats: { totalEmployees: 0, newHires: 0, attendanceRate: 0, pendingLeaves: 0, openPositions: 0 },
    activities: [],
    events: [],
    departments: [],
    quickTasks: [],
  };
}
