'use client';

import { motion } from 'framer-motion';

/* ─────────────────────────────────────────────────────────────────────────────
   LoadingSkeleton — HRMS dashboard skeleton.
   Mirrors the real HRMS dashboard layout: stats, departments, events,
   activity feed, and quick actions so the page feels structured while data loads.
───────────────────────────────────────────────────────────────────────────── */

/** Base shimmer block — animated gradient sweep */
export function SkeletonPulse({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`skeleton-shimmer ${className}`} style={style} />;
}

/** Stat card placeholder */
export function StatCardSkeleton() {
  return (
    <div className="relative overflow-hidden rounded-2xl p-4 sm:p-5 bg-white border border-stone-200/60">
      {/* Decorative blob */}
      <div className="absolute -top-6 -right-6 w-28 h-28 rounded-full bg-stone-100 opacity-40 blur-sm" />
      {/* Icon */}
      <SkeletonPulse className="w-10 h-10 rounded-xl mb-3" />
      {/* Value */}
      <SkeletonPulse className="w-20 h-8 rounded-lg mb-2" />
      {/* Label */}
      <SkeletonPulse className="w-28 h-4 rounded-md mb-2" />
      {/* Trend */}
      <SkeletonPulse className="w-16 h-3 rounded-md" />
    </div>
  );
}

/** Metric card skeleton (payroll, attendance, leave summary, etc.) */
export function WidgetCardSkeleton() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-stone-200/60 bg-white p-5">
      <div className="flex items-center justify-between mb-4">
        <SkeletonPulse className="w-10 h-10 rounded-xl" />
        <SkeletonPulse className="w-16 h-6 rounded-full" />
      </div>
      <SkeletonPulse className="w-24 h-8 rounded-lg mb-2" />
      <SkeletonPulse className="w-32 h-4 rounded-md mb-4" />
      <div className="space-y-2">
        <SkeletonPulse className="w-full h-2 rounded-full" />
        <div className="flex justify-between">
          <SkeletonPulse className="w-12 h-3 rounded-md" />
          <SkeletonPulse className="w-16 h-3 rounded-md" />
        </div>
      </div>
    </div>
  );
}

/** Chart area placeholder with animated bars */
export function ChartSkeleton({ height = 'h-56 sm:h-64' }: { height?: string }) {
  return (
    <div className="rounded-2xl border border-stone-200/60 bg-white p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <SkeletonPulse className="w-40 h-5 rounded-md" />
        <SkeletonPulse className="w-16 h-4 rounded-md" />
      </div>
      <div className={`${height} flex items-end justify-around gap-2 pt-4`}>
        {[60, 80, 45, 90, 70, 55, 75].map((h, i) => (
          <motion.div
            key={i}
            initial={{ height: 0 }}
            animate={{ height: `${h}%` }}
            transition={{ duration: 0.8, delay: 0.1 + i * 0.08, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="flex-1 skeleton-shimmer rounded-t-lg"
          />
        ))}
      </div>
    </div>
  );
}

/** Doughnut chart placeholder */
export function DoughnutSkeleton() {
  return (
    <div className="rounded-2xl border border-stone-200/60 bg-white p-4 sm:p-6">
      <SkeletonPulse className="w-36 h-5 rounded-md mb-4" />
      <div className="flex items-center justify-center py-4">
        <div className="relative">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="w-40 h-40 rounded-full border-[12px] border-stone-100 relative"
          >
            <motion.div
              className="absolute inset-0 rounded-full"
              style={{
                border: '12px solid transparent',
                borderTopColor: 'rgba(13,148,136,0.2)',
                borderRightColor: 'rgba(13,148,136,0.1)',
              }}
              animate={{ rotate: 360 }}
              transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
            />
          </motion.div>
          <div className="absolute inset-0 flex items-center justify-center">
            <SkeletonPulse className="w-12 h-6 rounded-md" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Table row skeleton for employee / directory list */
export function TableRowSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-1">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: i * 0.06 }}
          className="flex items-center gap-3 py-3.5 px-3 rounded-xl"
        >
          <SkeletonPulse className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex-shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <SkeletonPulse className="w-32 h-4 rounded-md" />
            <SkeletonPulse className="w-48 h-3 rounded-md" />
          </div>
          <SkeletonPulse className="w-16 h-6 rounded-lg flex-shrink-0" />
        </motion.div>
      ))}
    </div>
  );
}

