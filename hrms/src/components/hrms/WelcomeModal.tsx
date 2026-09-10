'use client';

/**
 * Role-aware welcome modal — fires once per role, per browser.
 * Persistence key: `workflow-hrms-welcome-seen-${role}`.
 */

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sparkles, Users, Briefcase, Wallet, Award, Target, Clock,
  CheckCircle2, ArrowRight, Command, type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import type { HrmsRole } from '@/lib/hrms-db';

interface QuickAction { label: string; href: string; icon: LucideIcon; description: string }
interface RoleContent {
  title: string;
  subtitle: string;
  highlights: string[];
  actions: QuickAction[];
}

const CONTENT: Record<HrmsRole, RoleContent> = {
  SUPER_ADMIN: {
    title: 'Welcome, Super Admin',
    subtitle: 'You have full access across every HRMS module.',
    highlights: [
      'Manage roles, permissions and audit logs',
      'Spin up requisitions, approve payroll runs, configure workflows',
      'Bird\u2019s-eye analytics across the entire workforce',
    ],
    actions: [
      { label: 'Open dashboard', href: '/hrms/dashboard', icon: Sparkles, description: 'Live workforce snapshot' },
      { label: 'Audit logs',     href: '/hrms/audit-logs', icon: Clock,    description: 'Trace every change' },
      { label: 'Settings',       href: '/hrms/settings/company', icon: Users, description: 'Configure the org' },
    ],
  },
  OWNER: {
    title: 'Welcome, Owner',
    subtitle: 'You are the founding owner of this company workspace.',
    highlights: [
      'Full HR access plus billing authority for this company',
      'Invite HR Admins from Suite portal \u2014 ownership stays with you',
      'Transfer ownership only from Suite portal \u2192 Team',
    ],
    actions: [
      { label: 'Open dashboard', href: '/hrms/dashboard', icon: Sparkles, description: 'Live workforce snapshot' },
      { label: 'All employees',  href: '/hrms/employees', icon: Users, description: 'Directory + CRUD' },
      { label: 'Company settings', href: '/hrms/settings/company', icon: Briefcase, description: 'Org configuration' },
    ],
  },
  HR_ADMIN: {
    title: 'Welcome to HR command centre',
    subtitle: 'Run people operations end-to-end \u2014 from hire to retire.',
    highlights: [
      'Full employee lifecycle: onboard, manage, offboard',
      'Performance, leave, attendance, training and assets',
      'Recruitment pipeline and reports at your fingertips',
    ],
    actions: [
      { label: 'All employees',    href: '/hrms/employees',                icon: Users,     description: 'Directory + CRUD' },
      { label: 'Recruitment',      href: '/hrms/recruitment',              icon: Briefcase, description: 'Open requisitions' },
      { label: 'Audit logs',       href: '/hrms/audit-logs',               icon: Clock,     description: 'Activity trail' },
    ],
  },
  HR_MANAGER: {
    title: 'Welcome to HR Manager',
    subtitle: 'Drive hiring, performance reviews and employee experience.',
    highlights: [
      'Run requisitions, screen candidates, schedule interviews',
      'Conduct performance reviews and goal cycles',
      'Approve onboarding tasks and training enrollments',
    ],
    actions: [
      { label: 'Recruitment',  href: '/hrms/recruitment',          icon: Briefcase, description: 'Pipeline overview' },
      { label: 'Performance',  href: '/hrms/performance',          icon: Award,     description: 'Reviews + goals' },
      { label: 'Onboarding',   href: '/hrms/onboarding',           icon: Users,     description: 'New joiners' },
    ],
  },
  PAYROLL_ADMIN: {
    title: 'Welcome to Payroll',
    subtitle: 'Run monthly payroll, manage tax and compensation.',
    highlights: [
      'Process payroll runs and approve disbursements',
      'Manage salary structures and tax declarations',
      'Generate payroll reports for finance and audit',
    ],
    actions: [
      { label: 'Payroll runs',     href: '/hrms/payroll',          icon: Wallet,   description: 'All cycles' },
      { label: 'Process payroll',  href: '/hrms/payroll/process',  icon: Sparkles, description: 'Start new run' },
      { label: 'Reports',          href: '/hrms/payroll/reports',  icon: Award,    description: 'Register + YTD' },
    ],
  },
  MANAGER: {
    title: 'Welcome, Manager',
    subtitle: 'Lead your team \u2014 approvals, reviews, and team metrics.',
    highlights: [
      'Approve leave, timesheet and attendance corrections',
      'Track team performance, set goals, give feedback',
      'Conduct interview rounds for hiring requisitions',
    ],
    actions: [
      { label: 'My team',     href: '/hrms/team-dashboard',   icon: Users,    description: 'Team scorecard' },
      { label: 'Approvals',   href: '/hrms/leave',            icon: Clock,    description: 'Pending requests' },
      { label: 'Performance', href: '/hrms/performance',      icon: Award,    description: 'Reviews + goals' },
    ],
  },
  RECRUITER: {
    title: 'Welcome, Recruiter',
    subtitle: 'Own the talent pipeline \u2014 from requisition to offer.',
    highlights: [
      'Manage job requisitions and candidate pipelines',
      'Schedule and track interviews end-to-end',
      'Post internal jobs and review applicants',
    ],
    actions: [
      { label: 'Recruitment',     href: '/hrms/recruitment',              icon: Briefcase, description: 'Pipeline overview' },
      { label: 'Candidates',      href: '/hrms/recruitment/candidates',   icon: Users,     description: 'All applicants' },
      { label: 'Interviews',      href: '/hrms/recruitment/interviews',   icon: Target,    description: 'Scheduled rounds' },
    ],
  },
  EMPLOYEE: {
    title: 'Welcome to your workspace',
    subtitle: 'Your HR self-service hub \u2014 everything you need, in one place.',
    highlights: [
      'Apply for leave, log timesheets and view payslips',
      'Track your goals, training and 360-feedback',
      'Update your profile and access company documents',
    ],
    actions: [
      { label: 'My attendance', href: '/hrms/attendance/my', icon: Clock,  description: 'Daily logs' },
      { label: 'My leaves',     href: '/hrms/leave/my',      icon: Clock,  description: 'Apply + history' },
      { label: 'My payslips',   href: '/hrms/payslips',      icon: Wallet, description: 'Download payslips' },
    ],
  },
};

