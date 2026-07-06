'use client';

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Briefcase, Brain, CalendarDays, Globe, MousePointerClick, Mail,
  Users, Clock, DollarSign, Star, ClipboardCheck, GraduationCap,
  ArrowUpRight, FolderKanban,
} from 'lucide-react';
import { fadeUp } from '@/lib/landing-animations';

const atsItems = [
  { icon: FolderKanban, text: 'Kanban drag-and-drop pipeline' },
  { icon: Brain, text: 'AI resume parsing & candidate ranking' },
  { icon: CalendarDays, text: 'Interview scheduling & scoring' },
  { icon: Mail, text: 'Email sequences & templates' },
  { icon: Globe, text: '10-language i18n support' },
  { icon: MousePointerClick, text: 'Chrome extension for LinkedIn' },
];

const hrmsItems = [
  { icon: Users, text: 'Employee directory & org chart' },
  { icon: Clock, text: 'Attendance, shifts & timesheets' },
  { icon: DollarSign, text: 'Payroll with CTC & tax declarations' },
  { icon: Star, text: 'Performance reviews & 360 feedback' },
  { icon: ClipboardCheck, text: 'Onboarding & offboarding checklists' },
  { icon: GraduationCap, text: 'Training programs & certificates' },
];

export default function HeroPanels() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) / (rect.width / 2);
    const dy = (e.clientY - cy) / (rect.height / 2);
    setTilt({ x: dy * 4, y: -dx * 4 });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      custom={4}
      className="relative"
      style={{ perspective: 1200 }}
    >
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="transition-transform duration-200 ease-out"
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        }}
      >
        {/* Ambient glow behind panel */}
        <div className="absolute -inset-4 bg-gradient-to-br from-brand-500/10 via-transparent to-accent-cyan/10 blur-2xl opacity-60 pointer-events-none" />

        <div className="relative glass-card rounded-2xl p-[1px] overflow-hidden group">
          {/* Animated border shimmer */}
          <div className="absolute inset-0 bg-gradient-to-r from-brand-500/0 via-brand-500/20 to-brand-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

          <div className="relative bg-surface-50/95 rounded-[15px] overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
              </div>
              <div className="flex-1 mx-2 sm:mx-4 md:mx-8 min-w-0">
                <div className="max-w-sm mx-auto h-6 rounded-md bg-white/5 flex items-center justify-center px-2 border border-white/[0.04]">
                  <span className="text-[10px] sm:text-[11px] text-white/40 font-mono truncate">devlumiq-ats-suite.vercel.app/dashboard</span>
                </div>
              </div>
            </div>

            <div className="p-3 sm:p-5 md:p-7 grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-5 min-h-[280px] sm:min-h-[320px]">
              <div className="glass rounded-xl p-4 space-y-3.5 hover:bg-white/[0.04] transition-colors">
                <div className="flex items-center gap-2.5 mb-1">
                  <div className="w-7 h-7 rounded-lg bg-brand-500/15 flex items-center justify-center ring-1 ring-brand-500/20">
                    <Briefcase className="w-3.5 h-3.5 text-brand-400" />
                  </div>
                  <h3 className="text-xs font-bold text-white tracking-wide">Applicant Tracking</h3>
                </div>
                {atsItems.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div key={idx} className="flex items-center gap-2.5 group/item">
                      <div className="w-5 h-5 rounded-md bg-brand-500/10 flex items-center justify-center flex-shrink-0 group-hover/item:bg-brand-500/20 transition-colors">
                        <Icon className="w-3 h-3 text-brand-400" />
                      </div>
                      <span className="text-[11px] text-white/60 group-hover/item:text-white/80 transition-colors">{item.text}</span>
                    </div>
                  );
                })}
                <a
                  href={process.env.NEXT_PUBLIC_ATS_URL ?? 'https://devlumiq-ats-suite.vercel.app'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-400 hover:text-brand-300 mt-1 transition-colors group/link"
                >
                  View ATS Demo <ArrowUpRight className="w-3 h-3 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                </a>
              </div>

              <div className="glass rounded-xl p-4 space-y-3.5 hover:bg-white/[0.04] transition-colors">
                <div className="flex items-center gap-2.5 mb-1">
                  <div className="w-7 h-7 rounded-lg bg-accent-cyan/15 flex items-center justify-center ring-1 ring-accent-cyan/20">
                    <Users className="w-3.5 h-3.5 text-accent-cyan" />
                  </div>
                  <h3 className="text-xs font-bold text-white tracking-wide">HR Management</h3>
                </div>
                {hrmsItems.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div key={idx} className="flex items-center gap-2.5 group/item">
                      <div className="w-5 h-5 rounded-md bg-accent-cyan/10 flex items-center justify-center flex-shrink-0 group-hover/item:bg-accent-cyan/20 transition-colors">
                        <Icon className="w-3 h-3 text-accent-cyan" />
                      </div>
                      <span className="text-[11px] text-white/60 group-hover/item:text-white/80 transition-colors">{item.text}</span>
                    </div>
                  );
                })}
                <a
                  href={process.env.NEXT_PUBLIC_HRMS_URL ?? 'https://devlumiq-hrms-suite.vercel.app'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent-cyan hover:text-accent-teal mt-1 transition-colors group/link"
                >
                  View HRMS Demo <ArrowUpRight className="w-3 h-3 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
