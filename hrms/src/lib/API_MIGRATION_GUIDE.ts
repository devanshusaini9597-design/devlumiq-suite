/**
 * API MIGRATION GUIDE: Multi-Tenant Security Hardening
 * 
 * PATTERN: Every API route must follow this structure to prevent cross-tenant
 * data access. This is NOT optional.
 * 
 * BEFORE (VULNERABLE):
 * ────────────────────
 * export async function GET(request: Request) {
 *   const currentUserId = searchParams.get("currentUserId"); // ❌ SPOOFABLE
 *   const role = searchParams.get("role"); // ❌ SPOOFABLE
 *   const authUser = await prisma.authUser.findUnique({ id: currentUserId });
 *   const companyId = authUser?.companyId; // ❌ INDIRECT
 *   const data = await prisma.data.findMany({ where: { companyId } });
 * }
 * 
 * AFTER (SECURE):
 * ──────────────
 * import { requireAuth } from '@/lib/server-auth';
 * 
 * export async function GET(request: Request) {
 *   const auth = await requireAuth(request, ['HR_ADMIN', 'SUPER_ADMIN']);
 *   if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
 *   
 *   const { companyId, role } = auth;
 *   const data = await prisma.data.findMany({ 
 *     where: { companyId } // ✅ VERIFIED by server-auth
 *   });
 * }
 * 
 * FOR DETAIL ROUTES ([id]):
 * ─────────────────────────
 * Always verify the fetched record belongs to the company:
 * 
 * const record = await prisma.model.findFirst({
 *   where: {
 *     id: params.id,
 *     companyId // ✅ MANDATORY: Verify company ownership
 *   }
 * });
 * 
 * If record is not found OR companyId doesn't match, return 404.
 * 
 * KEY RULES:
 * ─────────
 * 1. NEVER read currentUserId or role from query params
 * 2. ALWAYS call requireAuth() or resolveAuthUser() at the top
 * 3. ALWAYS filter by companyId in all queries
 * 4. For [id] routes, ALWAYS verify the record's companyId matches
 * 5. Use requireAuth(request, ['ROLE']) for permission checks
 * 6. Return 401 for auth failure, 403 for permission failure
 * 
 * ROUTES TO FIX (79 total):
 * ────────────────────────
 * CRITICAL (Phase A completion):
 * - ✓ employees/*
 * - [ ] dashboard
 * - [ ] me
 * - [ ] analytics
 * - [ ] departments/*
 * - [ ] designations/*
 * - [ ] attendance/*
 * - [ ] leave/*
 * - [ ] salary-structures/*
 * - [ ] reports/*
 * - [ ] lookups/*
 * 
 * IMPORTANT (Phase B):
 * - [ ] settings/*
 * - [ ] compensation/*
 * - [ ] payroll/*
 * - [ ] performance/*
 * - [ ] recruitment/*
 * - And 64 other routes...
 * 
 * APPLICATION SCRIPT:
 * ──────────────────
 * Use this as a template for all routes:
 * 
 * ```typescript
 * import { NextResponse } from 'next/server';
 * import { requireAuth } from '@/lib/server-auth';
 * import { prisma } from '@/lib/prisma';
 * 
 * export async function GET(request: Request) {
 *   try {
 *     const auth = await requireAuth(request);
 *     if (!auth) {
 *       return NextResponse.json(
 *         { error: 'Unauthorized' },
 *         { status: 401 }
 *       );
 *     }
 *     
 *     const { companyId, role } = auth;
 *     const { searchParams } = new URL(request.url);
 *     
 *     // Your business logic here, always filtering by companyId
 *     const data = await prisma.model.findMany({
 *       where: { companyId, ...otherFilters }
 *     });
 *     
 *     return NextResponse.json({ data });
 *   } catch (error) {
 *     console.error('API Error:', error);
 *     return NextResponse.json(
 *       { error: 'Internal server error' },
 *       { status: 500 }
 *     );
 *   }
 * }
 * ```
 * 
 * TESTING:
 * ───────
 * 1. Attempt to access other company's data using a spoofed currentUserId
 *    curl "/api/hrms/employees?currentUserId=OTHER_USER_ID&role=SUPER_ADMIN"
 *    Expected: 401 Unauthorized (no response data from other company)
 * 
 * 2. Verify company isolation works:
 *    - Create 2 test companies with different employees
 *    - Login as user from Company A
 *    - Verify you cannot access Company B's employees via URL manipulation
 */

export const API_MIGRATION_GUIDE = true;
