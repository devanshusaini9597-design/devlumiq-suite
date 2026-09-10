/**
 * API-side module gate.
 *
 * Closes the gap where several HRMS modules were only hidden in the UI but
 * still reachable via their API routes. Resolves the caller's company and,
 * based on the request path, enforces the plan feature (and the operator
 * per-tenant kill-switch) via enforcePlanFeature.
 *
 * Usage at the top of a route handler:
 *   const gate = await enforceModuleForRequest(request);
 *   if (gate) return gate;
 */
import { NextResponse } from 'next/server';
import { resolveAuthUser } from './server-auth';
import { enforcePlanFeature } from './plan-gate';
import { API_FEATURE_MAP, featureForPath } from './plans';

export async function enforceModuleForRequest(request: Request): Promise<NextResponse | null> {
  const pathname = new URL(request.url).pathname;
  const feature = featureForPath(pathname, API_FEATURE_MAP);
  if (!feature) return null; // Not a gated module path

  const auth = await resolveAuthUser(request);
  // Let the route's own auth handling return 401 when unauthenticated.
  if (!auth?.companyId) return null;

  return enforcePlanFeature(auth.companyId, feature);
}
