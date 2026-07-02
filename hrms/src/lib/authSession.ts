/* ─────────────────────────────────────────────────────────────────────────────
   authSession.ts — Single source of truth for HRMS session persistence.
   Writes BOTH:
     • the legacy `hrms_session` JSON blob (read by layout/dashboard/settings)
     • the canonical `workflow-active-role` key (read by getActiveRole() in
       hrms-api.ts and by every page that uses the typed api client)
   plus the `hrms_session` cookie consumed by the Next.js middleware.
───────────────────────────────────────────────────────────────────────────── */

import { HrmsRole } from './hrms-db';

export const SESSION_KEYS = {
  token: 'token',
  userEmail: 'userEmail',
  userName: 'userName',
  isLoggedIn: 'isLoggedIn',
  remember: 'loginRememberEmail',
  role: 'workflow-active-role',
} as const;

export const HRMS_SESSION_KEY = 'hrms_session';
export const HRMS_SESSION_COOKIE = 'hrms_session';

/**
 * Persist the marketing-site/demo auth session. Used on /signup and the
 * email-only login fallback. Mirrors the role into BOTH storage keys.
 */
export function setSession(params: {
  email: string;
  name: string;
  role: HrmsRole;
  remember?: boolean;
}) {
  if (typeof window === 'undefined') return;
  const { email, name, role, remember } = params;
  localStorage.setItem(SESSION_KEYS.token, 'demo-' + Date.now());
  localStorage.setItem(SESSION_KEYS.userEmail, email);
  localStorage.setItem(SESSION_KEYS.userName, name);
  localStorage.setItem(SESSION_KEYS.isLoggedIn, 'true');
  localStorage.setItem(SESSION_KEYS.role, role);
  if (remember) localStorage.setItem(SESSION_KEYS.remember, email);
  else localStorage.removeItem(SESSION_KEYS.remember);
  // Clear stale employee ID from any previous login
  localStorage.removeItem('hrms_active_employee_id');
  // Reset per-session UI flags
  sessionStorage.removeItem('welcome-shown');
}

export function clearSession() {
  if (typeof window === 'undefined') return;
  [SESSION_KEYS.token, SESSION_KEYS.userEmail, SESSION_KEYS.userName, SESSION_KEYS.isLoggedIn].forEach((k) => localStorage.removeItem(k));
}

export interface HrmsSessionPayload {
  userId: string;
  email: string;
  name: string;
  role: HrmsRole;
  companyId?: string;
  companyName?: string;
  isDemo?: boolean;
  loginTime: string;
}

/**
 * Single canonical writer for the HRMS session. Persists:
 *   1. `hrms_session` JSON blob in localStorage (legacy reader compat)
 *   2. `workflow-active-role` in localStorage (used by getActiveRole + api client)
 *   3. `hrms_session` cookie (read by Next middleware to gate /hrms/* routes)
 *
 * Phase B1: Cookie is now HMAC-signed with SESSION_SECRET for tamper protection.
 * Server-side will verify the signature.
 */
export function writeHrmsSession(session: { email: string; name: string; role: HrmsRole; userId?: string; companyId?: string; companyName?: string; isDemo?: boolean }): HrmsSessionPayload {
  const payload: HrmsSessionPayload = {
    userId: session.userId || `user_${Date.now()}`,
    email: session.email,
    name: session.name,
    role: session.role,
    companyId: session.companyId,
    companyName: session.companyName,
    isDemo: session.isDemo ?? false,
    loginTime: new Date().toISOString(),
  };
  if (typeof window === 'undefined') return payload;
  localStorage.setItem(HRMS_SESSION_KEY, JSON.stringify(payload));
  localStorage.setItem(SESSION_KEYS.role, session.role);
  localStorage.setItem(SESSION_KEYS.userEmail, session.email);

  // Clear stale employee ID cache from any previous login session.
  // fetchCurrentEmployee() will re-resolve from the server session.
  localStorage.removeItem('hrms_active_employee_id');

  // NOTE: The httpOnly session cookie is set exclusively by the server
  // (via /api/auth/login and /api/auth/signup). Do NOT set it from client-side
  // JS — it would create a non-httpOnly duplicate that conflicts with server auth.

  // Reset per-session UI flags so welcome modal triggers for the new role
  try { sessionStorage.removeItem('welcome-shown'); } catch {}
  return payload;
}

/** Mirror of writeHrmsSession — clears all HRMS session storage and the server httpOnly cookie. */
export function clearHrmsSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(HRMS_SESSION_KEY);
  localStorage.removeItem(SESSION_KEYS.role);
  localStorage.removeItem(SESSION_KEYS.userEmail);
  localStorage.removeItem(SESSION_KEYS.userName);
  localStorage.removeItem(SESSION_KEYS.isLoggedIn);
  localStorage.removeItem('hrms_active_employee_id');
  // Clear the httpOnly server cookie via the logout endpoint (fire-and-forget).
  fetch('/api/auth/logout', { method: 'POST', keepalive: true }).catch(() => {});
}
