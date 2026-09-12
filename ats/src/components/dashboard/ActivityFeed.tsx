'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2, AlertTriangle, XCircle, Activity,
  Filter, RefreshCw, ChevronDown, Clock,
} from 'lucide-react';
import type { ActivityEntry } from '@/hooks/useIntegrationsDashboard';

/* ------------------------------------------------------------------ */
/*  ActivityFeed — Live integration event feed                         */
/* ------------------------------------------------------------------ */

interface ActivityFeedProps {
  initialEntries: ActivityEntry[];
  autoRefreshMs?: number;
}

const STATUS_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; bg: string }> = {
  success: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  warning: { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' },
  failed: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
};

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function ActivityFeed({ initialEntries, autoRefreshMs = 30_000 }: ActivityFeedProps) {
  const [entries, setEntries] = useState<ActivityEntry[]>(initialEntries);
  const [filter, setFilter] = useState<string>('all');
  const [expanded, setExpanded] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setEntries(initialEntries);
  }, [initialEntries]);

  // Auto-refresh from API
  useEffect(() => {
    if (autoRefreshMs <= 0) return;
    const interval = setInterval(async () => {
      try {
        setRefreshing(true);
        const res = await fetch('/api/integrations/activity?limit=15', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          if (data.activity) setEntries(data.activity);
        }
      } catch { /* ignore */ } finally {
        setRefreshing(false);
      }
    }, autoRefreshMs);
    return () => clearInterval(interval);
  }, [autoRefreshMs]);

  const filteredEntries = filter === 'all'
    ? entries
    : entries.filter((e) => e.status === filter);

  // Unique integrations for filter
  const integrations = [...new Set(entries.map((e) => e.integration))];

  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-stone-100">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-brand-50">
            <Activity className="w-4 h-4 text-brand-600" />
          </div>
          <div>
            <h3 className="font-bold text-stone-900 text-sm">Live Activity Feed</h3>
            <p className="text-[11px] text-stone-400 mt-0.5">
              Real-time integration events
              {refreshing && (
                <span className="inline-flex items-center gap-1 ml-2 text-brand-500">
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  Refreshing
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Status filter pills */}
          {(['all', 'success', 'warning', 'failed'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                filter === f
                  ? 'bg-brand-600 text-white'
                  : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
              }`}
            >
              {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-400 transition-colors"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? '' : '-rotate-90'}`} />
          </button>
        </div>
      </div>

      {/* Entries */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="max-h-80 overflow-y-auto divide-y divide-stone-50">
              {filteredEntries.length === 0 ? (
                <div className="p-8 text-center text-stone-400 text-sm">
                  No events to display
                </div>
              ) : (
                filteredEntries.map((entry, i) => {
                  const config = STATUS_CONFIG[entry.status] || STATUS_CONFIG.success;
                  const StatusIcon = config.icon;
                  return (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.02 }}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-stone-50/50 transition-colors"
                    >
                      <div className={`p-1.5 rounded-lg ${config.bg} flex-shrink-0 mt-0.5`}>
                        <StatusIcon className={`w-3.5 h-3.5 ${config.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-xs font-bold text-stone-700">{entry.integration}</span>
                          <span className="text-[10px] text-stone-300">•</span>
                          <span className="text-xs text-stone-500">{entry.event}</span>
                        </div>
                        <p className="text-[11px] text-stone-400 leading-relaxed line-clamp-1">
                          {entry.details}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-stone-400 whitespace-nowrap flex-shrink-0">
                        <Clock className="w-3 h-3" />
                        {formatTimeAgo(entry.timestamp)}
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
