'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar, Clock, User, Video, MapPin,
  RefreshCw, CheckCircle2, AlertCircle, Star, ArrowRight,
  Sparkles
} from 'lucide-react';
import Link from 'next/link';
import EnterpriseHiringPanels, { type EnterpriseSummary } from '@/components/dashboard/EnterpriseHiringPanels';

interface InterviewItem {
  id: string;
  candidate: string;
  position: string;
  time: string;
  type: string;
  interviewer: string;
}

interface CallbackItem {
  id: string;
  candidateName: string;
  candidatePosition: string;
  callBackDate: string;
  daysRemaining: number;
  priority: 'urgent' | 'high' | 'medium';
}

type SummaryData = EnterpriseSummary & {
  upcomingInterviews?: InterviewItem[];
  callbacks?: CallbackItem[];
};

const PRIORITY_META: Record<string, { badge: string; dot: string; bg: string }> = {
  urgent: { badge: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500', bg: 'bg-red-50/60' },
  high:   { badge: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500', bg: 'bg-amber-50/60' },
  medium: { badge: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500', bg: 'bg-sky-50/60' },
};

const TYPE_META: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  Technical:  { icon: Star,        color: 'text-violet-600', bg: 'bg-violet-100' },
  Behavioral: { icon: User,        color: 'text-sky-600',    bg: 'bg-sky-100' },
  'HR Screen':{ icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-100' },
};

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };
const fadeUp = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] } } };

