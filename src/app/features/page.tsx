"use client";

import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  Briefcase,
  Building2,
  FolderKanban,
  Brain,
  CalendarDays,
  Mail,
  Globe,
  MousePointerClick,
  BarChart3,
  Users,
  Clock,
  DollarSign,
  Star,
  ClipboardCheck,
  GraduationCap,
  Receipt,
  Shield,
  Zap,
  Check,
  Sparkles,
  ChevronDown,
  Search,
  FileText,
  MessageSquare,
  Award,
  TrendingUp,
  Laptop,
  Smartphone,
  Lock,
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const stagger = {
  visible: { transition: { staggerChildren: 0.08 } },
};

/* =============================================
   ATS FEATURES
   ============================================= */
const atsFeatures = [
  {
    icon: FolderKanban,
    title: "Kanban Pipeline",
    desc: "Drag-and-drop candidate pipeline with real-time stage changes. Every move is persisted to PostgreSQL instantly.",
    tags: ["Real-time", "Database-backed"],
  },
  {
    icon: Brain,
    title: "AI Resume Parsing",
    desc: "Extract skills, experience, education, and contact details from PDF/DOCX resumes. Works without an OpenAI key using rule-based fallbacks.",
    tags: ["Fallback included", "GPT-enhanced"],
  },
  {
    icon: Brain,
    title: "AI Candidate Ranking",
    desc: "Score and rank applicants against job descriptions automatically. Configurable scoring weights per role.",
    tags: ["Configurable", "Explainable"],
  },
  {
    icon: CalendarDays,
    title: "Interview Scheduling",
    desc: "FullCalendar integration with availability slots, interviewer assignment, and automated reminder emails.",
    tags: ["Google/Outlook ready", "Reminders"],
  },
  {
    icon: Mail,
    title: "Email Sequences",
    desc: "Automated drip campaigns, offer letters, and rejection emails with variable substitution and templates.",
    tags: ["Templates", "Variables"],
  },
  {
    icon: Globe,
    title: "Careers Portal",
    desc: "Branded public job board with custom application forms, social sharing, and SEO-optimized job listings.",
    tags: ["SEO-ready", "Social share"],
  },
  {
    icon: MousePointerClick,
    title: "Chrome Extension",
    desc: "Import LinkedIn profiles directly into your candidate database with one click. Extracts name, title, company, and profile URL.",
    tags: ["LinkedIn", "One-click"],
  },
  {
    icon: BarChart3,
    title: "Recruitment Analytics",
    desc: "Pipeline velocity, time-to-hire, source quality, and offer acceptance rates with PDF and Excel export.",
    tags: ["Exportable", "Real-time"],
  },
  {
    icon: Search,
    title: "Smart Search & Filter",
    desc: "Full-text search across candidates, jobs, and applications. Filter by skills, experience, stage, source, and date range.",
    tags: ["Full-text", "Advanced filters"],
  },
  {
    icon: FileText,
    title: "Offer Letter Builder",
    desc: "Generate branded offer letters with dynamic fields, e-signature stubs, and DocuSign SDK integration path.",
    tags: ["Dynamic fields", "E-sign ready"],
  },
  {
    icon: MessageSquare,
    title: "Inbox & Messages",
    desc: "Unified inbox for candidate communications. Threaded conversations, read receipts, and bulk messaging.",
    tags: ["Threaded", "Bulk send"],
  },
  {
    icon: Award,
    title: "Skill Assessments",
    desc: "Create custom assessments, assign to candidates, and auto-score responses. Integration stubs for HackerRank and Codility.",
    tags: ["Auto-scored", "Custom"],
  },
];

/* =============================================
   HRMS FEATURES
   ============================================= */
