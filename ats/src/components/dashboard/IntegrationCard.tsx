'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle, X, Clock, AlertCircle, Crown, Sparkles, Settings,
  Loader2, Shield, FileSignature, Calendar, Video, MessageSquare,
  Share2, Zap, Linkedin, Search, Building2, Globe, Webhook, Code2,
  Activity, ArrowDownToLine, ArrowUpFromLine, Wifi, Heart,
} from 'lucide-react';
import Link from 'next/link';
import type { IntegrationItem } from '@/hooks/useIntegrationsDashboard';

/* ------------------------------------------------------------------ */
/*  IntegrationCard — Enterprise integration card with dynamic data    */
/* ------------------------------------------------------------------ */

interface IntegrationCardProps {
  integration: IntegrationItem;
  settingsHref: string;
  onDisconnect: (id: string) => void;
  onTestConnection: (id: string) => void;
  index: number;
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

const CATEGORY_GRADIENTS: Record<string, string> = {
  hr: 'from-emerald-500 to-teal-600',
  jobboards: 'from-blue-500 to-indigo-600',
  productivity: 'from-purple-500 to-violet-600',
  communication: 'from-rose-500 to-red-600',
  developer: 'from-stone-600 to-stone-800',
};

const CATEGORY_ACCENTS: Record<string, string> = {
  hr: 'bg-emerald-500',
  jobboards: 'bg-blue-500',
  productivity: 'bg-purple-500',
  communication: 'bg-rose-500',
  developer: 'bg-stone-600',
};

function formatTimeAgo(dateStr: string | null): string {
  if (!dateStr) return 'Never';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function HealthDot({ health }: { health: string }) {
  const colors: Record<string, string> = {
    healthy: 'bg-emerald-500',
    degraded: 'bg-amber-500',
    down: 'bg-red-500',
    unknown: 'bg-stone-300',
  };
  return (
    <span className="relative flex h-2.5 w-2.5">
      {health === 'healthy' && (
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
      )}
      <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${colors[health] || colors.unknown}`} />
    </span>
  );
}

export default function IntegrationCard({
  integration: int,
  settingsHref,
  onDisconnect,
  onTestConnection,
  index,
}: IntegrationCardProps) {
  const [showActions, setShowActions] = useState(false);
  const isConnected = int.status === 'connected';
  const Icon = ICON_MAP[int.id] || Share2;

  // Token expiry warning
  const tokenWarning =
    int.tokenExpiresAt &&
    new Date(int.tokenExpiresAt).getTime() - Date.now() < 7 * 86400000 &&
    new Date(int.tokenExpiresAt).getTime() > Date.now();

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.03, duration: 0.25 }}
      className={`group relative rounded-2xl border transition-all duration-300 overflow-hidden ${
        isConnected
          ? 'bg-white border-emerald-200 shadow-sm shadow-emerald-500/5 hover:shadow-md'
          : 'bg-white border-stone-200 hover:border-brand-300 hover:shadow-lg hover:shadow-brand-500/10'
      }`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Top accent bar */}
      <div
        className={`h-1 ${CATEGORY_ACCENTS[int.category] || 'bg-stone-400'} ${
          isConnected ? 'opacity-100' : 'opacity-30 group-hover:opacity-60'
        } transition-opacity`}
      />

      <div className="p-5">
        {/* Badges */}
        <div className="absolute top-5 right-5 flex items-center gap-1.5">
          {int.premium && (
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-700 rounded-lg text-xs font-bold border border-amber-200">
              <Crown className="w-3 h-3" />
              Premium
            </span>
          )}
          {int.popular && !int.premium && (
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-brand-100 text-brand-700 rounded-lg text-xs font-bold border border-brand-200">
              <Sparkles className="w-3 h-3" />
              Popular
            </span>
          )}
        </div>

        {/* Header */}
        <div className="flex items-start gap-4 mb-3">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg flex-shrink-0 bg-gradient-to-br ${
              CATEGORY_GRADIENTS[int.category] || 'from-stone-600 to-stone-800'
            }`}
          >
            <Icon className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0 pt-0.5">
            <h3 className="font-bold text-stone-900 text-base group-hover:text-brand-600 transition-colors truncate pr-20">
              {int.name}
            </h3>
            <div className="flex items-center gap-2 mt-1.5">
              {isConnected ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-semibold">
                  <HealthDot health={int.health} />
                  Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-100 text-stone-500 rounded-full text-xs font-semibold">
                  <X className="w-3.5 h-3.5" />
                  Not Connected
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-stone-500 leading-relaxed mb-3 line-clamp-2">{int.description}</p>

        {/* Dynamic Metrics — only for connected */}
        {isConnected && (
          <div className="grid grid-cols-3 gap-2 mb-3">
            <div className="flex flex-col items-center p-2 rounded-xl bg-stone-50">
              <div className="flex items-center gap-1 text-[11px] text-stone-400 mb-0.5">
                <Activity className="w-3 h-3" />
                Events
              </div>
              <span className="text-sm font-bold text-stone-800 tabular-nums">{int.eventsToday}</span>
            </div>
            <div className="flex flex-col items-center p-2 rounded-xl bg-stone-50">
              <div className="flex items-center gap-1 text-[11px] text-stone-400 mb-0.5">
                <ArrowDownToLine className="w-3 h-3" />
                In
              </div>
              <span className="text-sm font-bold text-stone-800 tabular-nums">{int.dataFlowIn}</span>
            </div>
            <div className="flex flex-col items-center p-2 rounded-xl bg-stone-50">
              <div className="flex items-center gap-1 text-[11px] text-stone-400 mb-0.5">
                <ArrowUpFromLine className="w-3 h-3" />
                Out
              </div>
              <span className="text-sm font-bold text-stone-800 tabular-nums">{int.dataFlowOut}</span>
            </div>
          </div>
        )}

        {/* Features */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {int.features.slice(0, 3).map((f) => (
            <span key={f} className="px-2 py-1 bg-stone-100 text-stone-600 rounded-md text-xs font-medium">
              {f}
            </span>
          ))}
          {int.features.length > 3 && (
            <span className="px-2 py-1 bg-stone-100 text-stone-400 rounded-md text-xs font-medium">
              +{int.features.length - 3} more
            </span>
          )}
        </div>

        {/* Status footer */}
        <div className="flex items-center justify-between mb-3 text-xs text-stone-500 bg-stone-50 rounded-xl px-3 py-2.5">
          {isConnected ? (
            <>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Synced: <span className="font-semibold text-stone-700">{formatTimeAgo(int.lastSyncAt)}</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                {int.uptime > 0 && (
                  <span className="flex items-center gap-1">
                    <Wifi className="w-3 h-3 text-emerald-500" />
                    <span className="font-semibold text-emerald-600">{int.uptime}%</span>
                  </span>
                )}
                <span className="font-semibold text-emerald-600">● Live</span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Setup: <span className="font-semibold text-stone-700">{int.setupTime}</span>
                </span>
              </div>
              <span className="font-semibold text-stone-400">Ready</span>
            </>
          )}
        </div>

        {/* Token expiry warning */}
        {tokenWarning && (
          <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-700">
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Token expires {formatTimeAgo(int.tokenExpiresAt)} — re-authorize soon</span>
          </div>
        )}

        {/* Connected By */}
        {isConnected && int.connectedBy && (
          <div className="flex items-center gap-2 mb-3 text-xs text-stone-400">
            <div className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[10px] font-bold flex-shrink-0">
              {int.connectedBy.charAt(0)}
            </div>
            <span>Connected by <span className="text-stone-600 font-medium">{int.connectedBy}</span></span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          {isConnected ? (
            <>
              {!int.isBuiltin && (
                <button
                  onClick={() => onDisconnect(int.id)}
                  className="flex-1 py-2.5 px-4 bg-stone-100 text-stone-600 rounded-xl font-semibold text-sm hover:bg-red-50 hover:text-red-600 border border-transparent hover:border-red-100 transition-all"
                >
                  Disconnect
                </button>
              )}
              <button
                onClick={() => onTestConnection(int.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-stone-50 text-stone-500 rounded-xl hover:bg-stone-100 hover:text-stone-700 transition-colors border border-stone-200 text-sm"
                title="Test Connection"
              >
                <Heart className="w-4 h-4" />
              </button>
              <Link
                href={settingsHref}
                className={`${
                  int.isBuiltin ? 'flex-1 justify-center' : ''
                } inline-flex items-center gap-2 p-2.5 bg-brand-50 text-brand-600 rounded-xl hover:bg-brand-100 transition-colors border border-brand-100`}
                aria-label="Open settings"
              >
                <Settings className="w-5 h-5" />
                {int.isBuiltin && <span className="text-sm font-semibold">Configure</span>}
              </Link>
            </>
          ) : (
            <Link
              href={settingsHref}
              className="flex-1 py-2.5 px-4 bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl font-semibold text-sm hover:from-brand-700 hover:to-brand-600 transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md hover:shadow-brand-500/20"
            >
              <Settings className="w-4 h-4" />
              Configure
            </Link>
          )}
        </div>
      </div>
    </motion.div>
  );
}
