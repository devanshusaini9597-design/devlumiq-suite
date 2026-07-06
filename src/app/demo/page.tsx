'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { 
  Play, Briefcase, Users, Shield, UserCircle, 
  ArrowRight, Clock, CheckCircle, Sparkles,
  Building2, Zap, Globe, Lock
} from 'lucide-react';

const DEMO_ROLES = [
  {
    id: 'admin',
    name: 'Admin',
    icon: Shield,
    color: 'from-purple-500 to-indigo-600',
    borderColor: 'border-purple-500/30',
    description: 'Full access to both ATS and HRMS. Manage settings, users, and billing.',
    features: ['Manage all jobs & candidates', 'Full employee management', 'Billing & settings', 'User administration'],
    apps: ['ATS', 'HRMS'],
  },
  {
    id: 'recruiter',
    name: 'Recruiter',
    icon: Briefcase,
    color: 'from-teal-500 to-cyan-600',
    borderColor: 'border-teal-500/30',
    description: 'Post jobs, review candidates, schedule interviews, and make hiring decisions.',
    features: ['Create & manage jobs', 'Review applications', 'Schedule interviews', 'Send offer letters'],
    apps: ['ATS'],
  },
  {
    id: 'hr_manager',
    name: 'HR Manager',
    icon: Users,
    color: 'from-blue-500 to-indigo-600',
    borderColor: 'border-blue-500/30',
    description: 'Manage employees, run payroll, approve leave requests, and handle HR operations.',
    features: ['Employee onboarding', 'Payroll processing', 'Leave management', 'Performance reviews'],
    apps: ['HRMS'],
  },
  {
    id: 'employee',
    name: 'Employee',
    icon: UserCircle,
    color: 'from-green-500 to-emerald-600',
    borderColor: 'border-green-500/30',
    description: 'Access self-service portal for leave requests, payslips, and profile updates.',
    features: ['View payslips', 'Apply for leave', 'Update profile', 'View announcements'],
    apps: ['HRMS'],
  },
];