const hrmsFeatures = [
  {
    icon: Users,
    title: "Employee Directory",
    desc: "Complete employee profiles with org chart visualization, department management, and advanced search.",
    tags: ["Org chart", "Search"],
  },
  {
    icon: Clock,
    title: "Attendance & Timesheets",
    desc: "Daily check-in/out with geolocation stubs, shift management, weekly timesheet submission, and approval workflows.",
    tags: ["Shift management", "Approvals"],
  },
  {
    icon: CalendarDays,
    title: "Leave Management",
    desc: "Leave types, balance tracking, multi-level approvals, calendar view, and annual carry-forward rules.",
    tags: ["Multi-level", "Carry-forward"],
  },
  {
    icon: DollarSign,
    title: "Payroll & Tax",
    desc: "CTC breakdown, salary structures, payslip generation, and tax declarations (80C, HRA, LTA, TDS).",
    tags: ["Payslips", "Tax declarations"],
  },
  {
    icon: Star,
    title: "Performance Reviews",
    desc: "Scheduled reviews, 360-degree feedback, goal tracking, rating calibration, and anonymous feedback collection.",
    tags: ["360 feedback", "Calibration"],
  },
  {
    icon: ClipboardCheck,
    title: "Onboarding & Offboarding",
    desc: "Checklists, task tracking, buddy assignment, orientation scheduling, and exit interview workflows.",
    tags: ["Checklists", "Exit interviews"],
  },
  {
    icon: GraduationCap,
    title: "Training Programs",
    desc: "Training catalogue, enrollments, attendance tracking, completion certificates, and post-training feedback.",
    tags: ["Certificates", "Feedback"],
  },
  {
    icon: Receipt,
    title: "Expenses & Benefits",
    desc: "Expense claims with receipt upload, multi-level approval workflows, benefit plans, and compensation reviews.",
    tags: ["Receipt upload", "Workflows"],
  },
  {
    icon: Laptop,
    title: "Asset Management",
    desc: "Track company assets assigned to employees. Assignment history, condition logs, and return reminders.",
    tags: ["Assignment log", "Reminders"],
  },
  {
    icon: Shield,
    title: "Document Vault",
    desc: "Secure document storage for employee records, contracts, and compliance documents with access control.",
    tags: ["Access control", "Compliance"],
  },
  {
    icon: Smartphone,
    title: "Mobile-First UI",
    desc: "Every HRMS module is fully responsive. Supervisors can approve requests from any device without an app install.",
    tags: ["Responsive", "No install"],
  },
  {
    icon: TrendingUp,
    title: "HR Analytics Dashboard",
    desc: "Headcount trends, attrition rates, leave utilization, payroll summaries, and training completion metrics.",
    tags: ["Trends", "Exportable"],
  },
];

/* =============================================
   SHARED / INFRASTRUCTURE FEATURES
   ============================================= */
const sharedFeatures = [
  {
    icon: Lock,
    title: "Multi-Tenant Architecture",
    desc: "Each company gets isolated data, users, roles, and settings. One deployment serves unlimited organizations.",
  },
  {
    icon: Shield,
    title: "RBAC & Permissions",
    desc: "5 role levels with 30+ granular permissions enforced across 44+ API routes via middleware guards.",
  },
  {
    icon: Zap,
    title: "API-First Design",
    desc: "200+ REST endpoints with OpenAPI-compatible patterns. Webhooks with HMAC signatures for secure integrations.",
  },
  {
    icon: Globe,
    title: "10-Language i18n",
    desc: "Full internationalization for English, Spanish, French, German, Arabic, Hindi, Chinese, Japanese, Russian, and Portuguese.",
  },
];