export default function InterviewerDashboard() {
  const [data, setData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/dashboard/summary', { credentials: 'include', cache: 'no-store' });
      if (res.ok) {
        const d = await res.json();
        setData(d);
        setLastRefreshed(new Date());
        setRefreshKey((k) => k + 1);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(() => load(true), 15000);
    return () => clearInterval(id);
  }, [load]);

  const interviews = data?.upcomingInterviews ?? [];
  const callbacks = data?.callbacks ?? [];

  const statCards = [
    { label: 'Upcoming Interviews', value: interviews.length, icon: Calendar, accent: 'sky', sub: 'Next 7 days' },
    { label: 'This Week', value: data?.interviewsThisWeek ?? interviews.length, icon: Video, accent: 'brand', sub: 'Scheduled interviews' },
    { label: 'Pending Follow-ups', value: callbacks.length, icon: Clock, accent: 'amber', sub: 'Need action' },
    { label: 'Assessments', value: data?.assessmentsPending ?? 0, icon: Star, accent: 'violet', sub: 'Awaiting review' },
  ];

  const accentGrad: Record<string, string> = {
    sky: 'from-sky-500 to-blue-600',
    amber: 'from-amber-500 to-orange-600',
    brand: 'from-brand-500 to-teal-600',
    violet: 'from-violet-500 to-purple-600',
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-5 sm:space-y-7 w-full min-w-0 max-w-full overflow-x-hidden">
      <motion.div variants={fadeUp} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-50 via-white to-brand-50/30 border border-stone-200/80 p-6 sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-sky-200/30 via-transparent to-transparent" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-sky-300/20 rounded-full blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-medium text-stone-500 uppercase tracking-widest">Live · Auto-refresh 15s</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-stone-900 tracking-tight">Interviewer Hub</h1>
            <p className="text-sm text-stone-500 mt-1.5 truncate">Your schedule & pipeline · <span className="text-stone-700 font-medium">{lastRefreshed.toLocaleTimeString()}</span></p>
          </div>
          <button onClick={() => load()} disabled={loading} className="p-2.5 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 transition-all text-stone-500 disabled:opacity-40 shadow-sm self-end sm:self-auto flex-shrink-0">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 min-w-0">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.label} variants={fadeUp}
              className="group relative rounded-2xl bg-white border border-stone-200/80 p-5 hover:border-stone-300 transition-all duration-300 shadow-sm hover:shadow-md min-w-0">
              <div className={`absolute -top-6 -right-6 w-24 h-24 rounded-full bg-gradient-to-br ${accentGrad[card.accent]} opacity-10 blur-2xl group-hover:opacity-20 transition-opacity pointer-events-none`} />
              <div className="relative min-w-0">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${accentGrad[card.accent]} flex items-center justify-center shadow-md mb-4`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <p className="text-3xl font-bold text-stone-900 tracking-tight break-all">{card.value}</p>
                <p className="text-sm font-medium text-stone-600 mt-0.5 break-words">{card.label}</p>
                <p className="text-xs text-stone-400 mt-1 break-words">{card.sub}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      <motion.div variants={fadeUp} className="min-w-0">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-brand-600" />
          <h2 className="text-sm font-bold text-stone-800 uppercase tracking-wider">Hiring Intelligence</h2>
        </div>
        <EnterpriseHiringPanels data={data} refreshKey={refreshKey} />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
        <motion.div variants={fadeUp} className="rounded-2xl bg-white border border-stone-200/80 shadow-sm p-6 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between mb-6 gap-2 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-sky-100 flex items-center justify-center flex-shrink-0">
                <Calendar className="w-4 h-4 text-sky-600" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-stone-900 break-words">Upcoming Interviews</h2>
                <p className="text-xs text-stone-500 break-words">{interviews.length} scheduled</p>
              </div>
            </div>
            <Link href="/dashboard/calendar" className="flex items-center gap-1 text-xs font-semibold text-brand-600 flex-shrink-0">
              Calendar <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {interviews.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-stone-500 font-medium">No upcoming interviews</p>
            </div>
          ) : (
            <div className="space-y-2">
              {interviews.map((inv) => {
                const typeMeta = TYPE_META[inv.type] ?? { icon: Video, color: 'text-brand-600', bg: 'bg-brand-100' };
                const TypeIcon = typeMeta.icon;
                return (
                  <div key={inv.id} className="flex items-center gap-3 p-3 rounded-xl border border-stone-100 hover:bg-stone-50 transition-colors min-w-0">
                    <div className={`w-9 h-9 rounded-lg ${typeMeta.bg} flex items-center justify-center flex-shrink-0`}>
                      <TypeIcon className={`w-4 h-4 ${typeMeta.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-stone-900 break-words">{inv.candidate}</p>
                      <p className="text-xs text-stone-500 break-words">{inv.position} · {inv.type}</p>
                    </div>
                    <div className="text-right flex-shrink-0 max-w-[36%] min-w-0">
                      <p className="text-sm font-bold text-stone-900">{inv.time}</p>
                      <p className="text-xs text-stone-500 break-words">{inv.interviewer}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

        <motion.div variants={fadeUp} className="rounded-2xl bg-white border border-stone-200/80 shadow-sm p-6 min-w-0 overflow-hidden">
          <div className="flex items-center gap-3 mb-6 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
              <AlertCircle className="w-4 h-4 text-amber-600" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-stone-900 break-words">Pending Follow-ups</h2>
              <p className="text-xs text-stone-500 break-words">{callbacks.length} reminders</p>
            </div>
          </div>
          {callbacks.length === 0 ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="w-8 h-8 text-stone-300 mx-auto mb-2" />
              <p className="text-sm text-stone-500 font-medium">All caught up</p>
            </div>
          ) : (
            <div className="space-y-2">
              {callbacks.map((cb) => {
                const meta = PRIORITY_META[cb.priority];
                return (
                  <div key={cb.id} className={`flex items-start gap-3 p-3 rounded-xl border transition-all hover:shadow-sm min-w-0 ${meta.bg} ${meta.badge.split(' ')[2]}`}>
                    <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${meta.dot}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-stone-900 break-words">{cb.candidateName}</p>
                      <p className="text-xs text-stone-500 break-words">{cb.candidatePosition}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="flex items-center gap-1 text-xs text-stone-500">
                          <MapPin className="w-3 h-3" />{cb.callBackDate}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.badge}`}>
                          {cb.daysRemaining <= 0 ? 'Overdue' : `${cb.daysRemaining}d left`}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>

      <motion.div variants={fadeUp} className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-sky-50 via-white to-brand-50/30 border border-stone-200/80 p-6">
        <div className="relative">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-sky-500" />
            <p className="text-sm font-bold text-stone-800">Quick Access</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard/candidates" className="flex items-center gap-2 px-4 py-2.5 bg-white rounded-xl text-sm font-semibold text-stone-700 hover:bg-stone-50 transition-colors border border-stone-200 shadow-sm">
              <User className="w-4 h-4 text-sky-500" />Candidates
            </Link>
            <Link href="/dashboard/calendar" className="flex items-center gap-2 px-4 py-2.5 bg-white rounded-xl text-sm font-semibold text-stone-700 hover:bg-stone-50 transition-colors border border-stone-200 shadow-sm">
              <Calendar className="w-4 h-4 text-sky-500" />Full Calendar
            </Link>
            <Link href="/dashboard/premium/scoring" className="flex items-center gap-2 px-4 py-2.5 bg-white rounded-xl text-sm font-semibold text-stone-700 hover:bg-stone-50 transition-colors border border-stone-200 shadow-sm">
              <Star className="w-4 h-4 text-amber-500" />Score Cards
            </Link>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
