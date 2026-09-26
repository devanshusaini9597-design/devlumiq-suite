'use client';

// =============================================================================
// HRMS LAYOUT — Section Start
// Sidebar navigation, header, command palette, and toast notifications.
// Provides the shell for all HRMS pages with role-based menu filtering.
// =============================================================================

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import {
  Menu, X, Home, Users, Building2, Clock, CalendarDays, Wallet, Target,
  Award, FileText, Briefcase, UserPlus, GraduationCap, Package, Settings,
  LogOut, ChevronRight, ChevronLeft, Search, Bell, HelpCircle, Shield,
  BarChart3, FolderOpen, Sparkles, ChevronDown, Command, Inbox,
  CheckCircle2, AlertTriangle, Info, LayoutDashboard, Network, MessageCircle, RefreshCw,
  User, ClipboardList, Lock, Megaphone, Receipt, Headphones, BarChart2, TrendingUp, Star, KeyRound,
  Crown, Loader2, CreditCard, Layers,
} from 'lucide-react';
import Logo from '@/components/Logo';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { SUITE_NAME, PRODUCT_NAME } from '@/lib/product';
import Toaster from '@/components/hrms/Toaster';
import { CommandPalette, type PaletteItem } from '@/components/hrms/CommandPalette';
import { WelcomeModal } from '@/components/hrms/WelcomeModal';
import { HrmsRole, HRMS_ROLES } from '@/lib/hrms-db';
import { hasHrmsPermission, canAccessHrmsRoute, HRMS_PERMISSIONS, getRoleDefaultRoute } from '@/lib/hrms-permissions';
import { clientPortalUrl } from '@/lib/platform-urls';

const SUITE_PORTAL_URL = clientPortalUrl('/portal');
import { SESSION_KEYS, clearHrmsSession, writeHrmsSession } from '@/lib/authSession';
import { api, emitAudit, toastError } from '@/lib/hrms-api';

// ─────────────────────────────────────────────────────────────────────────────
// Navigation model (mirror of legacy `allNavGroups`, but for HRMS)
// ─────────────────────────────────────────────────────────────────────────────
type NavItem = { label: string; icon: React.ElementType; path: string; badge?: number; permission?: keyof typeof HRMS_PERMISSIONS; locked?: boolean; lockMsg?: string };
type NavGroupDef = { key: string; label: string; icon: React.ElementType; items: NavItem[] };

function buildNavGroups(role: HrmsRole | null): NavGroupDef[] {
  if (!role) return [];
  const h = (p: keyof typeof HRMS_PERMISSIONS) => hasHrmsPermission(role, p);
  const L = (p: keyof typeof HRMS_PERMISSIONS, msg: string) => ({ locked: !h(p), lockMsg: !h(p) ? msg : '' });
  const L2 = (p1: keyof typeof HRMS_PERMISSIONS, p2: keyof typeof HRMS_PERMISSIONS, msg: string) => ({ locked: !h(p1) && !h(p2), lockMsg: !h(p1) && !h(p2) ? msg : '' });

  // SUPER_ADMIN is a platform-operator role, not a tenant role. It is not
  // tied to an Employee record, so it gets exactly one nav entry pointing
  // at the cross-tenant /super-admin console (outside the /hrms/* tree)
  // and none of the tenant-scoped HR modules below.
  const superAdminGroup: NavGroupDef[] = role === 'SUPER_ADMIN'
    ? [{
        key: 'super-admin', label: 'Super Admin', icon: Crown, items: [
          { label: 'Platform Overview', icon: Crown, path: '/super-admin' },
        ],
      }]
    : [];

  return [
    ...superAdminGroup,
    {
      key: 'people', label: 'People', icon: Users, items: [
        { label: 'All employees',      icon: Users,    path: '/hrms/employees',     ...L('VIEW_EMPLOYEES',    'HR, Payroll & Managers only') },
        { label: 'Departments',        icon: Building2,path: '/hrms/departments',   ...L('VIEW_DEPARTMENTS',  'HR & Payroll Admins only') },
        { label: 'Designations',       icon: Award,    path: '/hrms/designations',  ...L('VIEW_DESIGNATIONS', 'HR & Payroll Admins, HR Managers only') },
        { label: 'Organization chart', icon: Network,  path: '/hrms/org-chart',     ...L('VIEW_EMPLOYEES',    'HR, Payroll & Managers only') },
        { label: 'Directory',          icon: Users,    path: '/hrms/directory',     ...L('VIEW_EMPLOYEES',    'HR, Payroll & Managers only') },
        { label: 'My team',            icon: LayoutDashboard, path: '/hrms/team-dashboard',...L('VIEW_TEAM_DASHBOARD','Managers only') },
      ],
    },

    {
      key: 'time', label: 'Time & Attendance', icon: Clock, items: [
        { label: 'Attendance records', icon: Clock,     path: '/hrms/attendance',         ...L('VIEW_ATTENDANCE',         'HR, Payroll & Managers only') },
        { label: 'My attendance',      icon: Clock,     path: '/hrms/attendance/my',      ...L('VIEW_OWN_ATTENDANCE',     'Employees & Managers only') },
        { label: 'Attendance reports', icon: BarChart3, path: '/hrms/attendance/reports', ...L('VIEW_ATTENDANCE_REPORTS', 'HR, Payroll & Managers only') },
        { label: 'Timesheets',         icon: FileText,  path: '/hrms/timesheets',         ...L('VIEW_TIMESHEETS',         'HR & Managers only') },
        { label: 'My timesheet',       icon: FileText,  path: '/hrms/timesheets/my',      ...L('VIEW_OWN_TIMESHEET',      'Employees & Managers only') },
        { label: 'Shift schedules',    icon: Clock,     path: '/hrms/shifts',             ...L('VIEW_SHIFTS',              'HR Admins & HR Managers only') },
      ],
    },
    {
      key: 'leave', label: 'Leave', icon: CalendarDays, items: [
        { label: 'All requests',   icon: CalendarDays, path: '/hrms/leave',          ...L('VIEW_LEAVE_REQUESTS',   'HR, Managers & Payroll only') },
        { label: 'My leaves',      icon: CalendarDays, path: '/hrms/leave/my',       ...L('VIEW_OWN_LEAVES',       'Employees & Managers only') },
        { label: 'Leave types',    icon: Settings,     path: '/hrms/leave/types',    ...L('CONFIGURE_LEAVE_TYPES', 'HR Admins & HR Managers only') },
        { label: 'Leave balances', icon: BarChart3,    path: '/hrms/leave/balances', ...L('MANAGE_LEAVE_BALANCES', 'HR Admins & HR Managers only') },
      ],
    },
    {
      key: 'payroll', label: 'Payroll', icon: Wallet, items: [
        { label: 'Payroll runs',       icon: Wallet,   path: '/hrms/payroll',            ...L('VIEW_PAYROLL',                'HR & Payroll Admins only') },
        { label: 'Process payroll',    icon: Sparkles, path: '/hrms/payroll/process',    ...L('PROCESS_PAYROLL',             'Payroll Admins only') },
        { label: 'My payslips',        icon: FileText, path: '/hrms/payslips',           ...L('VIEW_OWN_PAYSLIPS',           'All employees — view & download payslips') },
        { label: 'Salary structures',  icon: Settings, path: '/hrms/payroll/structures', ...L('CONFIGURE_SALARY_STRUCTURES', 'Payroll Admins only') },
        { label: 'Payroll reports',    icon: BarChart3,path: '/hrms/payroll/reports',    ...L('VIEW_PAYROLL_REPORTS',        'HR & Payroll Admins only') },
        { label: 'Tax & declarations', icon: Shield,   path: '/hrms/tax',                ...L('MANAGE_TAX_DECLARATIONS',     'All employees — manage tax & declarations') },
      ],
    },
    {
      key: 'performance', label: 'Performance', icon: Target, items: [
        { label: 'Overview',     icon: Target,       path: '/hrms/performance',         ...L2('VIEW_PERFORMANCE_REVIEWS', 'CONDUCT_SELF_REVIEW', 'Not available for Payroll Admin role') },
        { label: 'Reviews',      icon: Award,        path: '/hrms/performance/reviews', ...L('VIEW_PERFORMANCE_REVIEWS', 'HR, Managers & Employees only') },
        { label: 'Goals',        icon: Target,       path: '/hrms/performance/goals',   ...L('VIEW_GOALS',               'HR, Managers & Employees only') },
        { label: '360 Feedback', icon: MessageCircle,path: '/hrms/performance/feedback',...L('VIEW_360_FEEDBACK',         'HR, Managers & Employees only') },
        { label: 'Cycles',       icon: RefreshCw,    path: '/hrms/performance/cycles',  ...L('CONFIGURE_REVIEW_CYCLES',  'HR Admins & HR Managers only') },
      ],
    },
    {
      key: 'recruitment', label: 'Recruitment', icon: Briefcase, items: [
        { label: 'Overview',     icon: Briefcase,    path: '/hrms/recruitment',              ...L('VIEW_RECRUITMENT', 'HR, Payroll & Managers only — Employees locked') },
        { label: 'Requisitions', icon: FileText,     path: '/hrms/recruitment/requisitions', ...L('VIEW_RECRUITMENT', 'HR, Payroll & Managers only — Employees locked') },
        { label: 'Candidates',   icon: UserPlus,     path: '/hrms/recruitment/candidates',   ...L('VIEW_RECRUITMENT', 'HR, Payroll & Managers only — Employees locked') },
        { label: 'Interviews',   icon: MessageCircle,path: '/hrms/recruitment/interviews',   ...L('VIEW_RECRUITMENT', 'HR, Payroll & Managers only — Employees locked') },
      ],
    },
    {
      key: 'learning', label: 'Learning', icon: GraduationCap, items: [
        { label: 'Programs',    icon: GraduationCap, path: '/hrms/training',    ...L('VIEW_TRAINING_PROGRAMS', 'HR, Payroll, Managers & Employees only') },
        { label: 'My training', icon: GraduationCap, path: '/hrms/training/my', ...L('VIEW_OWN_TRAINING',      'Employees & Managers only') },
      ],
    },
    {
      key: 'onboarding', label: 'Onboarding', icon: ClipboardList, items: [
        { label: 'All onboarding', icon: ClipboardList, path: '/hrms/onboarding',       ...L('VIEW_ONBOARDING',          'HR & Managers only — Payroll & Employees locked') },
        { label: 'My onboarding',  icon: CheckCircle2,  path: '/hrms/onboarding/tasks', ...L('COMPLETE_ONBOARDING_TASKS', 'All employees — your onboarding checklist') },
      ],
    },
    {
      key: 'payroll_plus', label: 'Payroll & Comp.', icon: TrendingUp, items: [
        { label: 'Expenses',      icon: Receipt,    path: '/hrms/expenses',     ...L2('VIEW_EXPENSES', 'VIEW_OWN_EXPENSES', 'All employees can submit expenses') },
        { label: 'Compensation',  icon: TrendingUp, path: '/hrms/compensation', ...L2('VIEW_COMPENSATION', 'VIEW_OWN_COMPENSATION', 'HR, Payroll, Managers & Employees') },
      ],
    },
    {
      key: 'engagement', label: 'Engagement', icon: Megaphone, items: [
        { label: 'Announcements', icon: Megaphone,  path: '/hrms/announcements', ...L('VIEW_ANNOUNCEMENTS',   'All employees') },
        { label: 'Company Calendar', icon: CalendarDays, path: '/hrms/calendar',  ...L('VIEW_CALENDAR',  'All employees') },
        { label: 'Holidays',          icon: CalendarDays, path: '/hrms/holidays',  ...L('VIEW_HOLIDAYS', 'All employees') },
        { label: 'Benefits',      icon: Shield,     path: '/hrms/benefits',      ...L('VIEW_BENEFITS',       'All employees') },
        { label: 'Surveys',       icon: BarChart2,  path: '/hrms/surveys',       ...L('VIEW_SURVEYS',        'All employees') },
        { label: 'Internal Jobs', icon: Briefcase,  path: '/hrms/jobs',          ...L('VIEW_INTERNAL_JOBS',  'All employees') },
      ],
    },
    {
      key: 'operations', label: 'Operations', icon: Headphones, items: [
        { label: 'Help Desk',      icon: Headphones,    path: '/hrms/helpdesk',       ...L2('VIEW_TICKETS', 'VIEW_OWN_TICKETS', 'All employees can submit tickets') },
        { label: 'Offboarding',    icon: LogOut,        path: '/hrms/offboarding',    ...L('VIEW_OFFBOARDING',     'HR & Managers only') },
        { label: 'Doc Templates',  icon: Star,          path: '/hrms/doc-templates',  ...L('VIEW_DOCUMENT_TEMPLATES', 'HR Admins only') },
      ],
    },
    {
      key: 'admin', label: 'Admin', icon: Shield, items: [
        { label: 'Settings',     icon: Settings,    path: '/hrms/settings',           ...L('MANAGE_COMPANY_SETTINGS', 'HR Admins, HR Managers & Payroll only') },
        { label: 'Company',      icon: Building2,   path: '/hrms/settings/company',   ...L('MANAGE_COMPANY_SETTINGS', 'HR Admins, HR Managers & Payroll only') },
        { label: 'Billing',      icon: CreditCard,  path: '/hrms/settings/billing',   ...L('MANAGE_COMPANY_SETTINGS', 'HR Admins only') },
        { label: 'Workflows',    icon: Settings,    path: '/hrms/settings/workflows', ...L('MANAGE_WORKFLOWS',        'HR Admins & HR Managers only') },
        { label: 'Users & roles',icon: Shield,      path: '/hrms/settings/users',     ...L('MANAGE_USERS',            'HR Admins only') },
        { label: 'Audit logs',   icon: FileText,    path: '/hrms/audit-logs',         ...L('VIEW_AUDIT_LOGS',         'HR Admins, HR Managers & Line Managers only') },
      ],
    },
  ];
}

