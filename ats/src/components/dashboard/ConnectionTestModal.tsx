'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, CheckCircle2, XCircle, AlertTriangle, Loader2,
  Clock, Shield, Wifi, Database, Key, Activity,
} from 'lucide-react';
import type { HealthCheckResult } from '@/hooks/useIntegrationsDashboard';

/* ------------------------------------------------------------------ */
/*  ConnectionTestModal — Step-by-step health check with live progress */
/* ------------------------------------------------------------------ */

interface ConnectionTestModalProps {
  isOpen: boolean;
  providerName: string;
  onClose: () => void;
  onTest: () => Promise<HealthCheckResult>;
}

const STEP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'Configuration Check': Database,
  'Enabled Status': Activity,
  Authentication: Key,
  'Webhook Reachability': Wifi,
  'Data Sync Verification': Shield,
  'Permission Verification': CheckCircle2,
};

export default function ConnectionTestModal({ isOpen, providerName, onClose, onTest }: ConnectionTestModalProps) {
  const [result, setResult] = useState<HealthCheckResult | null>(null);
  const [testing, setTesting] = useState(false);
  const [visibleSteps, setVisibleSteps] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Run test when modal opens
  useEffect(() => {
    if (!isOpen) {
      setResult(null);
      setVisibleSteps(0);
      setError(null);
      setTesting(false);
      return;
    }

    const runTest = async () => {
      setTesting(true);
      setResult(null);
      setVisibleSteps(0);
      setError(null);

      try {
        const res = await onTest();
        setResult(res);
        // Animate steps in one by one
        for (let i = 0; i < res.steps.length; i++) {
          await new Promise((r) => setTimeout(r, 300));
          setVisibleSteps(i + 1);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Connection test failed');
      } finally {
        setTesting(false);
      }
    };

    runTest();
  }, [isOpen, onTest]);

  const overallConfig: Record<string, { color: string; bg: string; icon: React.ComponentType<{ className?: string }>; label: string }> = {
    healthy: { color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', icon: CheckCircle2, label: 'All Systems Healthy' },
    degraded: { color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200', icon: AlertTriangle, label: 'Partially Degraded' },
    down: { color: 'text-red-700', bg: 'bg-red-50 border-red-200', icon: XCircle, label: 'Connection Failed' },
    unknown: { color: 'text-stone-500', bg: 'bg-stone-50 border-stone-200', icon: AlertTriangle, label: 'Status Unknown' },
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={onClose}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ type: 'spring', stiffness: 340, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b border-stone-100">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-brand-50">
                    <Wifi className="w-5 h-5 text-brand-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-stone-900 text-base">Connection Test</h3>
                    <p className="text-xs text-stone-500 mt-0.5">{providerName}</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-xl hover:bg-stone-100 text-stone-400 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-5 space-y-3">
                {/* Testing indicator */}
                {testing && !result && (
                  <div className="flex items-center justify-center gap-3 py-8">
                    <Loader2 className="w-6 h-6 text-brand-600 animate-spin" />
                    <span className="text-sm text-stone-500 font-medium">Running connection test…</span>
                  </div>
                )}

                {/* Error */}
                {error && (
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
                    <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-red-700">Test Failed</p>
                      <p className="text-xs text-red-600 mt-0.5">{error}</p>
                    </div>
                  </div>
                )}

                {/* Steps */}
                {result && (
                  <div className="space-y-2">
                    {result.steps.map((step, i) => {
                      const isVisible = i < visibleSteps;
                      const StepIcon = STEP_ICONS[step.step] || Activity;
                      const statusConfig: Record<string, { color: string; bg: string; icon: React.ComponentType<{ className?: string }> }> = {
                        success: { color: 'text-emerald-600', bg: 'bg-emerald-50', icon: CheckCircle2 },
                        failed: { color: 'text-red-600', bg: 'bg-red-50', icon: XCircle },
                        skipped: { color: 'text-stone-400', bg: 'bg-stone-50', icon: AlertTriangle },
                      };
                      const sc = statusConfig[step.status] || statusConfig.skipped;
                      const StatusIcon = sc.icon;

                      return (
                        <AnimatePresence key={step.step}>
                          {isVisible && (
                            <motion.div
                              initial={{ opacity: 0, y: 8, height: 0 }}
                              animate={{ opacity: 1, y: 0, height: 'auto' }}
                              transition={{ duration: 0.25 }}
                              className="flex items-start gap-3 p-3 rounded-xl bg-stone-50 border border-stone-100"
                            >
                              <div className={`p-1.5 rounded-lg ${sc.bg} flex-shrink-0 mt-0.5`}>
                                <StatusIcon className={`w-3.5 h-3.5 ${sc.color}`} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-stone-700">{step.step}</span>
                                  <span className="text-[10px] text-stone-400">{step.durationMs}ms</span>
                                </div>
                                <p className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">{step.message}</p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      );
                    })}
                  </div>
                )}

                {/* Overall result */}
                {result && visibleSteps >= result.steps.length && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                  >
                    {(() => {
                      const oc = overallConfig[result.overall] || overallConfig.unknown;
                      const OverallIcon = oc.icon;
                      return (
                        <div className={`flex items-center gap-3 p-4 rounded-xl border ${oc.bg}`}>
                          <OverallIcon className={`w-5 h-5 flex-shrink-0 ${oc.color}`} />
                          <div className="flex-1">
                            <p className={`text-sm font-bold ${oc.color}`}>{oc.label}</p>
                            <p className="text-[11px] text-stone-500 mt-0.5">
                              Completed in {result.durationMs}ms • {result.steps.filter((s) => s.status === 'success').length}/{result.steps.length} checks passed
                            </p>
                          </div>
                        </div>
                      );
                    })()}
                  </motion.div>
                )}
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-2 p-4 border-t border-stone-100 bg-stone-50/50">
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-stone-600 hover:bg-stone-100 transition-colors"
                >
                  Close
                </button>
                {result && (
                  <button
                    onClick={() => {
                      setResult(null);
                      setVisibleSteps(0);
                      setError(null);
                      setTesting(true);
                      onTest().then((r) => {
                        setResult(r);
                        setTesting(false);
                        // Animate steps
                        r.steps.forEach((_, i) => {
                          setTimeout(() => setVisibleSteps(i + 1), (i + 1) * 300);
                        });
                      }).catch((e) => {
                        setError(e instanceof Error ? e.message : 'Test failed');
                        setTesting(false);
                      });
                    }}
                    className="px-4 py-2 rounded-xl text-sm font-medium bg-brand-600 text-white hover:bg-brand-700 transition-colors"
                  >
                    Re-test
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
