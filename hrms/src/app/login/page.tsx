"use client";

// =============================================================================
// LOGIN PAGE — Section Start
// Authentication entry point for all user roles.
// Handles credential validation, session creation, and role-based redirects.
// =============================================================================

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
import { email as validateEmail } from "@/lib/validation";
import { HrmsRole, HRMS_ROLES } from "@/lib/hrms-db";
import { writeHrmsSession } from "@/lib/authSession";
import { getRoleDefaultRoute } from "@/lib/hrms-permissions";
import { emitAudit, fetchCurrentEmployee } from "@/lib/hrms-api";

// --- End Imports -----------------------------------------------------------

const DEMO_PASSWORD = "Demo@1234";

const TESTIMONIALS = [
  {
    quote:
      "Onboarding, payroll and leave — all in one place. Our HR team saved 12 hours a week.",
    author: "Priya R.",
    role: "Head of People · Fintech",
  },
  {
    quote:
      "Employees love the self-service portal. Fewer tickets, happier teams, better insights.",
    author: "Marcus K.",
    role: "VP HR · SaaS",
  },
  {
    quote:
      "Role-based dashboards gave every manager clarity from day one. Zero training needed.",
    author: "Ayesha T.",
    role: "HR Operations Lead",
  },
];

const WORKFORCE_PREVIEW = [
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

type DemoUser = {
  role: HrmsRole;
  email: string;
  name: string;
  icon: React.ElementType;
  tone: string;
  short: string;
};

const DEMO_USERS: DemoUser[] = [
  {
    role: "SUPER_ADMIN",
    email: "superadmin@workflow.mk",
    name: "Alex Admin",
    icon: Crown,
    tone: "from-amber-500 to-orange-600",
    short: "Super Admin",
  },
  {
    role: "HR_ADMIN",
    email: "hradmin@workflow.mk",
    name: "Harper HR",
    icon: Shield,
    tone: "from-brand-500 to-teal-600",
    short: "HR Admin",
  },
  {
    role: "HR_MANAGER",
    email: "hrmanager@workflow.mk",
    name: "Morgan Manager",
    icon: Users,
    tone: "from-violet-500 to-fuchsia-600",
    short: "HR Manager",
  },
  {
    role: "PAYROLL_ADMIN",
    email: "payroll@workflow.mk",
    name: "Priya Payroll",
    icon: Wallet,
    tone: "from-emerald-500 to-green-600",
    short: "Payroll",
  },
  {
    role: "MANAGER",
    email: "manager@workflow.mk",
    name: "Jordan Lead",
    icon: UserCheck,
    tone: "from-pink-500 to-rose-600",
    short: "Manager",
  },
  {
    role: "EMPLOYEE",
    email: "employee@workflow.mk",
    name: "Emma Employee",
    icon: Award,
    tone: "from-stone-500 to-stone-700",
    short: "Employee",
  },
  {
    role: "RECRUITER",
    email: "recruiter@workflow.mk",
    name: "Riley Recruiter",
    icon: Briefcase,
    tone: "from-sky-500 to-cyan-600",
    short: "Recruiter",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [testimonialIdx, setTestimonialIdx] = useState(0);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const remembered = localStorage.getItem("hrmsRememberEmail");
      if (remembered) setEmail(remembered);
    }
  }, []);

  useEffect(() => {
    const id = setInterval(
      () => setTestimonialIdx((i) => (i + 1) % TESTIMONIALS.length),
      5000,
    );
    return () => clearInterval(id);
  }, []);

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

  const handleDemoLogin = async (role: HrmsRole = "HR_ADMIN") => {
    setFieldErrors({});
    setError("");
    const demo = DEMO_USERS.find((r) => r.role === role) ?? DEMO_USERS[0];
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: demo.email,
          password: DEMO_PASSWORD,
          companySlug: "workflow-demo",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Demo login failed. Please try again.");
        toast.error("Demo login failed", data.error ?? "Could not sign in to demo account");
        return;
      }
      writeHrmsSession({
        email: data.email, name: data.name, role: data.role as HrmsRole,
        userId: data.id, companyId: data.companyId, companyName: data.companyName,
        isDemo: data.isDemo ?? true,
      });
      fetchCurrentEmployee().then(() => emitAudit({
        action: "LOGIN", module: "Auth", entityType: "Session",
        description: `${data.name} signed in as ${data.role} (demo)`,
      })).catch(() => {});
      window.location.href = getRoleDefaultRoute(data.role as HrmsRole);
    } catch {
      setError("Demo login failed. Please try again.");
      toast.error("Demo login failed", "Network error");
    } finally {
      setDemoLoading(false);
    }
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
        <div className="relative flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center shadow-lg shadow-brand-500/30">
              <Logo className="w-5 h-5 text-white" />
            </div>
            <span className="font-extrabold text-xl text-white">
              Workflow.mk <span className="text-brand-300">HRMS</span>
            </span>
          </Link>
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
                    248{" "}
                    <span className="text-xs font-semibold text-emerald-300 align-middle">
                      +8 new hires
                    </span>
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-500 flex items-center justify-center shadow-lg shadow-brand-500/40">
                  <Activity className="w-5 h-5 text-white" />
                </div>
              </div>

              {/* pipeline bars */}
              <div className="space-y-2.5">
                {WORKFORCE_PREVIEW.map((p, i) => (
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
                <p className="text-sm text-stone-200 leading-relaxed italic">
                  &ldquo;{TESTIMONIALS[testimonialIdx].quote}&rdquo;
                </p>
                <footer className="mt-2 text-[11px] text-stone-400 font-semibold">
                  — {TESTIMONIALS[testimonialIdx].author}{" "}
                  <span className="text-stone-500 font-normal">
                    · {TESTIMONIALS[testimonialIdx].role}
                  </span>
                </footer>
              </motion.blockquote>
            </AnimatePresence>
            <div className="flex gap-1 mt-2 pl-7">
              {TESTIMONIALS.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Show testimonial ${i + 1}`}
                  onClick={() => setTestimonialIdx(i)}
                  className={`h-1 rounded-full transition-all ${i === testimonialIdx ? "w-6 bg-brand-400" : "w-2 bg-white/20 hover:bg-white/40"}`}
                />
              ))}
            </div>
          </motion.div>
        </div>
        <div className="relative text-stone-600 text-sm">
          © {new Date().getFullYear()} Workflow.mk HRMS · All rights reserved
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
                Workflow.mk <span className="text-brand-600">HRMS</span>
              </span>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-stone-800 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </Link>
          </div>

          {/* Desktop back button */}
          <div className="hidden lg:flex items-center justify-end mb-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-stone-800 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to home
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="rounded-2xl p-5 sm:p-8 lg:p-10 bg-white shadow-[var(--shadow-elevated)] border border-stone-200/80"
          >
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mb-1">
              Welcome back
            </h2>
            <p className="text-stone-500 mb-7 font-medium text-sm">
              Sign in to your HRMS workspace
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">
                  Work email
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
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                  >
                    Forgot password?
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
                  Remember me on this device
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
                    Signing in…
                  </>
                ) : (
                  <>
                    Sign in to HRMS
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </form>

            {/* Demo Access — instant preview for buyers */}
            <div className="mt-5 pt-5 border-t border-stone-100">
                <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50/60 border border-amber-200/60 p-4">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-4 h-4 text-amber-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-stone-900 leading-tight">
                          Live Demo Access
                        </p>
                        <p className="text-[11px] text-stone-500 leading-tight">
                          Click any role — instant preview, no sign-up needed
                        </p>
                      </div>
                    </div>
                    <code className="hidden sm:inline text-[10px] font-mono text-amber-700 bg-white/70 px-2 py-1 rounded-md border border-amber-100/60 flex-shrink-0">
                      any demo email · {DEMO_PASSWORD}
                    </code>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-7 gap-2 sm:gap-2.5">
                    {DEMO_USERS.map(({ role, icon: Icon, tone, short }) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => handleDemoLogin(role)}
                        disabled={isSubmitting}
                        title={`Sign in as ${HRMS_ROLES[role].name} — ${HRMS_ROLES[role].description}`}
                        className="group relative flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl border border-white/60 bg-white hover:bg-stone-50 hover:border-stone-200 hover:shadow-sm transition-all disabled:opacity-50"
                      >
                        <span
                          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-gradient-to-br ${tone} flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}
                        >
                          <Icon className="w-4 h-4 text-white" />
                        </span>
                        <span className="text-[10px] sm:text-[11px] font-semibold text-stone-600 leading-tight text-center">
                          {short}
                        </span>
                      </button>
                    ))}
                  </div>
                  {demoLoading && (
                    <div className="flex items-center justify-center gap-2 mt-3 text-xs font-semibold text-amber-700">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Launching
                      demo…
                    </div>
                  )}
                </div>
              </div>

            <p className="text-center mt-6 text-sm text-stone-500">
              Don&apos;t have an account?{" "}
              <Link
                href="/signup"
                className="font-bold text-brand-600 hover:text-brand-700"
              >
                Create one free
              </Link>
            </p>
          </motion.div>

          <p className="text-center text-xs text-stone-400 mt-6">
            By signing in, you agree to our{" "}
            <Link href="/terms" className="underline hover:text-stone-600">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline hover:text-stone-600">
              Privacy Policy
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