// Per-group accent styling (mirrors legacy `groupConfig`)
const groupConfig: Record<string, { iconBg: string; iconColor: string; activeBg: string; activeBar: string; activeText: string }> = {
  people:       { iconBg: 'bg-brand-500/25',   iconColor: 'text-brand-400',   activeBg: 'bg-brand-500/10',   activeBar: 'bg-brand-400',   activeText: 'text-brand-300'   },
  payroll_plus: { iconBg: 'bg-teal-500/25',    iconColor: 'text-teal-400',    activeBg: 'bg-teal-500/10',    activeBar: 'bg-teal-400',    activeText: 'text-teal-300'    },
  engagement:   { iconBg: 'bg-fuchsia-500/25', iconColor: 'text-fuchsia-400', activeBg: 'bg-fuchsia-500/10', activeBar: 'bg-fuchsia-400', activeText: 'text-fuchsia-300' },
  operations:   { iconBg: 'bg-cyan-500/25',    iconColor: 'text-cyan-400',    activeBg: 'bg-cyan-500/10',    activeBar: 'bg-cyan-400',    activeText: 'text-cyan-300'    },
  time:         { iconBg: 'bg-sky-500/25',     iconColor: 'text-sky-400',     activeBg: 'bg-sky-500/10',     activeBar: 'bg-sky-400',     activeText: 'text-sky-300'     },
  leave:        { iconBg: 'bg-amber-500/25',   iconColor: 'text-amber-400',   activeBg: 'bg-amber-500/10',   activeBar: 'bg-amber-400',   activeText: 'text-amber-300'   },
  payroll:      { iconBg: 'bg-emerald-500/25', iconColor: 'text-emerald-400', activeBg: 'bg-emerald-500/10', activeBar: 'bg-emerald-400', activeText: 'text-emerald-300' },
  performance:  { iconBg: 'bg-rose-500/25',    iconColor: 'text-rose-400',    activeBg: 'bg-rose-500/10',    activeBar: 'bg-rose-400',    activeText: 'text-rose-300'    },
  recruitment:  { iconBg: 'bg-indigo-500/25',  iconColor: 'text-indigo-400',  activeBg: 'bg-indigo-500/10',  activeBar: 'bg-indigo-400',  activeText: 'text-indigo-300'  },
  learning:     { iconBg: 'bg-violet-500/25',  iconColor: 'text-violet-400',  activeBg: 'bg-violet-500/10',  activeBar: 'bg-violet-400',  activeText: 'text-violet-300'  },
  onboarding:   { iconBg: 'bg-teal-500/25',    iconColor: 'text-teal-400',    activeBg: 'bg-teal-500/10',    activeBar: 'bg-teal-400',    activeText: 'text-teal-300'    },
  admin:        { iconBg: 'bg-stone-500/25',   iconColor: 'text-stone-300',   activeBg: 'bg-stone-700/30',   activeBar: 'bg-stone-400',   activeText: 'text-stone-200'   },
};