export default function DemoPage() {
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleDemo = async (roleId: string, app: 'ats' | 'hrms') => {
    setLoading(true);
    setSelectedRole(roleId);

    try {
      if (app === 'ats') {
        const atsUrl = process.env.NEXT_PUBLIC_ATS_URL || 'https://devlumiq-ats-suite.vercel.app';
        const response = await fetch(`${atsUrl}/api/auth/demo`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: roleId }),
          credentials: 'include',
        });

        if (response.ok) {
          window.location.href = `${atsUrl}/dashboard`;
        } else {
          window.location.href = `${atsUrl}/login?demo=${roleId}`;
        }
      } else {
        const hrmsUrl = process.env.NEXT_PUBLIC_HRMS_URL || 'https://devlumiq-hrms-suite.vercel.app';
        window.location.href = `${hrmsUrl}/login?demo=${roleId}`;
      }
    } catch (error) {
      console.error('Demo error:', error);
      const fallbackUrl = app === 'ats' 
        ? (process.env.NEXT_PUBLIC_ATS_URL || 'https://devlumiq-ats-suite.vercel.app')
        : (process.env.NEXT_PUBLIC_HRMS_URL || 'https://devlumiq-hrms-suite.vercel.app');
      window.location.href = `${fallbackUrl}/login?demo=${roleId}`;
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      {/* Background */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" />
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-brand-500/10 rounded-full blur-[150px]" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[150px]" />
      </div>

      {/* Header */}
      <header className="relative z-10 px-4 py-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-accent-cyan flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg">DevLumiq</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm text-white/60 hover:text-white transition-colors">
              Sign in
            </Link>
            <Link 
              href="/register" 
              className="px-4 py-2 text-sm font-medium bg-brand-500 hover:bg-brand-600 rounded-lg transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 px-4 pt-16 pb-12">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-6"
          >
            <Play className="w-4 h-4 text-brand-400" />
            <span className="text-sm font-medium text-white/70">Interactive Demo</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl lg:text-6xl font-black mb-6"
          >
            Try DevLumiq{' '}
            <span className="bg-gradient-to-r from-brand-400 to-cyan-400 bg-clip-text text-transparent">
              Instantly
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg text-white/60 max-w-2xl mx-auto mb-8"
          >
            No signup required. Choose a role below and explore the full platform with realistic sample data. 
            Your demo session lasts 2 hours.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-wrap items-center justify-center gap-6 text-sm text-white/50"
          >
            <span className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-400" />
              No credit card
            </span>
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-400" />
              2-hour session
            </span>
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              All features unlocked
            </span>
          </motion.div>
        </div>
      </section>

      {/* Role Selection */}
      <section className="relative z-10 px-4 py-12">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-xl font-semibold text-center text-white/80 mb-8">
            Choose Your Role
          </h2>

          <div className="grid md:grid-cols-2 gap-6">
            {DEMO_ROLES.map((role, index) => {
              const Icon = role.icon;
              const isSelected = selectedRole === role.id;

              return (
                <motion.div
                  key={role.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * index }}
                  className={`relative p-6 rounded-2xl border ${role.borderColor} bg-white/[0.02] hover:bg-white/[0.05] transition-all group`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${role.color} flex items-center justify-center shadow-lg`}>
                      <Icon className="w-7 h-7 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-lg font-bold text-white">{role.name}</h3>
                        <div className="flex gap-1">
                          {role.apps.map(app => (
                            <span 
                              key={app} 
                              className={`px-2 py-0.5 text-[10px] font-medium rounded ${
                                app === 'ATS' ? 'bg-teal-500/20 text-teal-300' : 'bg-blue-500/20 text-blue-300'
                              }`}
                            >
                              {app}
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-white/50 mb-4">{role.description}</p>
                      <ul className="grid grid-cols-2 gap-2 mb-5">
                        {role.features.map((feature, i) => (
                          <li key={i} className="flex items-center gap-2 text-xs text-white/40">
                            <CheckCircle className="w-3 h-3 text-green-400" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      <div className="flex gap-3">
                        {role.apps.includes('ATS') && (
                          <button
                            onClick={() => handleDemo(role.id, 'ats')}
                            disabled={loading}
                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-600 text-white text-sm font-medium hover:from-teal-600 hover:to-cyan-700 transition-all disabled:opacity-50"
                          >
                            {isSelected && loading ? (
                              <span className="animate-spin">⏳</span>
                            ) : (
                              <>
                                <Briefcase className="w-4 h-4" />
                                Try ATS
                                <ArrowRight className="w-3 h-3" />
                              </>
                            )}
                          </button>
                        )}
                        {role.apps.includes('HRMS') && (
                          <button
                            onClick={() => handleDemo(role.id, 'hrms')}
                            disabled={loading}
                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-sm font-medium hover:from-blue-600 hover:to-indigo-700 transition-all disabled:opacity-50"
                          >
                            {isSelected && loading ? (
                              <span className="animate-spin">⏳</span>
                            ) : (
                              <>
                                <Building2 className="w-4 h-4" />
                                Try HRMS
                                <ArrowRight className="w-3 h-3" />
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Enterprise Features Preview */}
      <section className="relative z-10 px-4 py-16">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold text-white mb-3">Enterprise-Grade Features</h2>
            <p className="text-white/50">Everything you need to run HR at scale</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Lock, label: 'SSO / SAML', desc: 'Enterprise identity federation' },
              { icon: Globe, label: 'Data Residency', desc: 'GDPR, HIPAA compliance' },
              { icon: Shield, label: 'Audit Logs', desc: 'Compliance-grade trails' },
              { icon: Zap, label: '20+ Integrations', desc: 'LinkedIn, Slack, and more' },
            ].map((feature, i) => (
              <motion.div
                key={feature.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + i * 0.1 }}
                className="p-5 rounded-xl bg-white/[0.03] border border-white/10 text-center"
              >
                <feature.icon className="w-8 h-8 text-brand-400 mx-auto mb-3" />
                <h3 className="font-semibold text-white mb-1">{feature.label}</h3>
                <p className="text-xs text-white/40">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 px-4 py-16">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-white mb-4">Ready to get started?</h2>
          <p className="text-white/50 mb-8">
            Create your free account and start hiring smarter today.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-brand-500 to-cyan-500 text-white font-semibold hover:from-brand-600 hover:to-cyan-600 transition-all"
            >
              Start Free Trial
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 px-8 py-3 rounded-xl border border-white/20 text-white/80 font-medium hover:bg-white/5 transition-all"
            >
              View Pricing
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 px-4 py-8 border-t border-white/10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-white/40">
          <p>© 2024 DevLumiq. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-white/60">Privacy</Link>
            <Link href="/terms" className="hover:text-white/60">Terms</Link>
            <Link href="/contact" className="hover:text-white/60">Contact</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
