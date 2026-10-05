"use client";

// =============================================================================
// LOGIN PAGE — Section Start
// Authentication entry point for all user roles.
// Handles credential validation, session creation, and role-based redirects.
// =============================================================================

import { useState, useEffect, Suspense, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { clientBundleRegisterUrl, clientPortalUrl, clientLandingUrl } from '@/lib/platform-urls';
import { SHOW_DEMO_LOGIN } from '@/lib/show-demo-login';

const REGISTER_URL = clientBundleRegisterUrl();
const PORTAL_URL = clientPortalUrl('/portal');
const LANDING_URL = clientLandingUrl();
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ArrowLeft,
  Mail,
  Lock,
  Shield,
  Eye,
  EyeOff,
  Loader2,
  Sparkles,
  Users,
  Crown,
  UserCheck,
  Wallet,
  Quote,
  Activity,
  Clock,
  CalendarDays,
  Award,
  Briefcase,
} from "lucide-react";
import Logo from "@/components/Logo";
import { useToast } from "@/components/ui/Toast";
import { useLocale } from "@/components/providers/LocaleProvider";
import { safeInternalPath } from "@/lib/safe-redirect";
import { email as validateEmail } from "@/lib/validation";
import { HrmsRole, HRMS_ROLES } from "@/lib/hrms-db";
import { writeHrmsSession } from "@/lib/authSession";
import { getRoleDefaultRoute } from "@/lib/hrms-permissions";
import { emitAudit, fetchCurrentEmployee } from "@/lib/hrms-api";
import { PRODUCT_NAME } from "@/lib/product";

// --- End Imports -----------------------------------------------------------

const DEMO_PASSWORD = "Demo@1234";

const DEMO_ROLE_UI: Record<
  HrmsRole,
  { icon: React.ElementType; tone: string; short: string }
> = {
  SUPER_ADMIN: { icon: Crown, tone: "from-amber-500 to-orange-600", short: "Super Admin" },
  OWNER: { icon: Crown, tone: "from-amber-500 to-yellow-600", short: "Owner" },
  HR_ADMIN: { icon: Shield, tone: "from-brand-500 to-teal-600", short: "HR Admin" },
  HR_MANAGER: { icon: Users, tone: "from-violet-500 to-fuchsia-600", short: "HR Manager" },
  PAYROLL_ADMIN: { icon: Wallet, tone: "from-emerald-500 to-green-600", short: "Payroll" },
  MANAGER: { icon: UserCheck, tone: "from-pink-500 to-rose-600", short: "Manager" },
  EMPLOYEE: { icon: Award, tone: "from-stone-500 to-stone-700", short: "Employee" },
  RECRUITER: { icon: Briefcase, tone: "from-sky-500 to-cyan-600", short: "Recruiter" },
};

type DemoUser = {
  role: HrmsRole;
  email: string;
  name: string;
  icon: React.ElementType;
  tone: string;
  short: string;
};

const FALLBACK_DEMO_USERS: DemoUser[] = [
  {
    role: "SUPER_ADMIN",
    email: "superadmin@demo.devlumiq.com",
    name: "Alex Admin",
    icon: Crown,
    tone: "from-amber-500 to-orange-600",
    short: "Super Admin",
  },
  {
    role: "HR_ADMIN",
    email: "hradmin@demo.devlumiq.com",
    name: "Harper HR",
    icon: Shield,
    tone: "from-brand-500 to-teal-600",
    short: "HR Admin",
  },
  {
    role: "HR_MANAGER",
    email: "hrmanager@demo.devlumiq.com",
    name: "Morgan Manager",
    icon: Users,
    tone: "from-violet-500 to-fuchsia-600",
    short: "HR Manager",
  },
  {
    role: "PAYROLL_ADMIN",
    email: "payroll@demo.devlumiq.com",
    name: "Priya Payroll",
    icon: Wallet,
    tone: "from-emerald-500 to-green-600",
    short: "Payroll",
  },
  {
    role: "MANAGER",
    email: "manager@demo.devlumiq.com",
    name: "Jordan Lead",
    icon: UserCheck,
    tone: "from-pink-500 to-rose-600",
    short: "Manager",
  },
  {
    role: "EMPLOYEE",
    email: "employee@demo.devlumiq.com",
    name: "Emma Employee",
    icon: Award,
    tone: "from-stone-500 to-stone-700",
    short: "Employee",
  },
  {
    role: "RECRUITER",
    email: "recruiter@demo.devlumiq.com",
    name: "Riley Recruiter",
    icon: Briefcase,
    tone: "from-sky-500 to-cyan-600",
    short: "Recruiter",
  },
];