// ─────────────────────────────────────────────────────────────────────────────
// Notifications (HRMS-specific seed — legacy data untouched)
// ─────────────────────────────────────────────────────────────────────────────
interface HrmsNotif { id: string; type: 'info' | 'success' | 'warning'; title: string; message: string; href?: string; createdAt: string; isRead: boolean; }
interface AuditLogResp {
  id: string;
  action: string;
  module: string;
  entityType: string;
  description: string | null;
  performedAt: string;
}
const seedNotifs: HrmsNotif[] = [
  { id: 'n1', type: 'warning', title: 'Leave approval pending', message: 'Ishaan Verma · Casual leave, 2 days (May 5–6)', href: '/hrms/leave',       createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),      isRead: false },
  { id: 'n2', type: 'success', title: 'Payroll processed',      message: 'March cycle closed for 248 employees',           href: '/hrms/payroll',     createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),     isRead: false },
  { id: 'n3', type: 'info',    title: 'New joiner onboarding',  message: 'Zoya Khan starts Apr 28 — 3 tasks pending',      href: '/hrms/onboarding',  createdAt: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),    isRead: true  },
  { id: 'n4', type: 'warning', title: '3 employees late today', message: 'Check the attendance report for details.',       href: '/hrms/attendance',  createdAt: new Date(Date.now() - 30 * 3600 * 1000).toISOString(),    isRead: true  },
];

const notifTypeConfig: Record<HrmsNotif['type'], { bg: string; text: string; border: string; Icon: React.ElementType }> = {
  info:    { bg: 'bg-blue-50',    text: 'text-blue-600',    border: 'border-blue-100',    Icon: Info },
  success: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-100', Icon: CheckCircle2 },
  warning: { bg: 'bg-amber-50',   text: 'text-amber-600',   border: 'border-amber-100',   Icon: AlertTriangle },
};

