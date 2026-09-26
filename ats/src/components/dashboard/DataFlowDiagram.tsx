'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight, ArrowDownToLine, ArrowUpFromLine,
  Globe, Database, Layers, Share2, Calendar, MessageSquare,
} from 'lucide-react';
import type { IntegrationItem, DashboardStats } from '@/hooks/useIntegrationsDashboard';
import { PRODUCT_MODULE_NAME } from '@/lib/product';

/* ------------------------------------------------------------------ */
/*  DataFlowDiagram — Visual data flow between systems                 */
/* ------------------------------------------------------------------ */

interface DataFlowDiagramProps {
  integrations: IntegrationItem[];
  stats: DashboardStats;
}

export default function DataFlowDiagram({ integrations, stats }: DataFlowDiagramProps) {
  const connected = integrations.filter((i) => i.status === 'connected');
  if (connected.length === 0) return null;

  // Group by direction
  const inbound = connected.filter((i) => ['jobboards', 'hr'].includes(i.category));
  const outbound = connected.filter((i) => ['productivity', 'communication'].includes(i.category));
  const bidirectional = connected.filter((i) => i.category === 'developer');

  const totalIn = stats.totalDataFlowIn;
  const totalOut = stats.totalDataFlowOut;

  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-stone-100">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-50">
            <Layers className="w-4 h-4 text-indigo-600" />
          </div>
          <div>
            <h3 className="font-bold text-stone-900 text-sm">Data Flow Overview</h3>
            <p className="text-[11px] text-stone-400 mt-0.5">Records flowing between your connected systems</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-blue-600 font-semibold">
            <ArrowDownToLine className="w-3.5 h-3.5" />
            {totalIn.toLocaleString()} in
          </span>
          <span className="flex items-center gap-1.5 text-violet-600 font-semibold">
            <ArrowUpFromLine className="w-3.5 h-3.5" />
            {totalOut.toLocaleString()} out
          </span>
        </div>
      </div>

      {/* Flow Visualization */}
      <div className="p-5">
        <div className="flex flex-col lg:flex-row items-stretch gap-4">
          {/* Inbound Sources */}
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-lg bg-blue-100 flex items-center justify-center">
                <Globe className="w-3.5 h-3.5 text-blue-600" />
              </div>
              <span className="text-xs font-bold text-stone-700">Inbound Sources</span>
            </div>
            {inbound.length === 0 ? (
              <div className="text-xs text-stone-400 italic py-4 text-center">No inbound integrations</div>
            ) : (
              inbound.map((int, i) => (
                <motion.div
                  key={int.id}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-blue-50/50 border border-blue-100"
                >
                  <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Share2 className="w-3.5 h-3.5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-stone-700 truncate">{int.name}</p>
                    <p className="text-[10px] text-blue-600 font-medium">{int.dataFlowIn} records</p>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                </motion.div>
              ))
            )}
          </div>

          {/* Center — ATS Hub */}
          <div className="flex flex-col items-center justify-center px-6 py-4">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-500 via-brand-600 to-teal-700 flex items-center justify-center shadow-lg shadow-brand-500/20 ring-4 ring-brand-500/10"
            >
              <Database className="w-8 h-8 text-white" />
            </motion.div>
            <p className="text-xs font-bold text-stone-800 mt-2">{PRODUCT_MODULE_NAME}</p>
            <p className="text-[10px] text-stone-400 mt-0.5">Central Hub</p>
            <div className="flex items-center gap-3 mt-2 text-[10px]">
              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-600 font-semibold">↓ {totalIn}</span>
              <span className="px-2 py-0.5 rounded bg-violet-50 text-violet-600 font-semibold">↑ {totalOut}</span>
            </div>
          </div>

          {/* Outbound Destinations */}
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-lg bg-violet-100 flex items-center justify-center">
                <Share2 className="w-3.5 h-3.5 text-violet-600" />
              </div>
              <span className="text-xs font-bold text-stone-700">Outbound Destinations</span>
            </div>
            {outbound.length === 0 ? (
              <div className="text-xs text-stone-400 italic py-4 text-center">No outbound integrations</div>
            ) : (
              outbound.map((int, i) => (
                <motion.div
                  key={int.id}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-violet-50/50 border border-violet-100"
                >
                  <ArrowRight className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />
                  <div className="w-7 h-7 rounded-lg bg-violet-100 flex items-center justify-center flex-shrink-0">
                    {int.category === 'productivity' ? (
                      <Calendar className="w-3.5 h-3.5 text-violet-600" />
                    ) : (
                      <MessageSquare className="w-3.5 h-3.5 text-violet-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-stone-700 truncate">{int.name}</p>
                    <p className="text-[10px] text-violet-600 font-medium">{int.dataFlowOut} records</p>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Bidirectional / Developer */}
        {bidirectional.length > 0 && (
          <div className="mt-4 pt-4 border-t border-stone-100">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-lg bg-stone-200 flex items-center justify-center">
                <Layers className="w-3.5 h-3.5 text-stone-600" />
              </div>
              <span className="text-xs font-bold text-stone-700">Bidirectional / Developer</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {bidirectional.map((int, i) => (
                <motion.div
                  key={int.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.05 }}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-stone-50 border border-stone-200"
                >
                  <div className="w-6 h-6 rounded-lg bg-stone-200 flex items-center justify-center">
                    <Database className="w-3 h-3 text-stone-600" />
                  </div>
                  <span className="text-xs font-semibold text-stone-700">{int.name}</span>
                  <span className="text-[10px] text-stone-400">↕ {int.dataFlowIn + int.dataFlowOut}</span>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
