'use client';

import { publicAppUrl } from '@/lib/product';

export default function DashboardMockup() {
  const host = (publicAppUrl() || 'https://hr.workflow.mk').replace(/^https?:\/\//, '');
  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-[#0f172a]" style={{ aspectRatio: '16/10' }}>
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/10 bg-[#1e293b]">
        <div className="flex gap-1.5">
          <span className="w-3 h-3 rounded-full bg-rose-500/80" />
          <span className="w-3 h-3 rounded-full bg-amber-500/80" />
          <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
        </div>
        <div className="flex-1 mx-8">
          <div className="max-w-sm mx-auto h-6 rounded-md bg-white/5 flex items-center justify-center">
            <span className="text-[10px] text-white/40 font-mono">{host}/hrms/dashboard</span>
          </div>
        </div>
      </div>
      <div className="p-4 grid grid-cols-3 gap-3">
        <div className="col-span-2 space-y-3">
          <div className="h-24 rounded-xl bg-white/[0.04] border border-white/[0.06]" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-20 rounded-xl bg-white/[0.04] border border-white/[0.06]" />
            <div className="h-20 rounded-xl bg-white/[0.04] border border-white/[0.06]" />
          </div>
        </div>
        <div className="space-y-3">
          <div className="h-16 rounded-xl bg-white/[0.04] border border-white/[0.06]" />
          <div className="h-16 rounded-xl bg-white/[0.04] border border-white/[0.06]" />
          <div className="h-16 rounded-xl bg-white/[0.04] border border-white/[0.06]" />
        </div>
      </div>
    </div>
  );
}