type WorkforcePreviewItem = {
  stage: string;
  count: number;
  pct: number;
  color: string;
};

const FALLBACK_WORKFORCE_PREVIEW: WorkforcePreviewItem[] = [
  {
    stage: "Active employees",
    count: 248,
    pct: 100,
    color: "from-brand-400 to-teal-400",
  },
  {
    stage: "Present today",
    count: 231,
    pct: 93,
    color: "from-emerald-400 to-green-400",
  },
  {
    stage: "On leave",
    count: 12,
    pct: 5,
    color: "from-amber-400 to-orange-400",
  },
  {
    stage: "Open roles",
    count: 9,
    pct: 4,
    color: "from-violet-400 to-fuchsia-400",
  },
];

function buildWorkforcePreview(stats: {
  totalEmployees: number;
  presentToday: number;
  onLeave: number;
  openRoles: number;
}): WorkforcePreviewItem[] {
  const total = Math.max(stats.totalEmployees, 1);
  return [
    {
      stage: "Active employees",
      count: stats.totalEmployees,
      pct: 100,
      color: "from-brand-400 to-teal-400",
    },
    {
      stage: "Present today",
      count: stats.presentToday,
      pct: Math.round((stats.presentToday / total) * 100),
      color: "from-emerald-400 to-green-400",
    },
    {
      stage: "On leave",
      count: stats.onLeave,
      pct: Math.round((stats.onLeave / total) * 100),
      color: "from-amber-400 to-orange-400",
    },
    {
      stage: "Open roles",
      count: stats.openRoles,
      pct: Math.min(100, Math.round((stats.openRoles / total) * 100) || 4),
      color: "from-violet-400 to-fuchsia-400",
    },
  ];
}

const HIGHLIGHTS = [
  {
    title: "Unified HR modules",
    desc: "Onboarding, payroll, leave, and attendance — accessible from one role-based dashboard.",
  },
  {
    title: "Self-service for employees",
    desc: "Leave requests, payslips, and profile updates without routing every request through HR.",
  },
  {
    title: "Role-based dashboards",
    desc: "Managers, HR admins, and employees each see the modules and data relevant to their role.",
  },
];

function mergeDemoUsersFromApi(
  users: Array<{ role: string; email: string; name: string }>,
): DemoUser[] {
  return users.flatMap((u) => {
    const role = u.role as HrmsRole;
    const ui = DEMO_ROLE_UI[role];
    if (!ui) return [];
    return [
      {
        role,
        email: u.email,
        name: u.name,
        icon: ui.icon,
        tone: ui.tone,
        short: ui.short,
      },
    ];
  });
}

const DEMO_ROLE_ALIASES: Record<string, HrmsRole> = {
  admin: "HR_ADMIN",
  hr_admin: "HR_ADMIN",
  HR_ADMIN: "HR_ADMIN",
  recruiter: "RECRUITER",
  RECRUITER: "RECRUITER",
  hr_manager: "HR_MANAGER",
  HR_MANAGER: "HR_MANAGER",
  employee: "EMPLOYEE",
  EMPLOYEE: "EMPLOYEE",
  super_admin: "SUPER_ADMIN",
  SUPER_ADMIN: "SUPER_ADMIN",
};

function getDemoTargetRoute(role: HrmsRole): string {
  if (role === "SUPER_ADMIN") return "/hrms/dashboard";
  return getRoleDefaultRoute(role);
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" fill="none">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
    </svg>
  );
}

