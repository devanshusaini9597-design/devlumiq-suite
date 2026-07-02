'use client';

import { Shield, Lock, Clock, Globe2, Check } from 'lucide-react';
import FadeIn from './FadeIn';

const SECURITY_PILLARS = [
  { icon: Shield, title: 'AES-256 Encryption', desc: 'All data encrypted at rest and in transit. TLS 1.3 enforced on every API request.' },
  { icon: Lock, title: 'Role-Based Access', desc: '7 granular permission profiles — employees only ever see what they need, nothing more.' },
  { icon: Clock, title: 'Full Audit Trail', desc: 'Every create, update, and delete is logged with timestamp, user, IP, and before/after values.' },
  { icon: Globe2, title: 'GDPR Compliant', desc: 'Data residency controls, right-to-erasure support, and a DPA available on request.' },
];

export default function Security() {
  return (
    <section id="security" className="py-24 sm:py-32 bg-[#050e1a] relative overflow-hidden">
      <div className="absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full bg-brand-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-20 -left-20 w-[400px] h-[400px] rounded-full bg-violet-700/10 blur-[120px] pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn className="text-center mb-14">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-white/60 text-xs font-bold uppercase tracking-widest mb-4">Security & compliance</span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">Enterprise-grade security</h2>
          <p className="mt-4 text-lg text-white/50 max-w-2xl mx-auto">Your employee data is mission-critical. We built security in from day one — not as an afterthought.</p>
        </FadeIn>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SECURITY_PILLARS.map(({ icon: Icon, title, desc }, i) => (
            <FadeIn key={title} delay={i * 0.08}>
              <div className="p-6 rounded-2xl border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.07] transition-colors h-full">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center mb-5 shadow-lg shadow-brand-900/40">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-white font-bold mb-2">{title}</h3>
                <p className="text-white/45 text-sm leading-relaxed">{desc}</p>
              </div>
            </FadeIn>
          ))}
        </div>
        <FadeIn delay={0.35} className="mt-12 flex flex-wrap justify-center gap-3">
          {['SOC 2 Type II', 'GDPR Ready', 'ISO 27001', 'TLS 1.3 Enforced', '99.9% Uptime SLA'].map(badge => (
            <div key={badge} className="flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-white/5">
              <Check className="w-3.5 h-3.5 text-brand-400 flex-shrink-0" />
              <span className="text-white/50 text-xs font-semibold">{badge}</span>
            </div>
          ))}
        </FadeIn>
      </div>
    </section>
  );
}