export default function FeaturesPage() {
  const { t } = useLandingLocale();
  const [activeTab, setActiveTab] = useState<"ats" | "hrms">("ats");
  const features = activeTab === "ats" ? atsFeatures : hrmsFeatures;

  return (
    <main className="relative">
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[55vh] flex items-center justify-center overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-brand-600/10 blur-[120px]" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <Sparkles className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              Feature Deep Dive
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-white">Every Feature,</span>
            <br />
            <span className="gradient-text">Documented & Real.</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-2xl mx-auto text-base sm:text-lg md:text-xl text-white/50 leading-relaxed"
          >
            No placeholder text. Every feature listed below is implemented,
            database-backed, and accessible in the live demo. Toggle between ATS
            and HRMS to explore.
          </motion.p>
        </div>
      </section>

      {/* Tabs + Feature Grid */}
      <section className="py-16 relative overflow-hidden">
        <div className="section-divider" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
          {/* Tabs */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="flex justify-center mb-14 px-2"
          >
            <div className="inline-flex flex-wrap justify-center p-1 rounded-xl glass-strong gap-1">
              <button
                onClick={() => setActiveTab("ats")}
                className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 whitespace-nowrap ${
                  activeTab === "ats"
                    ? "bg-brand-500 text-white shadow-glow"
                    : "text-white/50 hover:text-white/80"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 hidden sm:block flex-shrink-0" />
                  <span className="hidden sm:inline">Applicant Tracking System</span>
                  <span className="sm:hidden">ATS</span>
                </span>
              </button>
              <button
                onClick={() => setActiveTab("hrms")}
                className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 whitespace-nowrap ${
                  activeTab === "hrms"
                    ? "bg-brand-500 text-white shadow-glow"
                    : "text-white/50 hover:text-white/80"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 hidden sm:block flex-shrink-0" />
                  <span className="hidden sm:inline">HR Management System</span>
                  <span className="sm:hidden">HRMS</span>
                </span>
              </button>
            </div>
          </motion.div>

          {/* Feature Grid */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              variants={stagger}
              initial="hidden"
              animate="visible"
              exit={{ opacity: 0, y: 10 }}
              className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
            >
              {features.map((f, i) => {
                const Icon = f.icon;
                return (
                  <motion.div
                    key={f.title}
                    variants={fadeUp}
                    custom={i}
                    className="glass-card bento-glow rounded-2xl p-6 group"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-500/20 to-accent-cyan/10 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-brand-300" />
                      </div>
                      <div className="flex gap-1.5">
                        {f.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-1.5 py-0.5 rounded text-[10px] glass text-white/60"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-white mb-2">
                      {f.title}
                    </h3>
                    <p className="text-xs text-white/60 leading-relaxed">
                      {f.desc}
                    </p>
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Shared Infrastructure */}
      <section className="py-20 relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
              <Zap className="w-3.5 h-3.5 text-accent-amber" />
              <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
                Shared Infrastructure
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
              What Powers <span className="gradient-text-warm">Both Apps</span>
            </h2>
            <p className="max-w-xl mx-auto text-base sm:text-lg text-white/60 px-2">
              Common architecture that makes the suite secure, scalable, and
              deployment-ready.
            </p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {sharedFeatures.map((f, i) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.title}
                  variants={fadeUp}
                  custom={i}
                  className="glass-card bento-glow rounded-2xl p-6"
                >
                  <div className="w-11 h-11 rounded-xl bg-brand-500/15 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-brand-300" />
                  </div>
                  <h3 className="text-sm font-bold text-white mb-2">
                    {f.title}
                  </h3>
                  <p className="text-xs text-white/60 leading-relaxed">
                    {f.desc}
                  </p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Feature checklist */}
      <section className="py-20 relative">
        <div className="section-divider" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-16">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-5">
              The Complete <span className="gradient-text">Checklist</span>
            </h2>
            <p className="max-w-xl mx-auto text-base text-white/60">
              A transparent list of what is implemented versus what is planned.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                title: "ATS Modules",
                items: [
                  { label: "Candidate CRUD & Profiles", status: "live" },
                  { label: "Kanban Pipeline", status: "live" },
                  { label: "AI Resume Parsing", status: "live" },
                  { label: "AI Ranking & Screening", status: "live" },
                  { label: "Interview Scheduling", status: "live" },
                  { label: "Email Sequences", status: "live" },
                  { label: "Careers Public Portal", status: "live" },
                  { label: "Chrome Extension", status: "live" },
                  { label: "Analytics & Reports", status: "live" },
                  { label: "WhatsApp Messaging", status: "live" },
                  { label: "Background Check Stub", status: "ready" },
                  { label: "Job Board Auto-Posting", status: "planned" },
                ],
              },
              {
                title: "HRMS Modules",
                items: [
                  { label: "Employee Directory", status: "live" },
                  { label: "Org Chart", status: "live" },
                  { label: "Attendance & Timesheets", status: "live" },
                  { label: "Leave Management", status: "live" },
                  { label: "Payroll & Tax", status: "live" },
                  { label: "Performance Reviews", status: "live" },
                  { label: "Onboarding / Offboarding", status: "live" },
                  { label: "Training Programs", status: "live" },
                  { label: "Expenses & Benefits", status: "live" },
                  { label: "Asset Management", status: "live" },
                  { label: "Help Desk", status: "ready" },
                  { label: "Surveys & Polls", status: "planned" },
                ],
              },
            ].map((group) => (
              <motion.div
                key={group.title}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="glass-card rounded-2xl p-6 md:p-8"
              >
                <h3 className="text-lg font-bold text-white mb-6">
                  {group.title}
                </h3>
                <ul className="space-y-3.5">
                  {group.items.map((item) => (
                    <li
                      key={item.label}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="flex items-center gap-2.5 text-white/60">
                        <Check className="w-4 h-4 text-accent-emerald flex-shrink-0" />
                        {item.label}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          item.status === "live"
                            ? "bg-accent-emerald/15 text-accent-emerald"
                            : item.status === "ready"
                            ? "bg-accent-cyan/15 text-accent-cyan"
                            : "bg-white/10 text-white/60"
                        }`}
                      >
                        {item.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