function formatNotifTime(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(ms / 3600000);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(ms / 86400000);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────
export default function HRMSLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  // Session
  const [userRole, setUserRole] = useState<HrmsRole | null>(null);
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);

  // Sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(false);          // mobile drawer
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false); // desktop rail
  const [openNavGroups, setOpenNavGroups] = useState<Set<string>>(new Set());
  const [flyoutGroupKey, setFlyoutGroupKey] = useState<string | null>(null);
  const [flyoutPos, setFlyoutPos] = useState({ top: 0, left: 0, maxH: 400 });
  const [ssoLoading, setSsoLoading] = useState(false);
  const flyoutBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Header / menus
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<HrmsNotif[]>([]);
  const notifsLoadedRef = useRef(false);
  const bellRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [notifPanelStyle, setNotifPanelStyle] = useState({ top: 0, left: 0, width: 380 });

  // Route transition
  const [navLoading, setNavLoading] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const prevPathRef = useRef(pathname);

  // Logout modal
  const [logoutOpen, setLogoutOpen] = useState(false);

  // Help modal
  const [helpOpen, setHelpOpen] = useState(false);

  // Command palette
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteEmployees, setPaletteEmployees] = useState<PaletteItem[]>([]);
  const paletteSearchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleOpenAts = async () => {
    setSsoLoading(true);
    try {
      const res = await fetch('/api/sso/generate', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        toastError('Cannot open ATS', data.error ?? 'SSO not configured');
        return;
      }
      window.open(data.url, '_blank', 'noopener,noreferrer');
    } catch {
      toastError('Cannot open ATS', 'Network error — try again.');
    } finally {
      setSsoLoading(false);
    }
  };
  const handlePaletteQuery = useCallback((q: string) => {
    if (paletteSearchTimer.current) clearTimeout(paletteSearchTimer.current);
    if (!q || q.trim().length < 2 || !hasHrmsPermission(userRole, 'VIEW_EMPLOYEES')) {
      setPaletteEmployees([]);
      return;
    }
    paletteSearchTimer.current = setTimeout(async () => {
      try {
        const r = await api.get<{ data: Array<{ id: string; firstName: string; lastName: string; employeeCode: string; department?: { name: string } }> }>(
          '/api/hrms/employees', { search: q.trim(), limit: 6, page: 1 },
        );
        setPaletteEmployees((r.data ?? []).map(e => ({
          id: `emp-${e.id}`,
          label: `${e.firstName} ${e.lastName}`,
          hint: `${e.employeeCode}${e.department ? ' · ' + e.department.name : ''}`,
          group: 'People',
          icon: User,
          href: `/hrms/employees/${e.id}`,
        })));
      } catch { setPaletteEmployees([]); }
    }, 220);
  }, [userRole]);

  // Current employee id (for self-service "My profile" link)
  const [myEmployeeId, setMyEmployeeId] = useState<string | null>(null);

  // Company branding (loaded once from CompanySettings)
  const [companyBranding, setCompanyBranding] = useState<{
    name: string;
    logoUrl: string | null;
    primaryColor: string | null;
    faviconUrl: string | null;
  }>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('hrms_session');
        if (raw) {
          const s = JSON.parse(raw);
          if (s.companyName) return { name: s.companyName, logoUrl: null, primaryColor: null, faviconUrl: null };
        }
      } catch { /* ignore */ }
    }
    return { name: SUITE_NAME, logoUrl: null, primaryColor: null, faviconUrl: null };
  });

  // Session load tracker (ref so timeout reads current value without stale closure)
  const sessionReadyRef = useRef(false);

  const applyClientSession = useCallback((s: {
    role: HrmsRole;
    name?: string;
    email?: string;
    companyName?: string | null;
    isDemo?: boolean;
  }) => {
    const role = s.role;
    setUserRole(role);
    setUser({ name: s.name || 'User', email: s.email || '' });
    if (s.companyName) setCompanyBranding((prev) => ({ ...prev, name: s.companyName! }));
    if (s.isDemo) {
      setNotifications(seedNotifs);
      if (role === 'EMPLOYEE') {
        setNotifications((prev) =>
          prev.filter(
            (n) =>
              !n.href?.startsWith('/hrms/payroll') &&
              !n.href?.startsWith('/hrms/attendance') &&
              !n.href?.startsWith('/hrms/leave'),
          ),
        );
      }
    } else {
      setNotifications([]);
    }
    if (role && localStorage.getItem(SESSION_KEYS.role) !== role) {
      localStorage.setItem(SESSION_KEYS.role, role);
    }
    sessionReadyRef.current = true;
    if (s.email) {
      api
        .get('/api/hrms/me', { email: s.email })
        .then((res) => {
          const r = res as { data?: { id: string } };
          if (r?.data?.id) setMyEmployeeId(r.data.id);
        })
        .catch(() => {});
    }
    api
      .get('/api/hrms/settings/company')
      .then((res) => {
        const d = (
          res as {
            data?: {
              companyName?: string;
              logoUrl?: string | null;
              primaryColor?: string | null;
              faviconUrl?: string | null;
            };
          }
        ).data;
        if (d) {
          setCompanyBranding({
            name: d.companyName || s.companyName || SUITE_NAME,
            logoUrl: d.logoUrl ?? null,
            primaryColor: d.primaryColor ?? null,
            faviconUrl: d.faviconUrl ?? null,
          });
        }
      })
      .catch(() => {});
  }, []);

  // ── Bootstrap session (localStorage OR cookie-only portal handoff)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;

    (async () => {
      const raw = localStorage.getItem('hrms_session');
      if (raw) {
        try {
          const s = JSON.parse(raw);
          if (cancelled) return;
          applyClientSession({
            role: s.role as HrmsRole,
            name: s.name,
            email: s.email,
            companyName: s.companyName,
            isDemo: !!s.isDemo,
          });
          return;
        } catch {
          localStorage.removeItem('hrms_session');
        }
      }

      // Portal / SSO handoff sets httpOnly cookie but not localStorage — hydrate it.
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store', credentials: 'same-origin' });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        const u = data?.user;
        if (!u?.role || !u?.id) {
          router.replace('/login');
          return;
        }
        writeHrmsSession({
          userId: u.id,
          email: u.email,
          name: u.name,
          role: u.role as HrmsRole,
          companyId: u.companyId,
          companyName: u.companyName || undefined,
          isDemo: !!u.isDemo,
        });
        applyClientSession({
          role: u.role as HrmsRole,
          name: u.name,
          email: u.email,
          companyName: u.companyName,
          isDemo: !!u.isDemo,
        });
      } catch {
        if (!cancelled) router.replace('/login');
      }
    })();

    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applyClientSession]);

  // ── Timeout fallback: never stay stuck on loader (cookie↔login bounce)
  useEffect(() => {
    const t = setTimeout(() => {
      if (!sessionReadyRef.current) {
        // Clear cookie so middleware cannot bounce /login → /dashboard forever.
        fetch('/api/auth/logout', { method: 'POST', keepalive: true }).catch(() => {});
        clearHrmsSession();
        window.location.replace(
          '/login?error=' + encodeURIComponent('Session could not be restored — sign in again'),
        );
      }
    }, 10000);
    return () => clearTimeout(t);
  }, []);

  // ── Route access guard
  useEffect(() => {
    if (userRole && !canAccessHrmsRoute(userRole, pathname)) {
      router.push(getRoleDefaultRoute(userRole));
    }
  }, [userRole, pathname, router]);

  // ── Auto-expand group whose child matches current path
  const navGroups = useMemo(() => buildNavGroups(userRole), [userRole]);

  // ── Command palette items: every nav route + a few quick actions
  const paletteItems = useMemo<PaletteItem[]>(() => {
    const items: PaletteItem[] = [];
    items.push({
      id: 'go-dashboard', label: 'Go to Dashboard', group: 'Pages',
      icon: LayoutDashboard, href: '/hrms/dashboard', keywords: ['home', 'overview'],
    });
    if (hasHrmsPermission(userRole, 'VIEW_HR_ANALYTICS')) {
      items.push({ id: 'go-analytics', label: 'HR Analytics', group: 'Pages', icon: BarChart3, href: '/hrms/analytics' });
    }
    if (hasHrmsPermission(userRole, 'VIEW_HR_REPORTS')) {
      items.push({ id: 'go-reports', label: 'Reports', group: 'Pages', icon: FileText, href: '/hrms/reports' });
    }
    for (const g of navGroups) {
      for (const it of g.items) {
        items.push({
          id: `nav-${it.path}`,
          label: it.label,
          hint: g.label,
          group: g.label,
          icon: it.icon as never,
          href: it.path,
        });
      }
    }
    // Quick actions
    if (hasHrmsPermission(userRole, 'CREATE_EMPLOYEE')) {
      items.push({ id: 'new-employee', label: 'Add new employee', hint: 'Open create form', group: 'Quick actions', icon: UserPlus, href: '/hrms/employees/new', keywords: ['create', 'add'] });
    }
    if (hasHrmsPermission(userRole, 'MANAGE_REQUISITIONS')) {
      items.push({ id: 'go-reqs-new', label: 'New requisition', hint: 'Open hiring brief', group: 'Quick actions', icon: Briefcase, href: '/hrms/recruitment/requisitions', keywords: ['hire', 'job'] });
    }
    if (hasHrmsPermission(userRole, 'PROCESS_PAYROLL')) {
      items.push({ id: 'go-payroll-process', label: 'Process payroll', group: 'Quick actions', icon: Sparkles, href: '/hrms/payroll/process' });
    }
    if (hasHrmsPermission(userRole, 'APPLY_LEAVE')) {
      items.push({ id: 'apply-leave', label: 'Apply for leave', group: 'Quick actions', icon: CalendarDays, href: '/hrms/leave/my' });
    }
    items.push({ id: 'sign-out', label: 'Sign out', group: 'Account', icon: LogOut, action: () => setLogoutOpen(true) });
    return items;
  }, [navGroups, userRole]);
  useEffect(() => {
    setOpenNavGroups((prev) => {
      const next = new Set(prev);
      for (const g of navGroups) {
        if (g.items.some((it) => isPathActive(pathname, it.path))) next.add(g.key);
      }
      return next;
    });
  }, [pathname, navGroups]);

  // ── Outside-click close for menus
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setShowUserMenu(false); setShowNotifications(false); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onClick); document.removeEventListener('keydown', onKey); };
  }, []);

  // ── Load real notifications from DB on first bell open.
  useEffect(() => {
    if (!showNotifications || notifsLoadedRef.current) return;
    notifsLoadedRef.current = true;
    (async () => {
      try {
        const r = await api.get<{ data: HrmsNotif[]; unread: number }>('/api/hrms/notifications');
        if (r.data?.length) setNotifications(r.data);
      } catch {
        /* keep seed for demo */
      }
    })();
  }, [showNotifications]);

  // ── Position notifications panel under the bell
  useLayoutEffect(() => {
    if (!showNotifications || !bellRef.current) return;
    const rect = bellRef.current.getBoundingClientRect();
    const padding = 12;
    const maxW = Math.min(380, window.innerWidth - padding * 2);
    const isNarrow = window.innerWidth < 640;
    const left = isNarrow ? (window.innerWidth - maxW) / 2 : Math.min(rect.right - maxW, window.innerWidth - maxW - padding);
    setNotifPanelStyle({ top: rect.bottom + 8, left: Math.max(padding, left), width: maxW });
  }, [showNotifications]);

  // ── Nav loading bar + scroll-to-top on route change
  useEffect(() => {
    if (pathname === prevPathRef.current) return;
    prevPathRef.current = pathname;
    setNavLoading(true);
    mainRef.current?.scrollTo({ top: 0 });
    const t = setTimeout(() => setNavLoading(false), 320);
    return () => clearTimeout(t);
  }, [pathname]);

  // ── Collapsed flyout: close on outside click / Escape
  useEffect(() => {
    if (!flyoutGroupKey) return;
    const onDown = (e: MouseEvent) => {
      const el = document.getElementById('hrms-sidebar-flyout');
      if (el?.contains(e.target as Node)) return;
      setFlyoutGroupKey(null);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFlyoutGroupKey(null); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [flyoutGroupKey]);

  useEffect(() => { if (!sidebarCollapsed) setFlyoutGroupKey(null); }, [sidebarCollapsed]);

  // ── Apply company favicon dynamically (3.3)
  useEffect(() => {
    if (typeof document === 'undefined' || !companyBranding.faviconUrl) return;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = companyBranding.faviconUrl;
  }, [companyBranding.faviconUrl]);

  const toggleNavGroup = (key: string) => setOpenNavGroups((prev) => {
    const next = new Set(prev);
    next.has(key) ? next.delete(key) : next.add(key);
    return next;
  });

  const handleCollapsedGroupClick = (key: string) => {
    const btn = flyoutBtnRefs.current[key];
    if (btn) {
      const rect = btn.getBoundingClientRect();
      const vh = window.innerHeight;
      const gap = 8;
      const g = navGroups.find((x) => x.key === key);
      const itemCount = g?.items.length ?? 4;
      const contentH = itemCount * 44 + 56;
      const maxH = Math.min(contentH, vh - gap * 2);
      const spaceBelow = vh - rect.top - gap;
      const top = spaceBelow >= maxH ? rect.top : Math.max(gap, vh - maxH - gap);
      setFlyoutPos({ top, left: rect.right + 6, maxH });
    }
    setFlyoutGroupKey((prev) => (prev === key ? null : key));
  };

  const isPathActive = (pathname: string, path: string) => pathname === path || pathname.startsWith(path + '/');
  const isGroupActive = (items: NavItem[]) => items.some((it) => !it.locked && isPathActive(pathname, it.path));

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const handleMarkAllRead = () => {
    setNotifications((ns) => ns.map((n) => ({ ...n, isRead: true })));
    api.patch('/api/hrms/notifications/read', {}).catch(() => {});
  };
  const handleNotificationClick = (n: HrmsNotif) => {
    if (!n.isRead) {
      setNotifications((prev) => prev.map((x) => x.id === n.id ? { ...x, isRead: true } : x));
      api.patch('/api/hrms/notifications/read', { ids: [n.id] }).catch(() => {});
    }
    setShowNotifications(false);
    if (n.href) router.push(n.href);
  };

  const performLogout = async () => {
    // Emit BEFORE clearing the session so the helper can still resolve the
    // current employee id (it reads from localStorage).
    await emitAudit({
      action: 'LOGOUT', module: 'Auth', entityType: 'Session',
      description: `${user?.name || 'User'} signed out`,
    }).catch(() => {});
    // Await the server-side cookie clear BEFORE navigating.
    // If we navigate first the httpOnly cookie is still present, middleware
    // redirects /login → /hrms/dashboard, localStorage is empty, and the
    // preloader spins indefinitely.
    try { await fetch('/api/auth/logout', { method: 'POST' }); } catch { /* non-critical */ }
    clearHrmsSession();
    setLogoutOpen(false);
    window.location.href = '/login';
  };

  if (!userRole || !user) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center shadow-lg shadow-brand-500/30 animate-pulse">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <p className="text-sm font-semibold text-stone-500">Loading your workspace…</p>
        </div>
      </div>
    );
  }

  const roleMeta = HRMS_ROLES[userRole];
  const displayName = user.name;
  const initials = displayName.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || 'U';

  return (
    <div className="flex h-dvh bg-stone-50 overflow-hidden">
      {/* ── Mobile backdrop ── */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* ── Sidebar (dark theme) ── */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarCollapsed ? 80 : 280 }}
        transition={{ type: 'spring', stiffness: 400, damping: 35 }}
        className={`fixed inset-y-0 left-0 z-50 flex flex-col overflow-hidden bg-gradient-to-b from-stone-900 via-stone-950 to-stone-950 border-r border-stone-800/50 shadow-2xl ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Decorative gradients */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgb(13_148_136/0.08),transparent)] pointer-events-none" />
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-brand-500/5 to-transparent pointer-events-none" />
        <div className="absolute top-0 right-0 w-px h-full bg-gradient-to-b from-brand-500/30 via-transparent to-transparent" />

        {/* Brand */}
        <div className="relative flex items-center justify-between h-[68px] px-4 border-b border-stone-800/40 flex-shrink-0">
          <Link href="/hrms/dashboard" className={`flex items-center gap-3 min-w-0 flex-1 ${sidebarCollapsed ? 'justify-center' : ''}`}>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 via-brand-600 to-teal-700 flex items-center justify-center shadow-lg shadow-brand-500/25 text-white flex-shrink-0 overflow-hidden">
              {companyBranding.logoUrl ? (
                <img src={companyBranding.logoUrl} alt={companyBranding.name} className="w-full h-full object-cover" />
              ) : (
                <Logo className="w-4 h-4 text-white" />
              )}
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="font-bold text-stone-100 text-sm leading-tight truncate">{companyBranding.name}</p>
                <p className="text-[10px] text-stone-500 font-medium leading-tight">{PRODUCT_NAME}</p>
              </div>
            )}
          </Link>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden lg:flex p-1.5 hover:bg-stone-800/70 rounded-lg transition-colors text-stone-500 hover:text-stone-300 flex-shrink-0"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <ChevronLeft className={`w-4 h-4 transition-transform duration-300 ${sidebarCollapsed ? 'rotate-180' : ''}`} />
          </button>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1.5 hover:bg-stone-800/60 rounded-lg text-stone-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav */}
        <div className="relative flex-1 min-h-0">
          <nav className={`h-full py-4 px-3 space-y-1 overflow-y-auto ${sidebarCollapsed ? 'scrollbar-hide' : 'sidebar-nav-scrollbar'}`}>
            {/* Dashboard (standalone) */}
            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 }}>
              <Link href="/hrms/dashboard" onClick={() => setSidebarOpen(false)} title={sidebarCollapsed ? 'Dashboard' : undefined}>
                <div className={`relative flex items-center gap-3 ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'} rounded-xl font-medium transition-all duration-200 ${
                  pathname === '/hrms/dashboard' ? 'bg-stone-800 text-white' : 'text-stone-400 hover:bg-stone-800/50 hover:text-stone-200'
                }`}>
                  {pathname === '/hrms/dashboard' && !sidebarCollapsed && (
                    <div className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brand-400" />
                  )}
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    pathname === '/hrms/dashboard' ? 'bg-brand-500/30' : 'bg-stone-800/60'
                  }`}>
                    <Home className={`w-4 h-4 ${pathname === '/hrms/dashboard' ? 'text-brand-300' : 'text-stone-500'}`} />
                  </div>
                  {!sidebarCollapsed && <span className="text-sm">Dashboard</span>}
                </div>
              </Link>
            </motion.div>

            {/* My profile — self-service link for any role with an employee record */}
            {myEmployeeId && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.045 }}>
                <Link href="/hrms/profile" onClick={() => setSidebarOpen(false)} title={sidebarCollapsed ? 'My Profile' : undefined}>
                  <div className={`relative flex items-center gap-3 ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'} rounded-xl font-medium transition-all duration-200 ${
                    pathname === '/hrms/profile' ? 'bg-stone-800 text-white' : 'text-stone-400 hover:bg-stone-800/50 hover:text-stone-200'
                  }`}>
                    {pathname === '/hrms/profile' && !sidebarCollapsed && (
                      <div className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brand-400" />
                    )}
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      pathname === '/hrms/profile' ? 'bg-brand-500/30' : 'bg-stone-800/60'
                    }`}>
                      <User className={`w-4 h-4 ${pathname === '/hrms/profile' ? 'text-brand-300' : 'text-stone-500'}`} />
                    </div>
                    {!sidebarCollapsed && <span className="text-sm">My profile</span>}
                  </div>
                </Link>
              </motion.div>
            )}

            {/* Account settings — change password, available to all authenticated users */}
            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 }}>
              <Link href="/hrms/settings/account" onClick={() => setSidebarOpen(false)} title={sidebarCollapsed ? 'Account Settings' : undefined}>
                <div className={`relative flex items-center gap-3 ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'} rounded-xl font-medium transition-all duration-200 ${
                  pathname === '/hrms/settings/account' ? 'bg-stone-800 text-white' : 'text-stone-400 hover:bg-stone-800/50 hover:text-stone-200'
                }`}>
                  {pathname === '/hrms/settings/account' && !sidebarCollapsed && (
                    <div className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brand-400" />
                  )}
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    pathname === '/hrms/settings/account' ? 'bg-brand-500/30' : 'bg-stone-800/60'
                  }`}>
                    <KeyRound className={`w-4 h-4 ${pathname === '/hrms/settings/account' ? 'text-brand-300' : 'text-stone-500'}`} />
                  </div>
                  {!sidebarCollapsed && <span className="text-sm">Account settings</span>}
                </div>
              </Link>
            </motion.div>

            {/* Analytics standalone (HR Analytics / Analytics permission) */}
            {(() => {
              const analyticsLocked = !hasHrmsPermission(userRole, 'VIEW_HR_ANALYTICS') && !hasHrmsPermission(userRole, 'VIEW_ANALYTICS');
              return (
                <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 }}>
                  {analyticsLocked ? (
                    <button
                      type="button"
                      onClick={() => toastError('Access restricted', 'Analytics is available to HR Admins & Payroll only')}
                      title="Analytics — restricted"
                      className={`relative flex items-center gap-3 ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'} rounded-xl font-medium transition-all duration-200 text-stone-600 hover:bg-stone-800/30 cursor-not-allowed w-full opacity-50`}
                    >
                      <div className="relative w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-stone-800/40">
                        <BarChart3 className="w-4 h-4 text-stone-600" />
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-stone-900 rounded-full flex items-center justify-center border border-stone-800">
                          <Lock className="w-2 h-2 text-stone-500" />
                        </span>
                      </div>
                      {!sidebarCollapsed && <span className="text-sm">Analytics</span>}
                    </button>
                  ) : (
                    <Link href="/hrms/analytics" onClick={() => setSidebarOpen(false)} title={sidebarCollapsed ? 'Analytics' : undefined}>
                      <div className={`relative flex items-center gap-3 ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'} rounded-xl font-medium transition-all duration-200 ${
                        pathname.startsWith('/hrms/analytics') ? 'bg-stone-800 text-white' : 'text-stone-400 hover:bg-stone-800/50 hover:text-stone-200'
                      }`}>
                        {pathname.startsWith('/hrms/analytics') && !sidebarCollapsed && (
                          <div className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brand-400" />
                        )}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          pathname.startsWith('/hrms/analytics') ? 'bg-brand-500/30' : 'bg-stone-800/60'
                        }`}>
                          <BarChart3 className={`w-4 h-4 ${pathname.startsWith('/hrms/analytics') ? 'text-brand-300' : 'text-stone-500'}`} />
                        </div>
                        {!sidebarCollapsed && <span className="text-sm">Analytics</span>}
                      </div>
                    </Link>
                  )}
                </motion.div>
              );
            })()}

            {/* Grouped dropdowns */}
            {navGroups.map((group, gi) => {
              const GroupIcon = group.icon;
              const isOpen = openNavGroups.has(group.key);
              const hasActive = isGroupActive(group.items);
              const gc = groupConfig[group.key];
              const allGroupLocked = group.items.every(it => it.locked);
              return (
                <motion.div key={group.key} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.06 + gi * 0.04 }}>
                  {sidebarCollapsed ? (
                    <div>
                      <button
                        ref={(el) => { flyoutBtnRefs.current[group.key] = el; }}
                        type="button"
                        title={group.label}
                        onClick={() => handleCollapsedGroupClick(group.key)}
                        className={`relative flex items-center justify-center w-full py-2.5 rounded-xl transition-all duration-200 ${
                          hasActive ? gc?.activeBg ?? 'bg-stone-800' : 'hover:bg-stone-800/50'
                        }`}
                      >
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                          hasActive ? gc?.iconBg ?? 'bg-stone-700' : 'bg-stone-800/50'
                        }`}>
                          <GroupIcon className={`w-4 h-4 ${hasActive ? gc?.iconColor ?? 'text-stone-300' : 'text-stone-500'}`} />
                        </div>
                        {hasActive && gc && (
                          <span className={`absolute top-1.5 right-2 w-1.5 h-1.5 rounded-full ${gc.activeBar} shadow-[0_0_5px_rgba(13,148,136,0.7)]`} />
                        )}
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleNavGroup(group.key)}
                        className={`relative flex items-center justify-between w-full gap-2 px-3 py-2.5 rounded-xl font-medium transition-all duration-200 ${
                          hasActive
                            ? `${gc?.activeBg ?? 'bg-stone-800'} ${gc?.activeText ?? 'text-stone-200'}`
                            : 'text-stone-400 hover:bg-stone-800/50 hover:text-stone-200'
                        }`}
                      >
                        {hasActive && gc && (
                          <div className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full ${gc.activeBar}`} />
                        )}
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            hasActive ? gc?.iconBg ?? 'bg-stone-700' : 'bg-stone-800/60'
                          }`}>
                            <GroupIcon className={`w-4 h-4 ${hasActive ? gc?.iconColor ?? 'text-stone-300' : 'text-stone-500'}`} />
                          </div>
                          <span className="truncate text-sm">{group.label}</span>
                        </div>
                        {allGroupLocked && <Lock className="w-3 h-3 text-stone-600 flex-shrink-0 opacity-60 mr-0.5" />}
                        <motion.div animate={{ rotate: isOpen ? 90 : 0 }} transition={{ duration: 0.18 }}>
                          <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 text-stone-600" />
                        </motion.div>
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.18 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-0.5 ml-3 pl-3 pb-1 space-y-0.5 border-l border-stone-800">
                              {group.items.map((item) => {
                                const ItemIcon = item.icon;
                                const active = !item.locked && pathname === item.path;
                                if (item.locked) {
                                  return (
                                    <button
                                      key={item.path}
                                      type="button"
                                      onClick={() => toastError('Access restricted', item.lockMsg)}
                                      title={item.lockMsg}
                                      className="relative flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 text-stone-600 hover:bg-stone-800/30 cursor-not-allowed w-full opacity-50"
                                    >
                                      <span className="relative flex-shrink-0">
                                        <ItemIcon className="w-3.5 h-3.5" />
                                        <span className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-stone-900 rounded-full flex items-center justify-center border border-stone-800">
                                          <Lock className="w-1.5 h-1.5 text-stone-500" />
                                        </span>
                                      </span>
                                      <span className="flex-1 text-left">{item.label}</span>
                                    </button>
                                  );
                                }
                                return (
                                  <Link key={item.path} href={item.path} onClick={() => setSidebarOpen(false)}>
                                    <div className={`relative flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                                      active
                                        ? `bg-white/5 ${gc?.activeText ?? 'text-stone-200'}`
                                        : 'text-stone-500 hover:bg-stone-800/40 hover:text-stone-200'
                                    }`}>
                                      {active && gc && (
                                        <div className={`absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full ${gc.activeBar}`} />
                                      )}
                                      <span className="relative flex-shrink-0">
                                        <ItemIcon className="w-3.5 h-3.5" />
                                        {item.badge != null && item.badge > 0 && (
                                          <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-0.5 flex items-center justify-center rounded-full bg-brand-500 text-white text-[9px] font-bold">
                                            {item.badge > 99 ? '99+' : item.badge}
                                          </span>
                                        )}
                                      </span>
                                      <span>{item.label}</span>
                                    </div>
                                  </Link>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  )}
                </motion.div>
              );
            })}

            {/* Documents (standalone) */}
            {(() => {
              const docsLocked = !hasHrmsPermission(userRole, 'VIEW_DOCUMENTS') && !hasHrmsPermission(userRole, 'VIEW_OWN_DOCUMENTS');
              const docsHref = hasHrmsPermission(userRole, 'VIEW_DOCUMENTS') ? '/hrms/documents' : '/hrms/documents/my';
              return (
                <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
                  {docsLocked ? (
                    <button
                      type="button"
                      onClick={() => toastError('Access restricted', 'Documents are available to HR, Managers & Employees')}
                      title="Documents — restricted"
                      className={`relative flex items-center gap-3 ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'} rounded-xl font-medium transition-all duration-200 text-stone-600 hover:bg-stone-800/30 cursor-not-allowed w-full opacity-50`}
                    >
                      <div className="relative w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-stone-800/40">
                        <FolderOpen className="w-4 h-4 text-stone-600" />
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-stone-900 rounded-full flex items-center justify-center border border-stone-800">
                          <Lock className="w-2 h-2 text-stone-500" />
                        </span>
                      </div>
                      {!sidebarCollapsed && <span className="text-sm">Documents</span>}
                    </button>
                  ) : (
                    <Link href={docsHref} onClick={() => setSidebarOpen(false)} title={sidebarCollapsed ? 'Documents' : undefined}>
                      <div className={`relative flex items-center gap-3 ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'} rounded-xl font-medium transition-all duration-200 ${
                        pathname.startsWith('/hrms/documents') ? 'bg-stone-800 text-white' : 'text-stone-400 hover:bg-stone-800/50 hover:text-stone-200'
                      }`}>
                        {pathname.startsWith('/hrms/documents') && !sidebarCollapsed && (
                          <div className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brand-400" />
                        )}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          pathname.startsWith('/hrms/documents') ? 'bg-brand-500/30' : 'bg-stone-800/60'
                        }`}>
                          <FolderOpen className={`w-4 h-4 ${pathname.startsWith('/hrms/documents') ? 'text-brand-300' : 'text-stone-500'}`} />
                        </div>
                        {!sidebarCollapsed && <span className="text-sm">Documents</span>}
                      </div>
                    </Link>
                  )}
                </motion.div>
              );
            })()}

            {/* Assets (standalone) */}
            {(() => {
              const assetsLocked = !hasHrmsPermission(userRole, 'VIEW_ASSETS') && !hasHrmsPermission(userRole, 'VIEW_OWN_ASSETS');
              const assetsHref = hasHrmsPermission(userRole, 'VIEW_ASSETS') ? '/hrms/assets' : '/hrms/assets/my';
              return (
                <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.22 }}>
                  {assetsLocked ? (
                    <button
                      type="button"
                      onClick={() => toastError('Access restricted', 'Asset management is available to HR & Managers only')}
                      title="Assets — restricted"
                      className={`relative flex items-center gap-3 ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'} rounded-xl font-medium transition-all duration-200 text-stone-600 hover:bg-stone-800/30 cursor-not-allowed w-full opacity-50`}
                    >
                      <div className="relative w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-stone-800/40">
                        <Package className="w-4 h-4 text-stone-600" />
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-stone-900 rounded-full flex items-center justify-center border border-stone-800">
                          <Lock className="w-2 h-2 text-stone-500" />
                        </span>
                      </div>
                      {!sidebarCollapsed && <span className="text-sm">Assets</span>}
                    </button>
                  ) : (
                    <Link href={assetsHref} onClick={() => setSidebarOpen(false)} title={sidebarCollapsed ? 'Assets' : undefined}>
                      <div className={`relative flex items-center gap-3 ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'} rounded-xl font-medium transition-all duration-200 ${
                        pathname.startsWith('/hrms/assets') ? 'bg-stone-800 text-white' : 'text-stone-400 hover:bg-stone-800/50 hover:text-stone-200'
                      }`}>
                        {pathname.startsWith('/hrms/assets') && !sidebarCollapsed && (
                          <div className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brand-400" />
                        )}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          pathname.startsWith('/hrms/assets') ? 'bg-brand-500/30' : 'bg-stone-800/60'
                        }`}>
                          <Package className={`w-4 h-4 ${pathname.startsWith('/hrms/assets') ? 'text-brand-300' : 'text-stone-500'}`} />
                        </div>
                        {!sidebarCollapsed && <span className="text-sm">Assets</span>}
                      </div>
                    </Link>
                  )}
                </motion.div>
              );
            })()}

            {/* Reports (standalone) */}
            {(() => {
              const reportsLocked = !hasHrmsPermission(userRole, 'VIEW_HR_REPORTS');
              return (
                <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.24 }}>
                  {reportsLocked ? (
                    <button
                      type="button"
                      onClick={() => toastError('Access restricted', 'Reports are available to HR, Managers & Payroll only')}
                      title="Reports — restricted"
                      className={`relative flex items-center gap-3 ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'} rounded-xl font-medium transition-all duration-200 text-stone-600 hover:bg-stone-800/30 cursor-not-allowed w-full opacity-50`}
                    >
                      <div className="relative w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-stone-800/40">
                        <FileText className="w-4 h-4 text-stone-600" />
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-stone-900 rounded-full flex items-center justify-center border border-stone-800">
                          <Lock className="w-2 h-2 text-stone-500" />
                        </span>
                      </div>
                      {!sidebarCollapsed && <span className="text-sm">Reports</span>}
                    </button>
                  ) : (
                    <Link href="/hrms/reports" onClick={() => setSidebarOpen(false)} title={sidebarCollapsed ? 'Reports' : undefined}>
                      <div className={`relative flex items-center gap-3 ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'} rounded-xl font-medium transition-all duration-200 ${
                        pathname.startsWith('/hrms/reports') ? 'bg-stone-800 text-white' : 'text-stone-400 hover:bg-stone-800/50 hover:text-stone-200'
                      }`}>
                        {pathname.startsWith('/hrms/reports') && !sidebarCollapsed && (
                          <div className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brand-400" />
                        )}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          pathname.startsWith('/hrms/reports') ? 'bg-brand-500/30' : 'bg-stone-800/60'
                        }`}>
                          <FileText className={`w-4 h-4 ${pathname.startsWith('/hrms/reports') ? 'text-brand-300' : 'text-stone-500'}`} />
                        </div>
                        {!sidebarCollapsed && <span className="text-sm">Reports</span>}
                      </div>
                    </Link>
                  )}
                </motion.div>
              );
            })()}

            {/* Suite apps — single SSO door into ATS */}
            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.26 }} className="pt-2 mt-1 border-t border-stone-800/50">
              {!sidebarCollapsed && (
                <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-600">
                  Suite apps
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  void handleOpenAts();
                }}
                disabled={ssoLoading}
                title={sidebarCollapsed ? 'Open ATS' : 'Open ATS in a new tab (SSO)'}
                aria-label="Open ATS"
                className={`relative flex items-center gap-3 w-full ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'} rounded-xl font-medium transition-all duration-200 text-stone-400 hover:bg-teal-500/10 hover:text-teal-300 disabled:opacity-60`}
              >
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-teal-500/10">
                  {ssoLoading ? (
                    <Loader2 className="w-4 h-4 text-teal-400 animate-spin" />
                  ) : (
                    <Briefcase className="w-4 h-4 text-teal-400" />
                  )}
                </div>
                {!sidebarCollapsed && (
                  <span className="flex-1 text-left text-sm">ATS</span>
                )}
                {!sidebarCollapsed && !ssoLoading && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-stone-600">
                    SSO
                  </span>
                )}
              </button>
            </motion.div>

            <div className="h-3" aria-hidden="true" />
          </nav>
          <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-stone-950/70 to-transparent" />
        </div>

        {/* User card */}
        <div className="relative border-t border-stone-800/40 p-3 flex-shrink-0 space-y-1">
          <a
            href={SUITE_PORTAL_URL}
            className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-teal-300/90 hover:bg-teal-500/10 hover:text-teal-200 transition-colors ${sidebarCollapsed ? 'justify-center' : ''}`}
            title="Suite workspace portal"
          >
            <Layers className="w-4 h-4 flex-shrink-0" />
            {!sidebarCollapsed && <span>Suite portal</span>}
          </a>
          <div className={`flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-stone-800/40 transition-colors ${sidebarCollapsed ? 'justify-center' : ''}`}>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0 shadow-lg shadow-brand-500/20 select-none">
              {initials}
            </div>
            {!sidebarCollapsed && (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-stone-200 truncate leading-tight">{displayName}</p>
                  <p className="text-[11px] text-brand-300/80 truncate leading-tight font-medium">{roleMeta.name}</p>
                </div>
                <button
                  onClick={() => setLogoutOpen(true)}
                  className="p-1.5 rounded-lg hover:bg-red-500/15 text-stone-600 hover:text-red-400 transition-colors flex-shrink-0"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
          {sidebarCollapsed && (
            <button
              onClick={() => setLogoutOpen(true)}
              className="w-full p-2 rounded-xl flex items-center justify-center hover:bg-red-500/15 text-stone-600 hover:text-red-400 transition-colors"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </motion.aside>

      {/* ── Collapsed flyout (portal) ── */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {sidebarCollapsed && flyoutGroupKey ? (() => {
            const fg = navGroups.find((g) => g.key === flyoutGroupKey);
            if (!fg) return null;
            const FGIcon = fg.icon;
            const gc = groupConfig[fg.key];
            return (
              <motion.div
                id="hrms-sidebar-flyout"
                key={flyoutGroupKey}
                initial={{ opacity: 0, x: -8, scale: 0.97 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -8, scale: 0.97 }}
                transition={{ duration: 0.14, ease: [0.25, 0.1, 0.25, 1] }}
                style={{ top: flyoutPos.top, left: flyoutPos.left, position: 'fixed', maxHeight: flyoutPos.maxH }}
                className="py-1.5 min-w-[240px] overflow-y-auto rounded-xl bg-stone-900 border border-stone-700/80 shadow-2xl z-[200] sidebar-nav-scrollbar"
                onMouseDown={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-2.5 px-4 py-2.5 border-b border-stone-800 bg-stone-900">
                  <FGIcon className={`w-3.5 h-3.5 flex-shrink-0 ${gc?.iconColor ?? 'text-brand-400'}`} />
                  <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">{fg.label}</p>
                </div>
                <div className="py-1">
                  {fg.items.map((item) => {
                    const ItemIcon = item.icon;
                    const active = !item.locked && pathname === item.path;
                    if (item.locked) {
                      return (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => { toastError('Access restricted', item.lockMsg); setFlyoutGroupKey(null); }}
                          title={item.lockMsg}
                          className="flex items-center gap-3 mx-1.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 text-stone-600 hover:bg-stone-800/50 cursor-not-allowed w-full opacity-50"
                        >
                          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 bg-stone-800 relative">
                            <ItemIcon className="w-3.5 h-3.5 text-stone-600" />
                            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-stone-900 rounded-full flex items-center justify-center border border-stone-800">
                              <Lock className="w-1.5 h-1.5 text-stone-500" />
                            </span>
                          </div>
                          <span className="flex-1 min-w-0 truncate text-left">{item.label}</span>
                        </button>
                      );
                    }
                    return (
                      <Link key={item.path} href={item.path} onClick={() => { setSidebarOpen(false); setFlyoutGroupKey(null); }}>
                        <div className={`flex items-center gap-3 mx-1.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 ${
                          active ? `${gc?.activeText ?? 'text-brand-300'} ${gc?.activeBg ?? 'bg-brand-500/15'}` : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                        }`}>
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            active ? `${gc?.iconBg ?? 'bg-brand-500/25'} ${gc?.iconColor ?? 'text-brand-300'}` : 'bg-stone-800 text-stone-400'
                          }`}>
                            <ItemIcon className="w-3.5 h-3.5" />
                          </div>
                          <span className="flex-1 min-w-0 truncate">{item.label}</span>
                          {active && gc && <span className={`w-1.5 h-1.5 rounded-full ${gc.activeBar} flex-shrink-0`} />}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </motion.div>
            );
          })() : null}
        </AnimatePresence>,
        document.body
      )}

      {/* ── Main column ── */}
      <div className={`flex-1 flex flex-col min-w-0 h-full transition-all duration-300 ease-out ${
        sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-[280px]'
      }`}>
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-stone-200/60 flex-shrink-0">
          <div className="flex items-center justify-between h-14 sm:h-16 px-3 sm:px-6 gap-2 sm:gap-4 min-w-0">
            {/* Mobile menu */}
            <div className="lg:hidden flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="p-2.5 hover:bg-stone-100 rounded-xl transition-colors"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5 text-stone-600" />
              </button>
            </div>

            {/* Search → opens command palette */}
            <div className="hidden md:block flex-1 max-w-lg min-w-0">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Open command palette"
                className="group relative w-full pl-11 pr-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 hover:bg-white hover:border-brand-500/40 outline-none text-sm transition-all text-left text-stone-400"
              >
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 group-hover:text-brand-500 transition-colors" />
                <span>Jump to a page, action or report…</span>
                <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-stone-100 text-[10px] font-medium text-stone-500">
                  <Command className="w-3 h-3" />K
                </kbd>
              </button>
            </div>

            {/* Right cluster */}
            <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0 min-w-0" ref={menuRef}>
              <LocaleSwitcher />

              {/* Help */}
              <button className="hidden sm:flex p-2.5 rounded-xl hover:bg-stone-100 text-stone-600 transition-colors" aria-label="Help">
                <HelpCircle className="w-5 h-5" />
              </button>

              {/* Notifications */}
              <div className="relative">
                <motion.button
                  ref={bellRef}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowNotifications((v) => !v)}
                  className={`relative p-2.5 rounded-xl transition-all duration-200 ${showNotifications ? 'bg-brand-100 text-brand-600' : 'hover:bg-stone-100 text-stone-600'}`}
                >
                  <Bell className={`w-5 h-5 ${showNotifications ? 'text-brand-600' : 'text-stone-600'}`} />
                  {unreadCount > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-0.5 -right-0.5 min-w-[20px] h-[20px] px-1 flex items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-600 text-white text-[10px] font-bold shadow-lg shadow-red-500/30"
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </motion.span>
                  )}
                </motion.button>
                {typeof document !== 'undefined' && createPortal(
                  <AnimatePresence>
                    {showNotifications && (
                      <>
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          onClick={() => setShowNotifications(false)}
                          className="fixed inset-0 z-[180]"
                          aria-hidden
                        />
                        <motion.div
                          initial={{ opacity: 0, y: -8, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -8, scale: 0.96 }}
                          transition={{ duration: 0.15 }}
                          style={{ top: notifPanelStyle.top, left: notifPanelStyle.left, width: notifPanelStyle.width }}
                          className="fixed max-h-[min(70vh,420px)] flex flex-col bg-white rounded-2xl shadow-xl border border-stone-200/80 overflow-hidden z-[200]"
                        >
                          <div className="p-4 border-b border-stone-100 flex items-center justify-between bg-gradient-to-r from-stone-50/50 to-transparent">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center shadow-md">
                                <Bell className="w-5 h-5 text-white" />
                              </div>
                              <div>
                                <h3 className="font-bold text-stone-900">Notifications</h3>
                                <p className="text-xs text-stone-500">{unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}</p>
                              </div>
                            </div>
                            {unreadCount > 0 && (
                              <button type="button" onClick={handleMarkAllRead} className="text-xs font-semibold text-brand-600 hover:text-brand-700 px-3 py-1.5 rounded-lg hover:bg-brand-50 transition-colors">
                                Mark all read
                              </button>
                            )}
                          </div>
                          <div className="max-h-80 overflow-y-auto">
                            {notifications.length === 0 ? (
                              <div className="py-10 px-6 flex flex-col items-center justify-center text-center">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-stone-100 to-stone-50 flex items-center justify-center mb-4 shadow-inner">
                                  <Inbox className="w-8 h-8 text-stone-400" />
                                </div>
                                <h4 className="text-base font-semibold text-stone-900 mb-1">No notifications</h4>
                                <p className="text-sm text-stone-500">You&apos;re all caught up! New notifications will appear here.</p>
                              </div>
                            ) : (
                              notifications.map((n) => {
                                const cfg = notifTypeConfig[n.type];
                                const Icon = cfg.Icon;
                                return (
                                  <div
                                    key={n.id}
                                    onClick={() => handleNotificationClick(n)}
                                    className={`group p-4 border-b border-stone-50 hover:bg-stone-50 transition-all duration-200 cursor-pointer ${!n.isRead ? 'bg-gradient-to-r from-brand-50/50 to-transparent' : ''}`}
                                  >
                                    <div className="flex items-start gap-3">
                                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border} border shadow-sm group-hover:shadow-md transition-shadow`}>
                                        <Icon className="w-5 h-5" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-start justify-between gap-2">
                                          <p className={`text-sm break-words ${!n.isRead ? 'font-semibold text-stone-900' : 'font-medium text-stone-700'}`}>{n.title}</p>
                                          {!n.isRead && <span className="w-2 h-2 rounded-full bg-brand-500 flex-shrink-0 mt-1.5" />}
                                        </div>
                                        <p className="text-xs text-stone-500 mt-0.5 break-words line-clamp-2 leading-relaxed">{n.message}</p>
                                        <p className="text-[11px] text-stone-400 mt-1.5 flex items-center gap-1">
                                          <Clock className="w-3 h-3" />
                                          {formatNotifTime(n.createdAt)}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                          {hasHrmsPermission(userRole, 'VIEW_AUDIT_LOGS') && (
                            <Link href="/hrms/audit-logs" onClick={() => setShowNotifications(false)} className="flex items-center justify-center gap-2 p-3 text-center text-sm font-semibold text-brand-600 hover:bg-stone-50 border-t border-stone-100">
                              View all activity
                              <ChevronRight className="w-4 h-4" />
                            </Link>
                          )}
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>,
                  document.body
                )}
              </div>

              {/* User menu */}
              <div className="relative">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowUserMenu((v) => !v)}
                  className="flex items-center gap-2.5 px-2.5 sm:px-3 py-2 hover:bg-stone-100 rounded-xl transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center font-bold text-sm text-white shadow-md">
                    {initials}
                  </div>
                  <span className="hidden sm:inline text-sm font-semibold text-stone-700">Hi, {displayName.split(' ')[0]}</span>
                  <ChevronDown className={`hidden sm:inline w-4 h-4 text-stone-500 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
                </motion.button>
                <AnimatePresence>
                  {showUserMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.96 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-stone-200/80 py-2 z-50 overflow-hidden"
                    >
                      <div className="px-4 py-3 border-b border-stone-100">
                        <p className="font-semibold text-stone-900 truncate">{displayName}</p>
                        <p className="text-xs text-stone-500 mt-0.5 truncate">{user.email}</p>
                        <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider bg-brand-50 text-brand-700 border border-brand-100 rounded-full px-2 py-0.5">
                          <Shield className="w-3 h-3" />{roleMeta.name}
                        </span>
                      </div>
                      <div className="py-1">
                        <Link href="/hrms/dashboard" onClick={() => setShowUserMenu(false)} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">
                          <LayoutDashboard className="w-4 h-4 text-stone-500" />Dashboard
                        </Link>
                        {hasHrmsPermission(userRole, 'MANAGE_COMPANY_SETTINGS') && (
                          <Link href="/hrms/settings" onClick={() => setShowUserMenu(false)} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">
                            <Settings className="w-4 h-4 text-stone-500" />Settings
                          </Link>
                        )}
                      </div>
                      <button
                        onClick={() => { setShowUserMenu(false); setLogoutOpen(true); }}
                        className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 font-medium border-t border-stone-100"
                      >
                        <LogOut className="w-4 h-4" />Sign out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        {/* Main */}
        <main
          id="main-content"
          ref={mainRef}
          className="flex-1 min-h-0 overflow-auto overflow-x-hidden bg-stone-50/50 relative"
          role="main"
        >
          <AnimatePresence>
            {navLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute top-0 left-0 right-0 h-0.5 bg-brand-500 z-10 overflow-hidden"
              >
                <motion.div
                  initial={{ width: '0%' }}
                  animate={{ width: '85%' }}
                  transition={{ duration: 0.28, ease: 'easeInOut' }}
                  className="h-full bg-gradient-to-r from-brand-500 to-teal-400 shadow-[0_0_10px_rgba(20,184,166,0.6)]"
                />
              </motion.div>
            )}
          </AnimatePresence>
          <div className="p-4 sm:p-5 lg:p-5 w-full min-w-0">
            <div className="max-w-7xl mx-auto">
              {children}
            </div>
          </div>
        </main>
      </div>

      {/* Global toast bus */}
      <Toaster />

      {/* Global command palette (Ctrl/Cmd + K) */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => { setPaletteOpen(false); setPaletteEmployees([]); }}
        items={paletteItems}
        extraItems={paletteEmployees}
        onQueryChange={handlePaletteQuery}
        role={userRole}
      />

      {/* First-visit role-aware welcome */}
      <WelcomeModal role={userRole} />

      {/* Floating help bubble */}
      <button
        type="button"
        onClick={() => setHelpOpen(true)}
        className="fixed bottom-4 left-4 z-40 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-brand-500 to-teal-600 text-white shadow-xl shadow-brand-500/30 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
        aria-label="Open help"
      >
        <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" />
      </button>

      {/* Logout confirmation */}
      <AnimatePresence>
        {logoutOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLogoutOpen(false)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/50 backdrop-blur-sm px-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-white shadow-2xl overflow-hidden"
            >
              <div className="p-5">
                <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
                  <LogOut className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-stone-900">Sign out of HRMS?</h3>
                <p className="text-sm text-stone-500 mt-1">You&apos;ll need to sign in again to access your workspace.</p>
              </div>
              <div className="flex items-center justify-end gap-2 px-5 py-3 bg-stone-50 border-t border-stone-100">
                <button
                  onClick={() => setLogoutOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-stone-700 hover:bg-stone-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={performLogout}
                  className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-gradient-to-br from-rose-500 to-rose-600 hover:shadow-md transition-all"
                >
                  Yes, sign out
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Help modal */}
      <AnimatePresence>
        {helpOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHelpOpen(false)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/50 backdrop-blur-sm px-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-white shadow-2xl overflow-hidden"
            >
              <div className="p-5">
                <div className="w-12 h-12 rounded-2xl bg-brand-100 text-brand-600 flex items-center justify-center mb-3">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-stone-900">Need help?</h3>
                <p className="text-sm text-stone-500 mt-1">
                  Use <kbd className="px-1.5 py-0.5 rounded-md bg-stone-100 text-xs font-medium text-stone-600">Ctrl+K</kbd> for quick navigation, or contact your HR admin for support.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2 px-5 py-3 bg-stone-50 border-t border-stone-100">
                <button
                  onClick={() => setHelpOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-gradient-to-br from-brand-500 to-teal-600 hover:shadow-md transition-all"
                >
                  Got it
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
