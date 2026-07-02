/**
 * hrms-api.ts — Thin client for the /api/hrms/* routes.
 *
 * - Reads the active role from localStorage and forwards it as `?role=`
 * - Returns parsed JSON on 2xx, throws an Error with the server `error` message otherwise.
 * - Provides a small toast bus that the layout listens to so individual pages
 *   don't need to import a toast lib.
 */

import type { HrmsRole } from "./hrms-db";
import { SESSION_KEYS } from "./authSession";

export type ApiPagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export interface ApiListResponse<T> {
  data: T[];
  pagination?: ApiPagination;
  filters?: Record<string, unknown>;
  role?: HrmsRole;
}

export interface ApiItemResponse<T> {
  data: T;
  message?: string;
}

const ROLE_STORAGE_KEY = SESSION_KEYS.role;

export function getActiveRole(): HrmsRole | null {
  if (typeof window === "undefined") return null;
  const r = localStorage.getItem(ROLE_STORAGE_KEY);
  return (r as HrmsRole) || null;
}

export function getCurrentEmployeeId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("hrms_active_employee_id");
}

export function setCurrentEmployeeId(id: string | null) {
  if (typeof window === "undefined") return;
  if (id) localStorage.setItem("hrms_active_employee_id", id);
  else localStorage.removeItem("hrms_active_employee_id");
}

export function getCurrentEmail(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("userEmail");
}

export interface CurrentEmployee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  workLocation: string;
  employmentStatus: string;
  employmentType: string;
  dateOfJoining: string;
  managerId: string | null;
  role: string;
  department?: { id: string; name: string; code: string } | null;
  designation?: { id: string; title: string; level: number } | null;
  manager?: { id: string; firstName: string; lastName: string; employeeCode: string } | null;
  shift?: { id: string; name: string; startTime: string; endTime: string } | null;
}

/**
 * Resolve the current employee from the authenticated session.
 * The server looks up by session cookie — NEVER trusts client-supplied id/email.
 * Caches the id in localStorage so subsequent calls don't always hit the network.
 */
export async function fetchCurrentEmployee(): Promise<CurrentEmployee | null> {
  if (typeof window === "undefined") return null;
  try {
    // Server resolves identity from the hrms_session cookie — no query params needed
    const r = await fetch("/api/hrms/me", { method: "GET", cache: "no-store" });
    if (!r.ok) return null;
    const json = (await r.json()) as { data: CurrentEmployee };
    setCurrentEmployeeId(json.data.id);
    return json.data;
  } catch {
    return null;
  }
}

async function handle<T>(res: Response): Promise<T> {
  let json: any = null;
  const text = await res.text();
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* keep null */
  }
  if (!res.ok) {
    const message =
      (json && (json.error || json.message)) ||
      `Request failed (${res.status})`;
    const err = new Error(message) as Error & Record<string, unknown>;
    if (json?.code)         err.code         = json.code;
    if (json?.maxEmployees !== undefined) err.maxEmployees = json.maxEmployees;
    if (json?.currentCount !== undefined) err.currentCount = json.currentCount;
    throw err;
  }
  return json as T;
}

export const api = {
  async get<T>(path: string, params?: Record<string, string | number | boolean | undefined | null>): Promise<T> {
    const url = new URL(path, window.location.origin);
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v === undefined || v === null || v === "") return;
        url.searchParams.set(k, String(v));
      });
    }
    const res = await fetch(url.pathname + url.search, { method: "GET", cache: "no-store" });
    return handle<T>(res);
  },

  async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return handle<T>(res);
  },

  async put<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(path, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return handle<T>(res);
  },

  async patch<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(path, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return handle<T>(res);
  },

  async delete<T>(path: string): Promise<T> {
    const res = await fetch(path, { method: "DELETE" });
    return handle<T>(res);
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Toast bus — fire-and-forget. Layout (or any provider) can listen.
// ─────────────────────────────────────────────────────────────────────────────
export type ToastTone = "success" | "error" | "info" | "warning";
export interface ToastEvent {
  tone: ToastTone;
  title: string;
  description?: string;
  durationMs?: number;
}

export function toast(evt: ToastEvent) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<ToastEvent>("hrms:toast", { detail: evt }));
}

export const toastSuccess = (title: string, description?: string) =>
  toast({ tone: "success", title, description });
export const toastError = (title: string, description?: string) =>
  toast({ tone: "error", title, description });

// ─────────────────────────────────────────────────────────────────────────────
// Audit log — fire-and-forget emit helper. CRUD pages call this AFTER a
// successful mutation so we get a real activity trail (not just seeded rows).
// Safely no-ops when:
//   • we have no employee id cached (first visit before /api/hrms/me resolved)
//   • the network call fails (we never want a logging error to break the UI)
// ─────────────────────────────────────────────────────────────────────────────
export type AuditAction =
  | "CREATE" | "UPDATE" | "DELETE" | "HARD_DELETE" | "TERMINATE"
  | "LOGIN" | "LOGOUT"
  | "APPROVE" | "REJECT"
  | "EXPORT" | "IMPORT"
  | "ASSIGN" | "RETURN"
  | "VIEW" | "DOWNLOAD";

export type AuditModule =
  | "Employees" | "Departments" | "Designations"
  | "Attendance" | "Timesheets" | "Leave"
  | "Payroll" | "Performance" | "Onboarding"
  | "Assets" | "Documents" | "Training"
  | "Settings" | "Reports" | "Auth" | "Recruitment";

export interface AuditLogInput {
  action: AuditAction;
  module: AuditModule;
  entityType: string;          // e.g. "Employee", "LeaveRequest"
  description: string;         // human-readable summary (required by API)
  entityId?: string | null;
  oldValues?: unknown;
  newValues?: unknown;
}

export async function emitAudit(input: AuditLogInput): Promise<void> {
  if (typeof window === "undefined") return;
  const performedBy = getCurrentEmployeeId();
  if (!performedBy) return; // nothing to attribute to — silently skip
  try {
    await fetch("/api/hrms/audit-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, performedBy }),
      // Fire-and-forget; let the request finish in the background.
      keepalive: true,
    });
  } catch {
    // Logging must never throw — swallow.
  }
}
