'use client';

import { motion } from 'framer-motion';
import {
  Activity, Clock, Wifi, AlertCircle, CheckCircle2,
  Shield, FileSignature, Calendar, Video, MessageSquare,
  Linkedin, Search, Building2, Globe, Zap, Webhook, Code2,
  Share2, ExternalLink,
} from 'lucide-react';
import Link from 'next/link';
import type { IntegrationItem } from '@/hooks/useIntegrationsDashboard';

/* ------------------------------------------------------------------ */
/*  HealthMatrix — At-a-glance health dashboard for integrations       */
/* ------------------------------------------------------------------ */

interface HealthMatrixProps {
  integrations: IntegrationItem[];
  getSettingsHref: (id: string) => string;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  checkr: Shield,
  docusign: FileSignature,
  linkedin: Linkedin,
  indeed: Search,
  naukri: Building2,
  'careers-page': Globe,
  'google-calendar': Calendar,
  outlook: Calendar,
  slack: MessageSquare,
  teams: Video,
  whatsapp: MessageSquare,
  zapier: Zap,
  webhooks: Webhook,
  api: Code2,
};

function formatTimeAgo(dateStr: string | null): string {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  if (mins < 1) return 'Now';
  if (mins < 60) return `${mins}m`;
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(diff / 86400000)}d`;
}

const HEALTH_COLORS: Record<string, { dot: string; text: string; bg: string }> = {
  healthy: { dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50' },
  degraded: { dot: 'bg-amber-500', text: 'text-amber-700', bg: 'bg-amber-50' },
  down: { dot: 'bg-red-500', text: 'text-red-700', bg: 'bg-red-50' },
  unknown: { dot: 'bg-stone-300', text: 'text-stone-500', bg: 'bg-stone-50' },
};

export default function HealthMatrix({ integrations, getSettingsHref }: HealthMatrixProps) {
  const connectedIntegrations = integrations.filter((i) => i.status === 'connected');

  if (connectedIntegrations.length === 0) {
    return null;
  }

  const healthyCount = connectedIntegrations.filter((i) => i.health === 'healthy').length;
  const degradedCount = connectedIntegrations.filter((i) => i.health === 'degraded').length;
  const downCount = connectedIntegrations.filter((i) => i.health === 'down').length;

  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-stone-100">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-50">
            <Wifi className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <h3 className="font-bold text-stone-900 text-sm">Integration Health Matrix</h3>
            <p className="text-[11px] text-stone-400 mt-0.5">
              System status for all connected integrations
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-stone-500">{healthyCount} Healthy</span>
          </span>
          {degradedCount > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span className="text-stone-500">{degradedCount} Degraded</span>
            </span>
          )}
          {downCount > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span className="text-stone-500">{downCount} Down</span>
            </span>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-0.5 bg-stone-100 p-0.5">
        {connectedIntegrations.map((int, i) => {
          const hc = HEALTH_COLORS[int.health] || HEALTH_COLORS.unknown;
          const Icon = ICON_MAP[int.id] || Share2;

          return (
            <motion.div
              key={int.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="bg-white p-3 hover:bg-stone-50/70 transition-colors group"
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div className="relative flex-shrink-0">
                  <div className="w-8 h-8 rounded-xl bg-stone-100 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-stone-600" />
                  </div>
                  <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${hc.dot}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-stone-800 truncate">{int.name}</p>
                  <p className={`text-[10px] font-medium ${hc.text}`}>
                    {int.health.charAt(0).toUpperCase() + int.health.slice(1)}
                  </p>
                </div>
                <Link
                  href={getSettingsHref(int.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-stone-100 text-stone-400 transition-all"
                  aria-label={`Configure ${int.name}`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="flex items-center gap-3 text-[10px] text-stone-400">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatTimeAgo(int.lastSyncAt)}
                </span>
                <span className="flex items-center gap-1">
                  <Activity className="w-3 h-3" />
                  {int.eventsToday} events
                </span>
                {int.uptime > 0 && (
                  <span className="flex items-center gap-1">
                    <Wifi className="w-3 h-3" />
                    {int.uptime}%
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
