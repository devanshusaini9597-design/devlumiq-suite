'use client';

import { motion } from 'framer-motion';
import { 
  Shield, Lock, Globe, Zap, Key, BarChart3, 
  CheckCircle, ArrowRight, Building2, Users,
  Puzzle, CreditCard, FileText, Server
} from 'lucide-react';
import { fadeUp, stagger } from '@/lib/landing-animations';

const ENTERPRISE_FEATURES = [
  {
    icon: Lock,
    title: 'Enterprise SSO',
    description: 'SAML 2.0 & OpenID Connect federation with Okta, Azure AD, Google Workspace, and more.',
    color: 'from-purple-500 to-indigo-600',
    highlights: ['SAML 2.0', 'OIDC', 'Auto-provisioning'],
  },
  {
    icon: CreditCard,
    title: 'Unified Billing',
    description: 'Single subscription for the entire ATS + HRMS suite. No separate billing hassles.',
    color: 'from-green-500 to-emerald-600',
    highlights: ['Bundle pricing', 'MKD currency', 'Stripe integration'],
  },
  {
    icon: FileText,
    title: 'Audit Logging',
    description: 'Compliance-grade audit trails with 7-year retention. GDPR and SOC 2 ready.',
    color: 'from-blue-500 to-cyan-600',
    highlights: ['Full audit trail', 'Export to CSV/JSON', 'GDPR compliant'],
  },
  {
    icon: Key,
    title: 'API Gateway',
    description: 'Centralized API management with rate limiting, API keys, and comprehensive documentation.',
    color: 'from-amber-500 to-orange-600',
    highlights: ['Rate limiting', 'API keys', 'Full docs'],
  },
  {
    icon: Globe,
    title: 'Data Residency',
    description: 'Choose where your data lives. Multi-region support for EU, US, and Asia Pacific.',
    color: 'from-teal-500 to-cyan-600',
    highlights: ['EU (GDPR)', 'US (HIPAA)', 'APAC'],
  },
  {
    icon: Puzzle,
    title: '20+ Integrations',
    description: 'Plug-and-play integrations with LinkedIn, Slack, Google Calendar, and more.',
    color: 'from-pink-500 to-rose-600',
    highlights: ['LinkedIn', 'Slack', 'Zapier'],
  },
];

const COMPLIANCE_BADGES = [
  { label: 'SOC 2 Ready', icon: Shield },
  { label: 'GDPR Compliant', icon: Lock },
  { label: 'HIPAA Ready', icon: FileText },
  { label: 'SSO Enabled', icon: Key },
];

export default function EnterpriseFeatures() {
  return (
    <section className="py-28 relative overflow-hidden">
      <div className="section-divider" />
      
      {/* Background effects */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-1/4 left-0 w-[500px] h-[500px] bg-brand-500/5 rounded-full blur-[150px]" />
        <div className="absolute bottom-1/4 right-0 w-[400px] h-[400px] bg-purple-500/5 rounded-full blur-[150px]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-20">
        {/* Header */}
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <motion.div
            variants={fadeUp}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 mb-6"
          >
            <Building2 className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-medium text-purple-300">Enterprise Grade</span>
          </motion.div>

          <motion.h2
            variants={fadeUp}
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5"
          >
            Built for{' '}
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Enterprise Scale
            </span>
          </motion.h2>

          <motion.p
            variants={fadeUp}
            className="max-w-2xl mx-auto text-base sm:text-lg text-white/60"
          >
            Security, compliance, and integrations that meet the demands of growing businesses
            and large organizations alike.
          </motion.p>
        </motion.div>

        {/* Compliance Badges */}
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="flex flex-wrap items-center justify-center gap-4 mb-16"
        >
          {COMPLIANCE_BADGES.map((badge, index) => (
            <motion.div
              key={badge.label}
              variants={fadeUp}
              custom={index}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10"
            >
              <badge.icon className="w-4 h-4 text-green-400" />
              <span className="text-sm font-medium text-white/70">{badge.label}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {ENTERPRISE_FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="group relative p-6 rounded-2xl bg-white/[0.02] border border-white/10 hover:border-white/20 hover:bg-white/[0.04] transition-all duration-300"
              >
                {/* Icon */}
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>

                {/* Content */}
                <h3 className="text-lg font-bold text-white mb-2">{feature.title}</h3>
                <p className="text-sm text-white/50 mb-4 leading-relaxed">{feature.description}</p>

                {/* Highlights */}
                <div className="flex flex-wrap gap-2">
                  {feature.highlights.map((highlight) => (
                    <span
                      key={highlight}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/5 text-[11px] font-medium text-white/60"
                    >
                      <CheckCircle className="w-3 h-3 text-green-400" />
                      {highlight}
                    </span>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-16 text-center"
        >
          <a
            href="/portal/integrations"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 transition-all duration-300 hover:scale-105"
          >
            <Puzzle className="w-4 h-4" />
            Explore All Integrations
            <ArrowRight className="w-4 h-4" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
