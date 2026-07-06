'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Layers, Briefcase, Users, LogOut, Crown, ChevronRight,
  Shield, BarChart3, Loader2, ExternalLink, Puzzle, Settings, 
  CreditCard, Globe, Key,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

interface SessionUser {
  name: string;
  email: string;
  role: string;
  tenantName: string | null;
}

export default function PortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  const atsUrl = process.env.NEXT_PUBLIC_ATS_URL || 'http://localhost:3001';
  const hrmsUrl = process.env.NEXT_PUBLIC_HRMS_URL || 'http://localhost:3002';

  useEffect(() => {
    fetch('/api/platform/session')
      .then((r) => r.json())
      .then((data) => {
        if (!data.authenticated) {
          router.replace('/login?redirect=/portal');
          return;
        }
        if (data.user.role === 'SUPER_ADMIN') {
          router.replace('/super-admin');
          return;
        }
        setUser({
          name: data.user.name,
          email: data.user.email,
          role: data.user.role,
          tenantName: data.user.tenantName,
        });
      })
      .finally(() => setLoading(false));
  }, [router]);

  const logout = async () => {
    await fetch('/api/platform/logout', { method: 'POST' });
    router.replace('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <Loader2 className="w-8 h-8 text-brand-400 animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  const apps = [
    {
      name: 'Applicant Tracking',
      desc: 'Jobs, candidates, pipeline, hiring',
      href: `${atsUrl}/dashboard`,
      icon: Briefcase,
      gradient: 'from-teal-500 to-cyan-600',
      border: 'border-teal-500/30',
    },
    {
      name: 'Human Resources',
      desc: 'Employees, payroll, leave, attendance',
      href: `${hrmsUrl}/hrms/dashboard`,
      icon: Users,
      gradient: 'from-indigo-500 to-violet-600',
      border: 'border-indigo-500/30',
    },
  ];

  return (
    <main className="relative min-h-screen">
      <Navbar />
      <div className="min-h-screen px-4 pt-24 pb-16">
        <div className="max-w-4xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <div className="flex items-center gap-2 text-brand-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  <Layers className="w-3.5 h-3.5" /> Enterprise Workspace
                </div>
                <h1 className="text-3xl font-black text-white">
                  {user.tenantName || 'Your Workspace'}
                </h1>
                <p className="text-white/50 mt-1 text-sm">
                  Signed in as <span className="text-white/80">{user.email}</span>
                </p>
              </div>
              <button
                onClick={logout}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm text-white/60 hover:text-white border border-white/10 hover:border-white/20 transition-colors"
              >
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            </div>
          </motion.div>

          <div className="grid sm:grid-cols-2 gap-5 mb-10">
            {apps.map((app, i) => (
              <motion.a
                key={app.name}
                href={app.href}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className={`group block p-6 rounded-2xl bg-white/[0.04] border ${app.border} hover:bg-white/[0.07] transition-all`}
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${app.gradient} flex items-center justify-center mb-4 shadow-lg`}>
                  <app.icon className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  {app.name}
                  <ChevronRight className="w-4 h-4 text-white/30 group-hover:translate-x-0.5 transition-transform" />
                </h2>
                <p className="text-sm text-white/45 mt-1">{app.desc}</p>
                <div className="mt-4 flex items-center gap-1.5 text-xs text-brand-400 font-medium">
                  Open application <ExternalLink className="w-3 h-3" />
                </div>
              </motion.a>
            ))}
          </div>

          {/* Enterprise Features */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="mb-10"
          >
            <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-4">
              Enterprise Features
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <a
                href="/portal/integrations"
                className="group p-4 rounded-xl bg-white/[0.03] border border-white/10 hover:bg-white/[0.06] hover:border-purple-500/30 transition-all"
              >
                <Puzzle className="w-8 h-8 text-purple-400 mb-3" />
                <h4 className="font-semibold text-white text-sm">Integrations</h4>
                <p className="text-xs text-white/40 mt-1">LinkedIn, Indeed, Slack & more</p>
              </a>
              <a
                href="/portal/settings/enterprise"
                className="group p-4 rounded-xl bg-white/[0.03] border border-white/10 hover:bg-white/[0.06] hover:border-blue-500/30 transition-all"
              >
                <Shield className="w-8 h-8 text-blue-400 mb-3" />
                <h4 className="font-semibold text-white text-sm">SSO / SAML</h4>
                <p className="text-xs text-white/40 mt-1">Enterprise identity federation</p>
              </a>
              <a
                href="/portal/settings/enterprise"
                className="group p-4 rounded-xl bg-white/[0.03] border border-white/10 hover:bg-white/[0.06] hover:border-green-500/30 transition-all"
              >
                <CreditCard className="w-8 h-8 text-green-400 mb-3" />
                <h4 className="font-semibold text-white text-sm">Unified Billing</h4>
                <p className="text-xs text-white/40 mt-1">One subscription for all</p>
              </a>
              <a
                href="/portal/settings/enterprise"
                className="group p-4 rounded-xl bg-white/[0.03] border border-white/10 hover:bg-white/[0.06] hover:border-amber-500/30 transition-all"
              >
                <Globe className="w-8 h-8 text-amber-400 mb-3" />
                <h4 className="font-semibold text-white text-sm">Data Residency</h4>
                <p className="text-xs text-white/40 mt-1">GDPR, HIPAA compliance</p>
              </a>
              <a
                href="/portal/analytics"
                className="group p-4 rounded-xl bg-white/[0.03] border border-white/10 hover:bg-white/[0.06] hover:border-cyan-500/30 transition-all"
              >
                <BarChart3 className="w-8 h-8 text-cyan-400 mb-3" />
                <h4 className="font-semibold text-white text-sm">Analytics</h4>
                <p className="text-xs text-white/40 mt-1">Audit logs, API usage</p>
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-start gap-4"
          >
            <Shield className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">Unified identity active</p>
              <p className="text-xs text-white/45 mt-1 leading-relaxed">
                Your single login works across ATS and HRMS. When you hire a candidate in ATS, they automatically become an employee in HRMS — no manual linking required.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
      <Footer />
    </main>
  );
}