const STORAGE_PREFIX = 'workflow-hrms-welcome-seen-';

export function WelcomeModal({ role }: { role: HrmsRole | null }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!role || typeof window === 'undefined') return;
    try {
      const seen = localStorage.getItem(`${STORAGE_PREFIX}${role}`);
      if (!seen) {
        // Tiny delay so the modal feels intentional after login
        const t = setTimeout(() => setOpen(true), 600);
        return () => clearTimeout(t);
      }
    } catch {
      /* localStorage unavailable */
    }
  }, [role]);

  function close() {
    setOpen(false);
    if (role) {
      try { localStorage.setItem(`${STORAGE_PREFIX}${role}`, new Date().toISOString()); } catch { /* ignore */ }
    }
  }

  if (!role || !mounted) return null;
  const content = CONTENT[role];
  if (!content) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[95] bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={close}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-stone-200 overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Welcome"
          >
            <div className="bg-gradient-to-br from-brand-500 via-teal-600 to-emerald-600 p-4 sm:p-7 text-white relative overflow-hidden flex-shrink-0">
              <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/10" />
              <div className="absolute -right-12 -bottom-12 w-56 h-56 rounded-full bg-white/5" />
              <div className="relative">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-[11px] font-bold tracking-wider uppercase">
                  <Sparkles className="w-3.5 h-3.5" /> {role.replace('_', ' ')}
                </div>
                <h2 className="mt-2 text-xl sm:text-2xl font-bold">{content.title}</h2>
                <p className="mt-1 text-sm text-white/90 max-w-xl">{content.subtitle}</p>
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 min-h-0">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">What you can do</p>
                <ul className="space-y-1.5">
                  {content.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-stone-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">Quick start</p>
                <div className="grid sm:grid-cols-3 gap-2">
                  {content.actions.map((a) => {
                    const Icon = a.icon;
                    return (
                      <Link
                        key={a.href}
                        href={a.href}
                        onClick={close}
                        className="group rounded-xl border border-stone-200 p-3 hover:border-brand-500/40 hover:shadow-md transition-all"
                      >
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-500 to-teal-600 text-white flex items-center justify-center shadow-sm">
                          <Icon className="w-4 h-4" />
                        </div>
                        <p className="mt-2 text-sm font-semibold text-stone-900">{a.label}</p>
                        <p className="text-[11px] text-stone-500">{a.description}</p>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl bg-stone-50/80 border border-stone-100 p-2.5 flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-stone-900 text-white flex items-center justify-center flex-shrink-0">
                  <Command className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-stone-900">Pro tip: Press <kbd className="px-1.5 py-0.5 rounded bg-white border border-stone-200 text-[11px]">Ctrl/Cmd + K</kbd></p>
                  <p className="text-xs text-stone-500">Jump to any page or action without ever touching the sidebar.</p>
                </div>
              </div>
            </div>

            <div className="px-4 sm:px-6 py-3 border-t border-stone-100 bg-stone-50/40 flex items-center justify-between gap-3 flex-shrink-0">
              <p className="text-[11px] text-stone-500">You won&apos;t see this welcome again on this device.</p>
              <button
                onClick={close}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-700 transition-colors"
              >
                Get started <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