function LoginForm() {
  const searchParams = useSearchParams();
  const toast = useToast();
  const { t } = useLocale();
  const demoParam = searchParams.get("demo");
  const emailParam = searchParams.get("email");
  const redirectPath = searchParams.get("redirect");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<HrmsRole | null>(null);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [demoUsers, setDemoUsers] = useState<DemoUser[]>(FALLBACK_DEMO_USERS);
  const [workforcePreview, setWorkforcePreview] = useState<WorkforcePreviewItem[]>(
    FALLBACK_WORKFORCE_PREVIEW,
  );
  const [workforceTotal, setWorkforceTotal] = useState(FALLBACK_WORKFORCE_PREVIEW[0].count);
  const [workforceNewHires, setWorkforceNewHires] = useState(8);
  const [mfaStep, setMfaStep] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [useBackupCode, setUseBackupCode] = useState(false);

  useEffect(() => {
    fetch("/api/auth/demo", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.users) && data.users.length > 0) {
          setDemoUsers(mergeDemoUsersFromApi(data.users));
        }
        if (data?.workforce?.totalEmployees) {
          setWorkforcePreview(buildWorkforcePreview(data.workforce));
          setWorkforceTotal(data.workforce.totalEmployees);
          if (typeof data.workforce.newHiresThisMonth === 'number') {
            setWorkforceNewHires(data.workforce.newHiresThisMonth);
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const remembered = localStorage.getItem("hrmsRememberEmail");
      if (remembered) setEmail(remembered);
    }
  }, []);

  useEffect(() => {
    const id = setInterval(
      () => setTestimonialIdx((i) => (i + 1) % HIGHLIGHTS.length),
      5000,
    );
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (emailParam) {
      setEmail(emailParam);
      if (!password) setPassword(DEMO_PASSWORD);
      return;
    }
    if (demoParam) {
      const normalized = demoParam.toLowerCase();
      const role =
        DEMO_ROLE_ALIASES[demoParam] ??
        DEMO_ROLE_ALIASES[normalized] ??
        (demoParam.toUpperCase() in HRMS_ROLES ? (demoParam.toUpperCase() as HrmsRole) : null);
      const demoUser = role
        ? demoUsers.find((u) => u.role === role)
        : demoUsers.find((u) => u.role === "HR_ADMIN");
      if (demoUser) {
        setEmail(demoUser.email);
        setPassword(DEMO_PASSWORD);
      }
    }
  }, [demoParam, emailParam, demoUsers, password]);

  const verifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: mfaCode.trim(), useBackupCode }),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Invalid MFA code");
        toast.error("MFA failed", data.error ?? "Invalid code");
        return;
      }
      writeHrmsSession({
        email: data.email, name: data.name, role: data.role as HrmsRole,
        userId: data.id, companyId: data.companyId, companyName: data.companyName,
        isDemo: data.isDemo ?? false,
      });
      window.location.href = getRoleDefaultRoute(data.role as HrmsRole);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    const errors: { email?: string; password?: string } = {};
    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;
    if (!password.trim()) errors.password = "Password is required";
    if (errors.email || errors.password) {
      setFieldErrors(errors);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password, rememberMe }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Invalid email or password");
        toast.error("Sign in failed", data.error ?? "Invalid credentials");
        return;
      }

      if (data.mfaRequired) {
        setMfaStep(true);
        setMfaCode("");
        setUseBackupCode(false);
        return;
      }

      if (data.mfaEnrollmentRequired) {
        writeHrmsSession({
          email: data.email, name: data.name, role: data.role as HrmsRole,
          userId: data.id, companyId: data.companyId, companyName: data.companyName,
          isDemo: data.isDemo ?? false,
        });
        window.location.href = "/hrms/settings?mfa=1";
        return;
      }

      // Real auth succeeded — sync localStorage so layout/getActiveRole() works
      writeHrmsSession({
        email: data.email, name: data.name, role: data.role as HrmsRole,
        userId: data.id, companyId: data.companyId, companyName: data.companyName,
        isDemo: data.isDemo ?? false,
      });
      if (rememberMe) localStorage.setItem("hrmsRememberEmail", data.email);
      else localStorage.removeItem("hrmsRememberEmail");
      window.location.href = getRoleDefaultRoute(data.role as HrmsRole);
    } catch {
      setError("Something went wrong. Please try again.");
      toast.error("Sign in failed", "Network error");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = useCallback(async (role: HrmsRole = "HR_ADMIN") => {
    setFieldErrors({});
    setError("");
    setDemoLoading(true);
    setDemoLoadingRole(role);
    const demoUser = demoUsers.find((u) => u.role === role) ?? demoUsers.find((u) => u.role === "HR_ADMIN");
    if (!demoUser) {
      setError("Demo login unavailable.");
      setDemoLoading(false);
      setDemoLoadingRole(null);
      return;
    }
    try {
      // Neon sleeps when idle. Retry across separate requests (not inside one
      // serverless function) so we don't hit Vercel's time budget → hard 500.
      let res: Response | null = null;
      let data: Record<string, unknown> = {};
      for (let attempt = 0; attempt < 6; attempt++) {
        try {
          res = await fetch("/api/auth/demo", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ role: demoUser.role }),
            credentials: "include",
          });
          data = await res.json().catch(() => ({}));
          // Success or a non-retryable client error → stop.
          if (res.ok || (res.status >= 400 && res.status < 500 && data?.code !== "DB_WAKING")) {
            break;
          }
        } catch {
          res = null;
          data = {};
        }
        if (attempt < 5) {
          setError("Waking up the demo environment, one moment…");
          await new Promise((r) => setTimeout(r, 2000 + attempt * 1000));
        }
      }
      if (!res) throw new Error("network");
      setError("");
      if (!res.ok) {
        const code = typeof data?.code === "string" ? data.code : "";
        const msg =
          code === "DEMO_NOT_SEEDED"
            ? "Demo could not connect to the database. Run npm run prod:setup on the server."
            : code === "DB_WAKING" || res.status >= 500
              ? "The demo database is waking up. Please click again in a few seconds."
              : (typeof data.error === "string" ? data.error : "Demo login failed. Please try again.");
        setError(msg);
        toast.error("Demo login failed", msg);
        return;
      }
      writeHrmsSession({
        email: String(data.email ?? ""),
        name: String(data.name ?? ""),
        role: data.role as HrmsRole,
        userId: String(data.id ?? ""),
        companyId: String(data.companyId ?? ""),
        companyName: String(data.companyName ?? ""),
        isDemo: Boolean(data.isDemo ?? true),
      });
      const target = safeInternalPath(
        redirectPath,
        getDemoTargetRoute(data.role as HrmsRole),
      );
      window.location.href = target;
    } catch {
      setError("Demo login failed. Please try again.");
      toast.error("Demo login failed", "Network error");
    } finally {
      setDemoLoading(false);
      setDemoLoadingRole(null);
    }
  }, [redirectPath, toast, demoUsers]);

  const handleSsoLogin = () => {
    const org = window.prompt(t("login.ssoPrompt"));
    if (!org?.trim()) return;
    window.location.href = `/api/auth/sso/start?org=${encodeURIComponent(org.trim())}`;
  };

  const handleSocialLogin = (provider: string) => {
    toast.info(
      `${provider} Sign-In`,
      "Social authentication can be configured in your environment settings.",
    );
  };

  const isSubmitting = loading || demoLoading;

  return (
    <div className="min-h-screen flex overflow-x-hidden w-full">
      {/* Left - Branding panel */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 xl:p-16 bg-gradient-to-br from-stone-900 via-stone-900 to-stone-950 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgba(13,148,136,0.15),transparent)]" />
        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-brand-500/10 to-transparent" />
        <div className="absolute top-20 right-20 w-72 h-72 bg-brand-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-20 w-48 h-48 bg-warm-500/10 rounded-full blur-3xl" />
        <div className="relative flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center shadow-lg shadow-brand-500/30">
              <Logo className="w-5 h-5 text-white" />
            </div>
            <span className="font-extrabold text-xl text-white">
              {PRODUCT_NAME}
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <a
              href={PORTAL_URL}
              className="group inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 border border-brand-400/30 hover:border-brand-400/50 transition-all duration-300 backdrop-blur-sm"
            >
              <ArrowLeft className="w-4 h-4 text-brand-200 group-hover:-translate-x-1 transition-transform duration-300" />
              <span className="text-sm font-semibold text-brand-100 group-hover:text-white">Back to portal</span>
            </a>
            <a
              href={LANDING_URL}
              className="group inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 hover:border-white/20 transition-all duration-300 backdrop-blur-sm"
            >
              <span className="text-xs font-semibold text-stone-300 group-hover:text-white">Website</span>
            </a>
          </div>
        </div>
        <div className="relative max-w-md">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-4xl xl:text-5xl font-extrabold text-white leading-tight tracking-tight"
          >
            Your people,
            <br />
            <span className="text-gradient">perfectly managed</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="text-stone-400 mt-4 text-lg leading-relaxed"
          >
            From onboarding to payroll — a single, beautiful HRMS for modern
            teams. Sign in and meet your workforce.
          </motion.p>
          {/* Floating live dashboard preview card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.5 }}
            className="mt-10 relative"
          >
            {/* halo */}
            <div className="absolute -inset-4 bg-gradient-to-br from-brand-500/20 via-teal-500/10 to-transparent blur-2xl rounded-3xl pointer-events-none" />

            <div className="relative rounded-2xl bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-xl border border-white/10 p-5 shadow-2xl">
              {/* preview chrome */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-400/60" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/60" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/60" />
                  </div>
                  <span className="text-[10px] uppercase tracking-widest text-stone-400 ml-2 font-semibold">
                    live preview
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-400/20 rounded-full px-2 py-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Realtime
                </span>
              </div>

              {/* header row */}
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-[11px] text-stone-400 font-medium">
                    This month · Workforce snapshot
                  </p>
                  <p className="text-2xl font-extrabold text-white leading-tight">
                    {workforceTotal}{" "}
                    <span className="text-xs font-semibold text-emerald-300 align-middle">
                      +{workforceNewHires} new hires
                    </span>
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-500 flex items-center justify-center shadow-lg shadow-brand-500/40">
                  <Activity className="w-5 h-5 text-white" />
                </div>
              </div>

              {/* pipeline bars */}
              <div className="space-y-2.5">
                {workforcePreview.map((p, i) => (
                  <motion.div
                    key={p.stage}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.7 + i * 0.08 }}
                    className="flex items-center gap-3"
                  >
                    <span className="text-[11px] font-semibold text-stone-300 w-28 flex-shrink-0">
                      {p.stage}
                    </span>
                    <div className="flex-1 h-1.5 rounded-full bg-white/5 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${p.pct}%` }}
                        transition={{
                          delay: 0.8 + i * 0.08,
                          duration: 0.7,
                          ease: "easeOut",
                        }}
                        className={`h-full rounded-full bg-gradient-to-r ${p.color}`}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-white w-8 text-right">
                      {p.count}
                    </span>
                  </motion.div>
                ))}
              </div>

              {/* footer stats */}
              <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-3 gap-3 text-center">
                {[
                  {
                    icon: Clock,
                    label: "99.2%",
                    sub: "Attendance",
                    tint: "text-emerald-300",
                  },
                  {
                    icon: CalendarDays,
                    label: "12",
                    sub: "On leave",
                    tint: "text-brand-300",
                  },
                  {
                    icon: Shield,
                    label: "SOC 2",
                    sub: "Secure",
                    tint: "text-amber-300",
                  },
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <div key={s.sub} className="min-w-0">
                      <Icon className={`w-3.5 h-3.5 ${s.tint} mx-auto mb-1`} />
                      <p className="text-sm font-extrabold text-white truncate">
                        {s.label}
                      </p>
                      <p className="text-[10px] text-stone-400 truncate">
                        {s.sub}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* Rotating testimonial */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9 }}
            className="mt-6 relative min-h-[84px]"
          >
            <Quote className="absolute -top-1 -left-1 w-6 h-6 text-brand-500/30" />
            <AnimatePresence mode="wait">
              <motion.blockquote
                key={testimonialIdx}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.4 }}
                className="pl-7 pr-2"
              >
                <p className="text-sm text-stone-200 leading-relaxed">
                  <span className="font-semibold text-white not-italic">{HIGHLIGHTS[testimonialIdx].title}</span>
                  {' — '}
                  {HIGHLIGHTS[testimonialIdx].desc}
                </p>
              </motion.blockquote>
            </AnimatePresence>
            <div className="flex gap-1 mt-2 pl-7">
              {HIGHLIGHTS.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Show highlight ${i + 1}`}
                  onClick={() => setTestimonialIdx(i)}
                  className={`h-1 rounded-full transition-all ${i === testimonialIdx ? "w-6 bg-brand-400" : "w-2 bg-white/20 hover:bg-white/40"}`}
                />
              ))}
            </div>
          </motion.div>
        </div>
        <div className="relative text-stone-600 text-sm">
          © {new Date().getFullYear()} {PRODUCT_NAME} · All rights reserved
        </div>
      </motion.div>

      {/* Right - Login form */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="flex-1 flex items-start sm:items-center justify-center px-3 py-6 sm:p-8 lg:p-12 bg-stone-50 min-w-0"
      >
        <div className="w-full max-w-md sm:max-w-lg lg:max-w-md">
          <div className="lg:hidden flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-8">
            <div className="inline-flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center">
                <Logo className="w-5 h-5 text-white" />
              </div>
              <span className="font-extrabold text-lg sm:text-xl text-stone-900">
                {PRODUCT_NAME}
              </span>
            </div>
            <a
              href={PORTAL_URL}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:text-brand-800 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to portal
            </a>
          </div>

          {/* Desktop back button */}
          <div className="hidden lg:flex items-center justify-end gap-3 mb-4">
            <a
              href={PORTAL_URL}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to portal
            </a>
            <a
              href={LANDING_URL}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-stone-800 transition-colors"
            >
              Website
            </a>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="rounded-2xl p-5 sm:p-8 lg:p-10 bg-white shadow-[var(--shadow-elevated)] border border-stone-200/80"
          >
            <div className="mb-8">
              <h2 className="text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-stone-900">
                {t("login.welcomeBack")}
              </h2>
              <p className="mt-1.5 text-stone-500 font-medium text-sm">
                {t("login.signInSubtitle")}
              </p>
            </div>

            {!mfaStep && (
              <>
                {/* Social sign-in */}
                <div className="grid grid-cols-4 gap-2 sm:gap-2.5 mb-7">
                  <button
                    type="button"
                    title="Continue with Google"
                    aria-label="Continue with Google"
                    onClick={() => handleSocialLogin("Google")}
                    disabled={isSubmitting}
                    className="group flex flex-col items-center justify-center gap-1.5 min-w-0 h-[4.5rem] px-1 rounded-2xl border border-stone-200/90 bg-stone-50/60 hover:bg-white hover:border-stone-300 hover:shadow-[0_8px_20px_-8px_rgba(0,0,0,0.12)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none"
                  >
                    <span className="w-9 h-9 rounded-xl bg-white border border-stone-200/80 shadow-sm flex items-center justify-center group-hover:scale-105 transition-transform">
                      <GoogleIcon className="w-5 h-5" />
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-semibold text-stone-600 truncate w-full text-center leading-none">
                      Google
                    </span>
                  </button>
                  <button
                    type="button"
                    title="Continue with LinkedIn"
                    aria-label="Continue with LinkedIn"
                    onClick={() => handleSocialLogin("LinkedIn")}
                    disabled={isSubmitting}
                    className="group flex flex-col items-center justify-center gap-1.5 min-w-0 h-[4.5rem] px-1 rounded-2xl border border-stone-200/90 bg-stone-50/60 hover:bg-white hover:border-[#0A66C2]/30 hover:shadow-[0_8px_20px_-8px_rgba(10,102,194,0.25)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none"
                  >
                    <span className="w-9 h-9 rounded-xl bg-white border border-stone-200/80 shadow-sm flex items-center justify-center group-hover:scale-105 transition-transform">
                      <LinkedInIcon className="w-5 h-5 text-[#0A66C2]" />
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-semibold text-stone-600 truncate w-full text-center leading-none">
                      LinkedIn
                    </span>
                  </button>
                  <button
                    type="button"
                    title="Continue with GitHub"
                    aria-label="Continue with GitHub"
                    onClick={() => handleSocialLogin("GitHub")}
                    disabled={isSubmitting}
                    className="group flex flex-col items-center justify-center gap-1.5 min-w-0 h-[4.5rem] px-1 rounded-2xl border border-stone-200/90 bg-stone-50/60 hover:bg-white hover:border-stone-400 hover:shadow-[0_8px_20px_-8px_rgba(0,0,0,0.18)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none"
                  >
                    <span className="w-9 h-9 rounded-xl bg-white border border-stone-200/80 shadow-sm flex items-center justify-center group-hover:scale-105 transition-transform">
                      <GitHubIcon className="w-5 h-5 text-stone-900" />
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-semibold text-stone-600 truncate w-full text-center leading-none">
                      GitHub
                    </span>
                  </button>
                  <button
                    type="button"
                    title="Continue with SSO"
                    aria-label="Continue with SSO"
                    onClick={handleSsoLogin}
                    disabled={isSubmitting}
                    className="group flex flex-col items-center justify-center gap-1.5 min-w-0 h-[4.5rem] px-1 rounded-2xl border border-stone-200/90 bg-stone-50/60 hover:bg-white hover:border-brand-300 hover:shadow-[0_8px_20px_-8px_rgba(13,148,136,0.28)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none"
                  >
                    <span className="w-9 h-9 rounded-xl bg-brand-50 border border-brand-100 shadow-sm flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Shield className="w-5 h-5 text-brand-600" />
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-semibold text-stone-600 truncate w-full text-center leading-none">
                      {t("login.ssoLabel")}
                    </span>
                  </button>
                </div>

                {/* Divider */}
                <div className="relative mb-7">
                  <div className="absolute inset-0 flex items-center" aria-hidden>
                    <div className="w-full border-t border-stone-200" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-white px-3 text-[10px] sm:text-[11px] font-bold text-stone-400 uppercase tracking-[0.14em]">
                      {t("login.orContinueEmail")}
                    </span>
                  </div>
                </div>
              </>
            )}

            {mfaStep ? (
            <form onSubmit={verifyMfa} className="space-y-4">
              <div className="rounded-xl border border-brand-100 bg-brand-50/40 p-4 text-sm text-stone-700">
                <p className="font-semibold text-stone-900 mb-1 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-brand-600" /> {t("login.mfaTitle")}
                </p>
                <p>{t("login.mfaDesc")}</p>
              </div>
              <input
                type="text"
                inputMode={useBackupCode ? "text" : "numeric"}
                autoComplete="one-time-code"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder={useBackupCode ? "XXXXXXXX" : "000000"}
                className="w-full px-4 py-3.5 rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500/15 outline-none font-medium tracking-widest text-center text-lg"
              />
              {error && <p className="text-sm font-medium text-red-600">{error}</p>}
              <button
                type="button"
                onClick={() => { setUseBackupCode((v) => !v); setMfaCode(""); setError(""); }}
                className="text-xs font-semibold text-brand-600"
              >
                {useBackupCode ? t("login.mfaUseAuth") : t("login.mfaUseBackup")}
              </button>
              <button
                type="submit"
                disabled={loading || !mfaCode.trim()}
                className="btn-cta-primary w-full py-4 rounded-xl font-bold text-base flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Shield className="w-4 h-4" />}
                {t("login.verifyContinue")}
              </button>
              <button
                type="button"
                onClick={() => { setMfaStep(false); setMfaCode(""); setError(""); }}
                className="w-full text-sm font-semibold text-stone-500"
              >
                {t("login.backToSignIn")}
              </button>
            </form>
            ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">
                  {t("login.workEmail")}
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setFieldErrors((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder="you@company.com"
                    className={`w-full pl-11 pr-4 py-3.5 rounded-xl border bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500/15 outline-none font-medium text-stone-900 transition-all placeholder:text-stone-400 ${fieldErrors.email ? "border-red-400 focus:border-red-500" : "border-stone-200 focus:border-brand-500"}`}
                    aria-invalid={!!fieldErrors.email}
                    aria-describedby={
                      fieldErrors.email ? "login-email-error" : undefined
                    }
                  />
                </div>
                {fieldErrors.email && (
                  <p
                    id="login-email-error"
                    className="text-sm text-red-600 mt-1.5"
                  >
                    {fieldErrors.email}
                  </p>
                )}
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-semibold text-stone-700">
                    {t("login.password")}
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                  >
                    {t("login.forgotPassword")}
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors((p) => ({ ...p, password: undefined }));
                    }}
                    placeholder="Enter your password"
                    className={`w-full pl-11 pr-12 py-3.5 rounded-xl border bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500/15 outline-none font-medium text-stone-900 transition-all placeholder:text-stone-400 ${fieldErrors.password ? "border-red-400 focus:border-red-500" : "border-stone-200 focus:border-brand-500"}`}
                    aria-invalid={!!fieldErrors.password}
                    aria-describedby={
                      fieldErrors.password ? "login-password-error" : undefined
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p
                    id="login-password-error"
                    className="text-sm text-red-600 mt-1.5"
                  >
                    {fieldErrors.password}
                  </p>
                )}
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="remember"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-stone-300 text-brand-600 focus:ring-brand-500"
                />
                <label
                  htmlFor="remember"
                  className="ml-2 text-sm font-medium text-stone-600"
                >
                  {t("login.rememberDevice")}
                </label>
              </div>
              {error && (
                <p className="text-sm font-medium text-red-600" role="alert">
                  {error}
                </p>
              )}
              <motion.button
                type="submit"
                disabled={isSubmitting}
                whileTap={{ scale: isSubmitting ? 1 : 0.98 }}
                className="btn-cta-primary w-full py-4 rounded-xl font-bold text-base shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {t("login.signingIn")}
                  </>
                ) : (
                  <>
                    {t("login.signInToHrms")}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </form>
            )}

            {SHOW_DEMO_LOGIN && (
            <div className="mt-6 pt-6 border-t border-stone-100">
              <div className="rounded-2xl bg-gradient-to-br from-amber-50 via-orange-50/50 to-yellow-50 border border-amber-200/60 shadow-sm p-4 sm:p-5 overflow-hidden">
                <div className="flex flex-col gap-3 mb-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="p-2 sm:p-2.5 bg-gradient-to-br from-amber-100 to-orange-100 rounded-xl shadow-sm flex-shrink-0">
                      <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-stone-900 text-sm">{t("login.demoTitle")}</h4>
                      <p className="text-xs text-stone-500 mt-0.5 leading-snug">
                        {t("login.demoSubtitle")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-amber-100 font-mono text-[11px] sm:text-xs w-fit max-w-full">
                    <span className="text-stone-400 flex-shrink-0">pw:</span>
                    <span className="font-semibold text-amber-700 truncate">{DEMO_PASSWORD}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 xs:grid-cols-3 gap-2 sm:gap-2.5">
                  {demoUsers.map(({ role, icon: Icon, tone, short }) => {
                    const isLoadingThis = demoLoadingRole === role;
                    return (
                      <motion.button
                        key={role}
                        type="button"
                        onClick={() => handleDemoLogin(role)}
                        disabled={isSubmitting}
                        whileTap={{ scale: isSubmitting ? 1 : 0.95 }}
                        whileHover={{ scale: isSubmitting ? 1 : 1.02 }}
                        title={`Sign in as ${HRMS_ROLES[role].name} — ${HRMS_ROLES[role].description}`}
                        className={`flex flex-col items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 px-1.5 sm:px-2 rounded-xl border-2 transition-all duration-200 min-w-0 ${
                          isSubmitting && !isLoadingThis
                            ? "opacity-40 cursor-not-allowed border-transparent"
                            : "cursor-pointer border-transparent hover:border-white/60 hover:shadow-md hover:ring-2 ring-amber-400/40"
                        }`}
                      >
                        <div
                          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br ${tone} flex items-center justify-center shadow-sm flex-shrink-0`}
                        >
                          {isLoadingThis ? (
                            <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 text-white animate-spin" />
                          ) : (
                            <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                          )}
                        </div>
                        <span className="text-[10px] sm:text-[11px] font-semibold text-stone-700 text-center leading-tight truncate w-full px-0.5">
                          {short}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>
            )}

            <p className="text-center mt-6 text-sm text-stone-500">
              {t("login.noAccount")}{" "}
              <Link
                href={REGISTER_URL}
                className="font-bold text-brand-600 hover:text-brand-700"
              >
                {t("login.createFree")}
              </Link>
            </p>
          </motion.div>

          <p className="text-center text-xs text-stone-400 mt-6">
            {t("login.agreePrefix")}{" "}
            <Link href="/terms" className="underline hover:text-stone-600">
              {t("login.termsOfService")}
            </Link>{" "}
            {t("login.and")}{" "}
            <Link href="/privacy" className="underline hover:text-stone-600">
              {t("login.privacyPolicy")}
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-stone-50">
          <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
