/**
 * authSession.ts — Client-side UI session cache for HRMS.
 *
 * AUTHORITATIVE auth is the httpOnly `hrms_session` cookie set by
 * /api/auth/login (HMAC-signed; verified in server-auth.ts).
 *
 * This module only mirrors display fields into localStorage so client
 * components (layout, role switcher, getActiveRole) can render without
 * an extra round-trip. Never trust these values for authorization.
 */

import { HrmsRole } from './hrms-db';

export const SESSION_KEYS = {
  userEmail: 'userEmail',
  remember: 'loginRememberEmail',
  /** Used by getActiveRole() in hrms-api.ts */
  role: 'workflow-active-role',
} as const;

export const HRMS_SESSION_KEY = 'hrms_session';
export const HRMS_SESSION_COOKIE = 'hrms_session';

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
 * Cache session fields for client UI after a successful server login.
 * Does NOT set the auth cookie — that is httpOnly and server-only.
 */
export function writeHrmsSession(session: {
  email: string;
  name: string;
  role: HrmsRole;
  userId?: string;
  companyId?: string;
  companyName?: string;
  isDemo?: boolean;
}): HrmsSessionPayload {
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
  localStorage.removeItem('hrms_active_employee_id');

  // Remove leftover demo-era keys if present
  localStorage.removeItem('token');
  localStorage.removeItem('userName');
  localStorage.removeItem('isLoggedIn');

  try {
    sessionStorage.removeItem('welcome-shown');
  } catch {
    /* ignore */
  }
  return payload;
}

/** Clear client UI cache and call server logout to clear the httpOnly cookie. */
export function clearHrmsSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(HRMS_SESSION_KEY);
  localStorage.removeItem(SESSION_KEYS.role);
  localStorage.removeItem(SESSION_KEYS.userEmail);
  localStorage.removeItem('hrms_active_employee_id');
  localStorage.removeItem('token');
  localStorage.removeItem('userName');
  localStorage.removeItem('isLoggedIn');
  fetch('/api/auth/logout', { method: 'POST', keepalive: true }).catch(() => {});
}
