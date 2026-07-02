/**
 * API ROUTE MIGRATION CHECKLIST
 * 
 * This tracks all 79 HRMS API routes that need to be migrated to use server-auth.
 * Status legend: ✅ DONE | 🔄 IN_PROGRESS | ⏳ TODO
 * 
 * PHASE A CRITICAL (7 done, must complete for security):
 * ✅ employees/route.ts (GET, POST)
 * ✅ employees/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ dashboard/route.ts
 * ⏳ me/route.ts
 * ⏳ analytics/route.ts
 * ⏳ lookups/route.ts
 * ⏳ reports/route.ts
 * 
 * PHASE B PRIORITY (other core data):
 * ⏳ departments/route.ts (GET, POST)
 * ⏳ departments/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ designations/route.ts (GET, POST)
 * ⏳ designations/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ salary-structures/route.ts (GET, POST)
 * ⏳ salary-structures/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ leave/types/route.ts (GET, POST)
 * ⏳ leave/requests/route.ts (GET, POST)
 * ⏳ leave/requests/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ leave/balances/route.ts (GET)
 * ⏳ attendance/route.ts (GET, POST)
 * ⏳ attendance/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ timesheets/route.ts (GET, POST)
 * ⏳ timesheets/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ assets/route.ts (GET, POST)
 * ⏳ assets/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ settings/company/route.ts (GET, PUT)
 * ⏳ settings/users/route.ts (GET, POST)
 * ⏳ settings/users/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ surveys/route.ts (GET, POST)
 * ⏳ surveys/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ announcements/route.ts (GET, POST)
 * ⏳ announcements/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ team/route.ts
 * 
 * PHASE C LESS CRITICAL (compliance & enterprise):
 * ⏳ tax/route.ts (GET)
 * ⏳ tax/investments/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ payroll/route.ts (GET, POST)
 * ⏳ payroll/[id]/route.ts (GET, PUT)
 * ⏳ payslips/route.ts (GET)
 * ⏳ performance/reviews/route.ts (GET, POST)
 * ⏳ performance/reviews/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ performance/goals/route.ts (GET, POST)
 * ⏳ performance/goals/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ performance/feedback/route.ts (GET, POST)
 * ⏳ recruitment/jobs/route.ts (GET, POST)
 * ⏳ recruitment/jobs/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ recruitment/candidates/route.ts (GET, POST)
 * ⏳ recruitment/candidates/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ recruitment/interviews/route.ts (GET, POST)
 * ⏳ onboarding/route.ts (GET)
 * ⏳ offboarding/route.ts (GET, POST)
 * ⏳ benefits/route.ts (GET, POST)
 * ⏳ benefits/[id]/route.ts (GET, PUT)
 * ⏳ training/route.ts (GET, POST)
 * ⏳ training/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ documents/route.ts (GET, POST)
 * ⏳ documents/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ doc-templates/route.ts (GET, POST)
 * ⏳ doc-templates/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ helpdesk/tickets/route.ts (GET, POST)
 * ⏳ helpdesk/tickets/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ compensation/reviews/route.ts (GET, POST)
 * ⏳ compensation/reviews/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ expenses/route.ts (GET, POST)
 * ⏳ expenses/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ org-chart/route.ts (GET)
 * ⏳ calendar/route.ts (GET, POST)
 * ⏳ calendar/[id]/route.ts (GET, PUT, DELETE)
 * ⏳ auth/* (see AUTHENTICATION ENDPOINTS below)
 * ⏳ health/route.ts
 * 
 * AUTHENTICATION ENDPOINTS (separate from HRMS):
 * ⏳ auth/login/route.ts
 * ⏳ auth/signup/route.ts
 * ⏳ auth/reset-password/route.ts
 * ⏳ auth/set-password/route.ts
 * ⏳ auth/logout/route.ts
 * 
 * BULK MIGRATION SCRIPT:
 * ─────────────────────
 * To migrate a route systematically:
 * 
 * 1. At top of file, add:
 *    import { requireAuth } from '@/lib/server-auth';
 * 
 * 2. Replace the auth resolution logic in each endpoint (GET, POST, PUT, DELETE):
 *    
 *    FROM:
 *      const currentUserId = searchParams.get("currentUserId");
 *      const role = searchParams.get("role");
 *      const authUser = await prisma.authUser.findUnique({...});
 *      const companyId = authUser?.companyId;
 *    
 *    TO:
 *      const auth = await requireAuth(request, ['ALLOWED', 'ROLES']);
 *      if (!auth) return NextResponse.json(...401/403);
 *      const { companyId, role } = auth;
 * 
 * 3. For [id] routes, change:
 *    FROM:
 *      const record = await prisma.model.findUnique({ where: { id } });
 *    
 *    TO:
 *      const record = await prisma.model.findFirst({
 *        where: { id, companyId } // ✅ Always verify ownership
 *      });
 * 
 * 4. Ensure ALL queries filter by companyId:
 *    where: { companyId, ...otherFilters }
 * 
 * 5. For compound uniqueness checks (email, code, etc.):
 *    FROM:
 *      findUnique({ where: { email } })
 *    
 *    TO:
 *      findFirst({ where: { email, companyId } })
 * 
 * TESTING EACH MIGRATED ROUTE:
 * ────────────────────────────
 * 1. Verify auth is required (test without cookie → 401)
 * 2. Verify role permission works (test with wrong role → 403)
 * 3. Verify company isolation (test with user from different company → 404)
 * 4. Verify data filtering (all results belong to user's company)
 * 
 * PROGRESS TRACKING:
 * ─────────────────
 * Run this query to see overall progress:
 *   grep -r "requireAuth" src/app/api/hrms --include="*.ts" | wc -l
 * 
 * Should progress from 2 (employees files) to 79 (all routes).
 */

export const API_MIGRATION_CHECKLIST = true;
