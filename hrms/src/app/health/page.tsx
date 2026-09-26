'use client';

import { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, RefreshCw, Database, Server, Settings } from 'lucide-react';
import Link from 'next/link';
import { PRODUCT_NAME } from '@/lib/product';

type HealthStatus = 'ok' | 'degraded' | 'error' | 'loading';

interface HealthCheck {
  status: HealthStatus;
  timestamp?: string;
  environment?: string;
  checks?: {
    api?: { status: string; message: string };
    database?: { status: string; message: string; provider?: string; version?: string; error?: string };
    tables?: { status: string; message: string; data?: { employees: number; departments: number }; warning?: string; error?: string };
    environment?: { status: string; message: string; variables?: Record<string, string> };
  };
  responseTime?: string;
  error?: string;
}

export default function HealthPage() {
  const [health, setHealth] = useState<HealthCheck>({ status: 'loading' });
  const [loading, setLoading] = useState(true);

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      const data = await res.json();
      setHealth(data);
    } catch (error) {
      setHealth({
        status: 'error',
        error: 'Failed to fetch health status',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const StatusIcon = ({ status }: { status: string }) => {
    switch (status) {
      case 'ok':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'degraded':
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <div className="w-5 h-5 rounded-full bg-stone-300 animate-pulse" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ok':
        return 'bg-emerald-50 border-emerald-200 text-emerald-900';
      case 'degraded':
        return 'bg-amber-50 border-amber-200 text-amber-900';
      case 'error':
        return 'bg-red-50 border-red-200 text-red-900';
      default:
        return 'bg-stone-50 border-stone-200 text-stone-900';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 to-stone-100">
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-stone-900 mb-2">System Health Check</h1>
          <p className="text-stone-600">Verify your {PRODUCT_NAME} deployment status</p>
        </div>

        {/* Overall Status Card */}
        <div className={`rounded-2xl border-2 p-6 mb-6 ${getStatusColor(health.status)}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <StatusIcon status={health.status} />
              <div>
                <h2 className="text-2xl font-bold">
                  {loading ? 'Checking...' : health.status === 'ok' ? 'All Systems Operational' : health.status === 'degraded' ? 'Degraded Performance' : 'System Error'}
                </h2>
                <p className="text-sm opacity-75">
                  {health.timestamp && new Date(health.timestamp).toLocaleString()}
                  {health.responseTime && ` • Response time: ${health.responseTime}`}
                </p>
              </div>
            </div>
            <button
              onClick={fetchHealth}
              disabled={loading}
              className="p-3 rounded-xl bg-white/50 hover:bg-white transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Individual Checks */}
        <div className="space-y-4 mb-8">
          {/* API Check */}
          {health.checks?.api && (
            <div className="bg-white rounded-xl border border-stone-200 p-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-brand-100 flex items-center justify-center flex-shrink-0">
                  <Server className="w-5 h-5 text-brand-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-bold text-stone-900">API Server</h3>
                    <StatusIcon status={health.checks.api.status} />
                  </div>
                  <p className="text-sm text-stone-600">{health.checks.api.message}</p>
                </div>
              </div>
            </div>
          )}

          {/* Database Check */}
          {health.checks?.database && (
            <div className="bg-white rounded-xl border border-stone-200 p-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <Database className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-bold text-stone-900">Database Connection</h3>
                    <StatusIcon status={health.checks.database.status} />
                  </div>
                  <p className="text-sm text-stone-600">{health.checks.database.message}</p>
                  {health.checks.database.provider && (
                    <p className="text-xs text-stone-500 mt-1">
                      Provider: {health.checks.database.provider}
                      {health.checks.database.version && ` • ${health.checks.database.version}`}
                    </p>
                  )}
                  {health.checks.database.error && (
                    <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-800 font-mono">{health.checks.database.error}</p>
                      <div className="mt-2 text-xs text-red-700">
                        <p className="font-semibold">Troubleshooting:</p>
                        <ul className="list-disc ml-4 mt-1 space-y-1">
                          <li>Verify DATABASE_URL environment variable is set</li>
                          <li>Check database is running and accessible</li>
                          <li>Run: npx prisma generate</li>
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tables Check */}
          {health.checks?.tables && (
            <div className="bg-white rounded-xl border border-stone-200 p-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <Settings className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-bold text-stone-900">Database Tables</h3>
                    <StatusIcon status={health.checks.tables.status} />
                  </div>
                  <p className="text-sm text-stone-600">{health.checks.tables.message}</p>
                  {health.checks.tables.data && (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div className="p-3 bg-stone-50 rounded-lg">
                        <p className="text-xs text-stone-500 font-medium">Employees</p>
                        <p className="text-2xl font-bold text-stone-900">{health.checks.tables.data.employees}</p>
                      </div>
                      <div className="p-3 bg-stone-50 rounded-lg">
                        <p className="text-xs text-stone-500 font-medium">Departments</p>
                        <p className="text-2xl font-bold text-stone-900">{health.checks.tables.data.departments}</p>
                      </div>
                    </div>
                  )}
                  {health.checks.tables.warning && (
                    <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                      <p className="text-sm text-amber-800">{health.checks.tables.warning}</p>
                      <p className="text-xs text-amber-700 mt-1">Run: npm run prisma:seed</p>
                    </div>
                  )}
                  {health.checks.tables.error && (
                    <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-800 font-mono">{health.checks.tables.error}</p>
                      <div className="mt-2 text-xs text-red-700">
                        <p className="font-semibold">Run this command:</p>
                        <code className="block mt-1 p-2 bg-red-100 rounded">npx prisma db push</code>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Environment Check */}
          {health.checks?.environment && (
            <div className="bg-white rounded-xl border border-stone-200 p-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                  <Settings className="w-5 h-5 text-purple-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-bold text-stone-900">Environment</h3>
                    <StatusIcon status={health.checks.environment.status} />
                  </div>
                  <p className="text-sm text-stone-600">{health.checks.environment.message}</p>
                  {health.checks.environment.variables && (
                    <div className="mt-3 space-y-1">
                      {Object.entries(health.checks.environment.variables).map(([key, value]) => (
                        <div key={key} className="flex items-center gap-2 text-xs">
                          <span className="font-mono text-stone-600">{key}:</span>
                          <span className={value.includes('✓') ? 'text-emerald-600 font-semibold' : 'text-red-600 font-semibold'}>
                            {value}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl border border-stone-200 p-6 mb-8">
          <h3 className="font-bold text-stone-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/login"
              className="px-4 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-semibold text-center transition-colors"
            >
              Go to Login
            </Link>
            <Link
              href="/hrms/dashboard"
              className="px-4 py-3 bg-stone-100 hover:bg-stone-200 text-stone-900 rounded-lg font-semibold text-center transition-colors"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>

        {/* Deployment Info */}
        <div className="bg-stone-800 rounded-xl border border-stone-700 p-6 text-stone-100">
          <h3 className="font-bold mb-3">Deployment Information</h3>
          <div className="space-y-2 text-sm font-mono">
            <div className="flex justify-between">
              <span className="text-stone-400">Environment:</span>
              <span className="text-stone-200">{health.environment || 'unknown'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Status:</span>
              <span className={health.status === 'ok' ? 'text-emerald-400' : health.status === 'degraded' ? 'text-amber-400' : 'text-red-400'}>
                {health.status}
              </span>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-stone-700">
            <p className="text-xs text-stone-400">
              For deployment help, see: <code className="text-stone-300">QUICK_DEPLOY.md</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