/** Activity feed skeleton with timeline dots */
export function ActivitySkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-0 divide-y divide-stone-100">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: i * 0.06 }}
          className="flex items-start gap-3 py-4"
        >
          <SkeletonPulse className="w-8 h-8 rounded-lg flex-shrink-0 mt-0.5" />
          <div className="flex-1 space-y-2">
            <SkeletonPulse className="w-3/4 h-4 rounded-md" />
            <SkeletonPulse className="w-20 h-3 rounded-md" />
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/** Quick actions / workflow skeleton */
export function ProgressSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: i * 0.06 }}
        >
          <div className="flex items-center justify-between mb-2">
            <SkeletonPulse className="w-20 h-4 rounded-md" />
            <SkeletonPulse className="w-8 h-4 rounded-md" />
          </div>
          <div className="w-full h-3 rounded-full bg-stone-100 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${80 - i * 12}%` }}
              transition={{ duration: 0.8, delay: 0.2 + i * 0.1 }}
              className="h-full skeleton-shimmer rounded-full"
            />
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/** Action list skeleton (quick actions, notifications, tasks) */
export function ActionListSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: i * 0.08 }}
          className="rounded-xl p-4 border border-stone-200/60"
        >
          <SkeletonPulse className="w-28 h-4 rounded-md mb-2" />
          <SkeletonPulse className="w-36 h-3 rounded-md mb-3" />
          <SkeletonPulse className="w-24 h-3 rounded-md" />
        </motion.div>
      ))}
    </div>
  );
}

/** Complete dashboard skeleton — replaces the basic animate-pulse loading */
export function DashboardSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-3 sm:space-y-4"
    >
      {/* Welcome header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="space-y-2">
          <SkeletonPulse className="w-64 h-7 rounded-lg" />
          <SkeletonPulse className="w-44 h-4 rounded-md" />
        </div>
        <SkeletonPulse className="w-32 h-8 rounded-full self-start sm:self-center" />
      </div>

      {/* Stat cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {[1, 2, 3, 4].map(i => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 + i * 0.06 }}
          >
            <StatCardSkeleton />
          </motion.div>
        ))}
      </div>

      {/* Widget cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {[1, 2, 3].map(i => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.2 + i * 0.06 }}
          >
            <WidgetCardSkeleton />
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 sm:gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.3 }}
          className="xl:col-span-2"
        >
          <ChartSkeleton />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.35 }}
        >
          <DoughnutSkeleton />
        </motion.div>
      </div>

      {/* Department distribution & upcoming events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.4 }}
          className="lg:col-span-2 rounded-2xl border border-stone-200/60 bg-white p-4 sm:p-6"
        >
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <SkeletonPulse className="w-10 h-10 rounded-xl" />
              <div className="space-y-2">
                <SkeletonPulse className="w-36 h-5 rounded-md" />
                <SkeletonPulse className="w-24 h-3 rounded-md" />
              </div>
            </div>
            <SkeletonPulse className="w-16 h-4 rounded-md" />
          </div>
          <TableRowSkeleton count={5} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.45 }}
          className="space-y-3 sm:space-y-4"
        >
          <div className="rounded-2xl border border-stone-200/60 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2 mb-4">
              <SkeletonPulse className="w-8 h-8 rounded-lg" />
              <SkeletonPulse className="w-32 h-5 rounded-md" />
            </div>
            <ActionListSkeleton />
          </div>
          <div className="rounded-2xl border border-stone-200/60 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-3 mb-4">
              <SkeletonPulse className="w-10 h-10 rounded-xl" />
              <SkeletonPulse className="w-28 h-5 rounded-md" />
            </div>
            <div className="space-y-2.5">
              <SkeletonPulse className="w-full h-12 rounded-xl" />
              <SkeletonPulse className="w-full h-11 rounded-xl" />
              <SkeletonPulse className="w-full h-11 rounded-xl" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Recent activity & quick actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.5 }}
          className="rounded-2xl border border-stone-200/60 bg-white p-4 sm:p-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <SkeletonPulse className="w-5 h-5 rounded" />
            <SkeletonPulse className="w-28 h-5 rounded-md" />
          </div>
          <ActivitySkeleton />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.55 }}
          className="rounded-2xl border border-stone-200/60 bg-white p-4 sm:p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <SkeletonPulse className="w-5 h-5 rounded" />
              <SkeletonPulse className="w-36 h-5 rounded-md" />
            </div>
            <SkeletonPulse className="w-12 h-4 rounded-md" />
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <motion.div
                key={i}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 + i * 0.08 }}
                className="flex items-center gap-4 p-4 rounded-xl border border-stone-100"
              >
                <SkeletonPulse className="w-10 h-10 rounded-xl flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <SkeletonPulse className="w-28 h-4 rounded-md" />
                  <SkeletonPulse className="w-36 h-3 rounded-md" />
                </div>
                <div className="space-y-2 text-right">
                  <SkeletonPulse className="w-14 h-4 rounded-md ml-auto" />
                  <SkeletonPulse className="w-20 h-3 rounded-md ml-auto" />
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Analytics overview */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.6 }}
        className="rounded-2xl border border-stone-200/60 bg-white p-4 sm:p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <SkeletonPulse className="w-32 h-5 rounded-md" />
          <SkeletonPulse className="w-28 h-4 rounded-md" />
        </div>
        <ProgressSkeleton />
      </motion.div>
    </motion.div>
  );
}
